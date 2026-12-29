// Print the resume, CV and portfolio routes to PDF with headless Chromium.
//
//   node scripts/build-pdfs.mjs            public PDFs  -> public/files/ (and dist/files/)
//   node scripts/build-pdfs.mjs --private  full PDFs    -> private/      (phone + references)
//   node scripts/build-pdfs.mjs --hires    print-quality portfolio -> private/ (OA_HIRES=1 during the build)
//   node scripts/build-pdfs.mjs --only=resume,cv
//
// Set OA_OUT_DIR to build into another folder (used when several builds run at once).
//
// Run on the Mac: the condensed titles use the system's Futura Condensed
// Medium, which CI runners do not have. That is why the PDFs are committed
// under public/files/ instead of being built in GitHub Actions.
//
// The private build goes to its own output folder under private/ (gitignored)
// so phone numbers and referees' addresses can never land in dist/.
import { chromium } from 'playwright';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { serve } from './serve.mjs';

const args = process.argv.slice(2);
const isPrivate = args.includes('--private');
const isHires = args.includes('--hires');
const only = (args.find((a) => a.startsWith('--only=')) ?? '').replace('--only=', '').split(',').filter(Boolean);

const ALL = [
  { id: 'resume', route: '/print/resume/', file: 'OliverAtwood_Resume' },
  { id: 'cv', route: '/print/cv/', file: 'OliverAtwood_CV' },
  { id: 'portfolio', route: '/print/portfolio/', file: 'OliverAtwood_Portfolio', publicOnly: true },
];
const unknown = only.filter((id) => !ALL.some((d) => d.id === id));
if (unknown.length) {
  console.error(`--only: unknown document ${unknown.join(', ')} (choose from ${ALL.map((d) => d.id).join(', ')})`);
  process.exit(1);
}
const DOCS = ALL.filter((d) => (only.length ? only.includes(d.id) : true) && !(isPrivate && d.publicOnly) && !(isHires && d.id !== 'portfolio'));

const outDir = process.env.OA_OUT_DIR || (isPrivate ? 'private/dist-private' : isHires ? 'private/dist-hires' : 'dist');
// Resolved, so that private/../dist does not pass as a folder under private/.
const underPrivate = (dir) => {
  const rel = path.relative(path.resolve('private'), path.resolve(dir));
  return rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel);
};
if ((isPrivate || isHires) && !underPrivate(outDir)) throw new Error('private and print-quality builds must go under private/');
// The print routes are requested at the site root, so a base path left in the shell is dropped.
// OA_REQUIRE_FONTS makes the portfolio layout fail when it cannot read the fonts it measures with.
const env = { ...process.env, PATH: `${path.dirname(process.execPath)}:${process.env.PATH}`, OA_OUT_DIR: outDir, OA_REQUIRE_FONTS: '1' };
delete env.SITE_BASE;
delete env.SITE_URL;
// Only the flags decide what is built: a variable left in the shell must not
// turn a public build into a private one.
delete env.OA_PRIVATE;
delete env.OA_HIRES;
if (DOCS.length === 0) {
  console.error('Nothing to print with these options.');
  process.exit(1);
}
if (isPrivate) env.OA_PRIVATE = '1';
if (isHires) env.OA_HIRES = '1';

console.log(`astro build (${isPrivate ? 'private' : isHires ? 'hires' : 'public'}) -> ${outDir}`);
const build = spawnSync('npx', ['astro', 'build'], { env, stdio: ['ignore', 'pipe', 'inherit'] });
if (build.status !== 0) {
  console.error(build.stdout?.toString().split('\n').slice(-30).join('\n'));
  process.exit(1);
}

const { server, url } = await serve(outDir);
const browser = await chromium.launch();
const page = await browser.newPage();
let failed = 0;
for (const d of DOCS) {
  const res = await page.goto(url + d.route, { waitUntil: 'networkidle' });
  if (!res || res.status() !== 200) {
    failed++;
    console.log(`  FAILED ${d.id}: ${d.route} answered ${res ? res.status() : 'nothing'}`);
    continue;
  }
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => Promise.all([...document.images].map((i) => (i.complete ? null : new Promise((r) => (i.onload = i.onerror = r))))));
  const target = isPrivate ? `private/${d.file}_full.pdf` : isHires ? `private/${d.file}_print.pdf` : `public/files/${d.file}.pdf`;
  fs.mkdirSync(path.dirname(target), { recursive: true });
  // Check the layout first. A sheet whose content runs past its edge, or a
  // fixed-height text box ([data-fit]) whose text runs past its bottom, fails
  // the document and leaves the existing PDF in place.
  const overflow = await page.evaluate(() => {
    const over = (el) => el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1;
    const bad = [];
    [...document.querySelectorAll('.sheet')].forEach((s, i) => {
      if (over(s)) bad.push(`sheet ${i + 1}`);
      // A sheet may state its bottom margin in points; columns must end above it.
      const margin = Number(s.dataset.bottomMargin);
      if (margin) {
        const limit = s.getBoundingClientRect().bottom - (margin * 96) / 72 + 1;
        s.querySelectorAll('.col').forEach((c) => c.getBoundingClientRect().bottom > limit && bad.push(`bottom margin of sheet ${i + 1}`));
      }
      s.querySelectorAll('[data-fit]').forEach((el) => over(el) && bad.push(`text box on sheet ${i + 1}`));
    });
    return bad;
  });
  if (overflow.length) {
    failed++;
    console.log(`  FAILED ${d.id}: content overflows ${overflow.join(', ')}. ${fs.existsSync(target) ? 'Existing PDF kept.' : ''}`);
    continue;
  }
  // Printed to a scratch file under private/ first, so a failed print never
  // leaves a partial file in public/files/.
  fs.mkdirSync('private', { recursive: true });
  const tmp = path.join('private', `.printing-${path.basename(target)}`);
  try {
    await page.pdf({ path: tmp, preferCSSPageSize: true, printBackground: true });
    fs.renameSync(tmp, target);
  } catch (err) {
    failed++;
    console.log(`  FAILED ${d.id}: ${err.message}. ${fs.existsSync(target) ? 'Existing PDF kept.' : ''}`);
    continue;
  } finally {
    fs.rmSync(tmp, { force: true });
  }
  if (!isPrivate && !isHires && path.resolve(outDir) === path.resolve('dist')) {
    fs.mkdirSync('dist/files', { recursive: true });
    fs.copyFileSync(target, `dist/files/${d.file}.pdf`);
  }
  console.log(`${target}  ${(fs.statSync(target).size / 1024).toFixed(0)} KB`);
}
await browser.close();
server.close();
process.exit(failed ? 1 : 0);
