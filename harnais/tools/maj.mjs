#!/usr/bin/env node
/*
 * Met à jour le harnais d'un dépôt produit depuis mockup-anything, sans régression — skill maquette-maj.
 * À lancer à la racine du dépôt produit, arbre propre :
 *   npm run maj                                   (source : https://github.com/alexdecei/mockup-anything.git)
 *   node harnais/tools/maj.mjs --source <url ou chemin du modèle>
 *   Dépôt encore en v1 (pas de maj.mjs) : node <modèle>/harnais/tools/maj.mjs --source <modèle>   (depuis la racine du produit)
 * Étapes : 1. récupère le modèle (clone) et lit son CHANGELOG ; 2. AVANT : contrôle complet + captures ;
 *   3. remplace les fichiers du harnais (jamais projet/) ; 4. migrations de structure (harnais/migrations/<version>.mjs) ;
 *   5. APRÈS : hub, contrôle complet + captures, comparaison (défauts nouveaux, écarts visuels sur l'existant et les conceptions) ;
 *   6. pas d'écart : commit « Harnais <version> » ; écart : rapport, pas de commit (arbre laissé modifié pour analyse).
 * Rapport : .shots/maj-rapport.md. Options : --sans-commit · --seuil <% pixels> (défaut 0.2).
 * Ce fichier fait partie du harnais : ne pas le modifier dans un dépôt produit.
 */
import { readFile, writeFile, mkdir, rm, cp, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { execSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(n); return i > -1 ? argv[i + 1] : d; };
const CIBLE = process.cwd();
const SOURCE = opt('--source', 'https://github.com/alexdecei/mockup-anything.git');
const SEUIL = Number(opt('--seuil', '0.2'));
const FICHIERS = ['harnais', '.claude/skills', 'CLAUDE.md', 'README.md', 'CHANGELOG.md', 'package.json', 'package-lock.json', '.gitignore'];
const sh = (cmd, cwd = CIBLE) => execSync(cmd, { cwd, stdio: ['ignore', 'pipe', 'pipe'] }).toString().trim();
const log = (...a) => console.log(...a);
const stop = (msg) => { console.error('✖ ' + msg); process.exit(1); };
const cmpVersion = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); return 0; };
const lireVersion = async (dir) => (existsSync(path.join(dir, 'harnais/VERSION')) ? (await readFile(path.join(dir, 'harnais/VERSION'), 'utf8')).split('\n')[0].trim() : '1.0.0');
const hash = async (f) => (existsSync(f) ? createHash('sha1').update(await readFile(f)).digest('hex') : '');

// ---------- 0. Préconditions ----------
if (!existsSync(path.join(CIBLE, 'projet')) || !existsSync(path.join(CIBLE, 'harnais'))) stop('lancer à la racine d\'un dépôt produit (dossiers projet/ et harnais/).');
if (sh('git status --porcelain')) stop('arbre non propre : commit ou stash d\'abord.');
if (/mockup-anything(\.git)?$/.test((() => { try { return sh('git remote get-url origin'); } catch { return ''; } })())) stop('ceci est le dépôt modèle : la mise à jour se lance dans un dépôt produit.');
const vLocale = await lireVersion(CIBLE);

