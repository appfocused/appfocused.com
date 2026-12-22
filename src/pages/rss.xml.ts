import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { blogIntro, getArticles } from '../blog';

export const GET = async (context: APIContext) =>
  rss({
    title: 'Appfocused',
    description: blogIntro,
    site: context.site!,
    items: (await getArticles()).map(({ id, data }) => ({
      title: data.title,
      pubDate: data.date,
      link: `/blog/${id}/`
    }))
  });
