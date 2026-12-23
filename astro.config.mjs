import { readFileSync } from 'node:fs';
import sitemap from '@astrojs/sitemap';
import { defineConfig, fontProviders } from 'astro/config';

// Tells search engines when an article last changed
const addLastChange = (item) => {
  const id = item.url.match(/\/blog\/([^/]+)\/$/)?.[1];
  if (!id) return item;
  const text = readFileSync(`./src/data/blog/${id}/index.md`, 'utf8');
  const day = (key) =>
    text.match(new RegExp(`^${key}: ['"]?([\\d-]{10})`, 'm'))?.[1];
  return { ...item, lastmod: day('updated') ?? day('date') };
};

// Font files live in the repository, so neither the build nor a visitor's
// browser depends on another service.
const localFont = (name, cssVariable, file, weight, fallbacks) => ({
  provider: fontProviders.local(),
  name,
  cssVariable,
  fallbacks,
  options: {
    variants: [{ src: [`./src/assets/fonts/${file}`], weight, style: 'normal' }]
  }
});

export default defineConfig({
  site: 'https://www.appfocused.com',
  // Addresses end in a slash, as the hosting serves them
  trailingSlash: 'always',
  integrations: [sitemap({ serialize: addLastChange })],
  // The default theme's comments are too faint on our code boxes
  markdown: {
    shikiConfig: {
      themes: {
        light: 'github-light-high-contrast',
        dark: 'github-dark-high-contrast'
      },
      defaultColor: 'light-dark()'
    }
  },
  redirects: {
    // Pages on the previous site
    '/front-end-development': '/services/',
    '/home': '/'
  },
  fonts: [
    localFont('Sora', '--font-display', 'sora-latin-400-normal.woff2', '400', [
      'system-ui',
      'sans-serif'
    ]),
    localFont(
      'Geist',
      '--font-body',
      'geist-latin-wght-normal.woff2',
      '100 900',
      ['system-ui', 'sans-serif']
    ),
    localFont(
      'Roboto Mono',
      '--font-mono',
      'roboto-mono-latin-400-normal.woff2',
      '400',
      ['ui-monospace', 'monospace']
    )
  ]
});
