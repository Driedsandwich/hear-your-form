#!/usr/bin/env node
import { readFile, stat } from 'node:fs/promises';
import { JSDOM } from 'jsdom';
import { analyze } from './core/announce.js';
import { parseSafeFragment } from './core/sanitize.js';
const args = process.argv.slice(2);
async function readJsonHtml() {
  const chunks = [];
  let size = 0;
  for await (const chunk of process.stdin) {
    size += chunk.length;
    if (size > 1_000_000) throw new Error('JSON input exceeds 1,000,000 bytes.');
    chunks.push(chunk);
  }
  const input = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  if (typeof input?.html !== 'string') throw new Error('Expected a JSON object with an "html" string.');
  return input.html;
}

try {
  if (args.length !== 3 || args[0] !== 'announce' || args[2] !== '--json') {
    throw new Error('Usage: node cli.mjs announce <file.html|-> --json (use - for JSON on stdin)');
  }
  const path = args[1];
  if (path !== '-' && (await stat(path)).size > 400_000) throw new Error('File exceeds 400,000 bytes.');
  const html = path === '-' ? await readJsonHtml() : await readFile(path, 'utf8');
  const dom = new JSDOM(''); // No script execution and no resource loader.
  try {
    const { root, warnings } = parseSafeFragment(html, dom.window.document);
    process.stdout.write(JSON.stringify({ ...analyze(root, { fromMarkup: true }), warnings }, null, 2) + '\n');
  } finally {
    dom.window.close();
  }
} catch (error) {
  process.stderr.write(JSON.stringify({ error: error.message }) + '\n');
  process.exitCode = 1;
}
