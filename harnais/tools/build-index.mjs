#!/usr/bin/env node
/*
 * Génère le hub des maquettes : index.html (Existant · Itérations · Kit), prise-en-main.html et 404.html,
 * à côté du dossier projet (racine du dépôt ; harnais/exemple/ pour l'exemple).
 * Usage : npm run index   (option --projet <dossier>, défaut : projet)
 * Ce fichier fait partie du harnais : ne pas le modifier dans un dépôt produit.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { execSync } from 'node:child_process';
import path from 'node:path';
import { ROOT } from './serve.mjs';
import { chargerProjet, posix, STATUTS } from '../lib/projet.mjs';
import '../assets/markdown.js';

const argv = process.argv.slice(2);
const i = argv.indexOf('--projet');
const PROJET = i > -1 ? argv[i + 1] : 'projet';
const projet = await chargerProjet(ROOT, PROJET);
const HUB = path.dirname(projet.P);
const href = (f) => posix(path.relative(HUB, f)) || './';
const vers = (p) => posix(path.relative(HUB, path.join(ROOT, p)));
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const md = globalThis.hxMarkdown;

const config = projet.config;
const nom = config.application?.nom || 'Maquettes';
const version = existsSync(path.join(ROOT, 'harnais/VERSION')) ? (await readFile(path.join(ROOT, 'harnais/VERSION'), 'utf8')).split('\n')[0].trim() : '?';
const aujourdhui = new Date().toISOString().slice(0, 10);
let depot = '';
try { depot = execSync('git remote get-url origin', { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim().replace(/^.*github\.com[:/]/, '').replace(/\.git$/, ''); } catch { /* hors git */ }

export const LOGO = `<svg viewBox="0 0 40 40" aria-hidden="true" focusable="false"><rect x="2" y="2" width="36" height="36" rx="11" fill="#0e6278"/><rect x="8.5" y="9.5" width="17" height="13" rx="4" fill="#ffffff"/><rect x="14.5" y="16.5" width="17" height="13" rx="4" fill="#7cc49a" stroke="#0e6278" stroke-width="2"/></svg>`;

const page = (titre, actif, corps, script = '') => `<!doctype html>
<html lang="${esc(config.application?.langue || 'fr')}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="generator" content="mockup-anything ${esc(version)}">
<title>${esc(titre)}</title>
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(LOGO.replace(' aria-hidden="true" focusable="false"', ' xmlns="http://www.w3.org/2000/svg"'))}">
<link rel="stylesheet" href="${vers('harnais/assets/outil.css')}">
</head>
<body>
<header class="ma-entete"><div class="ma-entete-in">
  <a class="ma-marque" href="index.html">${LOGO}<span><b>mockup-anything</b><small>${esc(nom)} · maquettes</small></span></a>
  <nav aria-label="Hub">
    <a href="index.html#existant">Existant</a>
    <a href="index.html#iterations">Itérations</a>
    <a href="index.html#kit">Kit</a>
    <a href="prise-en-main.html"${actif === 'prise' ? ' aria-current="page"' : ''}>Prise en main</a>
  </nav>
</div></header>
<main class="ma-page" id="contenu">
${corps}
<footer class="ma-pied"><span>mockup-anything ${esc(version)}</span><span>·</span><span>généré le ${aujourdhui}</span>${depot ? `<span>·</span><span>${esc(depot)}</span>` : ''}</footer>
</main>
${script}
</body></html>
`;

const lienEcran = (e, sous = '') => `<a class="ma-lien-ecran" href="${esc(href(e.fichier))}"><b>${esc(e.titre)}</b><span>${esc(sous || e.plateforme)}</span></a>`;
const lieuDe = (m) => [m?.emplacement?.module, m?.emplacement?.ecran].filter(Boolean).join(' › ');
const statutDe = (c) => c.meta?.statut || 'exploration';

