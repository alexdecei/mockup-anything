#!/usr/bin/env node
/*
 * Vérification des maquettes — harnais.
 *   npm run check                                  → projet/app + projet/conceptions
 *   npm run check -- projet/conceptions/<slug>     → une conception
 * Options : --projet <dossier> (défaut : projet) · --sans-captures · --sans-axe · --sans-navigateur
 * Contrôles :
 *   statiques   : couleurs / polices / ombres en dur hors kit, lorem ipsum, conception sans README.md
 *   navigateur  : erreurs console, ressources introuvables, accessibilité axe-core (seuil de config.json)
 *   captures    : .shots/<écran>__<direction>.png, au format de la plateforme (desktop / mobile)
 * Sortie : liste des défauts, .shots/rapport.md et .shots/rapport.json ; code de sortie 1 s'il y a des défauts.
 * Ce fichier fait partie du harnais.
 */
import { readdir, readFile, mkdir, writeFile, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { serve, ROOT } from './serve.mjs';

const argv = process.argv.slice(2);
const flag = (n) => argv.includes(n);
const opt = (n, d) => { const i = argv.indexOf(n); return i > -1 ? argv[i + 1] : d; };
const PROJET = opt('--projet', 'projet');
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
const rel = (p) => path.relative(ROOT, p).split(path.sep).join('/');

async function loadConfig() {
  const f = path.join(ROOT, PROJET, 'config.json');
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

async function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const e of await readdir(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.') || e.name === 'node_modules') continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) await walk(p, out); else out.push(p);
  }
  return out;
}

// ---------- Contrôles statiques ----------
const COLOR_RE = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\s*\(/;
const DECL_RE = /([a-zA-Z-]+)\s*:\s*([^;{}]+)/g;

function lineOf(text, index) { return text.slice(0, index).split('\n').length; }

function lintCss(css, file, offset, fullText) {
  for (const m of css.matchAll(DECL_RE)) {
    const prop = m[1].toLowerCase();
    const value = m[2].trim();
    if (prop.startsWith('--')) continue; // définition de variable locale : tolérée, mais signalée si couleur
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
      if (!/assets\/variants\.js/.test(text)) add(r, 'structure', 'variants.js non chargé (sélecteur de directions et notes absents)');
    }
  }
  const concDir = path.join(ROOT, PROJET, 'conceptions');
  if (existsSync(concDir)) {
    for (const e of await readdir(concDir, { withFileTypes: true })) {
      if (!e.isDirectory() || e.name.startsWith('.')) continue;
      const readme = path.join(concDir, e.name, 'README.md');
      const inScope = !targets.length || targets.some((t) => path.resolve(ROOT, t).startsWith(path.join(concDir, e.name)) || path.join(concDir, e.name).startsWith(path.resolve(ROOT, t)));
      if (inScope && !existsSync(readme)) add(rel(path.join(concDir, e.name)), 'structure', 'README.md manquant (brief, directions, ajouts 🟠)');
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

function platformOf(r) { return /(^|\/)mobile(\/|$)/.test(r) ? 'mobile' : 'desktop'; }

async function browserChecks(htmlFiles, config) {
  const browser = await launchBrowser();
  const AxeBuilder = flag('--sans-axe') ? null : await loadAxe();
  if (!flag('--sans-axe') && !AxeBuilder) console.warn('⚠ @axe-core/playwright absent : accessibilité non vérifiée.');
  const server = await serve(ROOT, 0);
  const base = `http://127.0.0.1:${server.address().port}/`;
  const seuil = new Set(config.accessibilite.seuil_axe || ['serious', 'critical']);
  const contexts = {};
  try {
    for (const f of htmlFiles) {
      const r = rel(f);
      const plat = platformOf(r);
      const vp = config.plateformes[plat]?.viewport || DEFAULT_CONFIG.plateformes[plat].viewport;
      contexts[plat] ||= await browser.newContext({
        viewport: { width: vp[0], height: vp[1] }, deviceScaleFactor: 1,
        ...(plat === 'mobile' ? { isMobile: true, hasTouch: true } : {}),
      });
      const page = await contexts[plat].newPage();
      const seen = new Set();
      const once = (type, msg) => { const k = type + msg; if (!seen.has(k)) { seen.add(k); add(r, type, msg); } };
      page.on('console', (m) => {
        if (m.type() !== 'error') return;
        const src = m.location()?.url || '';
        if (/favicon\.ico$/.test(src)) return;
        if (/^Failed to load resource/.test(m.text())) return; // déjà signalé par le contrôle des réponses
        once('console', m.text().slice(0, 200));
      });
      page.on('pageerror', (e) => once('console', 'Erreur JS : ' + e.message.slice(0, 200)));
      page.on('response', (resp) => { if (resp.status() >= 400 && !/favicon\.ico$/.test(resp.url())) once('ressource', `${resp.status()} ${resp.url().replace(base, '/')}`); });
      page.on('requestfailed', (req) => { if (!req.url().startsWith(base)) once('ressource', `externe bloquée ou en échec : ${req.url().slice(0, 120)} (aucune dépendance externe)`); });

      const url = base + r.split('/').map(encodeURIComponent).join('/');
      await page.goto(url + '?capture=1', { waitUntil: 'load' });
      const dirs = await page.evaluate(() => {
        if (window.maquette?.directions) return window.maquette.directions.map((d) => d.nom);
        const s = new Set();
        document.querySelectorAll('[data-variant]').forEach((el) => el.dataset.variant.split(/\s+/).forEach((n) => n && s.add(n)));
        return [...s];
      });
      for (const d of dirs.length ? dirs : [null]) {
        if (d) await page.goto(`${url}?capture=1&v=${encodeURIComponent(d)}`, { waitUntil: 'load' });
        await page.waitForTimeout(150);
        const label = d ? `[${d}] ` : '';
        if (!flag('--sans-captures')) {
          const shot = path.join(SHOTS, r.replace(/\.html$/, '').replace(/\//g, '__') + (d ? `__${d}` : '') + '.png');
          await page.screenshot({ path: shot, fullPage: true });
          shots.push({ ecran: r, direction: d, plateforme: plat, capture: rel(shot) });
        }
        if (AxeBuilder) {
          const res = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
          const exceptions = (config.accessibilite.exceptions || []).filter((x) => r === x.fichier || r.startsWith(String(x.fichier).replace(/\/$/, '') + '/'));
          for (const v of res.violations.filter((v) => seuil.has(v.impact))) {
            const ex = exceptions.find((x) => x.regle === v.id);
            if (ex) { knownIssues.push({ fichier: r, regle: v.id, raison: ex.raison }); continue; }
            once('accessibilite', `${label}${v.impact} · ${v.id} : ${v.help} (${v.nodes.length} élément(s), ex. ${v.nodes[0]?.target?.join(' ')})`);
          }
        }
      }
      await page.close();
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
const scope = (targets.length ? targets : [`${PROJET}/app`, `${PROJET}/conceptions`]).map((t) => path.resolve(ROOT, t));
let files = [];
for (const t of scope) {
  if (!existsSync(t)) continue;
  if (t.endsWith('.html') || t.endsWith('.css')) files.push(t); else files = files.concat(await walk(t));
}
await rm(SHOTS, { recursive: true, force: true });
await mkdir(SHOTS, { recursive: true });
await staticChecks(files, config);
const htmlFiles = files.filter((f) => f.endsWith('.html'));
if (!htmlFiles.length) console.warn('⚠ Aucun écran HTML dans le périmètre : ' + scope.map(rel).join(', '));
else if (!flag('--sans-navigateur')) {
  try { await browserChecks(htmlFiles, config); }
  catch (e) { add('(navigateur)', 'outil', e.message); }
}
await report();
process.exit(defects.length ? 1 : 0);
