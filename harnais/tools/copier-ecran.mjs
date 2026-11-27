#!/usr/bin/env node
/*
 * Copie un écran de l'existant dans une conception en recalculant les chemins relatifs.
 *   node harnais/tools/copier-ecran.mjs <slug> projet/app/desktop/module/ecran.html [autre.html …]
 * → projet/iterations/<itN>/conceptions/<slug>/desktop/module/ecran.html (itération en cours par défaut)
 * L'écran copié doit être celui du module où la conception se place (conception.json → emplacement).
 * Les liens vers le kit, le harnais et les autres écrans de l'existant restent valides.
 * Options : --iteration itN · --projet <dossier> (défaut : projet).
 * Ce fichier fait partie du harnais : ne pas le modifier dans un dépôt produit.
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from './serve.mjs';
import { relocaliser } from '../lib/chemins.mjs';
import { chargerProjet, iterationCourante } from '../lib/projet.mjs';

const argv = process.argv.slice(2);
const opt = (n) => { const i = argv.indexOf(n); return i > -1 ? argv[i + 1] : null; };
const PROJET = opt('--projet') || 'projet';
const vals = new Set([opt('--projet'), opt('--iteration')].filter(Boolean));
const [slug, ...sources] = argv.filter((a) => !a.startsWith('--') && !vals.has(a));
if (!slug || !sources.length) {
  console.error('Usage : node harnais/tools/copier-ecran.mjs <slug> <projet/app/…/ecran.html> [...] [--iteration itN]');
  process.exit(2);
}
const projet = await chargerProjet(ROOT, PROJET);
const it = opt('--iteration') ? projet.iterations.find((x) => x.nom === opt('--iteration')) : iterationCourante(projet);
if (!it) { console.error('✖ Aucune itération en cours (node harnais/tools/nouvelle-iteration.mjs it1).'); process.exit(1); }
const APP = path.join(ROOT, PROJET, 'app');
const DEST = path.join(it.dir, 'conceptions', slug);
if (!existsSync(path.join(DEST, 'conception.json'))) console.warn(`⚠ ${slug} n'a pas de conception.json : node harnais/tools/conception.mjs nouvelle ${slug} --titre "…"`);

for (const s of sources) {
  const src = path.resolve(ROOT, s);
  if (!src.startsWith(APP + path.sep)) { console.error(`✖ ${s} n'est pas dans ${PROJET}/app/`); process.exitCode = 1; continue; }
  if (!existsSync(src)) { console.error(`✖ ${s} introuvable`); process.exitCode = 1; continue; }
  const dest = path.join(DEST, path.relative(APP, src));
  if (existsSync(dest)) { console.error(`✖ ${path.relative(ROOT, dest)} existe déjà (non écrasé)`); process.exitCode = 1; continue; }
  await mkdir(path.dirname(dest), { recursive: true });
  await writeFile(dest, relocaliser(await readFile(src, 'utf8'), src, dest));
  console.log(`✔ ${path.relative(ROOT, src)} → ${path.relative(ROOT, dest)}`);
}
