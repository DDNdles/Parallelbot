#!/usr/bin/env bash
# ============================================================
#  parallel 源码安装（Linux / macOS）
#  在仓库根目录执行：  bash scripts/install.sh
#  装完后：            ./parallel.sh
# ============================================================
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

need_node() {
  if ! command -v node >/dev/null 2>&1; then
    echo "[parallel] 未找到 Node.js。请先安装 Node 24 或更新版本：https://nodejs.org"
    exit 1
  fi
  local major
  major="$(node -p "process.versions.node.split('.')[0]")"
  if [ "$major" -lt 24 ]; then
    echo "[parallel] 需要 Node.js ≥ 24（当前 $(node -v)）。"
    exit 1
  fi
}

need_node

if command -v apt-get >/dev/null 2>&1; then
  missing=()
  command -v python3 >/dev/null 2>&1 || missing+=(python3)
  command -v bash >/dev/null 2>&1 || missing+=(bash)
  command -v unzip >/dev/null 2>&1 || missing+=(unzip)
  command -v ffmpeg >/dev/null 2>&1 || missing+=(ffmpeg)
  if [ "${#missing[@]}" -gt 0 ]; then
    echo "[parallel] 缺少系统包：${missing[*]}"
    if [ "$(id -u)" -eq 0 ]; then
      apt-get update && apt-get install -y "${missing[@]}"
    elif command -v sudo >/dev/null 2>&1 && sudo -n true 2>/dev/null; then
      sudo apt-get update && sudo apt-get install -y "${missing[@]}"
    else
      echo "[parallel] 请先执行：sudo apt-get update && sudo apt-get install -y ${missing[*]}"
    fi
  fi
fi

echo "[parallel] npm ci --ignore-scripts"
npm ci --ignore-scripts
echo "[parallel] 构建桌面端"
npm run build
chmod +x "$ROOT/parallel.sh" "$ROOT/bin/parallel.js" 2>/dev/null || true

echo
echo "[parallel] 安装完成。"
echo "  启动    : ./parallel.sh"
echo "  数据    : 当前目录下的 ./data"
echo "  控制台  : 启动后打开 http://127.0.0.1:3080 （日志里有带 token 的完整地址）"
echo "  协议端  : Linux 首次运行默认 LLBot 无头直连；也可自备 OneBot 11，把反向 WS 指到 ws://127.0.0.1:3001/onebot"
echo "  QQ 登录 : LLBot 直连需要 Auth Token（https://auth.luckylillia.com），并准备一个 QQ 账号扫码"
echo "  工作沙箱: 可选 Docker（sudo apt-get install -y docker.io）；聊天可回落本机 python3"