function conceptionHtml(c) {
  const m = c.meta || {};
  const codes = c.directions.map((d) => d.code).filter(Boolean);
  const retenue = m.retenue ? c.directions.find((d) => d.code === m.retenue || d.nom === m.retenue) : null;
  const lieu = lieuDe(m);
  const st = statutDe(c);
  const texte = [m.titre, c.slug, lieu, st, codes.join(' ')].join(' ').toLowerCase();
  return `<li class="ma-conception" id="c-${esc(c.slug)}" data-texte="${esc(texte)}" data-statut="${esc(st)}" data-notes="${c.notes}">
  <div class="ma-conception-ligne">
    ${c.principal ? `<a class="titre" href="${esc(href(c.principal.fichier))}">${esc(m.titre || c.slug)}</a>` : `<span class="titre">${esc(m.titre || c.slug)}</span>`}
    ${codes.length ? `<span class="ma-badge codes" title="${codes.length} direction(s)">${codes.length} dir. · ${esc(codes.join(' · '))}</span>` : ''}
    <span class="ma-badge st-${esc(st)}">${esc(STATUTS[st] || st)}${retenue ? ` · ${esc(retenue.code)}` : ''}</span>
    ${c.notes ? `<span class="ma-badge notes">🟠 ${c.notes}</span>` : ''}
    ${!m.emplacement?.module || !m.emplacement?.ecran ? '<span class="ma-badge alerte">emplacement à définir</span>' : ''}
    <span class="lieu">${lieu ? `Emplacement : ${esc(lieu)}${m.emplacement.entree ? ` (entrée : ${esc(m.emplacement.entree)})` : ''}` : 'Emplacement non renseigné dans conception.json'}${c.ecrans.length > 1 ? ` · parcours de ${c.ecrans.length} écrans` : ''}</span>
  </div>
  ${c.readmeTexte ? `<details><summary>Lire la conception</summary><div class="ma-readme md">${md(c.readmeTexte)}</div></details>` : '<p class="ma-vide">README.md manquant.</p>'}
</li>`;
}

function entreeGlobale(it) {
  if (!it.globale.length) return null;
  const voulue = it.meta.entree_globale && it.globale.find((e) => posix(path.relative(path.join(it.dir, 'app'), e.fichier)) === it.meta.entree_globale);
  if (voulue) return voulue;
  const premier = projet.app[0] && posix(path.relative(path.join(projet.P, 'app'), projet.app[0].fichier));
  return it.globale.find((e) => posix(path.relative(path.join(it.dir, 'app'), e.fichier)) === premier) || it.globale[0];
}

const ouverte = projet.iterations.find((it) => it.meta.statut !== 'close');
const iterationsHtml = projet.iterations.length ? projet.iterations.map((it) => {
  const g = entreeGlobale(it);
  const integrees = it.conceptions.filter((c) => ['integree', 'livree'].includes(statutDe(c))).length;
  const close = it.meta.statut === 'close';
  return `<details class="ma-iteration" id="${esc(it.nom)}"${it === ouverte ? ' open' : ''}>
  <summary><h3>${esc(it.meta.titre || it.nom)}</h3>
    <span class="ma-badge ${close ? 'close' : 'ouverte'}">${close ? 'close' : 'en cours'}</span>
    <span class="ma-badge">${it.conceptions.length} conception(s)</span>
    ${it.meta.date ? `<span class="ma-badge">${esc(it.meta.date)}</span>` : ''}</summary>
  <div class="ma-iteration-corps">
    <div class="ma-globale">
      <p><strong>Maquette globale</strong> : l'application avec les conceptions retenues de l'itération intégrées (${integrees} intégrée(s) sur ${it.conceptions.length}).</p>
      ${g ? `<a class="ma-bouton plein" href="${esc(href(g.fichier))}">Ouvrir la maquette globale</a>` : '<span class="ma-vide">Pas encore construite.</span>'}
    </div>
    ${it.conceptions.length ? `<div class="ma-filtres" role="search">
      <label><span class="visually-hidden">Filtrer les conceptions de ${esc(it.nom)}</span><input type="search" data-filtre="texte" placeholder="Filtrer : titre, module, code…"></label>
      <label><input type="checkbox" data-filtre="notes"> avec notes 🟠</label>
    </div>
    <ul class="ma-conceptions">${it.conceptions.map(conceptionHtml).join('\n')}</ul>` : '<p class="ma-vide">Aucune conception dans cette itération.</p>'}
  </div>
</details>`;
}).join('\n') : '<p class="ma-vide">Aucune itération. Le skill « maquette » ouvre la première au premier maquettage.</p>';

