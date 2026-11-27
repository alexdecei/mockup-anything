// Opérations sur les itérations et les conceptions (maquette globale, intégration) — harnais mockup-anything.
// Ce fichier fait partie du harnais : ne pas le modifier dans un dépôt produit.
import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { relocaliser, arborescence } from './chemins.mjs';
import { copierDossier, lister, lireJson, ecrireJson, chargerConception, titreDe, posix } from './projet.mjs';

/** (Re)construit la maquette globale d'une itération : copie de projet/app/ (chemins recalculés). */
export async function construireGlobale(P, itDir) {
  const de = path.join(P, 'app');
  const vers = path.join(itDir, 'app');
  await rm(vers, { recursive: true, force: true });
  await mkdir(vers, { recursive: true });
  if (existsSync(de)) await copierDossier(de, vers, (t, src, dest) => relocaliser(t, src, dest, arborescence(de, vers)));
}

const injecterMeta = (html, metas) => {
  const bloc = metas.map(([n, v]) => `<meta name="${n}" content="${v}">`).join('\n');
  const propre = html.replace(/<meta name="maquette-(direction|integration)"[^>]*>\n?/g, '');
  return /<meta[^>]*charset[^>]*>/i.test(propre) ? propre.replace(/(<meta[^>]*charset[^>]*>)/i, `$1\n${bloc}`) : propre.replace(/<head[^>]*>/i, (m) => `${m}\n${bloc}`);
};

/**
 * Intègre la direction retenue d'une conception dans la maquette globale de son itération.
 * Chaque écran de la conception est copié à son chemin dans iterations/<it>/app/ (même chemin que dans l'existant),
 * avec <meta name="maquette-direction"> (direction imposée) et <meta name="maquette-integration"> (slug).
 * Refuse d'écraser un écran déjà modifié par une autre intégration (composition à la main), sauf `forcer`.
 */
export async function integrer(P, cDir, { forcer = false } = {}) {
  const itDir = path.dirname(path.dirname(cDir));
  const appIt = path.join(itDir, 'app');
  const appBase = path.join(P, 'app');
  const c = await chargerConception(path.dirname(P), cDir);
  const meta = c.meta;
  if (!meta) throw new Error(`${c.slug} : conception.json manquant`);
  if (!meta.retenue) throw new Error(`${c.slug} : aucune direction retenue (conception.json → retenue)`);
  const dir = c.directions.find((d) => d.code === meta.retenue);
  if (!dir && c.directions.length) throw new Error(`${c.slug} : direction ${meta.retenue} inconnue`);
  if (!existsSync(appIt)) await construireGlobale(P, itDir);

  const ecrans = c.ecrans.map((e) => ({ src: e.fichier, dest: path.join(appIt, e.local) }));
  const cible = (abs) => {
    const e = ecrans.find((x) => x.src === abs);
    if (e) return e.dest;
    return arborescence(appBase, appIt)(abs);
  };
  const conflits = [];
  const ecrits = [];
  for (const e of ecrans) {
    if (existsSync(e.dest) && !forcer) {
      const actuel = await readFile(e.dest, 'utf8');
      const base = path.join(appBase, path.relative(appIt, e.dest));
      const deBase = existsSync(base) ? relocaliser(await readFile(base, 'utf8'), base, e.dest, arborescence(appBase, appIt)) : null;
      const dejaNous = actuel.includes(`<meta name="maquette-integration" content="${c.slug}">`);
      if (!dejaNous && actuel !== deBase) { conflits.push(posix(path.relative(path.dirname(P), e.dest))); continue; }
    }
    let html = relocaliser(await readFile(e.src, 'utf8'), e.src, e.dest, cible);
    html = injecterMeta(html, [...(dir ? [['maquette-direction', dir.nom]] : []), ['maquette-integration', c.slug]]);
    await mkdir(path.dirname(e.dest), { recursive: true });
    await writeFile(e.dest, html);
    ecrits.push(posix(path.relative(path.dirname(P), e.dest)));
  }
  if (!conflits.length) {
    meta.statut = meta.statut === 'livree' ? 'livree' : 'integree';
    await ecrireJson(path.join(cDir, 'conception.json'), meta);
  }
  return { ecrits, conflits };
}

/** Rafraîchit conception.json → directions (code, nom, label ; axe conservé) et ecrans, depuis les écrans HTML. */
export async function majConception(racine, cDir) {
  const c = await chargerConception(racine, cDir);
  const meta = c.meta || {};
  const avant = new Map((meta.directions || []).map((d) => [d.nom, d]));
  meta.directions = c.directionsHtml.map((d) => ({ code: d.code, nom: d.nom, label: d.label, axe: avant.get(d.nom)?.axe || '' }));
  if (!meta.ecran_principal && c.principal) meta.ecran_principal = c.principal.local;
  // Parcours (ordre de lecture) : l'ordre, les titres et les profils déjà écrits sont conservés ;
  // les écrans supprimés sortent, les nouveaux s'ajoutent à la fin (à placer et titrer à la main).
  const presents = new Set(c.ecrans.map((e) => e.local));
  const garde = (meta.ecrans || []).filter((e) => presents.has(e.fichier));
  const connus = new Set(garde.map((e) => e.fichier));
  const rang = (e) => (e.local === meta.ecran_principal ? 0 : /--/.test(e.local) ? 2 : 1);
  const nouveaux = c.ecrans.filter((e) => !connus.has(e.local)).sort((a, b) => rang(a) - rang(b) || a.local.localeCompare(b.local));
  meta.ecrans = [...garde, ...(await Promise.all(nouveaux.map(async (e) => ({ fichier: e.local, titre: await titreDe(e.fichier) }))))];
  await ecrireJson(path.join(cDir, 'conception.json'), meta);
  return meta;
}

/** Ajoute (ou retire) un slug dans iteration.json → conceptions. */
export async function inscrire(itDir, slug, retirer = false) {
  const f = path.join(itDir, 'iteration.json');
  const it = (await lireJson(f)) || { titre: path.basename(itDir), statut: 'en cours', date: new Date().toISOString().slice(0, 10), conceptions: [] };
  it.conceptions = (it.conceptions || []).filter((s) => s !== slug);
  if (!retirer) it.conceptions.push(slug);
  await ecrireJson(f, it);
  return it;
}

export { lister };
