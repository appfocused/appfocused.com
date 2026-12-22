import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { blogIntro, getArticles } from '../blog';

export const GET = async (context: APIContext) =>
  rss({
    title: 'Appfocused',
    description: blogIntro,
    site: context.site!,
    xmlns: { atom: 'http://www.w3.org/2005/Atom' },
    items: (await getArticles()).map(({ id, data }) => ({
      title: data.title,
      pubDate: data.date,
      link: `/blog/${id}/`,
      customData: `<atom:updated>${(data.updated ?? data.date).toISOString()}</atom:updated>`
    }))
  });
