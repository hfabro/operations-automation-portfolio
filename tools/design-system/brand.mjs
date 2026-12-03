import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const begin = '/* BEGIN portfolio brand */';
const end = '/* END portfolio brand */';
const pattern = /\/\* BEGIN portfolio brand \*\/[\s\S]*?\/\* END portfolio brand \*\//;
const read = (root, path) => readFileSync(resolve(root, path), 'utf8').replace(/\r\n/g, '\n');

function brand(root) {
  const tokens = read(root, 'styles.css').match(pattern)?.[0];
  if (!tokens) throw new Error('Missing portfolio brand source in styles.css');
  return tokens;
}

export function themeMeta(root) {
  const [light, dark] = [...brand(root).matchAll(/--brand-canvas: (#[0-9a-f]{6});/g)].map(match => match[1]);
  if (!light || !dark) throw new Error('Missing brand canvas colors');
  return `<meta name="theme-color" content="${dark}" media="(prefers-color-scheme: dark)"><meta name="theme-color" content="${light}">`;
}

export function demoTheme(root) {
  // An early inline boot reuses the existing preference without adding a request.
  const script = read(root, 'scripts/theme.js').trim();
  const digest = createHash('sha256').update(script).digest('base64');
  return {
    policy: ` 'sha256-${digest}'`,
    markup: themeMeta(root) + `<script data-theme-scope="brand">${script}</script>`
  };
}

export function projectWorkspaceBrand(root, check) {
  const path = 'assets/demo-workspace.css';
  const current = read(root, path);
  const tokens = brand(root);
  const replacement = `/* Generated brand block from styles.css. Edit tokens there. */\n${tokens}`;
  const next = current.includes(begin) && current.includes(end)
    ? current.replace(pattern, tokens)
    : replacement + '\n\n' + current;
  if (check && current !== next) throw new Error('Out-of-date design tokens in ' + path);
  if (!check && current !== next) writeFileSync(resolve(root, path), next);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  projectWorkspaceBrand(fileURLToPath(new URL('../../', import.meta.url)), process.argv.includes('--check'));
}
