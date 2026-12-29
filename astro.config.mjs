import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import path from 'node:path';

// SITE_BASE is only set for a pre-DNS check at olivegardener.github.io/oliver-atwood.com/.
// With the custom domain in place the site is served from the root.
// SITE_URL goes with it, so canonical URLs and the sitemap name the host that is being tested.
const base = process.env.SITE_BASE || '/';
const outDir = process.env.OA_OUT_DIR || './dist';

// OA_PRIVATE=1 puts the phone number and references into the resume and CV.
// Such a build may only be written under private/, which is never committed or deployed.
const relToPrivate = path.relative(path.resolve('private'), path.resolve(outDir));
if (process.env.OA_PRIVATE === '1' && (relToPrivate === '' || relToPrivate.startsWith('..') || path.isAbsolute(relToPrivate))) {
  throw new Error('OA_PRIVATE=1 needs OA_OUT_DIR to point inside private/. Use: node scripts/build-pdfs.mjs --private');
}

export default defineConfig({
  site: process.env.SITE_URL || 'https://oliver-atwood.com',
  base,
  trailingSlash: 'always',
  outDir,
  integrations: [sitemap({ filter: (page) => !page.includes('/print/') })],
  image: { responsiveStyles: false },
});
