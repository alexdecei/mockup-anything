#!/usr/bin/env node
// Génère index.html (accueil des maquettes) : existant + conceptions de la branche.
// Usage : npm run index   (option --projet <dossier>, défaut : projet)
// Ce fichier fait partie du harnais.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { execSync } from 'node:child_process';
import path from 'node:path';
import { ROOT } from './serve.mjs';

const argv = process.argv.slice(2);
const i = argv.indexOf('--projet');
const PROJET = i > -1 ? argv[i + 1] : 'projet';
const P = path.join(ROOT, PROJET);
const rel = (p) => path.relative(ROOT, p).split(path.sep).join('/');
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

async function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const e of await readdir(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.')) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) await walk(p, out); else if (e.name.endsWith('.html')) out.push(p);
  }
  return out.sort();
}

async function titleOf(f) {
  const t = (await readFile(f, 'utf8')).match(/<title>([\s\S]*?)<\/title>/i);
  return t ? t[1].trim() : path.basename(f, '.html');
}

function frontmatter(text) {
  const m = text.match(/^---\n([\s\S]*?)\n---/);
  const o = {};
  if (m) for (const line of m[1].split('\n')) {
    const k = line.match(/^([a-z_]+):\s*(.*?)\s*(#.*)?$/i);
    if (k) o[k[1]] = k[2];
  }
  return o;
}

const plat = (r) => (/(^|\/)mobile(\/|$)/.test(r) ? 'mobile' : 'desktop');

let config = {};
if (existsSync(path.join(P, 'config.json'))) config = JSON.parse(await readFile(path.join(P, 'config.json'), 'utf8'));
const nom = config.application?.nom || 'Maquettes';
let branche = process.env.CF_PAGES_BRANCH || process.env.VERCEL_GIT_COMMIT_REF || '';
if (!branche) { try { branche = execSync('git rev-parse --abbrev-ref HEAD', { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { branche = '?'; } }

const app = await walk(path.join(P, 'app'));
const appItems = await Promise.all(app.map(async (f) => ({ href: rel(f), titre: await titleOf(f), plat: plat(rel(f)) })));

const kitItems = await Promise.all((await walk(path.join(P, 'kit'))).map(async (f) => ({ href: rel(f), titre: await titleOf(f), plat: plat(rel(f)) })));

const conceptions = [];
const cdir = path.join(P, 'conceptions');
if (existsSync(cdir)) {
  for (const e of (await readdir(cdir, { withFileTypes: true })).filter((e) => e.isDirectory() && !e.name.startsWith('.')).sort((a, b) => a.name.localeCompare(b.name))) {
    const d = path.join(cdir, e.name);
    const readme = path.join(d, 'README.md');
    const fm = existsSync(readme) ? frontmatter(await readFile(readme, 'utf8')) : {};
    const ecrans = await Promise.all((await walk(d)).map(async (f) => ({ href: rel(f), titre: await titleOf(f), plat: plat(rel(f)) })));
    conceptions.push({ slug: e.name, fm, ecrans, readme: existsSync(readme) ? rel(readme) : null });
  }
}

const list = (items) => items.length
  ? `<ul>${items.map((x) => `<li><a href="${esc(x.href)}">${esc(x.titre)}</a> <span class="p">${x.plat}</span></li>`).join('')}</ul>`
  : '<p class="vide">Aucun écran.</p>';

const html = `<!doctype html>
<html lang="${esc(config.application?.langue || 'fr')}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(nom)} — maquettes (${esc(branche)})</title>
<style>
  body { font: 15px/1.5 system-ui, -apple-system, "Segoe UI", sans-serif; color: #1d1d1f; margin: 0; background: #f6f6f8; }
  main { max-width: 980px; margin: 0 auto; padding: 32px 20px 64px; }
  h1 { font-size: 24px; margin: 0 0 4px; } h2 { font-size: 17px; margin: 32px 0 8px; }
  .meta { color: #55555c; font-size: 13px; }
  .carte { background: #fff; border: 1px solid #dcdce2; border-radius: 10px; padding: 14px 18px; margin: 10px 0; }
  .carte h3 { font-size: 15px; margin: 0 0 4px; }
  ul { margin: 6px 0 0; padding-left: 18px; } li { margin: 2px 0; }
  a { color: #1f4fbf; } .p { font-size: 11px; color: #6b6b73; border: 1px solid #dcdce2; border-radius: 4px; padding: 0 4px; }
  .statut { font-size: 12px; border-radius: 10px; padding: 1px 8px; background: #eeeef2; }
  .statut.retenue { background: #dff3e4; } .statut.livree, .statut.livrée { background: #e3e8f7; }
  .vide { color: #6b6b73; font-style: italic; }
</style>
</head>
<body><main>
<h1>${esc(nom)} — maquettes</h1>
<p class="meta">Branche <strong>${esc(branche)}</strong> · généré le ${new Date().toISOString().slice(0, 10)} · touches [ ] pour changer de direction, N pour les notes 🟠</p>
<h2>Conceptions${branche === 'main' ? ' (aucune sur main : voir les branches d’itération)' : ''}</h2>
${conceptions.length ? conceptions.map((c) => `<div class="carte">
  <h3>${esc(c.fm.titre || c.slug)} <span class="statut ${esc(c.fm.statut || '')}">${esc(c.fm.statut || 'exploration')}</span></h3>
  <div class="meta">${c.fm.elements ? 'Éléments : ' + esc(c.fm.elements) + ' · ' : ''}${c.fm.directions ? esc(c.fm.directions) + ' direction(s) · ' : ''}${c.fm.document_conception && /^https?:/.test(c.fm.document_conception) ? `<a href="${esc(c.fm.document_conception)}">document de conception</a> · ` : ''}${c.readme ? `<a href="${esc(c.readme)}">README</a>` : 'README manquant'}</div>
  ${list(c.ecrans)}
</div>`).join('') : '<p class="vide">Aucune conception sur cette branche.</p>'}
<h2>Existant (référence)</h2>
<div class="carte">${list(appItems)}</div>
<h2>Kit (galeries et sources)</h2>
<div class="carte">${list(kitItems)}</div>
</main></body></html>
`;
await writeFile(path.join(ROOT, 'index.html'), html);
console.log(`index.html généré : ${conceptions.length} conception(s), ${appItems.length} écran(s) de référence, ${kitItems.length} page(s) de kit.`);
