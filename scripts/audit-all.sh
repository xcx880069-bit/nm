#!/bin/bash
# HOXBOX - Comprehensive Dependency Audit Script
# Run: chmod +x scripts/audit-all.sh && ./scripts/audit-all.sh

set -e

echo "🔍 HOXBOX DEPENDENCY SECURITY AUDIT"
echo "====================================="

audit_dir() {
    local dir=$1
    local name=$2
    
    echo "📦 Auditing: $name"
    
    if [ ! -d "$dir" ]; then
        echo "⚠️  Directory not found"
        return
    fi
    
    cd "$dir" || return
    
    if [ ! -f "package.json" ]; then
        echo "⚠️  No package.json"
        cd - > /dev/null
        return
    fi
    
    echo "🔍 Running npm audit..."
    if npm audit --audit-level=high --json > audit-results.json 2>&1; then
        echo "✅ npm audit passed"
    else
        echo "❌ Vulnerabilities found - see audit-results.json"
    fi
    
    rm -f audit-results.json
    cd - > /dev/null
    echo ""
}

# Audit all workspaces
audit_dir "." "Root"
audit_dir "apps/mobile" "Mobile"
audit_dir "web/dashboard" "Dashboard"
audit_dir "services/api/Backend" "Backend"

echo "====================================="
echo "AUDIT COMPLETE"
echo "====================================="

# Summary
TOTAL_VULNS=0
for dir in "." "apps/mobile" "web/dashboard" "services/api/Backend"; do
    if [ -d "$dir" ] && [ -f "$dir/package.json" ]; then
        cd "$dir"
        COUNT=$(npm audit --audit-level=high --json 2>/dev/null | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('metadata',{}).get('vulnerabilities',{}).get('high',0) + d.get('metadata',{}).get('vulnerabilities',{}).get('critical',0))" 2>/dev/null || echo "0")
        TOTAL_VULNS=$((TOTAL_VULNS + COUNT))
        cd - > /dev/null
    fi
done

echo "Total high/critical vulnerabilities: $TOTAL_VULNS"
if [ $TOTAL_VULNS -gt 0 ]; then
    exit 1
fi
