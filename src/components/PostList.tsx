import { getPostUrl } from '@/lib/urls';
import { t } from '@/lib/i18n';
import FlowTimelineEntry from './FlowTimelineEntry';

export interface PostListItem {
  slug: string;
  title: string;
  subtitle?: string;
  date: string;
  excerpt: string;
  category: string;
  tags: string[];
  series?: string;
  readingMinutes: number;
  draft?: boolean;
}

interface PostListProps {
  posts: PostListItem[];
  showExcerpt?: boolean;
  showTags?: boolean;
  excerptLines?: 1 | 2 | 3;
}

export default function PostList({
  posts,
  showExcerpt = true,
  showTags = true,
  excerptLines = 3,
}: PostListProps) {
  if (posts.length === 0) {
    return (
      <div className="text-center py-12 text-muted">
        {t('no_posts')}
      </div>
    );
  }

  const groups = posts.reduce<Array<{ key: string; label: string; posts: PostListItem[] }>>((result, post) => {
    const key = post.date.slice(0, 7);
    const current = result[result.length - 1];
    if (current?.key === key) {
      current.posts.push(post);
      return result;
    }
    const label = new Intl.DateTimeFormat('zh-CN', {
      year: 'numeric',
      month: 'long',
      timeZone: 'UTC',
    }).format(new Date(`${key}-01T00:00:00Z`));
    result.push({ key, label, posts: [post] });
    return result;
  }, []);

  return (
    <div className="relative border-l-2 border-line-strong pl-6 sm:pl-10 space-y-12">
      {groups.map((group) => (
        <section key={group.key} className="relative">
          <div
            className="absolute -left-[calc(1.5rem+1px)] sm:-left-[calc(2.5rem+1px)] -translate-x-1/2 top-1.5 w-3 h-3 rounded-full bg-background border-2 border-accent/50"
            aria-hidden="true"
          />
          <h2 className="text-base font-sans font-bold uppercase tracking-widest mb-6 text-accent">
            {group.label}
            <span className="ml-2 inline-flex items-center text-[10px] font-mono text-muted bg-surface-soft rounded px-1.5 py-0.5 align-middle leading-none">
              {group.posts.length}
            </span>
          </h2>
          <div className="space-y-8">
            {group.posts.map((post) => (
              <FlowTimelineEntry
                key={post.slug}
                slug={post.slug}
                href={getPostUrl(post)}
                date={post.date}
                title={post.title}
                excerpt={showExcerpt ? post.subtitle || post.excerpt : ''}
                excerptLines={excerptLines}
                tags={showTags ? post.tags.slice(0, 3) : []}
                meta={[
                  post.category,
                  `${post.readingMinutes} ${t('reading_time')}`,
                  post.draft ? 'DRAFT' : '',
                ].filter(Boolean).join(' · ')}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