const parPlateforme = (items) => {
  if (!items.length) return '<p class="ma-vide">Aucun écran.</p>';
  return `<div class="ma-grille">${items.map((e) => lienEcran(e, `${e.plateforme} · ${posix(path.relative(projet.P, e.fichier))}`)).join('')}</div>`;
};

const filtreJs = `<script>
document.querySelectorAll('.ma-iteration-corps').forEach(function (bloc) {
  var t = bloc.querySelector('[data-filtre=texte]'), n = bloc.querySelector('[data-filtre=notes]');
  if (!t) return;
  function maj() {
    var q = t.value.trim().toLowerCase();
    bloc.querySelectorAll('.ma-conception').forEach(function (li) {
      li.hidden = (q && li.dataset.texte.indexOf(q) < 0) || (n.checked && li.dataset.notes === '0');
    });
  }
  t.addEventListener('input', maj); n.addEventListener('change', maj);
});
if (location.hash && /^#c-/.test(location.hash)) { var c = document.querySelector(location.hash); if (c) { var d = c.closest('details'); if (d) d.open = true; var r = c.querySelector('details'); if (r) r.open = true; } }
</script>`;

const hub = page(`${nom} — maquettes`, 'hub', `
<h1>${esc(nom)}</h1>
<p class="ma-sous-titre">Trois niveaux : l'<strong>existant</strong>, la <strong>maquette globale</strong> de chaque itération, et chaque <strong>conception</strong> avec ses directions. <a href="prise-en-main.html">Prise en main</a></p>

<section class="ma-bloc" id="existant" aria-labelledby="t-existant">
  <header><h2 id="t-existant"><span class="ma-pastille existant" aria-hidden="true"></span>Existant</h2><p>L'application telle qu'elle est livrée (copie de référence).</p></header>
  ${parPlateforme(projet.app)}
</section>

<section class="ma-bloc" id="iterations" aria-labelledby="t-iterations">
  <header><h2 id="t-iterations"><span class="ma-pastille iteration" aria-hidden="true"></span>Itérations</h2><p>Une maquette globale par itération ; une conception = un lien, ses directions dans la page.</p></header>
  ${iterationsHtml}
</section>

<section class="ma-bloc" id="kit" aria-labelledby="t-kit">
  <header><h2 id="t-kit"><span class="ma-pastille kit" aria-hidden="true"></span>Kit</h2><p>Galeries des composants : la source unique des styles.</p></header>
  ${parPlateforme(projet.kit)}
</section>`, filtreJs);

