#!/bin/bash
# Builds the Safari app: bundles the web extension, then wraps it with Xcode.
#
# Usage: scripts/build-app.sh [Debug|Release]
#
# By default the app is signed "to run locally" (ad hoc), which needs no Apple
# account. Set DEVELOPMENT_TEAM to your team ID to sign with your own certificate.
set -euo pipefail
cd "$(dirname "$0")/.."

configuration="${1:-Debug}"
case "$configuration" in
  Debug) node scripts/build.mjs ;;
  Release) node scripts/build.mjs --production ;;
  *) echo "Unknown configuration: $configuration" >&2; exit 64 ;;
esac

version="$(node -p 'JSON.parse(fs.readFileSync("package.json")).version')"
settings=("MARKETING_VERSION=$version")
if [[ -n "${DEVELOPMENT_TEAM:-}" ]]; then
  settings+=("DEVELOPMENT_TEAM=$DEVELOPMENT_TEAM" "CODE_SIGN_IDENTITY=Apple Development")
fi

xcodebuild \
  -project "safari/Perk Chess.xcodeproj" \
  -scheme "Perk Chess" \
  -configuration "$configuration" \
  -destination "generic/platform=macOS" \
  -derivedDataPath build/xcode \
  -quiet \
  "${settings[@]}" \
  build

echo "Built: build/xcode/Build/Products/$configuration/Perk Chess.app"
