#!/usr/bin/env node
import { readFile, stat } from 'node:fs/promises';
import { JSDOM } from 'jsdom';
import { analyze } from './core/announce.mjs';
import { parseSafeFragment } from './core/sanitize.mjs';
const args = process.argv.slice(2);
try {
  if (args.length !== 3 || args[0] !== 'announce' || args[2] !== '--json') throw new Error('Usage: node cli.mjs announce <file.html> --json');
  if ((await stat(args[1])).size > 400_000) throw new Error('File exceeds 400,000 bytes.');
  const html = await readFile(args[1], 'utf8');
  const dom = new JSDOM(''); // No script execution and no resource loader.
  const { root, warnings } = parseSafeFragment(html, dom.window.document);
  process.stdout.write(JSON.stringify({ ...analyze(root), warnings }, null, 2) + '\n');
  dom.window.close();
} catch (error) {
  process.stderr.write(JSON.stringify({ error: error.message }) + '\n');
  process.exitCode = 1;
}
