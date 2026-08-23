'use client';

import { useMemo, useState } from 'react';
import FlowCalendarSidebar from './FlowCalendarSidebar';
import Pagination from './Pagination';
import PostList, { type PostListItem } from './PostList';
import { useLanguage } from './LanguageProvider';

interface PostContentProps {
  posts: PostListItem[];
  allPosts: PostListItem[];
  entryDates: string[];
  tags: Record<string, number>;
  pagination?: {
    currentPage: number;
    totalPages: number;
    basePath: string;
  };
}

export default function PostContent({ posts, allPosts, entryDates, tags, pagination }: PostContentProps) {
  const { t } = useLanguage();
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const filteredPosts = useMemo(() => {
    if (!selectedTag && !selectedDate) return posts;
    return allPosts.filter((post) => {
      const matchesTag = !selectedTag || post.tags.some((tag) => tag.toLowerCase() === selectedTag);
      const matchesDate = !selectedDate || post.date === selectedDate;
      return matchesTag && matchesDate;
    });
  }, [allPosts, posts, selectedDate, selectedTag]);

  const hasFilter = selectedTag !== null || selectedDate !== null;

  function toggleTag(tag: string) {
    setSelectedTag((current) => current === tag ? null : tag);
  }

  function toggleDate(date: string) {
    setSelectedDate((current) => current === date ? null : date);
  }

  function clearFilters() {
    setSelectedTag(null);
    setSelectedDate(null);
  }

  return (
    <div className="flex gap-10">
      <FlowCalendarSidebar
        basePath="/posts"
        entryDates={entryDates}
        selectedDate={selectedDate}
        onDateSelect={toggleDate}
        tags={tags}
        selectedTag={selectedTag}
        onTagSelect={toggleTag}
      />

      <div className="flex-1 min-w-0">
        {Object.keys(tags).length > 0 && (
          <div className="lg:hidden mb-4">
            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide">
              {Object.entries(tags)
                .sort((a, b) => b[1] - a[1])
                .map(([tag, count]) => (
                  <button
                    type="button"
                    key={tag}
                    onClick={() => toggleTag(tag)}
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

        {hasFilter && (
          <div className="flex items-center gap-2 mb-4 text-sm text-muted">
            <span>{filteredPosts.length} / {allPosts.length}</span>
            {selectedDate && <span className="font-mono text-accent">{selectedDate}</span>}
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-line-strong text-xs hover:border-accent hover:text-accent transition-colors"
            >
              ✕ {t('clear')}
            </button>
          </div>
        )}

        <PostList posts={filteredPosts} />

        {!hasFilter && pagination && pagination.totalPages > 1 && (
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
