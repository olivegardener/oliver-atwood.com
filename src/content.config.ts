import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

// One markdown file per project. The body is the project text; everything
// else is frontmatter. `visibility` gates what reaches the public build:
//   show       published as written
//   anonymize  published, but the file must already be written without client names
//   omit       never built (kept only as a record of the decision)
const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      section: z.enum(['practice', 'research', 'academic', 'built']),
      order: z.number(),
      years: z.string(),
      place: z.string().optional(),
      role: z.string().optional(),
      deck: z.string(),
      team: z.string().optional(),
      credit: z.string().optional(),
      visibility: z.enum(['show', 'anonymize', 'omit']).default('show'),
      strip: image(),
      stripPosition: z.string().optional(),
      // Extra images for the project card, played in this order while the
      // pointer or keyboard focus is on the card (on touch screens, while the
      // card is in view). `strip` stays the resting image and the one printed.
      stripFrames: z.array(z.object({ src: image(), label: z.string().optional() })).default([]),
      // Times in ms. Each must outlast the 600 ms fade between frames.
      stripStepMs: z.number().min(800).default(1300), // time on each frame
      stripHoldMs: z.number().min(800).optional(), // time on the last frame, if longer
      lead: z.array(z.string()).default([]),
      // How the figures after the lead ones are set on the project page.
      // 'rows' packs them into rows by `span`. 'columns' sets them in turn on
      // the two columns of the spread above (under the text, under the lead
      // figures), each at its column's width; `span` is not used. In the printed
      // portfolio the one-page layout keeps each such pair side by side (first
      // on the left); a project printed as a spread ignores the pairing, and
      // so does a last figure left without a partner.
      gallery: z.enum(['rows', 'columns']).default('rows'),
      figures: z
        .array(
          z.object({
            id: z.string(),
            src: image(),
            alt: z.string(),
            caption: z.string().optional(),
            span: z.enum(['full', 'wide', 'half', 'third']).default('half'),
            light: z.boolean().default(false),
          }),
        )
        .default([]),
      // Groups of short text cards, set in type under a plain title (on the
      // project page below the text, and on pages of their own in the
      // portfolio). Each card is a name and one line.
      panels: z
        .array(
          z.object({
            id: z.string(),
            title: z.string(),
            note: z.string().optional(),
            cards: z.array(z.object({ name: z.string(), line: z.string() })).min(1),
          }),
        )
        .default([]),
      links: z.array(z.object({ label: z.string(), url: z.string().url() })).default([]),
      // Provenance for every fact that is not in the 2024 portfolio text. Not rendered.
      sources: z.array(z.string()).default([]),
    }),
});

export const collections = { projects };
