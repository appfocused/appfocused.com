import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getArticles } from '../blog';

export const GET = async (context: APIContext) =>
  rss({
    title: 'Appfocused',
    description: 'Articles on front-end development from 2018 and 2019.',
    site: context.site!,
    items: (await getArticles()).map(({ id, data }) => ({
      title: data.title,
      pubDate: data.date,
      link: `/blog/${id}/`
    }))
  });
