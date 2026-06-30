#!/usr/bin/env bash
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
mkdir -p .runlogs
PYTHON=python3
if [ -f ".venv/bin/python" ]; then
  PYTHON=".venv/bin/python"
fi
$PYTHON -m uvicorn backend.app.main:app --host 0.0.0.0 --port 8000 > .runlogs/backend.log 2>&1 &
BACK_PID=$!
(cd frontend && npm run dev -- --host 0.0.0.0 > ../.runlogs/frontend.log 2>&1 &) 
echo $BACK_PID > .runlogs/backend.pid
sleep 8
printf "Frontend: http://localhost:5173\nBackend: http://localhost:8000\nSwagger: http://localhost:8000/docs\n"
wait $BACK_PID
