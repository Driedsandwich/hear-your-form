/** Use an existing local Chromium; never download a browser from a test. */
import { access, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { homedir } from 'node:os';
import { chromium } from 'playwright';
export async function chromiumExecutable() {
  if (process.env.CHROMIUM_EXECUTABLE_PATH) return process.env.CHROMIUM_EXECUTABLE_PATH;
  const exists = async path => { try { await access(path); return true; } catch { return false; } };
  if (await exists(chromium.executablePath())) return chromium.executablePath();
  const roots = [process.env.PLAYWRIGHT_BROWSERS_PATH, '.cache/ms-playwright', join(homedir(), '.cache/ms-playwright')].filter(Boolean);
  for (const root of roots) {
    let entries;
    try { entries = await readdir(root); } catch { continue; }
    for (const entry of entries.filter(name => /^chromium-\d+$/.test(name)).sort().reverse()) {
      for (const folder of ['chrome-linux64', 'chrome-linux']) {
        const path = join(root, entry, folder, 'chrome');
        if (await exists(path)) return path;
      }
    }
  }
  throw new Error('No local Chromium found. Set CHROMIUM_EXECUTABLE_PATH to an installed Chromium executable.');
}
