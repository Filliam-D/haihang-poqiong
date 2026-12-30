import { copyFile, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const project = dirname(fileURLToPath(import.meta.url));
const original = resolve(project, '../../02_本地运行/GT-海航破穹/_internal/frontend/dist');
// Published directory. GitHub Pages serves docs/ of the default branch, so the
// build writes here; Cloudflare Pages uploads the same folder.
const docs = join(project, 'docs');
const source = join(project, 'demo-src');
// Workbench routes. Each one gets docs/<route>/index.html so static hosts
// without rewrite rules (GitHub Pages) answer deep links and refreshes with 200.
// Keep in sync with the <Route path> list of the installed workbench.
const routes = [
  'overview', 'svi-workbench', 'risk-performance', 'adaptive-warning', 'supplementary-cases',
  'tail-risk', 'historical-duty', 'surface-monitor', 'surface-research', 'portfolio-stress',
  'risk-review', 'operational-records',
];
const assets = new Set(await readdir(join(original, 'assets')));
const html = await readFile(join(original, 'index.html'), 'utf8');
const script = /<script type="module" crossorigin src="(\/assets\/[^"]+)"\s*><\/script>/;
if (!script.test(html)) throw new Error('The installed workbench entry script changed. Inspect the original index.html before rebuilding.');

// Copy only dependencies reachable from the active installed workbench entry.
const active = new Set([...html.matchAll(/\/assets\/([^"]+)"/g)].map(match => match[1]));
for (const name of active) {
  if (!assets.has(name)) throw new Error('Missing workbench asset: ' + name);
  const content = await readFile(join(original, 'assets', name), 'utf8');
  for (const match of content.matchAll(/([a-zA-Z0-9_][-a-zA-Z0-9_]+\.(?:js|css))/g)) {
    if (assets.has(match[1])) active.add(match[1]);
  }
}

// Two asserted, single-site patches to the installed entry bundle. Both leave
// behaviour at "/" unchanged and are the only edits to the installed frontend.
function patchEntry(bundle) {
  // 1. The installed workbench mounts React Router at "/". Hosts that serve this
  //    project from a subpath (GitHub Pages at /<repo>/) need a basename, so the
  //    one <BrowserRouter> call reads it from a global that demo-shell.js sets
  //    from the shell's <base href> before the bundle loads.
  const router = /function (\w+)\(\{basename:\w+,children:\w+,useTransitions:\w+,window:\w+\}\)\{let \w+=\w+\.useRef\(\);/;
  const name = router.exec(bundle)?.[1];
  if (!name) throw new Error('BrowserRouter definition changed; inspect the installed bundle before rebuilding.');
  const call = new RegExp('\\(0,(\\w+)\\.jsx\\)\\(' + name + ',\\{children:', 'g');
  if ([...bundle.matchAll(call)].length !== 1) throw new Error('Expected exactly one <BrowserRouter> call.');
  bundle = bundle.replace(call, '(0,$1.jsx)(' + name + ',{basename:globalThis.__hpqRouterBase||"/",children:');

  // 2. Vite's preload helper prefixes every lazy chunk with "/" and resolves it
  //    against import.meta.url, which escapes a subpath mount. Chunks sit next
  //    to the entry, so reference them as "./<chunk>" instead.
  const preloadBase = 'Sr=function(e){return`/`+e}';
  if (bundle.split(preloadBase).length !== 2) throw new Error('Vite preload helper changed; inspect the installed bundle before rebuilding.');
  return bundle.replace(preloadBase, 'Sr=function(e){return`./`+e.slice(7)}');
}

await Promise.all(['assets', 'demo'].map(directory => mkdir(join(docs, directory), { recursive: true })));
const entryName = script.exec(html)[1].slice('/assets/'.length);
for (const name of active) {
  const from = join(original, 'assets', name);
  const to = join(docs, 'assets', name);
  if (name === entryName) await writeFile(to, patchEntry(await readFile(from, 'utf8')));
  else await copyFile(from, to);
}

// Every asset reference is relative and resolved through <base href>, so the
// same shell works from the mount root and from /<repo>/<route>/index.html.
function shell(base) {
  return html
    .replace('<head>', '<head>\n    <base href="' + base + '">')
    .replace(script, (_, src) => '<script type="module" src="demo/demo-shell.js" id="demo-workbench-entry" data-workbench-entry="' + src.replace(/^\//, '') + '"></script>')
    .replace(/(href|src)="\/(assets\/[^"]+)"/g, '$1="$2"')
    .replace('</head>', '  <link rel="stylesheet" href="demo/demo-shell.css">\n  </head>');
}

// GitHub Pages answers unknown paths with 404.html. The workbench's own "*"
// route leaves an empty shell, so send visitors to the landing page instead.
// <base href="./"> keeps the target right for both mount points.
const notFound = `<!doctype html>
<html lang="zh-CN">
  <head>
    <base href="./">
    <meta charset="UTF-8" />
    <meta name="robots" content="noindex" />
    <title>海航破穹 · 页面不存在</title>
    <script>location.replace(document.baseURI);</script>
  </head>
  <body>
    <p>页面不存在，正在返回 <a href="./">海航破穹展示页</a>。</p>
  </body>
</html>
`;

const fixture = await readFile(join(source, 'demo-api.ts'), 'utf8');
await Promise.all([
  writeFile(join(docs, 'workbench.html'), shell('./')),
  writeFile(join(docs, '404.html'), notFound),
  writeFile(join(docs, '.nojekyll'), ''),
  writeFile(join(docs, 'demo/demo-api.js'), stripTypeScriptTypes(fixture)),
  copyFile(join(source, 'demo-shell.js'), join(docs, 'demo/demo-shell.js')),
  copyFile(join(source, 'demo-shell.css'), join(docs, 'demo/demo-shell.css')),
  ...routes.map(async route => {
    await mkdir(join(docs, route), { recursive: true });
    await writeFile(join(docs, route, 'index.html'), shell('../'));
  }),
]);
console.log('Copied ' + active.size + ' installed frontend assets (router basename and preload base patched in ' + entryName + ') and built ' + (routes.length + 2) + ' demo shells.');
