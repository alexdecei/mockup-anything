// Recalcul des chemins relatifs quand un fichier change de place — harnais mockup-anything.
// Ce fichier fait partie du harnais : ne pas le modifier dans un dépôt produit.
import path from 'node:path';

const ABSOLU = /^(?:[a-z][a-z0-9+.-]*:|\/\/|#|\/|\$\{|\{\{)/i;

/**
 * Réécrit les href/src (HTML) et url() (CSS) d'un texte déplacé de `src` vers `dest`.
 * `cible(abs)` peut renvoyer un autre chemin absolu pour la ressource visée
 * (ex. un écran de l'existant remplacé par sa copie dans la maquette globale) ; sinon elle reste où elle est.
 */
export function relocaliser(texte, src, dest, cible = (abs) => abs) {
  const conv = (url) => {
    if (!url || ABSOLU.test(url)) return url;
    const [p, suffixe = ''] = url.split(/(?=[?#])/);
    if (!p) return url;
    const abs = cible(path.resolve(path.dirname(src), p));
    let rel = path.relative(path.dirname(dest), abs).split(path.sep).join('/');
    if (!rel.startsWith('.')) rel = './' + rel;
    return rel + suffixe;
  };
  let out = texte.replace(/(\s(?:href|src)\s*=\s*)(["'])([^"']+)\2/gi, (m, attr, q, url) => `${attr}${q}${conv(url)}${q}`);
  out = out.replace(/url\(\s*(["']?)([^"')]+)\1\s*\)/gi, (m, q, url) => (/^data:/i.test(url) ? m : `url(${q}${conv(url)}${q})`));
  return out;
}

/** Cible « arborescence » : tout ce qui est sous `de` est déplacé sous `vers` (copie d'un dossier entier). */
export const arborescence = (de, vers) => (abs) => (abs === de || abs.startsWith(de + path.sep) ? path.join(vers, path.relative(de, abs)) : abs);
