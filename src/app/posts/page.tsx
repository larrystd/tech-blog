import { getListingPosts, getPostTags } from '@/lib/markdown';
import PostContent from '@/components/PostContent';
import { siteConfig } from '../../../site.config';
import { Metadata } from 'next';
import { t, resolveLocale, tWith } from '@/lib/i18n';
import PageHeader from '@/components/PageHeader';
import { getPostsBasePath } from '@/lib/urls';
import { notFound } from 'next/navigation';

const PAGE_SIZE = siteConfig.pagination.posts;

export async function generateMetadata(): Promise<Metadata> {
  const allPosts = getListingPosts();
  return {
    title: `${t('posts')} | ${resolveLocale(siteConfig.title)}`,
    description: tWith('posts_subtitle', { count: allPosts.length }),
  };
}

export default function AllPostsPage() {
  if (getPostsBasePath() !== 'posts') notFound();
  const allPosts = getListingPosts();
  const page = 1;
  const totalPages = Math.ceil(allPosts.length / PAGE_SIZE);
  const allPostItems = allPosts.map((post) => ({
    slug: post.slug,
    title: post.title,
    subtitle: post.subtitle,
    date: post.date,
    excerpt: post.excerpt,
    category: post.category,
    tags: post.tags,
    series: post.series,
    readingMinutes: post.readingMinutes,
    draft: post.draft,
  }));
  const posts = allPostItems.slice(0, PAGE_SIZE);
  const entryDates = allPosts.map((post) => post.date);
  const tags = getPostTags();

  return (
    <div className="layout-main">
      <PageHeader
        titleKey="posts"
        subtitleKey="posts_subtitle"
        subtitleParams={{ count: allPosts.length }}
        className="mb-12"
      />

      <PostContent
        posts={posts}
        allPosts={allPostItems}
        entryDates={entryDates}
        tags={tags}
        pagination={totalPages > 1 ? { currentPage: page, totalPages, basePath: '/posts' } : undefined}
      />
    </div>
  );
}
