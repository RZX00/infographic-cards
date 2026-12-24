#!/usr/bin/env bash
set -euo pipefail
REPO="RZX00/infographic-cards"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
git clone --depth 1 "https://github.com/${REPO}.git" "$TMP/repo"
for target in "$HOME/.claude/skills" "$HOME/.agents/skills" "$HOME/.codex/skills"; do
  if [ -d "$target" ] || [ "$target" = "$HOME/.claude/skills" ]; then
    mkdir -p "$target"
    rm -rf "$target/infographic-cards"
    cp -R "$TMP/repo/skills/infographic-cards" "$target/infographic-cards"
    echo "Installed to $target/infographic-cards"
  fi
done
