#!/bin/bash
# Starts the API for local development.
set -e
cd "$(dirname "$0")"
[ -f .env ] || { echo "Copy .env.example to .env and fill it in first."; exit 1; }
[ -d node_modules ] || npm ci
npm run dev
