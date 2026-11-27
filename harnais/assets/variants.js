/*
 * Barre mockup-anything : directions, notes 🟠, lecture de la conception, navigation entre niveaux.
 * Usage dans un écran :
 *   <script src="<relatif>/harnais/assets/variants.js" defer></script>
 *   <section data-variant="liste-dense" data-variant-code="A1" data-variant-label="Liste dense">…</section>
 *   <div data-note="Ajout Claude : tri par défaut non spécifié">…</div>
 * Code de direction : lettre = direction, chiffre = révision (A1 → A2). Sans data-variant-code : A, B, C… dans l'ordre.
 * Direction imposée (maquette globale) : <meta name="maquette-direction" content="<nom ou code>">.
 * Paramètres d'URL : ?v=<nom ou code>  ?notes=1  ?lire=1  ?capture=1 (masque la barre)
 * Clavier (hors champ de saisie) : [ et ] directions ; N notes ; L lire la conception ; Échap ferme.
 * API : window.maquette = { niveau, directions, active, set(nomOuCode), notes(bool), notesHorsEcran() }
 * Ce fichier fait partie du harnais : ne pas le modifier dans un dépôt produit.
 */
(() => {
  'use strict';
  const script = document.currentScript;
  const params = new URLSearchParams(location.search);
  const capture = params.has('capture');
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const memo = {
    get: (k) => { try { return localStorage.getItem('hx-' + k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem('hx-' + k, v); } catch { /* stockage indisponible */ } },
  };

  // ---------- Où sommes-nous ? ----------
  const chemin = decodeURIComponent(location.pathname);
  const m = chemin.match(/^(.*\/)projet\/(?:(app)\/|(kit)\/|iterations\/([^/]+)\/(?:(app)\/|conceptions\/([^/]+)\/))/);
  const prefixe = m ? m[1] : null;
  const niveau = !m ? 'autre' : m[2] ? 'existant' : m[3] ? 'kit' : m[5] ? 'globale' : 'conception';
  const iteration = m?.[4] || null;
  const slug = m?.[6] || null;
  const racineIt = iteration ? `${prefixe}projet/iterations/${iteration}/` : null;
  const racineConception = slug ? `${racineIt}conceptions/${slug}/` : null;
  const hub = prefixe ? prefixe + 'index.html' : null;
  const metaDirection = document.querySelector('meta[name="maquette-direction"]')?.content || null;
  const metaIntegration = document.querySelector('meta[name="maquette-integration"]')?.content || null;
  const charger = (url) => (location.protocol === 'file:' ? Promise.resolve(null) : fetch(url, { cache: 'no-store' }).then((r) => (r.ok ? r : null)).catch(() => null));
  let conception = null;    // conception.json de la page (ou de la conception intégrée)
  let iterationMeta = null; // iteration.json

  // ---------- Styles globaux minimaux (le reste vit dans le shadow DOM, isolé du kit) ----------
  const globalStyle = document.createElement('style');
  globalStyle.textContent = `
    [data-variant-off] { display: none !important; }
    @media print { #hx-barre, #hx-notes, #hx-panneau { display: none !important; } }
    html.hx-notes [data-note] { outline: 2px dashed #c2410c !important; outline-offset: 2px; }
  `;
  document.head.appendChild(globalStyle);

  // ---------- Directions ----------
  const humanize = (s) => s.replace(/[-_]+/g, ' ').replace(/^./, (c) => c.toUpperCase());
  function collectDirections() {
    const map = new Map();
    for (const el of document.querySelectorAll('[data-variant]')) {
      const names = el.dataset.variant.split(/\s+/).filter(Boolean);
      for (const nom of names) {
        const d = map.get(nom) || { nom, label: null, code: null };
        if (names.length === 1) {
          d.label ||= el.dataset.variantLabel || null;
          d.code ||= el.dataset.variantCode || null;
        }
        map.set(nom, d);
      }
    }
    const dirs = [...map.values()];
    dirs.forEach((d, i) => { d.code ||= String.fromCharCode(65 + i); d.label ||= humanize(d.nom); });
    // Révisions : A1 et A2 → A1 est une révision antérieure (consultable, affichée en retrait).
    const derniere = {};
    for (const d of dirs) {
      const [, lettre, num] = d.code.match(/^([A-Z]+)(\d*)$/i) || [null, d.code, ''];
      d.lettre = lettre.toUpperCase();
      d.revision = Number(num || 0);
      if (!(d.lettre in derniere) || d.revision > derniere[d.lettre]) derniere[d.lettre] = d.revision;
    }
    dirs.forEach((d) => { d.ancienne = d.revision < derniere[d.lettre]; });
    return dirs;
  }

  const directions = collectDirections();
  const trouver = (v) => (v ? directions.find((d) => d.nom === v || d.code.toLowerCase() === String(v).toLowerCase()) : null);
  const imposee = trouver(metaDirection);
  let active = (imposee || trouver(params.get('v')) || directions.find((d) => !d.ancienne) || directions[0])?.nom || null;
  let notesOn = params.get('notes') === '1';
  const activeDir = () => directions.find((d) => d.nom === active);

  function apply() {
    for (const el of document.querySelectorAll('[data-variant]')) {
      const names = el.dataset.variant.split(/\s+/);
      if (active && !names.includes(active)) el.setAttribute('data-variant-off', '');
      else el.removeAttribute('data-variant-off');
    }
    if (!imposee && active) {
      const url = new URL(location.href);
      url.searchParams.set('v', active);
      history.replaceState(null, '', url);
    }
    window.maquette.active = active;
    renderBarre();
    planifierNotes();
  }

  function set(v) {
    if (imposee) return false;
    const d = trouver(v);
    if (!d) return false;
    active = d.nom;
    apply();
    return true;
  }

  function step(delta) {
    if (imposee || directions.length < 2) return;
    const i = directions.findIndex((d) => d.nom === active);
    set(directions[(i + delta + directions.length) % directions.length].nom);
  }

  function notes(on) {
    notesOn = on === undefined ? !notesOn : !!on;
    document.documentElement.classList.toggle('hx-notes', notesOn);
    renderBarre();
    planifierNotes();
  }

  window.maquette = { niveau, iteration, slug, directions, imposee: imposee?.nom || null, active, set, notes: (on) => notes(on), notesHorsEcran: () => mesureNotes() };

  // ---------- Barre (shadow DOM, centrée en bas) ----------
  const LOGO = '<svg viewBox="0 0 40 40" aria-hidden="true" focusable="false"><rect x="2" y="2" width="36" height="36" rx="11" fill="#0e6278"/><rect x="8.5" y="9.5" width="17" height="13" rx="4" fill="#ffffff"/><rect x="14.5" y="16.5" width="17" height="13" rx="4" fill="#7cc49a" stroke="#0e6278" stroke-width="2"/></svg>';
  const NIVEAUX = { existant: 'Existant', kit: 'Kit', globale: 'Maquette globale', conception: 'Conception', autre: 'Maquette' };
  let barreRoot = null;
  let reduite = memo.get('reduite-' + niveau) ?? (niveau === 'existant' || niveau === 'kit' ? '1' : '0');
  let menuParcours = false;

  const visible = (el) => !el.closest('[data-variant-off]') && el.getClientRects().length > 0;
  const nbNotes = () => [...document.querySelectorAll('[data-note]')].filter(visible).length;

  function lienConceptionIntegree() {
    if (!metaIntegration || !racineIt || !conception) return null;
    return `${racineIt}conceptions/${metaIntegration}/${conception.ecran_principal || ''}`;
  }

  // Parcours : les écrans de la conception dans l'ordre de lecture (conception.json → ecrans), numérotés.
  // L'hébergeur peut retirer « .html » de l'adresse : on compare avec et sans.
  const estIci = (f) => chemin.endsWith('/' + f) || chemin.endsWith('/' + f.replace(/\.html$/, ''));
  function parcours() {
    const ecrans = niveau === 'conception' && Array.isArray(conception?.ecrans) ? conception.ecrans : [];
    if (ecrans.length < 2) return null;
    const i = ecrans.findIndex((e) => estIci(e.fichier));
    const url = (e) => racineConception + e.fichier + (active && !imposee ? `?v=${encodeURIComponent(active)}` : '');
    return { ecrans, i, url };
  }

  function renderBarre() {
    if (capture) return;
    if (!barreRoot) {
      const host = document.createElement('div');
      host.id = 'hx-barre';
      host.style.cssText = 'position:fixed;left:8px;right:8px;bottom:12px;z-index:2147483646;display:flex;justify-content:center;pointer-events:none;';
      document.body.appendChild(host);
      barreRoot = host.attachShadow({ mode: 'open' });
    }
    const n = nbNotes();
    const titre = conception?.titre || (niveau === 'globale' ? iteration : '');
    const d = activeDir();
    const dirs = imposee
      ? `<span class="fixe" title="Direction retenue, imposée dans la maquette globale"><b>${esc(d.code)}</b> · ${esc(d.label)}</span>`
      : directions.length > 1
        ? `<div class="dirs" role="group" aria-label="Directions de cet écran">${directions.map((x) => `<button class="dir${x.nom === active ? ' on' : ''}${x.ancienne ? ' ancienne' : ''}" data-nom="${esc(x.nom)}" aria-pressed="${x.nom === active}" title="${x.ancienne ? 'Révision antérieure · ' : ''}?v=${esc(x.code)}"><b>${esc(x.code)}</b><span> · ${esc(x.label)}</span></button>`).join('')}</div>`
        : '';
    const p = parcours();
    const etape = p && p.i > -1 ? p.ecrans[p.i] : null;
    const nav = p ? `<div class="parcours" role="group" aria-label="Parcours de la conception">
        ${p.i > 0 ? `<a class="pas" href="${esc(p.url(p.ecrans[p.i - 1]))}" aria-label="Écran précédent : ${esc(p.ecrans[p.i - 1].titre)}" title="Écran précédent">‹</a>` : '<span class="pas off" aria-hidden="true">‹</span>'}
        <button class="etape" aria-expanded="${menuParcours}" title="Tous les écrans de la conception, dans l'ordre">${etape ? `<b>${p.i + 1}/${p.ecrans.length}</b><span> · ${esc(etape.titre)}</span>` : `Écrans (${p.ecrans.length})`}</button>
        ${p.i > -1 && p.i < p.ecrans.length - 1 ? `<a class="pas" href="${esc(p.url(p.ecrans[p.i + 1]))}" aria-label="Écran suivant : ${esc(p.ecrans[p.i + 1].titre)}" title="Écran suivant">›</a>` : '<span class="pas off" aria-hidden="true">›</span>'}
      </div>` : '';
    const versConception = niveau === 'globale' ? lienConceptionIntegree() : null;
    const hubLien = hub ? (slug ? `${hub}#c-${slug}` : iteration ? `${hub}#${iteration}` : hub) : null;
    let profilCourant = null;
    const menu = menuParcours && p ? `<nav class="menu" aria-label="Écrans de la conception, dans l'ordre">${p.ecrans.map((e, k) => {
      const entete = e.profil && e.profil !== profilCourant ? `<span class="profil">${esc(e.profil)}</span>` : '';
      profilCourant = e.profil || profilCourant;
      return `${entete}<a href="${esc(p.url(e))}"${k === p.i ? ' aria-current="page"' : ''}><b>${k + 1}</b>${esc(e.titre || e.fichier)}</a>`;
    }).join('')}</nav>` : '';

    barreRoot.innerHTML = `
      <style>
        :host { all: initial; }
        * { box-sizing: border-box; }
        .bar { position: relative; pointer-events: auto; max-width: 100%; font: 13px/1.25 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; color: #1f2d33;
               background: #ffffff; border: 1px solid #cdd9dd; border-radius: 12px; padding: 5px;
               box-shadow: 0 4px 16px rgba(15, 43, 54, .12);
               display: flex; gap: 4px; align-items: center; flex-wrap: wrap; justify-content: center; }
        .marque { display: flex; align-items: center; gap: 8px; padding: 0 6px 0 2px; }
        .marque svg { width: 22px; height: 22px; flex: none; }
        .niv { display: flex; flex-direction: column; line-height: 1.15; }
        .niv b { font-size: 11px; color: #0e6278; text-transform: uppercase; letter-spacing: .05em; }
        .niv span { font-size: 12px; color: #4a5f67; max-width: 220px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .sep { width: 1px; align-self: stretch; background: #e0e8eb; margin: 2px 3px; }
        .dirs, .parcours { display: flex; gap: 2px; flex-wrap: wrap; justify-content: center; background: #f2f6f7; padding: 2px; border-radius: 9px; }
        button, a, .pas { font: inherit; color: inherit; text-decoration: none; border: 1px solid transparent; background: transparent; border-radius: 8px;
                    padding: 5px 9px; cursor: pointer; display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; min-height: 28px; }
        button:hover, a:hover { background: #e7eff1; }
        button:focus-visible, a:focus-visible { outline: 2px solid #0e6278; outline-offset: 1px; }
        .dir b, .etape b { font-family: ui-monospace, "Cascadia Mono", Consolas, monospace; font-size: 12px; }
        .dir.on { background: #ffffff; border-color: #0e6278; color: #0e6278; }
        .dir.on b { color: #0e6278; }
        .dir.ancienne:not(.on) { color: #5d6f76; text-decoration: line-through; }
        .etape span { max-width: 260px; overflow: hidden; text-overflow: ellipsis; }
        .pas { font-size: 16px; padding: 3px 9px; }
        .pas.off { color: #b3c1c6; cursor: default; }
        .fixe { padding: 5px 9px; border-radius: 8px; background: #eaf5ee; color: #1f5f3a; border: 1px solid #c2e2cf; }
        .fixe b { font-family: ui-monospace, Consolas, monospace; }
        .notes.on { background: #fff4e8; border-color: #f0b27a; color: #8a2f0c; }
        .min { color: #4a5f67; position: absolute; top: -10px; right: -10px; width: 24px; height: 24px; min-height: 0; padding: 0; justify-content: center;
               border-radius: 50%; background: #ffffff; border: 1px solid #cdd9dd; font-size: 13px; line-height: 1; }
        .bar.reduite .min { position: static; width: auto; height: auto; min-height: 28px; padding: 5px 9px; border: 0; border-radius: 8px; }
        .menu { position: absolute; bottom: calc(100% + 8px); left: 50%; transform: translateX(-50%); background: #ffffff; border: 1px solid #cdd9dd;
                border-radius: 10px; padding: 6px; display: flex; flex-direction: column; min-width: 300px; max-width: calc(100vw - 24px); max-height: 55vh; overflow: auto;
                box-shadow: 0 6px 20px rgba(15, 43, 54, .14); }
        .menu a { justify-content: flex-start; white-space: normal; }
        .menu a b { min-width: 20px; color: #0e6278; font-variant-numeric: tabular-nums; }
        .menu a[aria-current] { background: #e8f2f5; font-weight: 600; }
        .profil { font-size: 11px; text-transform: uppercase; letter-spacing: .05em; color: #4a5f67; padding: 8px 9px 2px; }
        @media (max-width: 640px) { .dir span, .etape span { display: none; } .niv span { max-width: 130px; } }
      </style>
      <div class="bar${reduite === '1' ? ' reduite' : ''}" role="toolbar" aria-label="Maquette : parcours, directions et notes">
        <span class="marque">${LOGO}<span class="niv"><b>${NIVEAUX[niveau]}</b>${reduite === '1' ? '' : (titre ? `<span title="${esc(titre)}">${esc(titre)}</span>` : '')}</span></span>
        ${reduite === '1' ? '' : `
          ${nav ? `<span class="sep"></span>${nav}` : ''}
          ${dirs ? `<span class="sep"></span>${dirs}` : ''}
          ${n || conception || hubLien ? '<span class="sep"></span>' : ''}
          ${n ? `<button class="notes${notesOn ? ' on' : ''}" aria-pressed="${notesOn}" title="Touche N">Notes 🟠 ${n}</button>` : ''}
          ${niveau === 'conception' && conception ? '<button class="lire" title="Touche L">Lire la conception</button>' : ''}
          ${versConception ? `<a href="${esc(versConception)}">Voir la conception</a>` : ''}
          ${hubLien ? `<a href="${esc(hubLien)}" title="Accueil des maquettes">Hub</a>` : ''}`}
        <button class="min" aria-label="${reduite === '1' ? 'Afficher la barre' : 'Réduire la barre'}" title="${reduite === '1' ? 'Afficher' : 'Réduire'}">${reduite === '1' ? '▴' : '–'}</button>
        ${menu}
      </div>`;
    barreRoot.querySelectorAll('.dir').forEach((b) => b.addEventListener('click', () => set(b.dataset.nom)));
    barreRoot.querySelector('.notes')?.addEventListener('click', () => notes());
    barreRoot.querySelector('.lire')?.addEventListener('click', () => lire());
    barreRoot.querySelector('.etape')?.addEventListener('click', () => { menuParcours = !menuParcours; renderBarre(); });
    barreRoot.querySelector('.min').addEventListener('click', () => { reduite = reduite === '1' ? '0' : '1'; memo.set('reduite-' + niveau, reduite); menuParcours = false; renderBarre(); planifierNotes(); });
  }

  // ---------- Lire la conception (README rendu dans la page) ----------
  let panneauRoot = null;
  let panneauOuvert = false;

  async function chargerMarkdown() {
    if (window.hxMarkdown) return window.hxMarkdown;
    await new Promise((ok, ko) => {
      const s = document.createElement('script');
      s.src = new URL('markdown.js', script?.src || location.href).href;
      s.onload = ok; s.onerror = ko;
      document.head.appendChild(s);
    }).catch(() => null);
    return window.hxMarkdown || null;
  }

  async function lire(ouvrir) {
    panneauOuvert = ouvrir === undefined ? !panneauOuvert : !!ouvrir;
    if (!panneauRoot) {
      const host = document.createElement('div');
      host.id = 'hx-panneau';
      host.style.cssText = 'position:fixed;top:12px;right:12px;z-index:2147483647;';
      document.body.appendChild(host);
      panneauRoot = host.attachShadow({ mode: 'open' });
    }
    if (!panneauOuvert) { panneauRoot.innerHTML = ''; return; }
    const [rep, md] = await Promise.all([charger(racineConception + 'README.md'), chargerMarkdown()]);
    const texte = rep ? await rep.text() : null;
    const corps = texte && md ? md(texte) : '<p>README introuvable (page ouverte hors serveur, ou README.md manquant).</p>';
    panneauRoot.innerHTML = `
      <style>
        :host { all: initial; }
        * { box-sizing: border-box; }
        .p { font: 14px/1.55 ui-rounded, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; color: #0f2b36; background: #ffffff;
             width: min(580px, calc(100vw - 24px)); max-height: calc(100vh - 96px); overflow: auto; border-radius: 16px;
             border: 1px solid #c6e3e8; box-shadow: 0 16px 48px rgba(4, 30, 38, .3); }
        header { position: sticky; top: 0; background: #e8f6f8; border-bottom: 1px solid #c6e3e8; padding: 10px 12px 10px 16px; display: flex; align-items: center; gap: 8px; }
        header b { flex: 1; font-size: 14px; }
        header button, header a { font: inherit; font-size: 13px; border: 1.5px solid #0e7490; color: #0e7490; background: #fff; border-radius: 999px; padding: 4px 10px; cursor: pointer; text-decoration: none; }
        header button:focus-visible, header a:focus-visible { outline: 2px solid #0891b2; outline-offset: 2px; }
        .md { padding: 6px 18px 18px; overflow-wrap: anywhere; }
        .md h2 { font-size: 18px; margin: 12px 0 8px; } .md h3 { font-size: 15px; margin: 16px 0 6px; } .md h4 { font-size: 14px; margin: 12px 0 4px; }
        .md p, .md ul, .md ol { margin: 6px 0; } .md ul, .md ol { padding-left: 20px; }
        .md li.tache { list-style: none; margin-left: -20px; display: flex; gap: 8px; }
        .md .case { width: 15px; height: 15px; border: 1.5px solid #3d5b66; border-radius: 4px; display: inline-grid; place-items: center; font-size: 11px; flex: none; transform: translateY(3px); }
        .md .case.faite { background: #15803d; border-color: #15803d; color: #fff; }
        .md .md-table { overflow-x: auto; margin: 8px 0; }
        .md table { border-collapse: collapse; font-size: 13px; min-width: 100%; }
        .md th, .md td { border: 1px solid #c6e3e8; padding: 5px 8px; text-align: left; vertical-align: top; }
        .md th { background: #e8f6f8; }
        .md code { font-family: ui-monospace, Consolas, monospace; font-size: .92em; background: #e8f6f8; border-radius: 5px; padding: 0 4px; }
        .md pre { background: #e8f6f8; border-radius: 8px; padding: 10px; overflow-x: auto; }
        .md blockquote { margin: 8px 0; padding: 4px 12px; border-left: 4px solid #0e7490; background: #f2fafb; }
        .md a { color: #0e7490; }
        .visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
      </style>
      <section class="p" role="dialog" aria-label="Conception : ${esc(conception?.titre || slug)}">
        <header><b>${esc(conception?.titre || slug)}</b>${hub ? `<a href="${esc(hub)}#c-${esc(slug)}">Hub</a>` : ''}<button class="fermer" title="Échap">Fermer</button></header>
        <div class="md">${corps}</div>
      </section>`;
    const f = panneauRoot.querySelector('.fermer');
    f.addEventListener('click', () => lire(false));
    f.focus();
  }

  // ---------- Étiquettes des notes 🟠 : toujours dans l'écran ----------
  let notesRoot = null;
  let attente = 0;
  const MARGE = 8;

  function planifierNotes() {
    if (attente) return;
    attente = requestAnimationFrame(() => { attente = 0; renderNotes(); });
  }

  function renderNotes() {
    if (!notesRoot) {
      const host = document.createElement('div');
      host.id = 'hx-notes';
      host.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;z-index:2147483645;pointer-events:none;';
      document.body.appendChild(host);
      notesRoot = host.attachShadow({ mode: 'open' });
    }
    if (!notesOn) { notesRoot.innerHTML = ''; return; }
    const els = [...document.querySelectorAll('[data-note]')].filter(visible);
    const vw = document.documentElement.clientWidth;
    const largeurMax = Math.max(120, Math.min(300, vw - 2 * MARGE));
    notesRoot.innerHTML = `<style>
        .n { position: absolute; left: 0; top: 0; width: max-content; max-width: ${largeurMax}px; font: 12px/1.35 ui-rounded, system-ui, sans-serif; color: #431407;
             background: #ffedd5; border: 1.5px solid #ea580c; border-radius: 10px; padding: 4px 9px; box-shadow: 0 4px 12px rgba(67, 20, 7, .18); overflow-wrap: anywhere; }
        .n[hidden] { display: none; }
      </style>` + els.map((el, i) => `<div class="n" data-i="${i}">🟠 ${esc(el.dataset.note)}</div>`).join('');
    placerNotes(els);
  }

  function placerNotes(els) {
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    const barre = document.getElementById('hx-barre')?.getBoundingClientRect();
    const basUtile = barre && barre.height ? Math.min(vh, barre.top) - MARGE : vh - MARGE;
    const items = els.map((el, i) => ({ r: el.getBoundingClientRect(), lab: notesRoot.querySelector(`.n[data-i="${i}"]`) }))
      .sort((a, b) => a.r.top - b.r.top || a.r.left - b.r.left);
    const poses = [];
    for (const { r, lab } of items) {
      if (r.bottom < 0 || r.top > vh || r.right < 0 || r.left > vw) { lab.hidden = true; continue; }
      const w = lab.offsetWidth;
      const h = lab.offsetHeight;
      const left = Math.max(MARGE, Math.min(r.left, vw - w - MARGE));
      let top = r.top - h - 4;
      if (top < MARGE) top = Math.max(MARGE, r.bottom + 4); // pas de place au-dessus : sous l'élément, jamais au-delà du bord haut
      let bouge = true;
      for (let k = 0; bouge && k < 50; k++) {
        bouge = false;
        for (const p of poses) {
          if (left < p.left + p.w && left + w > p.left && top < p.top + p.h + 3 && top + h + 3 > p.top) { top = p.top + p.h + 4; bouge = true; }
        }
      }
      top = Math.min(top, Math.max(MARGE, basUtile - h));
      lab.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
      poses.push({ left, top, w, h });
    }
  }

  function mesureNotes() {
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    const labs = notesRoot ? [...notesRoot.querySelectorAll('.n')] : [];
    const visibles = labs.filter((l) => !l.hidden);
    const hors = visibles.filter((l) => { const r = l.getBoundingClientRect(); return r.left < 0 || r.top < 0 || r.right > vw || r.bottom > vh; });
    return { total: labs.length, visibles: visibles.length, hors: hors.length };
  }

  // ---------- Événements ----------
  document.addEventListener('keydown', (e) => {
    const t = e.composedPath ? e.composedPath()[0] : e.target;
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'Escape') { if (panneauOuvert) lire(false); if (menuParcours) { menuParcours = false; renderBarre(); } return; }
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (e.key === '[') step(-1);
    else if (e.key === ']') step(1);
    else if (e.key === 'n' || e.key === 'N') notes();
    else if ((e.key === 'l' || e.key === 'L') && niveau === 'conception') lire();
  });
  window.addEventListener('resize', () => notesOn && planifierNotes());
  document.addEventListener('scroll', () => notesOn && planifierNotes(), { capture: true, passive: true });

  async function chargerContexte() {
    if (!racineIt) return;
    const repIt = await charger(racineIt + 'iteration.json');
    iterationMeta = repIt ? await repIt.json().catch(() => null) : null;
    const cible = racineConception || (metaIntegration ? `${racineIt}conceptions/${metaIntegration}/` : null);
    if (cible) {
      const rep = await charger(cible + 'conception.json');
      conception = rep ? await rep.json().catch(() => null) : null;
    }
    renderBarre();
    if (params.get('lire') === '1' && niveau === 'conception') lire(true);
  }

  const start = () => {
    document.documentElement.classList.toggle('hx-notes', notesOn);
    apply();
    chargerContexte();
    if (notesOn) setTimeout(planifierNotes, 300); // polices et images chargées
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