// ---------- 1. Modèle ----------
const TMP = path.join(tmpdir(), `mockup-maj-${Date.now()}`);
const MODELE = path.join(TMP, 'modele');
await mkdir(TMP, { recursive: true });
const src = existsSync(SOURCE) ? pathToFileURL(path.resolve(SOURCE)).href : SOURCE;
const clone = spawnSync('git', ['clone', '--quiet', '--depth', '1', src, MODELE], { stdio: 'inherit' });
if (clone.status) stop(`clone impossible : ${SOURCE}`);
// L'outil lui-même se met à jour : si le modèle a une autre version de maj.mjs, c'est elle qui fait le travail.
const outilModele = path.join(MODELE, 'harnais/tools/maj.mjs');
if (!process.env.MOCKUP_MAJ_RELANCE && existsSync(outilModele) && (await hash(outilModele)) !== (await hash(new URL(import.meta.url)))) {
  log('… maj.mjs du modèle plus récent : relance avec celui-ci');
  const r = spawnSync(process.execPath, [outilModele, ...argv], { cwd: CIBLE, stdio: 'inherit', env: { ...process.env, MOCKUP_MAJ_RELANCE: '1' } });
  await rm(TMP, { recursive: true, force: true }).catch(() => {});
  process.exit(r.status ?? 1);
}
const vModele = await lireVersion(MODELE);
const sha = sh('git rev-parse --short HEAD', MODELE);
const versionLocaleComplete = existsSync(path.join(CIBLE, 'harnais/VERSION')) ? await readFile(path.join(CIBLE, 'harnais/VERSION'), 'utf8') : '';
if (versionLocaleComplete.includes(`modele: ${sha}`)) { log(`✔ Harnais déjà à jour (${vModele}, mockup-anything@${sha}).`); process.exit(0); }
log(`Harnais local ${vLocale} → modèle ${vModele} (mockup-anything@${sha})`);
const changelog = existsSync(path.join(MODELE, 'CHANGELOG.md')) ? await readFile(path.join(MODELE, 'CHANGELOG.md'), 'utf8') : '';
const nouveautes = changelog.split(/^## /m).slice(1).filter((b) => { const v = (b.match(/^\[?(\d+\.\d+\.\d+)/) || [])[1]; return v && cmpVersion(v, vLocale) > 0; }).map((b) => '## ' + b.trim());
if (nouveautes.length) log('\n' + nouveautes.join('\n\n') + '\n');

// ---------- 2. AVANT ----------
const lancerCheck = (dossier) => {
  log(`… contrôle ${dossier === 'avant' ? 'AVANT' : 'APRÈS'} (peut prendre quelques minutes)`);
  spawnSync(process.execPath, ['harnais/tools/check.mjs'], { cwd: CIBLE, stdio: ['ignore', 'ignore', 'inherit'] });
  return cp(path.join(CIBLE, '.shots'), path.join(TMP, dossier), { recursive: true }).catch(() => mkdir(path.join(TMP, dossier), { recursive: true }));
};
await lancerCheck('avant');
const rapportAvant = JSON.parse(await readFile(path.join(TMP, 'avant/rapport.json'), 'utf8').catch(() => '{"defauts":[],"captures":[]}'));

// ---------- 3. Fichiers du harnais ----------
const pkgAvant = (await hash(path.join(CIBLE, 'package.json'))) + (await hash(path.join(CIBLE, 'package-lock.json')));
for (const f of FICHIERS) {
  await rm(path.join(CIBLE, f), { recursive: true, force: true });
  if (existsSync(path.join(MODELE, f))) await cp(path.join(MODELE, f), path.join(CIBLE, f), { recursive: true });
}
await writeFile(path.join(CIBLE, 'harnais/VERSION'), `${vModele}\nmodele: ${sha}\n`);
if ((await hash(path.join(CIBLE, 'package.json'))) + (await hash(path.join(CIBLE, 'package-lock.json'))) !== pkgAvant) {
  log('… npm install (package.json modifié)');
  spawnSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['install', '--no-audit', '--no-fund'], { cwd: CIBLE, stdio: 'inherit', shell: process.platform === 'win32' });
}

// ---------- 4. Migrations ----------
const journal = [];
const aCompleter = [];
const correspondances = [];
const defautsAttendus = [];
const mdir = path.join(CIBLE, 'harnais/migrations');
const migrations = existsSync(mdir) ? (await readdir(mdir)).filter((f) => /^\d+\.\d+\.\d+\.mjs$/.test(f)).map((f) => f.replace(/\.mjs$/, '')).filter((v) => cmpVersion(v, vLocale) > 0 && cmpVersion(v, vModele) <= 0).sort(cmpVersion) : [];
for (const v of migrations) {
  log(`… migration ${v}`);
  const r = await (await import(pathToFileURL(path.join(mdir, v + '.mjs')).href)).default({ racine: CIBLE });
  journal.push(`### Migration ${v}`, ...r.journal);
  aCompleter.push(...(r.aCompleter || []));
  correspondances.push(...(r.correspondances || []));
  defautsAttendus.push(...(r.defautsAttendus || []));
}

// ---------- 5. APRÈS ----------
spawnSync(process.execPath, ['harnais/tools/build-index.mjs'], { cwd: CIBLE, stdio: 'inherit' });
await lancerCheck('apres');
const rapportApres = JSON.parse(await readFile(path.join(TMP, 'apres/rapport.json'), 'utf8').catch(() => '{"defauts":[],"captures":[]}'));

const norm = (f) => { for (const [a, b] of correspondances) if (f === a || f.startsWith(a + '/')) return b + f.slice(a.length); return f; };
const cle = (d) => `${norm(d.fichier)}|${d.type}|${d.message.replace(/l\.\d+/g, 'l.?').replace(/^\[[^\]]+\] /, '')}`;
const avantCles = new Set(rapportAvant.defauts.map(cle));
const attendu = (d) => defautsAttendus.some((x) => x.type === d.type && (!x.fichier || norm(d.fichier).startsWith(x.fichier)));
const nouveaux = rapportApres.defauts.filter((d) => !avantCles.has(cle(d)) && !attendu(d));
const tolere = rapportApres.defauts.filter((d) => !avantCles.has(cle(d)) && attendu(d));

