/**
 * 跨平台小工具：Windows / Linux / macOS 共用一套探测与路径口径。
 * 业务代码不要再各自写死 `.exe`、`python`、`ffmpeg.exe`。
 */
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync } from 'node:fs';
import { isAbsolute } from 'node:path';

export const IS_WIN = process.platform === 'win32';

/** 宿主绝对路径：POSIX `/…`、Windows `C:\…` / `C:/…`、UNC。日志和测试夹具会带着 Windows 路径跨平台出现。 */
export function isHostAbsolute(p: string): boolean {
  const s = String(p ?? '');
  if (!s) return false;
  if (isAbsolute(s)) return true;
  return /^[A-Za-z]:[\\/]/.test(s) || s.startsWith('\\\\');
}

/** PATH 上有没有这个命令（Windows 用 where，其它用 which） */
export function commandOnPath(name: string): boolean {
  const probe = spawnSync(IS_WIN ? 'where' : 'which', [name], { timeout: 5000 });
  return probe.status === 0;
}

/**
 * 宿主机 Python：PARALLEL_PYTHON 优先；否则 Windows 认 `python`，其它平台认 `python3` 再退回 `python`。
 * Ubuntu 默认只有 python3，写死 `python` 会让沙箱子进程回落整段失败。
 */
export function hostPythonBin(): string {
  const env = (process.env.PARALLEL_PYTHON ?? '').trim();
  if (env) return env;
  if (IS_WIN) return 'python';
  if (commandOnPath('python3')) return 'python3';
  if (commandOnPath('python')) return 'python';
  return 'python3';
}

/** 内核代下载的 ffmpeg 文件名：Windows 带 .exe，其它平台没有后缀 */
export function ffmpegBinName(): string {
  return IS_WIN ? 'ffmpeg.exe' : 'ffmpeg';
}

/** npmmirror 上 ffmpeg-static 的平台档名，例如 linux-x64 / win32-x64 / darwin-arm64 */
export function ffmpegStaticSlug(): string {
  const plat = process.platform === 'win32' ? 'win32' : process.platform === 'darwin' ? 'darwin' : 'linux';
  const arch = process.arch === 'arm64' ? 'arm64' : process.arch === 'ia32' ? 'ia32' : 'x64';
  return `${plat}-${arch}`;
}

/** 给刚落盘的本地可执行文件加上执行位（zip/下载默认没有 +x） */
export function ensureExecutable(path: string): void {
  if (IS_WIN || !path || !existsSync(path)) return;
  try { chmodSync(path, 0o755); } catch { /* 没有权限就留给用户自己 chmod */ }
}
