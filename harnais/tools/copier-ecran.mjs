#!/usr/bin/env node
/*
 * Copie un écran de l'existant dans une conception en recalculant les chemins relatifs.
 *   node harnais/tools/copier-ecran.mjs <slug> projet/app/desktop/module/ecran.html [autre.html …]
 * → projet/conceptions/<slug>/desktop/module/ecran.html
 * Les liens vers le kit, le harnais et les autres écrans de l'existant restent valides.
 * Option : --projet <dossier> (défaut : projet).
 * Ce fichier fait partie du harnais.
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from './serve.mjs';

const argv = process.argv.slice(2);
const pi = argv.indexOf('--projet');
const PROJET = pi > -1 ? argv[pi + 1] : 'projet';
const rest = argv.filter((a, i) => !(i === pi || i === pi + 1));
const [slug, ...sources] = rest;
if (!slug || !sources.length) {
  console.error('Usage : node harnais/tools/copier-ecran.mjs <slug> <projet/app/…/ecran.html> [...]');
  process.exit(2);
}
const APP = path.join(ROOT, PROJET, 'app');
const DEST = path.join(ROOT, PROJET, 'conceptions', slug);

for (const s of sources) {
  const src = path.resolve(ROOT, s);
  if (!src.startsWith(APP + path.sep)) { console.error(`✖ ${s} n'est pas dans ${PROJET}/app/`); process.exitCode = 1; continue; }
  if (!existsSync(src)) { console.error(`✖ ${s} introuvable`); process.exitCode = 1; continue; }
  const dest = path.join(DEST, path.relative(APP, src));
  if (existsSync(dest)) { console.error(`✖ ${path.relative(ROOT, dest)} existe déjà (non écrasé)`); process.exitCode = 1; continue; }
  const html = await readFile(src, 'utf8');
  const out = html.replace(/(\s(?:href|src)\s*=\s*)(["'])([^"']+)\2/gi, (m, attr, q, url) => {
    if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|#|\/)/i.test(url)) return m; // absolu, ancre, data:, mailto:…
    const [p, suffix = ''] = url.split(/(?=[?#])/);
    const target = path.resolve(path.dirname(src), p);
    let rel = path.relative(path.dirname(dest), target).split(path.sep).join('/');
    if (!rel.startsWith('.')) rel = './' + rel;
    return `${attr}${q}${rel}${suffix}${q}`;
  });
  await mkdir(path.dirname(dest), { recursive: true });
  await writeFile(dest, out);
  console.log(`✔ ${path.relative(ROOT, src)} → ${path.relative(ROOT, dest)}`);
}
