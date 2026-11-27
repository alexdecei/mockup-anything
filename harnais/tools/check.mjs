#!/usr/bin/env node
/*
 * Vérification des maquettes — harnais mockup-anything.
 *   npm run check                                               → existant + itérations en cours + hub
 *   npm run check -- projet/iterations/it2/conceptions/<slug>  → une conception
 *   npm run check -- projet/iterations/it2                      → une itération (maquette globale + conceptions)
 * Options : --projet <dossier> (défaut : projet) · --sans-captures · --sans-axe · --sans-navigateur
 * Contrôles :
 *   structure   : structure.md, iteration.json, conception.json (titre, emplacement, directions), README.md
 *   statiques   : couleurs / polices en dur hors kit, lorem ipsum, variants.js chargé
 *   navigateur  : console, ressources introuvables, accessibilité axe-core (seuil de config.json),
 *                 étiquettes de notes 🟠 dans l'écran, accessibilité du hub et de la barre mockup-anything
 *   captures    : .shots/<écran>__<code direction>.png (+ __notes.png), au format de la plateforme
 * Sortie : .shots/rapport.md et .shots/rapport.json ; code de sortie 1 s'il y a des défauts.
 * Ce fichier fait partie du harnais : ne pas le modifier dans un dépôt produit.
 */
