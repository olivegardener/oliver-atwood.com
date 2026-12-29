// Screenshot built pages at several widths in both themes, for visual review.
//   node scripts/screenshots.mjs [path ...] [--widths=390,820,1440] [--out=private/shots] [--dir=dist]
// Themes are produced by emulating the system setting, with no stored
// override, so this also exercises the "follow the system" default.
import { chromium } from 'playwright';
import fs from 'node:fs';
import { serve } from './serve.mjs';

const args = process.argv.slice(2);
const opt = (k, d) => (args.find((a) => a.startsWith(`--${k}=`)) ?? `--${k}=${d}`).split('=')[1];
const paths = args.filter((a) => !a.startsWith('--'));
const widths = opt('widths', '390,820,1440').split(',').map(Number);
const out = opt('out', 'private/shots');
const full = opt('full', '1') === '1';
if (paths.length === 0) paths.push('/', '/work/', '/about/');

fs.mkdirSync(out, { recursive: true });
const { server, url } = await serve(opt('dir', process.env.OA_OUT_DIR || 'dist'));
const browser = await chromium.launch();
for (const scheme of ['light', 'dark']) {
  for (const width of widths) {
    const ctx = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: scheme, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    for (const p of paths) {
      await page.goto(url + p, { waitUntil: 'networkidle' });
      // Lazy images only load once scrolled into view, so make them all eager first.
      await page.evaluate(async () => {
        for (const i of document.images) i.loading = 'eager';
        for (let y = 0; y < document.body.scrollHeight; y += 600) {
          window.scrollTo(0, y);
          await new Promise((r) => setTimeout(r, 40));
        }
        window.scrollTo(0, 0);
        // Images with no source yet (the lightbox) never fire load, so they are not waited for.
        const pending = [...document.images].filter((i) => i.getAttribute('src') && !i.complete);
        await Promise.all(pending.map((i) => new Promise((r) => (i.onload = i.onerror = r))));
        // Loaded is not yet decoded: without this, large images can be blank in a full-page capture.
        await Promise.all([...document.images].filter((i) => i.getAttribute('src')).map((i) => i.decode().catch(() => {})));
      });
      const name = (p.replace(/^\/|\/$/g, '').replace(/\//g, '_') || 'home') + `_${width}_${scheme}.png`;
      await page.screenshot({ path: `${out}/${name}`, fullPage: full });
      console.log(`${out}/${name}`);
    }
    await ctx.close();
  }
}
await browser.close();
server.close();
