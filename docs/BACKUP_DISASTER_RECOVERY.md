# ☢️ HOXBOX IPTV - Backup & Disaster Recovery Procedures

## Overview

This document outlines automated backup procedures and disaster recovery protocols for HOXBOX IPTV platform.

---

## 1. Automated Backup Schedule

### Database Backups (PostgreSQL)

```bash
#!/bin/bash
# scripts/backup-database.sh

BACKUP_DIR="/backups/postgresql"
DATE=$(date +%Y%m%d_%H%M%S)
DB_HOST="production-db.hoxbox.app"
DB_NAME="hoxbox"

# Create backup directory
mkdir -p $BACKUP_DIR

# Full database backup
pg_dump -h $DB_HOST -U backup_user -F c -b -v -f "$BACKUP_DIR/hoxbox_full_$DATE.dump" $DB_NAME

# Upload to S3
aws s3 cp "$BACKUP_DIR/hoxbox_full_$DATE.dump" s3://hoxbox-backups/database/

# Keep last 30 days locally
find $BACKUP_DIR -name "*.dump" -mtime +30 -delete

# Cleanup old S3 backups
aws s3 ls s3://hoxbox-backups/database/ | head -n -30 | awk '{print $4}' | xargs -I {} aws s3 rm s3://hoxbox-backups/database/{}

echo "[$(date)] Database backup completed: hoxbox_full_$DATE.dump"
```

### Redis Backup

```bash
#!/bin/bash
# scripts/backup-redis.sh

BACKUP_DIR="/backups/redis"
DATE=$(date +%Y%m%d_%H%M%S)
REDIS_HOST="production-redis.hoxbox.app"

redis-cli -h $REDIS_HOST BGSAVE
sleep 30

# Copy RDB file
scp root@$REDIS_HOST:/var/lib/redis/dump.rdb "$BACKUP_DIR/redis_$DATE.rdb"

# Upload to S3
aws s3 cp "$BACKUP_DIR/redis_$DATE.rdb" s3://hoxbox-backups/redis/

echo "[$(date)] Redis backup completed"
```

### File System Backup

```bash
#!/bin/bash
# scripts/backup-files.sh

BACKUP_DIR="/backups/files"
DATE=$(date +%Y%m%d_%H%M%S)

# Backup uploaded content
tar -czf "$BACKUP_DIR/uploads_$DATE.tar.gz" /data/uploads/

# Upload to S3
aws s3 cp "$BACKUP_DIR/uploads_$DATE.tar.gz" s3://hoxbox-backups/files/

echo "[$(date)] Files backup completed"
```

---

## 2. Backup Schedule Table

| Backup Type | Frequency | Retention | Location |
|-------------|-----------|-----------|----------|
| Database (Full) | Every 6 hours | 30 days | S3 + Local |
| Database (WAL) | Every 5 minutes | 7 days | S3 |
| Redis | Every 6 hours | 7 days | S3 |
| Uploads/Files | Daily | 30 days | S3 |
| Config Files | On change | 90 days | Git + S3 |
| SSL Certificates | Weekly | 365 days | S3 |

---

## 3. AWS Backup Configuration

```yaml
# infrastructure/aws-backup.yaml
Resources:
  DatabaseBackup:
    Type: AWS::DBS::DBInstance
    Properties:
      BackupRetentionPeriod: 30
      PreferredBackupWindow: "03:00-04:00"
      PreferredMaintenanceWindow: "04:00-06:00"
      MultiAZ: true
      DeletionProtection: true

  BackupVault:
    Type: AWS::Backup::BackupVault
    Properties:
      BackupVaultName: hoxbox-backup-vault
      EncryptionKeyArn: !Ref BackupKey

  BackupPlan:
    Type: AWS::Backup::BackupPlan
    Properties:
      BackupPlan:
        - BackupPlanName: DailyBackup
          Rules:
            - RuleName: DailyRule
              ScheduleExpression: "cron(0 4 * * ? *)"
              StartWindowMinutes: 60
              CompletionWindowMinutes: 180
              Lifecycle:
                DeleteAfterDays: 30
```

