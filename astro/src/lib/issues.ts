import { getCollection } from 'astro:content';
import { dateToIssue } from '@/lib/utils';

export const getIssues = async (): Promise<string[]> => {
  const posts = await getCollection('blog');
  return [...new Set(posts.map((post) => dateToIssue(post.data.created_at)))];
};
