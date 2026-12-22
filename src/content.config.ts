import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const blog = defineCollection({
  loader: glob({
    pattern: '*/index.md',
    base: './src/data/blog',
    // The folder name is the article's address
    generateId: ({ entry }) => entry.split('/')[0]
  }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      date: z.coerce.date(),
      // When the text last changed. For search engines and the feed, not shown
      updated: z.coerce.date().optional(),
      // For search results and shared links
      description: z.string().optional(),
      featuredImage: image().optional(),
      tags: z.array(z.string()).default([])
    })
});

export const collections = { blog };
