import type { GetStaticPathsResult } from 'astro';
import { getIssues } from '@/lib/issues';

export async function getStaticPaths(): Promise<GetStaticPathsResult> {
  const issues = await getIssues();

  return issues.map((issue) => ({
    params: {
      slug: issue,
    },
  }));
}
