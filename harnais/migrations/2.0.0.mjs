// Migration de structure v1 → v2 — harnais mockup-anything. Idempotente : relancée, elle ne refait rien.
//   projet/conceptions/<slug>/ (branches itN)  →  projet/iterations/<itN>/conceptions/<slug>/ (tout sur main)
//   README.md avec front matter                 →  conception.json + README.md sans front matter
//   directions sans code                        →  data-variant-code="A1", "B1"… posé dans les écrans
//   + iteration.json, maquette globale (copie de l'existant), structure.md d'amorce, projet/README.md v2
// Appelée par harnais/tools/maj.mjs : export default async ({ racine, projet }) → { journal, aCompleter, correspondances, defautsAttendus }.
// Ce fichier fait partie du harnais : ne pas le modifier dans un dépôt produit.
import { readFile, writeFile, rm, readdir, copyFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { relocaliser, arborescence } from '../lib/chemins.mjs';
import { lister, lireJson, ecrireJson, copierDossier, directionsHtml, titreDe, posix } from '../lib/projet.mjs';
import { construireGlobale } from '../lib/operations.mjs';

function frontMatter(texte) {
  const m = texte.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  const o = {};
  if (m) for (const l of m[1].split(/\r?\n/)) {
    const k = l.match(/^([a-z_]+):\s*(.*?)\s*(#.*)?$/i);
    if (k) o[k[1]] = k[2];
  }
  return { meta: o, corps: m ? texte.slice(m[0].length) : texte };
}

const STATUT = { exploration: 'exploration', retenue: 'retenue', 'livrée': 'livree', livree: 'livree', 'intégrée': 'integree', integree: 'integree' };

export default async function migrer({ racine, projet = 'projet' }) {
  const P = path.join(racine, projet);
  const rel = (p) => posix(path.relative(racine, p));
  const journal = [];
  const aCompleter = [];
  const correspondances = [];
  const defautsAttendus = [];
  const aujourdhui = new Date().toISOString().slice(0, 10);
  const iterations = new Map();

  // 1. Conceptions v1 → iterations/<itN>/conceptions/<slug>
  const v1 = path.join(P, 'conceptions');
  if (existsSync(v1)) {
    for (const e of (await readdir(v1, { withFileTypes: true })).filter((x) => x.isDirectory() && !x.name.startsWith('.'))) {
      const src = path.join(v1, e.name);
      const readme = path.join(src, 'README.md');
      const { meta, corps } = existsSync(readme) ? frontMatter(await readFile(readme, 'utf8')) : { meta: {}, corps: '' };
      const it = /^it\d+$/.test(meta.iteration || '') ? meta.iteration : 'it1';
      const dest = path.join(P, 'iterations', it, 'conceptions', e.name);
      if (existsSync(dest)) { journal.push(`= ${rel(dest)} existe déjà : ${rel(src)} non déplacé`); continue; }
      await copierDossier(src, dest, (t, s, d) => relocaliser(t, s, d, arborescence(src, dest)));
      correspondances.push([rel(src), rel(dest)]);

      // Codes de direction : ordre d'apparition sur l'ensemble des écrans, posés explicitement dans le HTML.
      const ecrans = await lister(dest, (f) => f.endsWith('.html'));
      const ordre = new Map();
      for (const f of ecrans) for (const d of directionsHtml(await readFile(f, 'utf8'))) if (!ordre.has(d.nom)) ordre.set(d.nom, d);
      let i = 0;
      for (const d of ordre.values()) { d.code = /^[A-Z]\d+$/.test(d.code || '') ? d.code : `${String.fromCharCode(65 + i)}1`; i++; }
      for (const f of ecrans) {
        const t = await readFile(f, 'utf8');
        const n = t.replace(/<([a-z][\w-]*)([^>]*\sdata-variant\s*=\s*(["'])([^"'\s]+)\3[^>]*)>/gi, (m, tag, attrs, q, nom) => {
          if (/data-variant-code\s*=/.test(attrs) || !ordre.has(nom)) return m;
          return `<${tag}${attrs.replace(/(\sdata-variant\s*=\s*(["'])[^"']+\2)/i, `$1 data-variant-code="${ordre.get(nom).code}"`)}>`;
        });
        if (n !== t) await writeFile(f, n);
      }

      if (existsSync(readme)) await writeFile(path.join(dest, 'README.md'), corps.replace(/^\s+/, ''));
      const principal = ecrans.map((f) => posix(path.relative(dest, f))).find((f) => !/--/.test(f)) || (ecrans[0] && posix(path.relative(dest, ecrans[0]))) || '';
      const listeEcrans = [];
      for (const f of ecrans) listeEcrans.push({ fichier: posix(path.relative(dest, f)), titre: await titreDe(f) });
      listeEcrans.sort((a, b) => (a.fichier === principal ? -1 : b.fichier === principal ? 1 : 0));
      await ecrireJson(path.join(dest, 'conception.json'), {
        titre: meta.titre || e.name,
        slug: e.name,
        iteration: it,
        statut: STATUT[meta.statut] || 'exploration',
        document_conception: meta.document_conception || '',
        elements: (meta.elements || '').split(/\s*,\s*/).filter(Boolean),
        emplacement: { module: '', ecran: '', entree: '', fichier_app: '' },
        ecran_principal: principal,
        directions: [...ordre.values()].map((d) => ({ code: d.code, nom: d.nom, label: d.label, axe: '' })),
        retenue: null,
        ecrans: listeEcrans,
        migre_depuis: 'v1 (projet/conceptions/)',
      });
      if (!iterations.has(it)) iterations.set(it, []);
      iterations.get(it).push(e.name);
      aCompleter.push(`${rel(dest)} : emplacement (module, écran, point d'entrée) à renseigner depuis structure.md`);
      defautsAttendus.push({ type: 'emplacement', fichier: rel(dest) });
      journal.push(`→ ${rel(src)} → ${rel(dest)} (${ordre.size} direction(s) : ${[...ordre.values()].map((d) => d.code).join(', ') || 'aucune'})`);
      await rm(src, { recursive: true, force: true });
    }
    if (!(await readdir(v1)).length) await rm(v1, { recursive: true, force: true });
  }

  // 2. iteration.json et maquette globale de chaque itération
  const idir = path.join(P, 'iterations');
  if (existsSync(idir)) {
    for (const e of (await readdir(idir, { withFileTypes: true })).filter((x) => x.isDirectory())) {
      const itDir = path.join(idir, e.name);
      const f = path.join(itDir, 'iteration.json');
      const meta = (await lireJson(f)) || { titre: `Itération ${e.name.replace(/^it/, '')}`, statut: 'en cours', date: aujourdhui, entree_globale: '', conceptions: [] };
      const avant = JSON.stringify(meta);
      for (const s of iterations.get(e.name) || []) if (!meta.conceptions.includes(s)) meta.conceptions.push(s);
      if (JSON.stringify(meta) !== avant || !existsSync(f)) { await ecrireJson(f, meta); journal.push(`→ ${rel(f)}`); }
      if (!existsSync(path.join(itDir, 'app'))) { await construireGlobale(P, itDir); journal.push(`→ ${rel(path.join(itDir, 'app'))} (maquette globale = copie de l'existant)`); }
    }
  }

  // 3. structure.md d'amorce (à compléter par maquette-sync / maquette-init)
  const structure = path.join(P, 'structure.md');
  if (!existsSync(structure)) {
    const config = (await lireJson(path.join(P, 'config.json'))) || {};
    const app = await lister(path.join(P, 'app'), (f) => f.endsWith('.html'));
    let t = await readFile(path.join(racine, 'harnais/modeles/structure.md'), 'utf8');
    t = t.replace('<nom>', config.application?.nom || 'application');
    const lignes = [];
    for (const f of app) lignes.push(`| 🟠 | 🟠 | ${await titreDe(f)} | 🟠 | 🟠 | \`${posix(path.relative(path.join(P, 'app'), f))}\` |`);
    t = t.replace('| | | | liste / fiche / formulaire / paramétrage / tableau de bord | | |', lignes.join('\n') || '| 🟠 | | | | | |');
    t += '\n> Amorce créée par la migration v2 (' + aujourdhui + ') à partir des fichiers de `projet/app/` : à compléter (skill maquette-sync, ou à la main avec sources).\n';
    await writeFile(structure, t);
    aCompleter.push(`${rel(structure)} : arborescence à compléter (familles, modules, écrans, points d'entrée)`);
    journal.push(`→ ${rel(structure)} (amorce)`);
  }

  // 4. projet/README.md v2
  const modele = path.join(racine, 'harnais/modeles/projet-README.md');
  if (existsSync(modele)) {
    const cible = path.join(P, 'README.md');
    const nouveau = await readFile(modele, 'utf8');
    if (!existsSync(cible) || (await readFile(cible, 'utf8')) !== nouveau) { await copyFile(modele, cible); journal.push(`→ ${rel(cible)} (v2)`); }
  }

  if (!journal.length) journal.push('= structure déjà en v2 : rien à faire');
  return { journal, aCompleter, correspondances, defautsAttendus };
}
