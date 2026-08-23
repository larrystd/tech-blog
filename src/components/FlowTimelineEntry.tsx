import Link from 'next/link';
import Tag from './Tag';

interface FlowTimelineEntryProps {
  date: string;
  title?: string;
  excerpt: string;
  tags: string[];
  slug: string;
  href?: string;
  meta?: string;
  excerptLines?: 1 | 2 | 3;
}

export default function FlowTimelineEntry({
  date,
  title,
  excerpt,
  tags,
  slug,
  href,
  meta,
  excerptLines = 3,
}: FlowTimelineEntryProps) {
  const hasExplicitTitle = title && title !== date;
  const excerptClass = excerptLines === 1
    ? 'line-clamp-1'
    : excerptLines === 2
      ? 'line-clamp-2'
      : 'line-clamp-3';
  const target = href ?? `/flows/${slug}`;
  const weekday = new Intl.DateTimeFormat('zh-CN', {
    weekday: 'long',
    timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00Z`));

  return (
    <article className="flow-card">
      <header className="mb-4">
        <div className="flex items-baseline justify-between gap-4">
          <Link href={target} className="group/date min-w-0 no-underline">
            <time dateTime={date} className="text-sm font-mono text-accent group-hover/date:text-accent-hover transition-colors">{date}</time>
            <span className="ml-2 text-xs text-muted/60">{weekday}</span>
            {meta && (
              <span className="ml-2 text-xs text-muted/60">· {meta}</span>
            )}
          </Link>
          <Link
            href={target}
            tabIndex={-1}
            aria-hidden="true"
            className="shrink-0 no-underline text-base leading-none text-muted/40 hover:text-accent transition-colors"
          >
            →
          </Link>
        </div>
        {hasExplicitTitle && (
          <h3 className="mt-2 text-xl font-serif font-bold text-heading">
            <Link href={target} className="no-underline hover:text-accent transition-colors">
              {title}
            </Link>
          </h3>
        )}
      </header>
      {excerpt && (
        <p className={`text-base sm:text-lg text-foreground leading-loose ${excerptClass}`}>{excerpt}</p>
      )}
      {tags.length > 0 && (
        <div className="mt-6 border-t border-line pt-4 flex flex-wrap gap-2">
          {tags.map(tag => (
            <Tag key={tag} tag={tag} variant="compact" />
          ))}
        </div>
      )}
    </article>
  );
}
