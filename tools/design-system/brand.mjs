import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, existsSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const begin = '/* BEGIN portfolio brand */';
const end = '/* END portfolio brand */';
const pattern = /\/\* BEGIN portfolio brand \*\/[\s\S]*?\/\* END portfolio brand \*\//;
const read = (root, path) => readFileSync(resolve(root, path), 'utf8').replace(/\r\n/g, '\n');

export function brand(root) {
  const tokens = read(root, 'styles.css').match(pattern)?.[0];
  if (!tokens) throw new Error('Missing portfolio brand source in styles.css');
  return tokens;
}

export function themeMeta(root) {
  const [light, dark] = [...brand(root).matchAll(/--brand-canvas: (#[0-9a-f]{6});/g)].map(match => match[1]);
  if (!light || !dark) throw new Error('Missing brand canvas colors');
  return `<meta name="theme-color" content="${light}" data-dark="${dark}">`;
}

// Shared CSS cache version. Canonical generators and authored pages consume the same owner.
export function brandStyleRefs(markup) {
  return markup.replace(/(href="(?:\.\.\/)*(?:assets\/)?(?:styles|demo-workspace|bright-home)\.css)(?:\?v=[^"]+)?"/g, '$1?v=20261213.ac1"');
}

export function demoTheme(root, shellOnly = true) {
  // An early inline boot reuses the existing preference without adding a request.
  const script = read(root, 'scripts/theme.js').trim();
  const digest = createHash('sha256').update(script).digest('base64');
  return {
    policy: ` 'sha256-${digest}'`,
    markup: themeMeta(root) + `<script${shellOnly ? ' data-theme-scope="brand"' : ''}>${script}</script>`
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

const headStart = '<!-- portfolio theme start -->';
const headEnd = '<!-- portfolio theme end -->';
const generatedHead = /<!-- portfolio theme start -->[\s\S]*?<!-- portfolio theme end -->\n?/;
const themeTag = /<meta name="theme-color"[^>]*>/g;

function projectPage(root, path, check) {
  const original = read(root, path);
  let next = original;
  // The generated theme marker identifies authored demo wrappers even when they have data-system.
  // System-generator wrappers have data-system but no authored marker.
  if (original.includes('class="demo-workspace-page"') && original.includes(' data-system=') && !generatedHead.test(original)) return;
  if (original.includes('class="demo-workspace-page"') && original.includes(' data-system=') && generatedHead.test(original)) {
    const shell = demoTheme(root, !original.includes('data-demo-theme="adaptive"'));
    const previousScript = original.match(generatedHead)?.[0].match(/<script[^>]*>([\s\S]*?)<\/script>/)?.[1];
    if (!previousScript) throw Error('Missing authored theme boot in ' + path);
    const previousPolicy = " 'sha256-" + createHash('sha256').update(previousScript).digest('base64') + "'";
    if (original.split(previousPolicy).length !== 2) throw Error('Unexpected authored theme CSP in ' + path);
    next = original.replace(previousPolicy, shell.policy).replace(generatedHead, match => headStart + shell.markup + headEnd + (match.endsWith('\n') ? '\n' : ''));
  } else if (original.includes('class="demo-workspace-page"') && !original.includes(' data-system=')) {
    const shell = demoTheme(root, !original.includes('data-demo-theme="adaptive"'));
    const previousScript = original.match(generatedHead)?.[0].match(/<script[^>]*>([\s\S]*?)<\/script>/)?.[1];
    if (previousScript) {
      const hash = createHash('sha256').update(previousScript).digest('base64');
      next = next.replace(" 'sha256-" + hash + "'", '');
    }
    next = next.replace(generatedHead, '').replace(/^[ \t]*<meta name="theme-color"[^>]*>[ \t]*\n/gm, '').replace(themeTag, '').replace(/^[ \t]+$/gm, '');
    next = next.replace(/script-src 'self'(?=[ ;])/, "script-src 'self'" + shell.policy);
    next = next.replace(/<body class="demo-workspace-page"(?: data-brand-shell)?/, '<body class="demo-workspace-page" data-brand-shell');
    next = next.replace('</head>', headStart + shell.markup + headEnd + '\n</head>');
  } else if (original.includes('/scripts/theme.js') || original.includes('"scripts/theme.js')) {
    // Keep browser chrome metadata before the existing early preference script.
    if ((original.match(themeTag) || []).length === 1 && /<meta name="theme-color"[^>]*>\s*<script src="[^"]*scripts\/theme\.js/.test(original)) {
      next = original.replace(themeTag, themeMeta(root));
    } else {
      next = original.replace(themeTag, '').replace(/<script src="[^"]*scripts\/theme\.js/, themeMeta(root) + '    next = original.replace(themeTag, '').replace(/<script src="[^"]*scripts\/theme\.js/, themeMeta(root) + '$&');');
    }
  }
  next = brandStyleRefs(next);
  if (check && original !== next) throw new Error('Out-of-date theme markup or brand stylesheet version in ' + path);
  if (!check && original !== next) writeFileSync(resolve(root, path), next);
}

function projectAuthoredPages(root, check) {
  for (const page of ['index.html', '404.html', 'about/index.html', 'approach/index.html',
    'resume/index.html', 'smart-factory/index.html', 'work/index.html', 'demos/index.html',
    'work/workplace-planning/studio.html', 'enterprise/executive/index.html',
    'enterprise/ladder/index.html', 'enterprise/replenishment/index.html']) {
    projectPage(root, page, check);
  }
  for (const section of ['work', 'demos']) {
    for (const entry of readdirSync(resolve(root, section), { withFileTypes: true })) {
      const page = section + '/' + entry.name + '/index.html';
      if (entry.isDirectory() && existsSync(resolve(root, page))) projectPage(root, page, check);
    }
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL('../../', import.meta.url));
  const check = process.argv.includes('--check');
  projectWorkspaceBrand(root, check);
  projectAuthoredPages(root, check);
}
