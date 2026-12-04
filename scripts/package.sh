#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."
mkdir -p dist

archive=dist/finance-canvas-chatgpt.zip
build_dir=$(mktemp -d "dist/.package.XXXXXXXX")
trap 'rm -rf "$build_dir"' EXIT

# Build a fresh archive so removed files can't survive a rebuild.
zip -q -r "$build_dir/finance-canvas-chatgpt.zip" .codex-plugin/plugin.json .claude-plugin/plugin.json skills/finance-canvas \
  -x '*/.DS_Store' '*/._*'
mv -f "$build_dir/finance-canvas-chatgpt.zip" "$archive"
unzip -l "$archive"
