import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

interface LegacyRedirect {
  from: string;
  to: string;
  title: string;
}

const projectRoot = process.cwd();
const outputRoot = path.join(projectRoot, 'out');
const redirectsPath = path.join(projectRoot, 'content', 'legacy-redirects.json');

if (!existsSync(outputRoot)) {
  throw new Error(`Build output does not exist: ${outputRoot}`);
}

const redirects = JSON.parse(readFileSync(redirectsPath, 'utf8')) as LegacyRedirect[];

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

for (const redirect of redirects) {
  if (!redirect.from.startsWith('/') || !redirect.to.startsWith('/')) {
    throw new Error(`Redirect paths must be absolute: ${JSON.stringify(redirect)}`);
  }

  const relativeSource = redirect.from.replace(/^\/+|\/+$/g, '');
  if (!relativeSource || relativeSource.includes('..')) {
    throw new Error(`Unsafe redirect source: ${redirect.from}`);
  }

  const targetDirectory = path.join(outputRoot, ...relativeSource.split('/'));
  mkdirSync(targetDirectory, { recursive: true });

  const canonicalUrl = new URL(redirect.to, 'https://larrystd.github.io').toString();
  const title = escapeHtml(redirect.title);
  const target = escapeHtml(redirect.to);
  const targetJson = JSON.stringify(redirect.to);
  const html = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title} · 页面已迁移</title>
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}">
  <meta http-equiv="refresh" content="0; url=${target}">
</head>
<body>
  <p>页面已迁移，正在前往 <a href="${target}">${title}</a>。</p>
  <script>location.replace(${targetJson} + location.search + location.hash);</script>
</body>
</html>
`;

  writeFileSync(path.join(targetDirectory, 'index.html'), html, 'utf8');
}

writeFileSync(path.join(outputRoot, '.nojekyll'), '', 'utf8');
console.log(`Generated ${redirects.length} legacy redirect pages.`);
