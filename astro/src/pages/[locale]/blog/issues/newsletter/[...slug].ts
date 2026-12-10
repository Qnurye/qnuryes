import { getCollection } from 'astro:content';
import type { APIRoute, GetStaticPathsResult } from 'astro';
import { getI18nPaths } from '@/i18n';
import { getIssues } from '@/lib/issues';
import { dateToIssue } from '@/lib/utils';

export const GET: APIRoute = async ({ params }) => {
  const locale = params.locale as string;
  const issue = params.slug as string;

  const posts = (
    await getCollection('blog', (p) => p.data.locale === locale && dateToIssue(p.data.created_at) === issue)
  )
    .sort((a, b) => b.data.created_at.getTime() - a.data.created_at.getTime())
    .map((post) => ({
      id: post.data.translation_id,
      title: post.data.title,
      description: post.data.description,
      created_at: post.data.created_at,
      updated_at: post.data.updated_at,
      tags: post.data.tags,
      content: post.body,
    }));

  return new Response(JSON.stringify(posts), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
    },
  });
};

export async function getStaticPaths(): Promise<GetStaticPathsResult> {
  const issues = await getIssues();

  return issues.flatMap((issue) =>
    getI18nPaths().map(({ params }) => ({
      params: {
        locale: params.locale,
        slug: issue,
      },
    })),
  );
}
