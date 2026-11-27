// Migration 2.1.0 — harnais mockup-anything. Aucune modification de fichier.
// La 2.1.0 fait de conception.json → ecrans le parcours de la conception (ordre de lecture, titres distincts, profil).
// Les parcours existants sont conservés tels quels ; le contrôle peut désormais signaler des titres en double
// ou un écran absent : défauts attendus, à corriger à la main (ordre et titres = décision de maquettage).
// Ce fichier fait partie du harnais : ne pas le modifier dans un dépôt produit.
import { readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { lister, posix } from '../lib/projet.mjs';

export default async function migrer({ racine, projet = 'projet' }) {
  const idir = path.join(racine, projet, 'iterations');
  const aCompleter = [];
  if (existsSync(idir)) {
    for (const it of await readdir(idir, { withFileTypes: true })) {
      const cdir = path.join(idir, it.name, 'conceptions');
      if (!it.isDirectory() || !existsSync(cdir)) continue;
      for (const c of await readdir(cdir, { withFileTypes: true })) {
        if (!c.isDirectory()) continue;
        const n = (await lister(path.join(cdir, c.name), (f) => f.endsWith('.html'))).length;
        if (n > 1) aCompleter.push(`${posix(path.relative(racine, path.join(cdir, c.name)))} : parcours à ordonner et titrer (conception.json → ecrans : ordre de lecture, titre distinct, profil) ; liens entre écrans à vérifier`);
      }
    }
  }
  return { journal: ['= aucune modification de fichier (parcours : voir « À compléter »)'], aCompleter, correspondances: [], defautsAttendus: [{ type: 'parcours' }] };
}
