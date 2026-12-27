#!/bin/bash
# Runs tests/webkit against build/extension. Extra arguments go to the test program.
set -euo pipefail
cd "$(dirname "$0")/.."

[[ -f build/extension/manifest.json ]] || { echo "Run 'npm run build' first." >&2; exit 1; }

mkdir -p build/tests
xcrun swiftc -parse-as-library -target "$(uname -m)-apple-macos15.4" \
  tests/webkit/ExtensionTests.swift -o build/tests/webkit
build/tests/webkit build/extension tests/webkit/lichess-page.html "$@"