---

## 4. Disaster Recovery Procedures

### DR Tiers

| Tier | RTO | RPO | Description |
|------|-----|-----|-------------|
| Bronze | 4 hours | 24 hours | Basic backup/restore |
| Silver | 1 hour | 4 hours | Automated failover |
| Gold | 15 minutes | 5 minutes | Multi-region active-active |

### Tier 1: Database Failover

```bash
#!/bin/bash
# scripts/dr-database-failover.sh

echo "=== DATABASE DISASTER RECOVERY ==="
echo "Starting failover to standby..."

# 1. Promote standby
aws rds promote-read-replica \
  --DB-instance-identifier hoxbox-db-standby

# 2. Wait for promotion
aws rds wait db-instance-available \
  --DB-instance-identifier hoxbox-db-standby

# 3. Update connection string
aws ssm put-parameter \
  --name /hoxbox/database/host \
  --value hoxbox-db-standby.hoxbox.rds.amazonaws.com \
  --type String \
  --overwrite

# 4. Restart application
aws ecs update-service \
  --cluster hoxbox-cluster \
  --service hoxbox-api \
  --force-new-deployment

echo "=== FAILOVER COMPLETED ==="
```

### Tier 2: Full Region Failover

```bash
#!/bin/bash
# scripts/dr-region-failover.sh

echo "=== REGION DISASTER RECOVERY ==="
echo "Starting region failover to us-west-2..."

# 1. Update DNS
aws route53 change-resource-record-sets \
  --hosted-zone-id Z1234567890 \
  --change-batch file://dns-failover.json

# 2. Scale up in us-west-2
aws ecs update-service \
  --cluster hoxbox-cluster-us-west-2 \
  --service hoxbox-api \
  --desired-count 10

# 3. Enable read replicas
aws rds failover-primary \
  --DB-cluster-identifier hoxbox-cluster-us-west-2

echo "=== REGION FAILOVER COMPLETED ==="
```

---

## 5. Recovery Procedures

### Database Point-in-Time Recovery

```bash
#!/bin/bash
# Restore to specific point in time

TARGET_TIME="2024-01-15T10:30:00Z"
NEW_INSTANCE="hoxbox-db-pitr-restore"

aws rds restore-db-instance-to-point-in-time \
  --source-db-instance-identifier hoxbox-db-primary \
  --target-db-instance-identifier $NEW_INSTANCE \
  --restore-time $TARGET_TIME \
  --db-instance-class db.r5.xlarge \
  --availability-zone us-east-1a

# Wait for restoration
aws rds wait db-instance-available --DB-instance-identifier $NEW_INSTANCE

echo "Point-in-time restore completed to $TARGET_TIME"
```

### Full System Restore

```bash
#!/bin/bash
# scripts/full-restore.sh

BACKUP_DATE="2024-01-15"

echo "=== FULL SYSTEM RESTORE ==="

# 1. Restore Database
echo "Restoring database..."
aws rds restore-db-instance-from-snapshot \
  --db-instance-identifier hoxbox-db-restore \
  --snapshot-identifier hoxbox-snapshot-$BACKUP_DATE

# 2. Restore Redis
echo "Restoring Redis..."
redis-cli -h hoxbox-redis-restore CONFIG SET dir /var/lib/redis-restore
redis-cli -h hoxbox-redis-restore CONFIG SET dbfilename dump-restore.rdb
redis-cli -h hoxbox-redis-restore BGSAVE

# 3. Restore Files
echo "Restoring files..."
aws s3 sync s3://hoxbox-backups/files/ /data/uploads/

# 4. Update DNS
echo "Updating DNS..."
aws route53 change-resource-record-sets \
  --hosted-zone-id Z1234567890 \
  --change-batch file://dns-restore.json

echo "=== FULL RESTORE COMPLETED ==="
```

---

## 6. Testing Procedures

### Monthly Backup Test