import { readdir, readFile, mkdir, writeFile, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { serve, ROOT } from './serve.mjs';
import { lister, lireJson, directionsHtml, posix } from '../lib/projet.mjs';

const argv = process.argv.slice(2);
const flag = (n) => argv.includes(n);
const opt = (n, d) => { const i = argv.indexOf(n); return i > -1 ? argv[i + 1] : d; };
const PROJET = opt('--projet', 'projet');
const P = path.join(ROOT, PROJET);
const HUB = path.dirname(P);
const optionValues = new Set([opt('--projet')].filter(Boolean));
const targets = argv.filter((a) => !a.startsWith('--') && !optionValues.has(a));
const SHOTS = path.join(ROOT, '.shots');

const DEFAULT_CONFIG = {
  plateformes: { desktop: { viewport: [1440, 900] }, mobile: { viewport: [390, 844] } },
  accessibilite: { seuil_axe: ['serious', 'critical'] },
  lint: { exclusions: [] },
};

const defects = [];
const shots = [];
const knownIssues = [];
const add = (fichier, type, message) => defects.push({ fichier, type, message });
const rel = (p) => posix(path.relative(ROOT, p));

async function loadConfig() {
  const f = path.join(P, 'config.json');
  if (!existsSync(f)) {
    console.warn(`⚠ ${rel(f)} absent : valeurs par défaut (lancer le skill maquette-init).`);
    return DEFAULT_CONFIG;
  }
  const c = JSON.parse(await readFile(f, 'utf8'));
  return {
    ...DEFAULT_CONFIG, ...c,
    plateformes: { ...DEFAULT_CONFIG.plateformes, ...(c.plateformes || {}) },
    accessibilite: { ...DEFAULT_CONFIG.accessibilite, ...(c.accessibilite || {}) },
    lint: { ...DEFAULT_CONFIG.lint, ...(c.lint || {}) },
  };
}

// ---------- Périmètre ----------
async function iterationsOuvertes() {
  const idir = path.join(P, 'iterations');
  if (!existsSync(idir)) return [];
  const out = [];
  for (const e of await readdir(idir, { withFileTypes: true })) {
    if (!e.isDirectory() || e.name.startsWith('.')) continue;
    const meta = await lireJson(path.join(idir, e.name, 'iteration.json'), {});
    if (meta.statut !== 'close') out.push(path.join(idir, e.name));
  }
  return out;
}

const dedans = (f, d) => f === d || f.startsWith(d + path.sep);

// ---------- Contrôles de structure ----------
async function structureChecks(scope, defaut) {
  if (defaut && !existsSync(path.join(P, 'structure.md'))) add(rel(path.join(P, 'structure.md')), 'structure', 'structure.md manquant : arborescence de l\'application (familles, modules, écrans), écrit par maquette-init / maquette-sync');
  const idir = path.join(P, 'iterations');
  if (existsSync(path.join(P, 'conceptions'))) add(rel(path.join(P, 'conceptions')), 'structure', 'dossier v1 projet/conceptions/ : lancer la migration (skill maquette-maj)');
  if (!existsSync(idir)) return;
  for (const it of await readdir(idir, { withFileTypes: true })) {
    if (!it.isDirectory() || it.name.startsWith('.')) continue;
    const itDir = path.join(idir, it.name);
    const concerne = (d) => scope.some((s) => dedans(d, s) || dedans(s, d));
    if (!concerne(itDir)) continue;
    const meta = await lireJson(path.join(itDir, 'iteration.json'));
    if (!meta) add(rel(itDir), 'structure', 'iteration.json manquant (titre, statut, date, conceptions)');
    const cdir = path.join(itDir, 'conceptions');
    if (!existsSync(cdir)) continue;
    for (const c of await readdir(cdir, { withFileTypes: true })) {
      if (!c.isDirectory() || c.name.startsWith('.')) continue;
      const dir = path.join(cdir, c.name);
      if (!concerne(dir)) continue;
      const r = rel(dir);
      if (!existsSync(path.join(dir, 'README.md'))) add(r, 'structure', 'README.md manquant (brief, états, directions, ajouts 🟠, questions)');
      let cj = null;
      try { cj = await lireJson(path.join(dir, 'conception.json')); } catch (e) { add(r, 'structure', 'conception.json invalide : ' + e.message); continue; }
      if (!cj) { add(r, 'structure', 'conception.json manquant (titre, emplacement, statut, directions)'); continue; }
      if (!cj.titre) add(r, 'structure', 'conception.json : titre manquant');
      if (!cj.emplacement?.module || !cj.emplacement?.ecran)
        add(r, 'emplacement', 'conception sans emplacement : situer le module et l\'écran dans projet/structure.md (demander à la PM si ce n\'est pas évident) et les écrire dans conception.json → emplacement');
      if (cj.emplacement?.fichier_app && !existsSync(path.join(P, 'app', cj.emplacement.fichier_app)))
        add(r, 'emplacement', `emplacement.fichier_app introuvable dans projet/app/ : ${cj.emplacement.fichier_app}`);
      if (cj.ecran_principal && !existsSync(path.join(dir, cj.ecran_principal))) add(r, 'structure', `ecran_principal introuvable : ${cj.ecran_principal}`);
      // Directions déclarées vs directions présentes dans les écrans.
      const dirsHtml = new Map();
      for (const f of await lister(dir, (x) => x.endsWith('.html'))) for (const d of directionsHtml(await readFile(f, 'utf8'))) if (!dirsHtml.has(d.nom)) dirsHtml.set(d.nom, d);
      const declarees = cj.directions || [];
      for (const d of declarees) {
        const h = dirsHtml.get(d.nom);
        if (!h) add(r, 'directions', `direction ${d.code} « ${d.nom} » déclarée dans conception.json mais absente des écrans`);
        else if (h.code !== d.code) add(r, 'directions', `direction « ${d.nom} » : code ${h.code} dans les écrans, ${d.code} dans conception.json`);
      }
      for (const h of dirsHtml.values()) if (!declarees.some((d) => d.nom === h.nom)) add(r, 'directions', `direction ${h.code} « ${h.nom} » présente dans les écrans mais absente de conception.json`);
      const codes = declarees.map((d) => d.code);
      if (new Set(codes).size !== codes.length) add(r, 'directions', 'codes de direction en double : ' + codes.join(', '));
      for (const d of declarees) if (!/^[A-Z]\d+$/.test(d.code || '')) add(r, 'directions', `code « ${d.code} » : attendu lettre + révision (A1, B1, A2…)`);
      if (cj.retenue && !declarees.some((d) => d.code === cj.retenue)) add(r, 'directions', `direction retenue ${cj.retenue} inconnue`);
      // Parcours : conception.json → ecrans = les écrans dans l'ordre de lecture, numérotés dans la barre.
      const parcours = Array.isArray(cj.ecrans) ? cj.ecrans : [];
      const ecransHtml = (await lister(dir, (x) => x.endsWith('.html'))).map((f) => posix(path.relative(dir, f)));
      if (ecransHtml.length > 1) {
        for (const f of ecransHtml) if (!parcours.some((e) => e.fichier === f)) add(r, 'parcours', `écran ${f} absent du parcours (conception.json → ecrans) : le placer dans l'ordre de lecture`);
        const vus = new Map();
        for (const e of parcours) {
          const fichier = String(e.fichier || '');
          if (/[?#]/.test(fichier)) add(r, 'parcours', `« ${fichier} » : une direction n'est pas un écran du parcours (pas de ?v= ni d'ancre) ; les directions se choisissent dans la barre`);
          else if (!ecransHtml.includes(fichier)) add(r, 'parcours', `écran du parcours introuvable : ${fichier}`);
          if (vus.has(fichier.replace(/[?#].*$/, ''))) add(r, 'parcours', `écran ${fichier} présent deux fois dans le parcours`);
          vus.set(fichier.replace(/[?#].*$/, ''), true);
        }
        const titres = parcours.map((e) => String(e.titre || '').trim());
        if (titres.some((t) => !t)) add(r, 'parcours', 'écran du parcours sans titre');
        const doubles = [...new Set(titres.filter((t, i) => t && titres.indexOf(t) !== i))];
        if (doubles.length) add(r, 'parcours', `titres identiques dans le parcours (on croit voir le même écran) : « ${doubles.join(' », « ')} » ; donner à chaque étape un titre qui dit ce qu'elle montre`);
      }
    }
  }
}

// ---------- Contrôles statiques ----------
const COLOR_RE = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\s*\(/;
const DECL_RE = /([a-zA-Z-]+)\s*:\s*([^;{}]+)/g;
function lineOf(text, index) { return text.slice(0, index).split('\n').length; }

function lintCss(css, file, offset, fullText) {
  for (const m of css.matchAll(DECL_RE)) {
    const prop = m[1].toLowerCase();
    const value = m[2].trim();
    if (prop.startsWith('--')) continue;
    const line = lineOf(fullText, offset + m.index);
    if (COLOR_RE.test(value)) add(file, 'style-en-dur', `l.${line} « ${prop}: ${value.slice(0, 60)} » → utiliser une variable du kit`);
    else if (prop === 'font-family' && !/^var\(/.test(value) && !/^(inherit|initial|unset)$/.test(value))
      add(file, 'style-en-dur', `l.${line} « font-family: ${value.slice(0, 60)} » → police du kit`);
  }
  for (const m of css.matchAll(/(--[a-zA-Z0-9-]+)\s*:\s*([^;{}]+)/g)) {
    if (COLOR_RE.test(m[2])) add(file, 'style-en-dur', `l.${lineOf(fullText, offset + m.index)} variable locale « ${m[1]} » en dur → la définir dans projet/kit/`);
  }
}

async function staticChecks(files, config) {
  const excl = (config.lint.exclusions || []).map((e) => e.replace(/\/$/, ''));
  for (const f of files) {
    const r = rel(f);
    if (!dedans(f, P)) continue; // hub : direction artistique de l'outil, hors kit
    if (excl.some((e) => r === e || r.startsWith(e + '/'))) continue;
    if (r.startsWith(`${PROJET}/kit/`)) continue; // le kit est la source des valeurs brutes
    if (!/\.(html|css)$/.test(f)) continue;
    const text = await readFile(f, 'utf8');
    if (f.endsWith('.css')) lintCss(text, r, 0, text);
    else {
      for (const m of text.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)) lintCss(m[1], r, m.index + m[0].indexOf(m[1]), text);
      for (const m of text.matchAll(/\sstyle\s*=\s*"([^"]*)"/gi)) lintCss(m[1], r, m.index, text);
      for (const m of text.matchAll(/\sstyle\s*=\s*'([^']*)'/gi)) lintCss(m[1], r, m.index, text);
      if (/lorem\s+ipsum/i.test(text)) add(r, 'contenu', 'lorem ipsum → libellés et données métier fictives');
      if (!/assets\/variants\.js/.test(text)) add(r, 'structure', 'variants.js non chargé (barre de directions et notes absente)');
    }
  }
}

// ---------- Contrôles navigateur ----------
async function launchBrowser() {
  let chromium;
  try { ({ chromium } = await import('playwright')); }
  catch { throw new Error('Playwright absent : lancer « npm run setup ».'); }
  try { return await chromium.launch(); }
  catch (e1) {
    try { return await chromium.launch({ channel: 'chrome' }); }
    catch { throw new Error('Navigateur introuvable : lancer « npx playwright install chromium ».\n' + e1.message.split('\n')[0]); }
  }
}

async function loadAxe() {
  try {
    const m = await import('@axe-core/playwright');
    return m.AxeBuilder || m.default?.default || m.default;
  } catch { return null; }
}

const platformOf = (r) => (/(^|\/)mobile(\/|$)/.test(r) ? 'mobile' : 'desktop');
// Une copie de l'existant dans une maquette globale hérite des écarts acceptés de l'existant.
const versExistant = (r) => r.replace(new RegExp(`^${PROJET.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/iterations/[^/]+/app/`), `${PROJET}/app/`);
const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function browserChecks(htmlFiles, config) {
  const browser = await launchBrowser();
  const AxeBuilder = flag('--sans-axe') ? null : await loadAxe();
  if (!flag('--sans-axe') && !AxeBuilder) console.warn('⚠ @axe-core/playwright absent : accessibilité non vérifiée.');
  const server = await serve(ROOT, 0);
  const base = `http://127.0.0.1:${server.address().port}/`;
  const seuil = new Set(config.accessibilite.seuil_axe || ['serious', 'critical']);
  const contexts = {};
  let barreVerifiee = false;
  const ctx = async (plat) => {
    const vp = config.plateformes[plat]?.viewport || DEFAULT_CONFIG.plateformes[plat].viewport;
    return (contexts[plat] ||= await browser.newContext({
      viewport: { width: vp[0], height: vp[1] }, deviceScaleFactor: 1,
      ...(plat === 'mobile' ? { isMobile: true, hasTouch: true } : {}),
    }));
  };
  const surveiller = (page, r) => {
    const seen = new Set();
    const once = (type, msg) => { const k = type + msg; if (!seen.has(k)) { seen.add(k); add(r, type, msg); } };
    page.on('console', (m) => {
      if (m.type() !== 'error') return;
      if (/favicon\.ico$/.test(m.location()?.url || '')) return;
      if (/^Failed to load resource/.test(m.text())) return;
      once('console', m.text().slice(0, 200));
    });
    page.on('pageerror', (e) => once('console', 'Erreur JS : ' + e.message.slice(0, 200)));
    page.on('response', (resp) => { if (resp.status() >= 400 && !/favicon\.ico$/.test(resp.url())) once('ressource', `${resp.status()} ${resp.url().replace(base, '/')}`); });
    page.on('requestfailed', (req) => { if (!req.url().startsWith(base)) once('ressource', `externe bloquée ou en échec : ${req.url().slice(0, 120)} (aucune dépendance externe)`); });
    return once;
  };
  const axe = async (page, r, label, once, opts = {}) => {
    if (!AxeBuilder) return;
    let b = new AxeBuilder({ page }).withTags(tags);
    if (opts.include) b = b.include(opts.include);
    const res = await b.analyze();
    const exceptions = opts.sansExceptions ? [] : (config.accessibilite.exceptions || []).filter((x) => {
      const f = String(x.fichier).replace(/\/$/, '');
      return [r, versExistant(r)].some((y) => y === f || y.startsWith(f + '/'));
    });
    for (const v of res.violations.filter((v) => seuil.has(v.impact))) {
      const ex = exceptions.find((x) => x.regle === v.id);
      if (ex) { knownIssues.push({ fichier: r, regle: v.id, raison: ex.raison }); continue; }
      once('accessibilite', `${label}${v.impact} · ${v.id} : ${v.help} (${v.nodes.length} élément(s), ex. ${v.nodes[0]?.target?.join(' ')})`);
    }
  };
  const capturer = async (page, r, suffixe, plat, direction, fullPage = true) => {
    if (flag('--sans-captures')) return;
    const shot = path.join(SHOTS, r.replace(/\.html$/, '').replace(/\//g, '__') + suffixe + '.png');
    await page.screenshot({ path: shot, fullPage });
    shots.push({ ecran: r, direction, plateforme: plat, capture: rel(shot) });
  };

  try {
    for (const f of htmlFiles) {
      const r = rel(f);
      const hub = !dedans(f, P);
      const plats = hub ? ['desktop', 'mobile'] : [platformOf(r)];
      for (const plat of plats) {
        const page = await (await ctx(plat)).newPage();
        const once = surveiller(page, r);
        const url = base + r.split('/').map(encodeURIComponent).join('/');
        if (hub) {
          await page.goto(url, { waitUntil: 'load' });
          await page.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
          await page.waitForTimeout(100);
          await capturer(page, r, plat === 'mobile' ? '__mobile' : '', plat, null);
          await axe(page, r, plat === 'mobile' ? '[mobile] ' : '', once, { sansExceptions: true });
          await page.close();
          continue;
        }
        await page.goto(url + '?capture=1', { waitUntil: 'load' });
        const dirs = await page.evaluate(() => (window.maquette?.directions || []).filter((d) => !window.maquette.imposee || d.nom === window.maquette.imposee).map((d) => ({ nom: d.nom, code: d.code })));
        const nbNotes = await page.evaluate(() => document.querySelectorAll('[data-note]').length);
        for (const d of dirs.length ? dirs : [null]) {
          if (d) await page.goto(`${url}?capture=1&v=${encodeURIComponent(d.nom)}`, { waitUntil: 'load' });
          await page.waitForTimeout(150);
          const label = d ? `[${d.code}] ` : '';
          await capturer(page, r, d ? `__${d.code}` : '', plat, d ? `${d.code} · ${d.nom}` : null);
          await axe(page, r, label, once);
          if (nbNotes) {
            await page.goto(`${url}?capture=1&notes=1${d ? `&v=${encodeURIComponent(d.nom)}` : ''}`, { waitUntil: 'load' });
            await page.waitForTimeout(450);
            const m = await page.evaluate(() => window.maquette?.notesHorsEcran?.());
            if (m && m.hors) once('notes', `${label}${m.hors} étiquette(s) de note 🟠 hors de l'écran`);
            if (m && m.visibles) await capturer(page, r, `${d ? `__${d.code}` : ''}__notes`, plat, `${d ? d.code + ' · ' : ''}notes 🟠`, false);
          }
        }
        // La barre mockup-anything elle-même (une fois par contrôle, sur une conception) : accessibilité AA.
        if (!barreVerifiee && AxeBuilder && /\/iterations\/[^/]+\/conceptions\//.test(r)) {
          barreVerifiee = true;
          await page.goto(`${url}?notes=1`, { waitUntil: 'load' });
          await page.waitForTimeout(500);
          await axe(page, r, '[barre mockup-anything] ', once, { include: '#hx-barre', sansExceptions: true });
          await capturer(page, r, '__barre', plat, 'barre mockup-anything', false);
        }
        await page.close();
      }
    }
  } finally {
    await browser.close();
    server.close();
  }
}

// ---------- Rapport ----------
async function report() {
  const byFile = new Map();
  for (const d of defects) { if (!byFile.has(d.fichier)) byFile.set(d.fichier, []); byFile.get(d.fichier).push(d); }
  let md = `# Rapport de vérification — ${new Date().toISOString().slice(0, 16).replace('T', ' ')}\n\n`;
  md += defects.length ? `## ❌ ${defects.length} défaut(s)\n\n` : '## ✅ Aucun défaut détecté\n\n';
  for (const [f, list] of byFile) { md += `### ${f}\n` + list.map((d) => `- **${d.type}** — ${d.message}`).join('\n') + '\n\n'; }
  if (knownIssues.length) {
    const seenK = new Set();
    md += `## Écarts connus acceptés (config.json → accessibilite.exceptions)\n\n` + knownIssues.filter((k) => { const key = k.fichier + k.regle; if (seenK.has(key)) return false; seenK.add(key); return true; }).map((k) => `- ${k.fichier} · ${k.regle} — ${k.raison}`).join('\n') + '\n\n';
  }
  if (shots.length) {
    md += `## Captures à relire (grille : harnais/ux/PRINCIPES.md § 4)\n\n` + shots.map((s) => `- ${s.ecran}${s.direction ? ` · ${s.direction}` : ''} (${s.plateforme}) → ${s.capture}`).join('\n') + '\n';
  }
  await writeFile(path.join(SHOTS, 'rapport.md'), md);
  await writeFile(path.join(SHOTS, 'rapport.json'), JSON.stringify({ defauts: defects, ecarts_connus: knownIssues, captures: shots }, null, 2));
  console.log('\n' + md);
}

// ---------- Main ----------
const config = await loadConfig();
const defaut = !targets.length;
const scope = defaut
  ? [path.join(P, 'app'), ...(await iterationsOuvertes()), ...['index.html', 'prise-en-main.html'].map((h) => path.join(HUB, h)).filter((h) => existsSync(h))]
  : targets.map((t) => path.resolve(ROOT, t));
let files = [];
for (const t of scope) {
  if (!existsSync(t)) { if (!defaut) add(rel(t), 'outil', 'chemin introuvable'); continue; }
  if (/\.(html|css)$/.test(t)) files.push(t); else files = files.concat(await lister(t));
}
await rm(SHOTS, { recursive: true, force: true });
await mkdir(SHOTS, { recursive: true });
await structureChecks(scope, defaut);
await staticChecks(files, config);
const htmlFiles = files.filter((f) => f.endsWith('.html'));
if (!htmlFiles.length) console.warn('⚠ Aucun écran HTML dans le périmètre : ' + scope.map(rel).join(', '));
else if (!flag('--sans-navigateur')) {
  try { await browserChecks(htmlFiles, config); }
  catch (e) { add('(navigateur)', 'outil', e.message); }
}
await report();
process.exit(defects.length ? 1 : 0);
