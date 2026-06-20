#!/bin/bash
set -euo pipefail

OUTPUT_DIR="/output"
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PACKAGE_NAME="hoxbox-production-clean"
TIMESTAMP=$(date +%Y%m%d-%H%M%S)

echo "==================================================="
echo " HOXBOX Production Packaging Script"
echo " Source: $PROJECT_DIR"
echo " Output: $OUTPUT_DIR"
echo "==================================================="

# Create output directory
mkdir -p "$OUTPUT_DIR"

# Staging area
STAGING_DIR="/tmp/hoxbox-staging-$TIMESTAMP"
mkdir -p "$STAGING_DIR/$PACKAGE_NAME"

echo ""
echo "[1/5] Copying project files..."

# Copy all files excluding unnecessary ones
rsync -av \
  --exclude="node_modules" \
  --exclude=".expo" \
  --exclude=".git" \
  --exclude="dist" \
  --exclude="build" \
  --exclude="coverage" \
  --exclude=".cache" \
  --exclude="android" \
  --exclude="ios" \
  --exclude="*.log" \
  --exclude=".DS_Store" \
  --exclude="*.tar.gz" \
  --exclude="*.zip" \
  "$PROJECT_DIR/" \
  "$STAGING_DIR/$PACKAGE_NAME/" \
  --quiet

echo "[2/5] Creating package manifest..."
cat > "$STAGING_DIR/$PACKAGE_NAME/PACKAGE_INFO.txt" << EOF
HOXBOX Production Package
=========================
Package:   $PACKAGE_NAME
Version:   1.0.0
Built:     $(date -u '+%Y-%m-%dT%H:%M:%SZ')
Platform:  Expo SDK 54 / React Native 0.81
Language:  TypeScript 5.9 (strict)
Framework: Expo Router v6

Contents:
- Full TypeScript source code
- Complete test suite (Jest)
- CI/CD GitHub Actions workflows
- ESLint + Prettier configurations
- Complete documentation (9 files)
- Design token system
- Reusable component library
- Security utilities
- Performance optimizations

Quick Start:
  npm install
  npm run dev

Documentation:
  docs/DEPLOYMENT_GUIDE.md  - Build and deploy instructions
  docs/RELEASE_GUIDE.md     - Release process
  docs/FINAL_AUDIT.md       - Production readiness audit
EOF

echo "[3/5] Calculating checksums..."
cd "$STAGING_DIR"
find "$PACKAGE_NAME" -type f | sort | xargs md5sum > "$STAGING_DIR/CHECKSUMS.md5" 2>/dev/null || \
find "$PACKAGE_NAME" -type f | sort | while read f; do echo "$(md5 -q "$f" 2>/dev/null || echo "N/A")  $f"; done > "$STAGING_DIR/CHECKSUMS.md5"
cp "$STAGING_DIR/CHECKSUMS.md5" "$STAGING_DIR/$PACKAGE_NAME/CHECKSUMS.md5"

echo "[4/5] Creating archives..."

# Create ZIP
zip -r "$OUTPUT_DIR/$PACKAGE_NAME.zip" "$PACKAGE_NAME" -q
echo "  ✓ ZIP created: $OUTPUT_DIR/$PACKAGE_NAME.zip"

# Create TAR.GZ
tar -czf "$OUTPUT_DIR/$PACKAGE_NAME.tar.gz" "$PACKAGE_NAME"
echo "  ✓ TAR.GZ created: $OUTPUT_DIR/$PACKAGE_NAME.tar.gz"

echo "[5/5] Verifying archives..."
ZIP_SIZE=$(du -sh "$OUTPUT_DIR/$PACKAGE_NAME.zip" | cut -f1)
TAR_SIZE=$(du -sh "$OUTPUT_DIR/$PACKAGE_NAME.tar.gz" | cut -f1)

# Verify ZIP
ZIP_COUNT=$(unzip -l "$OUTPUT_DIR/$PACKAGE_NAME.zip" | tail -1 | awk '{print $2}')
echo "  ZIP: $ZIP_SIZE | $ZIP_COUNT files"

# Verify TAR.GZ
TAR_COUNT=$(tar -tzf "$OUTPUT_DIR/$PACKAGE_NAME.tar.gz" | wc -l | tr -d ' ')
echo "  TAR.GZ: $TAR_SIZE | $TAR_COUNT entries"

# Cleanup staging
rm -rf "$STAGING_DIR"

echo ""
echo "==================================================="
echo " ✅ Packaging Complete!"
echo "==================================================="
echo " Output files:"
echo "   📦 $OUTPUT_DIR/$PACKAGE_NAME.zip       ($ZIP_SIZE)"
echo "   📦 $OUTPUT_DIR/$PACKAGE_NAME.tar.gz    ($TAR_SIZE)"
echo "==================================================="