```bash
#!/bin/bash
# scripts/test-backup-restore.sh

TEST_INSTANCE="hoxbox-backup-test-$(date +%Y%m%d)"

echo "=== TESTING BACKUP RESTORE ==="

# 1. Create test instance from latest backup
aws rds restore-db-instance-from-snapshot \
  --db-instance-identifier $TEST_INSTANCE \
  --snapshot-identifier $(aws rds describe-db-snapshots \
    --db-instance-identifier hoxbox-db-primary \
    --query 'sort_by(DBSnapshots,&SnapshotCreateTime)[-1].DBSnapshotIdentifier' \
    --output text)

# 2. Wait for restoration
aws rds wait db-instance-available --DB-instance-identifier $TEST_INSTANCE

# 3. Run validation queries
VALID=$(psql -h $TEST_INSTANCE -U hoxbox -d hoxbox -c "SELECT COUNT(*) FROM users;")

if [ "$VALID" -gt 0 ]; then
  echo "✅ Backup restore test PASSED"
else
  echo "❌ Backup restore test FAILED"
  exit 1
fi

# 4. Cleanup test instance
aws rds delete-db-instance --db-instance-identifier $TEST_INSTANCE --skip-final-snapshot

echo "=== BACKUP TEST COMPLETED ==="
```

---

## 7. Alert Configuration

### Backup Failure Alert

```yaml
# CloudWatch Alarm
BackupFailureAlarm:
  Type: AWS::CloudWatch::Alarm
  Properties:
    AlarmName: hoxbox-backup-failure
    AlarmDescription: Alert if backup fails
    MetricName: BackupFailed
    Namespace: HOXBOX/Backup
    Statistic: Sum
    Period: 60
    Threshold: 1
    ComparisonOperator: GreaterThanOrEqualToThreshold
    EvaluationPeriods: 1
    TreatMissingData: breaching
```

---

## 8. Recovery Checklist

```
╔══════════════════════════════════════════════════════════════════════╗
║              HOXBOX IPTV - DISASTER RECOVERY CHECKLIST              ║
╠══════════════════════════════════════════════════════════════════════╣
║                                                                      ║
║  INCIDENT DETECTED: _______________                                  ║
║  TIME: _______________                                             ║
║  INCIDENT COMMANDER: _______________                                 ║
║                                                                      ║
║  ASSESSMENT                                                          ║
║  ☐ Impact scope identified                                         ║
║  ☐ Severity level confirmed                                        ║
║  ☐ Recovery tier determined                                         ║
║                                                                      ║
║  CONTAINMENT                                                         ║
║  ☐ Affected systems isolated                                         ║
║  ☐ Traffic rerouted                                                 ║
║  ☐ Users notified (if applicable)                                  ║
║                                                                      ║
║  RECOVERY                                                            ║
║  ☐ Backup verified                                                  ║
║  ☐ Restore initiated                                                ║
║  ☐ Data integrity confirmed                                         ║
║  ☐ Services restored                                                ║
║  ☐ DNS updated (if needed)                                         ║
║                                                                      ║
║  VALIDATION                                                          ║
║  ☐ Health checks passing                                            ║
║  ☐ Core functionality verified                                     ║
║  ☐ Security verified                                               ║
║                                                                      ║
║  POST-INCIDENT                                                       ║
║  ☐ Root cause identified                                           ║
║  ☐ Post-mortem scheduled                                           ║
║  ☐ Lessons learned documented                                      ║
║                                                                      ║
║  SIGN-OFF                                                           ║
║  Operations Lead: _______________  Date: ___________                 ║
║  CTO: _______________  Date: ___________                           ║
║                                                                      ║
╚══════════════════════════════════════════════════════════════════════╝
```

---

## 9. Contact Information

| Role | Name | Phone | Email |
|------|------|-------|-------|
| On-Call Engineer | TBD | TBD | oncall@hoxbox.app |
| Database Admin | TBD | TBD | dba@hoxbox.app |
| DevOps Lead | TBD | TBD | devops@hoxbox.app |
| CTO | TBD | TBD | cto@hoxbox.app |

---

**Document Version:** 1.0  
**Last Updated:** 2026-06-20  
**Next Review Date:** 2026-07-20
