'use client';

import { useState, useMemo, type ReactNode } from 'react';
import { useLanguage } from '@/components/LanguageProvider';
import FlowCalendarSidebar from '@/components/FlowCalendarSidebar';
import FlowTimelineEntry from '@/components/FlowTimelineEntry';
import Pagination from '@/components/Pagination';

interface FlowItem {
  slug: string;
  date: string;
  title?: string;
  excerpt: string;
  tags: string[];
}

interface FlowContentProps {
  flows: FlowItem[];
  allFlows?: FlowItem[];
  entryDates: string[];
  tags: Record<string, number>;
  currentDate?: string;
  pagination?: {
    currentPage: number;
    totalPages: number;
    basePath: string;
  };
  breadcrumb?: ReactNode;
}

export default function FlowContent({ flows, allFlows, entryDates, tags, currentDate, pagination, breadcrumb }: FlowContentProps) {
  const { t } = useLanguage();
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  const filteredFlows = useMemo(() => {
    if (!selectedTag) return flows;
    const source = allFlows ?? flows;
    return source.filter(f => f.tags.includes(selectedTag));
  }, [flows, allFlows, selectedTag]);

  const groupedFlows = useMemo(() => filteredFlows.reduce<Array<{
    key: string;
    label: string;
    flows: FlowItem[];
  }>>((result, flow) => {
    const key = flow.date.slice(0, 7);
    const current = result[result.length - 1];
    if (current?.key === key) {
      current.flows.push(flow);
      return result;
    }
    const label = new Intl.DateTimeFormat('zh-CN', {
      year: 'numeric',
      month: 'long',
      timeZone: 'UTC',
    }).format(new Date(`${key}-01T00:00:00Z`));
    result.push({ key, label, flows: [flow] });
    return result;
  }, []), [filteredFlows]);

  function handleTagSelect(tag: string) {
    setSelectedTag(prev => (prev === tag ? null : tag));
  }

  const hasTags = tags && Object.keys(tags).length > 0;

  return (
    <div className="flex gap-10">
      <FlowCalendarSidebar
        entryDates={entryDates}
        currentDate={currentDate}
        tags={tags}
        selectedTag={selectedTag}
        onTagSelect={handleTagSelect}
        breadcrumb={breadcrumb}
      />

      <div className="flex-1 min-w-0">
        {/* Mobile tag filter strip */}
        {hasTags && (
          <div className="lg:hidden mb-4">
            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide">
              {Object.entries(tags)
                .sort((a, b) => b[1] - a[1])
                .map(([tag, count]) => (
                  <button
                    key={tag}
                    onClick={() => handleTagSelect(tag)}
                    className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-full border transition-colors ${
                      selectedTag === tag
                        ? 'bg-accent text-white border-accent'
                        : 'border-line-strong text-muted hover:border-accent hover:text-accent'
                    }`}
                  >
                    {tag}
                    <span className={`text-[10px] ${selectedTag === tag ? 'opacity-80' : 'opacity-60'}`}>{count}</span>
                  </button>
                ))}
            </div>
          </div>
        )}

        {selectedTag && (
          <div className="flex items-center gap-2 mb-4 text-sm text-muted">
            <span>
              {filteredFlows.length} / {(allFlows ?? flows).length}
            </span>
            <button
              onClick={() => setSelectedTag(null)}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-line-strong text-xs hover:border-accent hover:text-accent transition-colors"
            >
              ✕ {t('clear')}
            </button>
          </div>
        )}

        {filteredFlows.length === 0 ? (
          <p className="text-muted">{t('no_flows')}</p>
        ) : (
          <div className="relative border-l-2 border-line-strong pl-6 sm:pl-10 space-y-12">
            {groupedFlows.map((group) => (
              <section key={group.key} className="relative">
                <div
                  className="absolute -left-[calc(1.5rem+1px)] sm:-left-[calc(2.5rem+1px)] -translate-x-1/2 top-1.5 w-3 h-3 rounded-full bg-background border-2 border-accent/50"
                  aria-hidden="true"
                />
                <h2 className="text-base font-sans font-bold uppercase tracking-widest mb-6 text-accent">
                  {group.label}
                  <span className="ml-2 inline-flex items-center text-[10px] font-mono text-muted bg-surface-soft rounded px-1.5 py-0.5 align-middle leading-none">
                    {group.flows.length}
                  </span>
                </h2>
                <div className="space-y-8">
                  {group.flows.map((flow) => (
                    <FlowTimelineEntry
                      key={flow.slug}
                      date={flow.date}
                      title={flow.title}
                      excerpt={flow.excerpt}
                      tags={flow.tags}
                      slug={flow.slug}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}

        {!selectedTag && pagination && pagination.totalPages > 1 && (
          <div className="mt-12">
            <Pagination
              currentPage={pagination.currentPage}
              totalPages={pagination.totalPages}
              basePath={pagination.basePath}
            />
          </div>
        )}
      </div>
    </div>
  );
}