// Captures : même écran et même direction (nom), avant et après.
const nomDir = (s) => (s.direction ? s.direction.replace(/^[A-Z]\d* · /, '') : '');
// Seules les maquettes (projet/) sont comparées : le hub est l'habillage du harnais, régénéré à chaque mise à jour.
const maquette = (s) => /^projet\//.test(norm(s.ecran)) && !/notes 🟠|barre/.test(s.direction || '');
const cleShot = (s) => `${norm(s.ecran)}|${s.plateforme || ''}|${nomDir(s)}`;
const shotsAvant = new Map(rapportAvant.captures.filter(maquette).map((s) => [cleShot(s), s]));
const comparables = rapportApres.captures.filter((s) => maquette(s) && shotsAvant.has(cleShot(s)));
const disparues = [...shotsAvant.keys()].filter((k) => !rapportApres.captures.some((s) => maquette(s) && cleShot(s) === k));
const ecarts = [];
if (comparables.length) {
  let chromium;
  try { ({ chromium } = await import(pathToFileURL(path.join(CIBLE, 'node_modules/playwright/index.mjs')).href)); } catch { ({ chromium } = await import('playwright')); }
  const b = await chromium.launch().catch(() => chromium.launch({ channel: 'chrome' }));
  const page = await b.newPage();
  for (const s of comparables) {
    const a = await readFile(path.join(TMP, 'avant', path.basename(shotsAvant.get(cleShot(s)).capture)));
    const n = await readFile(path.join(TMP, 'apres', path.basename(s.capture)));
    if (a.equals(n)) continue;
    const diff = await page.evaluate(async ([x, y]) => {
      const img = (d) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = 'data:image/png;base64,' + d; });
      const [p, q] = await Promise.all([img(x), img(y)]);
      if (p.width !== q.width || p.height !== q.height) return { taille: `${p.width}×${p.height} → ${q.width}×${q.height}`, pct: 100 };
      const c = document.createElement('canvas'); c.width = p.width; c.height = p.height;
      const g = c.getContext('2d');
      g.drawImage(p, 0, 0); const d1 = g.getImageData(0, 0, c.width, c.height).data;
      g.drawImage(q, 0, 0); const d2 = g.getImageData(0, 0, c.width, c.height).data;
      let k = 0; for (let i = 0; i < d1.length; i += 4) if (Math.abs(d1[i] - d2[i]) + Math.abs(d1[i + 1] - d2[i + 1]) + Math.abs(d1[i + 2] - d2[i + 2]) > 30) k++;
      return { pct: (100 * k) / (d1.length / 4) };
    }, [a.toString('base64'), n.toString('base64')]);
    if (diff.pct > SEUIL) ecarts.push({ ecran: s.ecran, direction: s.direction, ...diff });
  }
  await b.close();
}

// ---------- 6. Rapport et commit ----------
const ok = !nouveaux.length && !ecarts.length && !disparues.length;
const md = [
  `# Mise à jour du harnais — ${vLocale} → ${vModele} (mockup-anything@${sha})`, '',
  ok ? '## ✅ Aucune régression' : '## ❌ Écarts : pas de commit', '',
  `- Contrôle avant : ${rapportAvant.defauts.length} défaut(s) ; après : ${rapportApres.defauts.length} défaut(s).`,
  `- Captures comparées : ${comparables.length} ; écarts visuels > ${SEUIL} % : ${ecarts.length} ; disparues : ${disparues.length} ; nouvelles (hub, maquettes globales, notes) : ${rapportApres.captures.length - comparables.length}.`,
  '',
  ...(nouveaux.length ? ['## Défauts nouveaux', ...nouveaux.map((d) => `- ${d.fichier} · **${d.type}** — ${d.message}`), ''] : []),
  ...(ecarts.length ? ['## Écarts visuels', ...ecarts.map((e) => `- ${e.ecran}${e.direction ? ' · ' + e.direction : ''} : ${e.taille || e.pct.toFixed(2) + ' % de pixels'}`), ''] : []),
  ...(disparues.length ? ['## Captures disparues', ...disparues.map((k) => `- ${k}`), ''] : []),
  ...(tolere.length ? ['## Défauts attendus de la migration (à compléter, non bloquants)', ...tolere.map((d) => `- ${d.fichier} · **${d.type}** — ${d.message}`), ''] : []),
  ...(aCompleter.length ? ['## À compléter', ...aCompleter.map((x) => `- ${x}`), ''] : []),
  ...(journal.length ? ['## Journal', ...journal.map((x) => (x.startsWith('#') ? x : `- ${x}`)), ''] : []),
  ...(nouveautes.length ? ['## Nouveautés du modèle', ...nouveautes, ''] : []),
].join('\n');
await mkdir(path.join(CIBLE, '.shots'), { recursive: true });
await writeFile(path.join(CIBLE, '.shots/maj-rapport.md'), md);
log('\n' + md);
await rm(TMP, { recursive: true, force: true }).catch(() => {});

if (!ok) { console.error('✖ Écarts détectés : rien n\'est commité. Analyser .shots/maj-rapport.md (annuler : git checkout -- . && git clean -fd).'); process.exit(1); }
if (argv.includes('--sans-commit')) { log('ℹ --sans-commit : modifications laissées dans l\'arbre.'); process.exit(0); }
sh('git add -A');
spawnSync('git', ['commit', '--quiet', '-m', `Harnais ${vModele}`, '-m', `mockup-anything@${sha} ; contrôle avant ${rapportAvant.defauts.length} / après ${rapportApres.defauts.length} défaut(s) ; ${comparables.length} capture(s) comparée(s), aucun écart.${aCompleter.length ? '\nÀ compléter : ' + aCompleter.join(' ; ') : ''}`], { cwd: CIBLE, stdio: 'inherit' });
log(`✔ Commit « Harnais ${vModele} ». Pousser : git push origin main`);
