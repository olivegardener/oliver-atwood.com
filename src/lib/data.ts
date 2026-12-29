import fs from 'node:fs';
import path from 'node:path';
import { load as yamlLoad } from 'js-yaml';
import { getCollection, type CollectionEntry } from 'astro:content';

const root = process.cwd();
const load = (rel: string): any => yamlLoad(fs.readFileSync(path.join(root, rel), 'utf8'));

export const site = load('src/data/site.yaml');
export const cv = load('src/data/cv.yaml');

/** Phone and references. Only read when OA_PRIVATE=1, and only from the gitignored private/ folder. */
export function privateData(): any | null {
  if (process.env.OA_PRIVATE !== '1') return null;
  const p = path.join(root, 'private/private.yaml');
  return fs.existsSync(p) ? yamlLoad(fs.readFileSync(p, 'utf8')) : null;
}

const base = import.meta.env.BASE_URL.replace(/\/$/, '');
/** Prefix an internal path with the configured base. */
export const href = (p: string) => `${base}${p.startsWith('/') ? p : `/${p}`}`;

export type Project = CollectionEntry<'projects'>;

/** Projects that may be published, ordered by section then `order`. */
export async function publicProjects(): Promise<Project[]> {
  const order: string[] = site.sections.map((s: any) => s.id);
  const all = await getCollection('projects', ({ data }) => data.visibility !== 'omit');
  return all.sort(
    (a, b) =>
      order.indexOf(a.data.section) - order.indexOf(b.data.section) || a.data.order - b.data.order,
  );
}

export async function projectsBySection() {
  const all = await publicProjects();
  return site.sections
    .map((s: any) => ({ ...s, projects: all.filter((p) => p.data.section === s.id) }))
    .filter((s: any) => s.projects.length > 0);
}
