/**
 * 解 zip：Windows 用系统自带 bsdtar（PATH 里的 GNU tar 不行）；
 * Linux/macOS 的 GNU tar 不能解 zip，改走 unzip，没有 unzip 再退回 python3 zipfile。
 * 必须异步，别用 execFileSync 把事件循环卡住。
 */
import { execFile } from 'node:child_process';
import { join } from 'node:path';
import { IS_WIN } from './platform.ts';

function run(bin: string, args: string[], timeoutMs: number): Promise<void> {
  return new Promise((resolve, reject) => {
    execFile(bin, args, { timeout: timeoutMs }, (e) => (e ? reject(e) : resolve()));
  });
}

export async function extractZip(zip: string, dir: string, timeoutMs = 300_000): Promise<void> {
  if (IS_WIN) {
    const tar = join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'tar.exe');
    await run(tar, ['-xf', zip, '-C', dir], timeoutMs);
    return;
  }
  try {
    await run('unzip', ['-o', '-q', zip, '-d', dir], timeoutMs);
    return;
  } catch { /* 没装 unzip：换 python3 */ }
  const py = process.env.PARALLEL_PYTHON || 'python3';
  await run(py, ['-c', 'import sys,zipfile; zipfile.ZipFile(sys.argv[1]).extractall(sys.argv[2])', zip, dir], timeoutMs);
}
