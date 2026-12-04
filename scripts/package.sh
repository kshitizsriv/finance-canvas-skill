#!/usr/bin/env bash
# Builds the release zips in dist/:
#   finance-canvas-chatgpt.zip  - ChatGPT / Codex plugin upload (manifests + skills/finance-canvas)
#   finance-canvas-claude.zip   - Claude.ai skill upload (finance-canvas/ folder at the zip root)
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."
mkdir -p dist
build_dir=$(mktemp -d "dist/.package.XXXXXXXX")
trap 'rm -rf "$build_dir"' EXIT
exclude=(-x '*/.DS_Store' '*/._*' '*/__pycache__/*')

# Fresh archives each time, so removed files can't survive a rebuild.
zip -q -r "$build_dir/finance-canvas-chatgpt.zip" .codex-plugin/plugin.json .claude-plugin/plugin.json skills/finance-canvas "${exclude[@]}"
(cd skills && zip -q -r "../$build_dir/finance-canvas-claude.zip" finance-canvas "${exclude[@]}")

mv -f "$build_dir/finance-canvas-chatgpt.zip" "$build_dir/finance-canvas-claude.zip" dist/
for archive in dist/finance-canvas-chatgpt.zip dist/finance-canvas-claude.zip; do
  unzip -t -q "$archive" >/dev/null
  echo "$archive: $(unzip -Z1 "$archive" | grep -vc '/$') files"
done
