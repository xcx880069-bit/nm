# HOXBOX Release Guide

## Release Process

### 1. Pre-Release Checklist

```bash
# Run full validation suite
npm run typecheck
npx eslint "src/**/*.{ts,tsx}" --max-warnings 0
npx jest --forceExit --passWithNoTests
```

Verify:
- [ ] Version in `package.json` is bumped
- [ ] Version in `app.json` matches
- [ ] Build number incremented
- [ ] CHANGELOG.md updated with new entries

### 2. Version Bumping

Follow **Semantic Versioning**: `MAJOR.MINOR.PATCH`

| Change Type | Version Bump | Example |
|-------------|-------------|---------|
| Breaking change | MAJOR | 1.0.0 → 2.0.0 |
| New feature | MINOR | 1.0.0 → 1.1.0 |
| Bug fix / patch | PATCH | 1.0.0 → 1.0.1 |
| OTA hotfix | Build only | buildNumber +1 |

### 3. Tagging a Release

```bash
# Create and push version tag
git tag -a v1.0.0 -m "Release 1.0.0: Production launch"
git push origin v1.0.0
```

Pushing a `v*.*.*` tag triggers the GitHub Actions Release workflow automatically.

### 4. Channels

| Channel | Audience | Auto-Deploy |
|---------|----------|-------------|
| `development` | Developers only | On every commit to `develop` |
| `preview` | Internal QA / stakeholders | On PR merge |
| `staging` | Beta testers | On `release/*` branch |
| `production` | All users | On `v*.*.*` tag push |

### 5. OTA Update Policy

- Use OTA updates for JS-only changes (no native code changes)
- Require full store build if: new native dependencies, SDK upgrades, app.json changes affecting native layers
- OTA updates propagate within 24 hours to all active users
- Always test OTA in `staging` before pushing to `production`

### 6. Rollback Procedure

#### OTA Rollback
```bash
# Roll back to previous update
eas update:rollback --channel production
```

#### Full Build Rollback
- On Google Play: use "Staged rollout" → reduce to 0% → activate previous release
- On App Store: contact Apple review or use phased release controls

### 7. Release Notes Template

```markdown
## What's New in v1.x.x

### New Features
- [Feature name]: [brief description]

### Bug Fixes
- [Fix description]

### Performance
- [Improvement description]

### Notes
- Requires iOS 16+ / Android 8+
```

### 8. Communication

| Milestone | Notification |
|-----------|-------------|
| Build submitted | Email to QA team |
| Store approved | Email to all stakeholders |
| Live in stores | In-app announcement + social |
| OTA deployed | Engineering Slack #releases |
