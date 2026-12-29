#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")"
if ! command -v node >/dev/null 2>&1; then echo "Node.js 20+ belum terpasang."; exit 1; fi
NODE_MAJOR="$(node -p 'Number(process.versions.node.split(".")[0])')"
if [ "$NODE_MAJOR" -lt 20 ]; then echo "Butuh Node.js 20 atau lebih baru."; exit 1; fi
npm install --omit=dev
if [ ! -f .env ]; then cp .env.example .env; echo "Isi BOT_TOKEN di .env lalu jalankan ./install.sh lagi."; exit 0; fi
if ! grep -q '^BOT_TOKEN=.' .env; then echo "Isi BOT_TOKEN di .env terlebih dahulu."; exit 1; fi
if ! command -v pm2 >/dev/null 2>&1; then npm install -g pm2; fi
pm2 delete substack-vintage >/dev/null 2>&1 || true
pm2 start src/bot.js --name substack-vintage
pm2 save
echo "Bot aktif. Pantau: pm2 logs substack-vintage"
