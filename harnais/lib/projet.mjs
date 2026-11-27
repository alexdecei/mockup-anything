// Lecture d'un dépôt de maquettes v2 : config, existant, kit, itérations, conceptions — harnais mockup-anything.
// Ce fichier fait partie du harnais : ne pas le modifier dans un dépôt produit.
import { readdir, readFile, writeFile, mkdir, copyFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

export const STATUTS = {
  exploration: 'exploration',
  retenue: 'retenue',
  integree: 'intégrée',
  livree: 'livrée',
};

export const posix = (p) => p.split(path.sep).join('/');

export async function lister(dir, filtre = () => true, out = []) {
  if (!existsSync(dir)) return out;
  for (const e of await readdir(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.') || e.name === 'node_modules') continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) await lister(p, filtre, out);
    else if (filtre(p)) out.push(p);
  }
  return out.sort();
}

export const html = (p) => p.endsWith('.html');

export async function lireJson(f, defaut = null) {
  if (!existsSync(f)) return defaut;
  return JSON.parse(await readFile(f, 'utf8'));
}

export async function ecrireJson(f, o) {
  await mkdir(path.dirname(f), { recursive: true });
  await writeFile(f, JSON.stringify(o, null, 2) + '\n');
}

export async function titreDe(f) {
  const t = (await readFile(f, 'utf8')).match(/<title>([\s\S]*?)<\/title>/i);
  return t ? t[1].trim() : path.basename(f, '.html');
}

export const plateformeDe = (r) => (/(^|\/)mobile(\/|$)/.test(r) ? 'mobile' : 'desktop');

/** Numéro d'itération pour le tri : it2 → 2, it10 → 10. */
export const rangIteration = (nom) => Number((String(nom).match(/(\d+)/) || [0, 0])[1]);

/** Directions déclarées dans un HTML : [{ nom, label, code }] dans l'ordre d'apparition. */
export function directionsHtml(texte) {
  const map = new Map();
  // Les valeurs d'attribut peuvent contenir l'autre guillemet (« Question d'abord ») ou un « > ».
  const VAL = `(?:"([^"]*)"|'([^']*)')`;
  const TAG = new RegExp(`<[a-z](?:[^>"']|"[^"]*"|'[^']*')*\\sdata-variant\\s*=\\s*${VAL}(?:[^>"']|"[^"]*"|'[^']*')*>`, 'gi');
  const attr = (tag, n) => { const x = tag.match(new RegExp(`\\s${n}\\s*=\\s*${VAL}`, 'i')); return x ? (x[1] ?? x[2]) : null; };
  for (const m of texte.matchAll(TAG)) {
    const tag = m[0];
    const noms = (m[1] ?? m[2]).split(/\s+/).filter(Boolean);
    const label = attr(tag, 'data-variant-label');
    const code = attr(tag, 'data-variant-code');
    for (const nom of noms) {
      const d = map.get(nom) || { nom, label: null, code: null };
      if (noms.length === 1) { d.label ||= label || null; d.code ||= code || null; }
      map.set(nom, d);
    }
  }
  const dirs = [...map.values()];
  dirs.forEach((d, i) => { d.code ||= String.fromCharCode(65 + i); d.label ||= d.nom; });
  return dirs;
}

/** Nombre de notes 🟠 (attributs data-note) dans un texte HTML ou JS. */
export const compterNotes = (texte) => (texte.match(/data-note\s*=/g) || []).length;

/**
 * Charge le projet. `racine` = dossier du dépôt ; `dossier` = 'projet' ou 'harnais/exemple/projet'.
 * Renvoie { P, config, app, kit, iterations: [{ nom, dir, meta, globale, conceptions: [...] }] }.
 */
export async function chargerProjet(racine, dossier = 'projet') {
  const P = path.join(racine, dossier);
  const rel = (p) => posix(path.relative(racine, p));
  const config = (await lireJson(path.join(P, 'config.json'))) || {};
  const ecrans = async (dir) => Promise.all((await lister(dir, html)).map(async (f) => ({ fichier: f, href: rel(f), titre: await titreDe(f), plateforme: plateformeDe(rel(f)) })));

  const app = await ecrans(path.join(P, 'app'));
  const kit = await ecrans(path.join(P, 'kit'));
  const iterations = [];
  const idir = path.join(P, 'iterations');
  if (existsSync(idir)) {
    for (const e of (await readdir(idir, { withFileTypes: true })).filter((e) => e.isDirectory() && !e.name.startsWith('.'))) {
      const dir = path.join(idir, e.name);
      const meta = (await lireJson(path.join(dir, 'iteration.json'))) || {};
      const conceptions = [];
      const cdir = path.join(dir, 'conceptions');
      const ordre = meta.conceptions || [];
      const slugs = existsSync(cdir) ? (await readdir(cdir, { withFileTypes: true })).filter((c) => c.isDirectory() && !c.name.startsWith('.')).map((c) => c.name) : [];
      slugs.sort((a, b) => ((ordre.indexOf(a) + 1 || 999) - (ordre.indexOf(b) + 1 || 999)) || a.localeCompare(b));
      for (const slug of slugs) conceptions.push(await chargerConception(racine, path.join(cdir, slug)));
      iterations.push({ nom: e.name, dir, href: rel(dir), meta, globale: await ecrans(path.join(dir, 'app')), conceptions });
    }
  }
  iterations.sort((a, b) => rangIteration(b.nom) - rangIteration(a.nom));
  return { P, config, app, kit, iterations, structure: existsSync(path.join(P, 'structure.md')) };
}

export async function chargerConception(racine, dir) {
  const rel = (p) => posix(path.relative(racine, p));
  const slug = path.basename(dir);
  const meta = (await lireJson(path.join(dir, 'conception.json'))) || null;
  const fichiers = await lister(dir, (f) => /\.(html|js)$/.test(f));
  const ecrans = [];
  let notes = 0;
  const dirsHtml = new Map();
  for (const f of fichiers) {
    const t = await readFile(f, 'utf8');
    notes += compterNotes(t);
    if (f.endsWith('.html')) {
      ecrans.push({ fichier: f, href: rel(f), local: posix(path.relative(dir, f)), titre: await titreDe(f), plateforme: plateformeDe(rel(f)) });
      for (const d of directionsHtml(t)) if (!dirsHtml.has(d.nom)) dirsHtml.set(d.nom, d);
    }
  }
  const readme = path.join(dir, 'README.md');
  const principal = meta?.ecran_principal && ecrans.find((e) => e.local === meta.ecran_principal);
  return {
    slug, dir, href: rel(dir), meta,
    readme: existsSync(readme) ? readme : null,
    readmeTexte: existsSync(readme) ? await readFile(readme, 'utf8') : '',
    ecrans, notes,
    directions: meta?.directions?.length ? meta.directions : [...dirsHtml.values()],
    directionsHtml: [...dirsHtml.values()],
    principal: principal || ecrans.find((e) => !/--/.test(e.local)) || ecrans[0] || null,
  };
}

/** Copie récursive d'un dossier (fichiers texte HTML/CSS relocalisés par `transformer`, les autres copiés tels quels). */
export async function copierDossier(de, vers, transformer) {
  for (const f of await lister(de)) {
    const dest = path.join(vers, path.relative(de, f));
    await mkdir(path.dirname(dest), { recursive: true });
    if (transformer && /\.(html|css)$/.test(f)) await writeFile(dest, transformer(await readFile(f, 'utf8'), f, dest));
    else await copyFile(f, dest);
  }
}

/** Itération ouverte la plus récente (statut ≠ close). */
export const iterationCourante = (projet) => projet.iterations.find((i) => i.meta.statut !== 'close') || null;
