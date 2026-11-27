#!/usr/bin/env bash
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
mkdir -p "$HOME/.claude/skills" "$HOME/.agents/skills"

cp -r "$SCRIPT_DIR/skills/"* "$HOME/.claude/skills/"
cp -r "$SCRIPT_DIR/skills/"* "$HOME/.agents/skills/"
chmod +x "$SCRIPT_DIR/scripts/"*.py "$SCRIPT_DIR/scripts/"*.mjs 2>/dev/null || true

echo "✅ Skills instaladas (daily-explainer-topics + video-anuncio-marca)!"
