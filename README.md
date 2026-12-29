# oliver-atwood.com

Personal site of Oliver Atwood, plus the print portfolio, resume and CV. The
site and the three PDFs are built from the same content files.

Static site built with [Astro](https://astro.build), deployed to GitHub Pages
by `.github/workflows/deploy.yml` on every push to `main`.

## Layout

```
src/content/projects/*.md   one file per project (text in the body, facts and figures in frontmatter)
src/data/cv.yaml            education, experience, research, teaching, publications, awards, skills
src/data/site.yaml          name, tagline, bio, email, links, section order
src/assets/projects/<slug>/ web masters for each project's figures (max 2400 px, no EXIF)
src/styles/global.css       design tokens for both themes, base type
src/styles/print.css        shared styles for the PDFs
src/components/             Mark (logo), Frame, SectionOpener, Figure, Header, Footer, ThemeToggle
src/pages/                  index, work/, work/[slug], about, 404
src/pages/print/            resume, cv, portfolio: the routes that are printed to PDF
scripts/prep-images.py      source artwork -> web masters, driven by scripts/manifests/*.yaml
scripts/build-pdfs.mjs      prints the /print/ routes to public/files/*.pdf
scripts/screenshots.mjs     screenshots of the built site at several widths, light and dark
scripts/compare-pdf.py      renders an original PDF page beside a generated one
private/                    gitignored: source artwork, phone and references, review notes
```

## Working on it

Node 22.23 or newer is required (Astro 7). On Oliver's Mac a local copy lives
in `.tools/node`, so prefix commands with
`export PATH="$PWD/.tools/node/bin:$PATH"`.

```bash
npm install
npx playwright install chromium   # once; used by the PDF and screenshot scripts
npm run dev        # http://localhost:4321
npm run build      # static site in dist/
npm run pdfs       # rebuild the PDFs in public/files/ (run on the Mac, then commit them)
npm run shots      # screenshots into private/shots/
```

`scripts/prep-images.py` needs Python 3 with PyMuPDF, Pillow, NumPy and PyYAML.

The PDFs are built locally and committed because the condensed titles use the
Mac's Futura Condensed Medium, which GitHub's runners do not have. The
portfolio layout also measures text with that font, so `npm run pdfs` stops
with an error if it cannot read it. A document whose content overflows a page
is not written, and the previous PDF stays in place.

`node scripts/build-pdfs.mjs --private` writes a resume and CV with phone
number and references to `private/`. `--hires` writes a print-quality
portfolio there. Neither is ever part of the site.

## Deployment

Pushing to `main` builds and publishes the site. In the repository settings,
Pages must have Source set to "GitHub Actions" and the custom domain set to
`oliver-atwood.com` (with Actions deploys the `public/CNAME` file alone does
not set it). The workflow removes the `/print/` routes before publishing.

To check a build at the project address before DNS points at GitHub, build
with `SITE_BASE=/oliver-atwood.com SITE_URL=https://olivegardener.github.io`.

## Adding or editing a project

1. List the figures in `scripts/manifests/<slug>.yaml` and run
   `python scripts/prep-images.py scripts/manifests/<slug>.yaml`. Each entry is
   either a crop of an original file from `private/source/` (preferred) or a
   clip rendered from a page of the 2024 portfolio PDF. A figure made of
   several images is a `compose` entry: each panel is cropped from its own
   original and set in the box it had on the portfolio page.
   Every conversion is logged in `scripts/image-log.csv`.
2. Write `src/content/projects/<slug>.md`. The schema is in
   `src/content.config.ts`. Notes on where each fact came from go in
   `private/notes/sources/<slug>.yaml`, which is not committed: this repository
   is public, and such notes tend to name things that are not.
   `visibility: omit` keeps a project out of the build, but its file would
   still be public in this repository, so drafts of work that is not cleared
   for release belong in `private/`.
3. `npm run build`, then `npm run pdfs` so the portfolio picks it up.

## Design

The look follows the 2024 print portfolio: white pages with wide margins,
hairline frames that stop short of one corner and end in dots, condensed caps
titles, Montserrat text, and the circle-and-triangle mark drawn
as vector paths (`src/components/Mark.astro`).

Themes follow the system setting (`prefers-color-scheme`). The toggle in the
header stores an override in `localStorage`; choosing the value the system
already has clears it.

Titles are set in Futura Condensed Medium where the device has it (Apple
devices do) and in Sofia Sans Extra Condensed elsewhere. To serve Futura PT to
everyone, add an Adobe Fonts web project link in `src/layouts/Base.astro` and
put its family name first in `--font-cond`.

## Privacy

The repository is public. Phone numbers, referees' contact details, source
artwork and review notes live only in `private/`, which is gitignored.