const expo = config.exposition?.url_production || '';
const ligneSkill = `| ${nom} | \`${depot || '<compte>/<dépôt>'}\` (privé) | ${expo || '<URL d\'exposition>'} |`;
const prise = page(`Prise en main — ${nom}`, 'prise', `
<div class="ma-prise">
<h1>Prise en main</h1>
<p class="ma-sous-titre">Ce dépôt maquette <strong>${esc(nom)}</strong> en HTML statique, avec le harnais mockup-anything ${esc(version)}. Tout est sur la branche <code>main</code>, qui est la seule exposée.</p>

<h2>Les trois niveaux</h2>
<div class="ma-niveaux">
  <div class="ma-carte"><span class="ma-pastille existant" aria-hidden="true"></span><h3>Existant</h3><p><code>projet/app/</code> : l'application livrée. Seule la synchronisation (<code>maquette-sync</code>) l'écrit.</p></div>
  <div class="ma-carte"><span class="ma-pastille iteration" aria-hidden="true"></span><h3>Maquette globale</h3><p><code>projet/iterations/itN/app/</code> : l'existant avec les conceptions retenues de l'itération intégrées à leur place.</p></div>
  <div class="ma-carte"><span class="ma-pastille kit" aria-hidden="true"></span><h3>Conception</h3><p><code>projet/iterations/itN/conceptions/&lt;slug&gt;/</code> : un sujet zoomé, ses directions dans la même page, son README.</p></div>
</div>

<h2>Dans une maquette</h2>
<table>
<tr><th scope="row">Barre du bas</th><td>Centrée en bas de l'écran : parcours numéroté de la conception (‹ 2/6 · étape ›), directions de l'écran, notes, lecture de la conception, lien vers le hub. Le bouton « – » la réduit.</td></tr>
<tr><th scope="row">Parcours</th><td>Les écrans d'une conception se lisent dans l'ordre, numérotés ; on passe de l'un à l'autre par la barre ou en cliquant dans l'écran. Une direction (A1, B1) n'est pas un écran de plus : elle se choisit dans la barre.</td></tr>
<tr><th scope="row">Codes de direction</th><td>Lettre = direction, chiffre = révision : <strong>A1</strong>, B1, C1… ; une reprise de A devient <strong>A2</strong> (A1 reste consultable). <code>?v=A1</code> dans l'URL ouvre une direction précise.</td></tr>
<tr><th scope="row">Notes 🟠</th><td>Ce qui n'est pas adossé au document de conception. Bouton « Notes » ou touche <span class="ma-kbd">N</span> : chaque élément est entouré et sa raison s'affiche.</td></tr>
<tr><th scope="row">Clavier</th><td><span class="ma-kbd">[</span> <span class="ma-kbd">]</span> direction précédente / suivante · <span class="ma-kbd">N</span> notes · <span class="ma-kbd">L</span> lire la conception · <span class="ma-kbd">Échap</span> fermer</td></tr>
</table>

<h2>Le cycle</h2>
<ol class="ma-etapes">
  <li><strong>Conception</strong> : « maquette la conception &lt;lien&gt; ». Claude situe d'abord la conception dans <code>projet/structure.md</code> (module, écran, point d'entrée) et vous demande quand ce n'est pas évident, puis propose des directions.</li>
  <li><strong>Choix</strong> : « on garde A2 pour &lt;conception&gt; ». La conception passe en « retenue ».</li>
  <li><strong>Intégration</strong> : la direction retenue entre dans la maquette globale de l'itération, à son emplacement.</li>
  <li><strong>Synchro</strong> : après une livraison, « synchronise avec le front » met l'existant à jour ; l'itération est close et la suivante reprend les conceptions non livrées.</li>
</ol>

<h2>Commandes (Claude Code)</h2>
<table>
<tr><th scope="col">Je dis…</th><th scope="col">Skill</th></tr>
<tr><td>« maquette la conception &lt;lien ou fichier&gt; », « propose 3 directions », « on garde B1 »</td><td><code>maquette</code></td></tr>
<tr><td>« synchronise avec le front », « recopie l'écran X »</td><td><code>maquette-sync</code></td></tr>
<tr><td>« ouvre l'itération suivante »</td><td><code>maquette</code></td></tr>
<tr><td>« mets à jour le harnais »</td><td><code>maquette-maj</code> (depuis mockup-anything, sans régression)</td></tr>
<tr><td>« reconfigure le kit », « ajoute un persona »</td><td><code>maquette-init</code></td></tr>
</table>

<h2>Depuis le chat claude.ai</h2>
<p>Le skill de compte <code>maquette-depot</code> ouvre ce dépôt dans une conversation et passe la main aux skills ci-dessus. Ligne à ajouter à son tableau « Dépôts » :</p>
<pre tabindex="0">${esc(ligneSkill)}</pre>
</div>`);

const p404 = page('Page introuvable — mockup-anything', '404', `
<h1>Cette page n'existe pas (ou plus)</h1>
<p class="ma-sous-titre">Un écran a peut-être été renommé, ou une conception déplacée dans une autre itération.</p>
<p><a class="ma-bouton plein" href="index.html">Revenir au hub</a></p>`);

await writeFile(path.join(HUB, 'index.html'), hub);
await writeFile(path.join(HUB, 'prise-en-main.html'), prise);
await writeFile(path.join(HUB, '404.html'), p404.replace(/href="(?!https?:|data:|#)([^"]+)"/g, (m, u) => (HUB === ROOT ? `href="/${u.replace(/^\.\//, '')}"` : m)));
const nbC = projet.iterations.reduce((n, it) => n + it.conceptions.length, 0);
console.log(`Hub généré (${posix(path.relative(ROOT, HUB)) || '.'}/index.html) : ${projet.app.length} écran(s) d'existant, ${projet.iterations.length} itération(s), ${nbC} conception(s), ${projet.kit.length} page(s) de kit.`);
