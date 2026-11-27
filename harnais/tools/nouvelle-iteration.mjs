#!/usr/bin/env node
/*
 * Ouvre une itération (dossier, pas de branche) — harnais mockup-anything.
 *   node harnais/tools/nouvelle-iteration.mjs it1 [--titre "…"]
 *   node harnais/tools/nouvelle-iteration.mjs it3 --depuis it2 arretes-verif notifications-socle
 * Crée projet/iterations/<itN>/ : iteration.json, maquette globale (copie de projet/app/).
 * Avec --depuis : clôt l'itération précédente (statut « close ») et y reprend les conceptions non livrées citées
 * (copie de dossier) ; celles qui ont une direction retenue sont réintégrées dans la nouvelle maquette globale.
 * À lancer après une synchronisation de l'existant (skill maquette-sync). Option : --projet <dossier>.
 * Ce fichier fait partie du harnais : ne pas le modifier dans un dépôt produit.
 */
import { existsSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from './serve.mjs';
import { lireJson, ecrireJson, copierDossier } from '../lib/projet.mjs';
import { construireGlobale, integrer } from '../lib/operations.mjs';

const argv = process.argv.slice(2);
const opt = (n) => { const i = argv.indexOf(n); return i > -1 ? argv[i + 1] : null; };
const PROJET = opt('--projet') || 'projet';
const P = path.join(ROOT, PROJET);
const vals = new Set(['--projet', '--depuis', '--titre'].map(opt).filter(Boolean));
const [nom, ...slugs] = argv.filter((a) => !a.startsWith('--') && !vals.has(a));
const depuis = opt('--depuis');
if (!nom || !/^it\d+$/.test(nom)) { console.error('Usage : node harnais/tools/nouvelle-iteration.mjs itN [--depuis itM slug…] [--titre "…"]'); process.exit(2); }
const itDir = path.join(P, 'iterations', nom);
if (existsSync(itDir)) { console.error(`✖ ${nom} existe déjà`); process.exit(1); }
const aujourdhui = new Date().toISOString().slice(0, 10);

if (depuis) {
  const ancien = path.join(P, 'iterations', depuis);
  const meta = await lireJson(path.join(ancien, 'iteration.json'));
  if (!meta) { console.error(`✖ ${depuis} introuvable`); process.exit(1); }
  for (const s of slugs) if (!existsSync(path.join(ancien, 'conceptions', s))) { console.error(`✖ ${depuis}/conceptions/${s} introuvable`); process.exit(1); }
  meta.statut = 'close';
  meta.date_cloture = aujourdhui;
  meta.reprises_vers = nom;
  await ecrireJson(path.join(ancien, 'iteration.json'), meta);
}

await construireGlobale(P, itDir);
await ecrireJson(path.join(itDir, 'iteration.json'), {
  titre: opt('--titre') || `Itération ${nom.slice(2)}`,
  statut: 'en cours',
  date: aujourdhui,
  ...(depuis ? { reprise_de: depuis } : {}),
  entree_globale: '',
  conceptions: slugs,
});

for (const s of slugs) {
  const de = path.join(P, 'iterations', depuis, 'conceptions', s);
  const vers = path.join(itDir, 'conceptions', s);
  await copierDossier(de, vers); // même profondeur : les chemins relatifs restent valides
  const cj = await lireJson(path.join(vers, 'conception.json'));
  if (cj) {
    cj.iteration = nom;
    cj.reprise_de = depuis;
    if (cj.statut === 'integree') cj.statut = 'retenue';
    await ecrireJson(path.join(vers, 'conception.json'), cj);
    if (cj.retenue) {
      const r = await integrer(P, vers);
      if (r.conflits.length) console.error(`⚠ ${s} : intégration à composer à la main (${r.conflits.join(', ')})`);
    }
  }
}
console.log(`✔ ${nom} ouverte${depuis ? ` (${depuis} close ; reprises : ${slugs.join(', ') || 'aucune'})` : ''}. Maquette globale : ${PROJET}/iterations/${nom}/app/. Régénérer le hub : npm run index`);
