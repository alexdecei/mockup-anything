#!/usr/bin/env node
/*
 * Gérer une conception dans l'itération en cours — harnais mockup-anything.
 *   node harnais/tools/conception.mjs nouvelle <slug> --titre "<titre>"   crée le dossier (conception.json + README.md) et l'inscrit dans iteration.json
 *   node harnais/tools/conception.mjs maj <slug>                         rafraîchit directions et écrans de conception.json depuis les HTML
 *   node harnais/tools/conception.mjs retenir <slug> <code>              direction retenue (statut « retenue »)
 *   node harnais/tools/conception.mjs integrer <slug> [--forcer]         intègre la direction retenue dans la maquette globale (statut « intégrée »)
 * Options : --iteration itN (défaut : itération en cours) · --projet <dossier> (défaut : projet)
 * Ce fichier fait partie du harnais : ne pas le modifier dans un dépôt produit.
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from './serve.mjs';
import { chargerProjet, iterationCourante, lireJson, ecrireJson } from '../lib/projet.mjs';
import { integrer, majConception, inscrire } from '../lib/operations.mjs';

const argv = process.argv.slice(2);
const opt = (n) => { const i = argv.indexOf(n); return i > -1 ? argv[i + 1] : null; };
const PROJET = opt('--projet') || 'projet';
const vals = new Set(['--projet', '--iteration', '--titre'].map(opt).filter(Boolean));
const [cmd, slug, arg] = argv.filter((a) => !a.startsWith('--') && !vals.has(a));
const fin = (msg, code = 1) => { console.error(msg); process.exit(code); };
if (!cmd || !slug) fin('Usage : node harnais/tools/conception.mjs <nouvelle|maj|retenir|integrer> <slug> [code] [--iteration itN] [--titre "…"]', 2);

const projet = await chargerProjet(ROOT, PROJET);
const it = opt('--iteration') ? projet.iterations.find((x) => x.nom === opt('--iteration')) : iterationCourante(projet);
if (!it) fin('✖ Aucune itération en cours : node harnais/tools/nouvelle-iteration.mjs it1');
const cDir = path.join(it.dir, 'conceptions', slug);
const rel = (p) => path.relative(ROOT, p).split(path.sep).join('/');

if (cmd === 'nouvelle') {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) fin('✖ slug en kebab-case attendu (ex. arretes-verif-lot)');
  if (existsSync(cDir)) fin(`✖ ${rel(cDir)} existe déjà`);
  const autre = projet.iterations.flatMap((x) => x.conceptions.map((c) => ({ it: x.nom, c }))).find((x) => x.c.slug === slug);
  if (autre) console.warn(`⚠ Le slug ${slug} existe déjà dans ${autre.it} : vérifier qu'il s'agit bien d'une reprise.`);
  await mkdir(cDir, { recursive: true });
  const modele = await lireJson(path.join(ROOT, 'harnais/modeles/conception.json'));
  modele.titre = opt('--titre') || slug;
  modele.slug = slug;
  modele.iteration = it.nom;
  await ecrireJson(path.join(cDir, 'conception.json'), modele);
  const readme = (await readFile(path.join(ROOT, 'harnais/modeles/conception-README.md'), 'utf8')).replace('<titre de la conception>', modele.titre);
  await writeFile(path.join(cDir, 'README.md'), readme);
  await inscrire(it.dir, slug);
  console.log(`✔ ${rel(cDir)} créé (conception.json, README.md) et inscrit dans ${it.nom}/iteration.json.`);
  console.log('  Étape suivante obligatoire : renseigner conception.json → emplacement à partir de projet/structure.md (demander à la PM si ce n\'est pas évident).');
} else {
  if (!existsSync(cDir)) fin(`✖ ${rel(cDir)} introuvable`);
  if (cmd === 'maj') {
    const m = await majConception(ROOT, cDir);
    console.log(`✔ ${slug} : ${m.directions.length} direction(s) [${m.directions.map((d) => d.code).join(', ')}], ${m.ecrans.length} écran(s).`);
  } else if (cmd === 'retenir') {
    if (!arg) fin('✖ code de direction attendu (ex. A2)');
    const m = await majConception(ROOT, cDir);
    if (!m.directions.some((d) => d.code === arg)) fin(`✖ direction ${arg} inconnue (${m.directions.map((d) => d.code).join(', ')})`);
    m.retenue = arg;
    m.statut = 'retenue';
    await ecrireJson(path.join(cDir, 'conception.json'), m);
    console.log(`✔ ${slug} : direction ${arg} retenue. Intégrer dans la maquette globale : node harnais/tools/conception.mjs integrer ${slug}`);
  } else if (cmd === 'integrer') {
    const { ecrits, conflits } = await integrer(path.join(ROOT, PROJET), cDir, { forcer: argv.includes('--forcer') });
    ecrits.forEach((f) => console.log(`✔ ${f}`));
    if (conflits.length) {
      conflits.forEach((f) => console.error(`✖ ${f} : déjà modifié par une autre conception intégrée. Composer les deux à la main dans ce fichier (puis --forcer pour les autres écrans).`));
      process.exit(1);
    }
    console.log(`✔ ${slug} intégrée dans ${it.nom}/app/. Si c'est un nouvel écran, ajouter son point d'entrée (menu, onglet, bouton) dans l'écran parent de la maquette globale.`);
  } else fin(`✖ commande inconnue : ${cmd}`, 2);
}
