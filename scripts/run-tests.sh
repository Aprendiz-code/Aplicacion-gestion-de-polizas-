#!/usr/bin/env bash
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
PYTHON=python3
if [ -f ".venv/bin/python" ]; then
  PYTHON=".venv/bin/python"
fi
$PYTHON -m pytest -q
