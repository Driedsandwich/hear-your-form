import { readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
const packages = {};
for (const name of ['axe-core', 'dom-accessibility-api', 'jsdom', 'playwright']) packages[name] = JSON.parse(await readFile(`node_modules/${name}/package.json`, 'utf8')).version;
const report = { command: 'node tests/environment.mjs', node: process.version, platform: process.platform, arch: process.arch, kernel: os.release(), packages };
await writeFile('results/environment.json', JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
