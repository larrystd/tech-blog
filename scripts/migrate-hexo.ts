import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';

interface LegacyRedirect {
  from: string;
  to: string;
  title: string;
}

const [hexoRoot, deployedRoot] = process.argv.slice(2);

if (!hexoRoot || !deployedRoot) {
  console.error('Usage: bun scripts/migrate-hexo.ts <hexo-root> <deployed-site-root>');
  process.exit(1);
}

const sourcePosts = path.join(hexoRoot, 'source', '_posts');
const sourceDrafts = path.join(hexoRoot, 'source', '_drafts');
const outputPosts = path.join(process.cwd(), 'content', 'posts');
const outputImages = path.join(process.cwd(), 'public', 'images');

for (const requiredPath of [sourcePosts, sourceDrafts, deployedRoot]) {
  if (!existsSync(requiredPath)) {
    throw new Error(`Required path does not exist: ${requiredPath}`);
  }
}

mkdirSync(outputPosts, { recursive: true });
mkdirSync(outputImages, { recursive: true });

function walkFiles(root: string): string[] {
  const files: string[] = [];

  function visit(directory: string): void {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const fullPath = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        visit(fullPath);
      } else if (entry.isFile()) {
        files.push(fullPath);
      }
    }
  }

  visit(root);
  return files;
}

function decodeHtml(value: string): string {
  return value
    .replaceAll('&amp;', '&')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => String.fromCodePoint(Number.parseInt(hex, 16)))
    .replace(/&#([0-9]+);/g, (_, decimal: string) => String.fromCodePoint(Number.parseInt(decimal, 10)));
}

function collectPublishedUrls(): Map<string, string> {
  const urls = new Map<string, string>();

  for (const filePath of walkFiles(deployedRoot)) {
    const relativePath = path.relative(deployedRoot, filePath);
    if (!/^\d{4}[\\/].*[\\/]index\.html$/.test(relativePath)) {
      continue;
    }

    const html = readFileSync(filePath, 'utf8');
    const titleMatch = html.match(/<h1 class="post-title">([^<]+)<\/h1>/);
    if (!titleMatch) {
      continue;
    }

    const title = decodeHtml(titleMatch[1].trim());
    const relativeDirectory = path.dirname(relativePath).split(path.sep).join('/');
    urls.set(title, `/${relativeDirectory}/`);
  }

  return urls;
}

function normalizeDate(value: unknown): string | undefined {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  if (typeof value === 'string' && value.trim()) {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? value.trim() : parsed.toISOString().slice(0, 10);
  }
  return undefined;
}

function normalizeStringArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map(String).map(item => item.trim()).filter(Boolean);
  }
  if (typeof value === 'string' && value.trim()) {
    return [value.trim()];
  }
  return [];
}

function plainText(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/[*_`>#~-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractExcerpt(content: string): string | undefined {
  const summarySource = content.split('<!-- more -->', 1)[0];
  const summary = summarySource
    .split(/\n\s*\n/)
    .map(paragraph => plainText(paragraph))
    .find(Boolean);
  if (!summary) {
    return undefined;
  }
  return summary.length > 180 ? `${summary.slice(0, 177)}...` : summary;
}

function convertContent(content: string): string {
  return content
    .replace(/<!--\s*more\s*-->/gi, '')
    .replace(/\.\.\/images\//g, '/images/')
    .replace(/\n{3,}/g, '\n\n')
    .trimStart();
}

const publishedUrls = collectPublishedUrls();
const redirects: LegacyRedirect[] = [];
const categoryNames: Record<string, string> = {
  application: '应用',
  compute: '计算',
  hello: '随笔',
  language: '编程语言',
  linux: 'Linux',
  network: '网络',
  storage: '存储',
};
const featuredTitles = new Set([
  'brpc(1)—bthread和brpc',
  '存储——分布式存储底座',
  'linux系统(2)——内存和IO网络',
  '计算(2)——GPU计算和大模型',
]);

let postCount = 0;
let draftCount = 0;
let missingLegacyUrlCount = 0;

function migrateMarkdown(filePath: string, draft: boolean): void {
  const raw = readFileSync(filePath, 'utf8');
  const parsed = matter(raw);
  const slug = path.basename(filePath, path.extname(filePath));
  const title = typeof parsed.data.title === 'string' && parsed.data.title.trim()
    ? parsed.data.title.trim()
    : slug;
  const tags = normalizeStringArray(parsed.data.tags ?? parsed.data.tag);
  const date = normalizeDate(parsed.data.date);
  const convertedContent = convertContent(parsed.content);
  const excerpt = extractExcerpt(parsed.content);

  const originalCategory = typeof parsed.data.categories === 'string'
    ? parsed.data.categories
    : typeof parsed.data.category === 'string'
      ? parsed.data.category
      : 'Uncategorized';
  const frontmatter: Record<string, unknown> = {
    title,
    ...(date ? { date } : {}),
    ...(excerpt ? { excerpt } : {}),
    category: categoryNames[originalCategory] ?? originalCategory,
    tags,
    authors: ['Larry'],
    toc: parsed.data.toc !== false,
    draft,
    featured: !draft && featuredTitles.has(title),
    latex: Boolean(parsed.data.mathjax || parsed.data.mathjax2 || /\$\$|\\\(|\\\[|\\begin\{/.test(convertedContent)),
  };

  const outputPath = path.join(outputPosts, `${slug}.md`);
  writeFileSync(outputPath, matter.stringify(convertedContent, frontmatter), 'utf8');

  if (draft) {
    draftCount += 1;
    return;
  }

  postCount += 1;
  const oldUrl = publishedUrls.get(title);
  if (oldUrl) {
    redirects.push({ from: oldUrl, to: `/posts/${slug}/`, title });
  } else {
    missingLegacyUrlCount += 1;
    console.warn(`[legacy-url] No deployed URL found for: ${title}`);
  }
}

for (const filePath of walkFiles(sourcePosts).filter(file => file.endsWith('.md')).sort()) {
  migrateMarkdown(filePath, false);
}

for (const filePath of walkFiles(sourceDrafts).filter(file => file.endsWith('.md')).sort()) {
  migrateMarkdown(filePath, true);
}

redirects.sort((left, right) => left.from.localeCompare(right.from, 'zh-CN'));
writeFileSync(
  path.join(process.cwd(), 'content', 'legacy-redirects.json'),
  `${JSON.stringify(redirects, null, 2)}\n`,
  'utf8',
);

const sourceImages = path.join(hexoRoot, 'source', 'images');
if (existsSync(sourceImages)) {
  cpSync(sourceImages, outputImages, { recursive: true, force: true });
}

const legacyGif = path.join(sourcePosts, '00395B2A.gif');
if (existsSync(legacyGif)) {
  cpSync(legacyGif, path.join(outputImages, '00395B2A.gif'), { force: true });
}

const favicon = path.join(hexoRoot, 'source', 'favicon.ico');
if (existsSync(favicon)) {
  cpSync(favicon, path.join(process.cwd(), 'public', 'favicon.ico'), { force: true });
}

console.log(`Migrated ${postCount} published posts and ${draftCount} drafts.`);
console.log(`Generated ${redirects.length} legacy URL mappings.`);
if (missingLegacyUrlCount > 0) {
  console.warn(`${missingLegacyUrlCount} published posts have no legacy URL mapping.`);
}
