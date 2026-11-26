/*
 * Sélecteur de directions et mode revue des notes 🟠 — harnais de maquettage.
 * Usage dans un écran :
 *   <script src="<relatif>/harnais/assets/variants.js" defer></script>
 *   <section data-variant="liste-dense" data-variant-label="Liste dense">…</section>
 *   <div data-note="Ajout Claude : tri par défaut non spécifié">…</div>
 * Paramètres d'URL : ?v=<direction>  ?notes=1  ?capture=1 (masque le sélecteur)
 * Clavier (hors champ de saisie) : [ et ] = direction précédente / suivante ; N = notes.
 * API : window.maquette = { directions, active, set(nom), notes(bool) }
 * Ce fichier fait partie du harnais : ne pas le modifier dans un dépôt produit.
 */
(() => {
  'use strict';
  const params = new URLSearchParams(location.search);
  const capture = params.has('capture');

  // Styles globaux minimaux (le reste vit dans le shadow DOM, isolé du kit).
  const globalStyle = document.createElement('style');
  globalStyle.textContent = `
    [data-variant-off] { display: none !important; }
    @media print { #hx-switcher, #hx-notes { display: none !important; } }
    html.hx-notes [data-note] { outline: 2px dashed #e8890c !important; outline-offset: 2px; }
  `;
  document.head.appendChild(globalStyle);

  const humanize = (s) => s.replace(/[-_]+/g, ' ').replace(/^./, (c) => c.toUpperCase());

  function collectDirections() {
    const map = new Map();
    for (const el of document.querySelectorAll('[data-variant]')) {
      const names = el.dataset.variant.split(/\s+/).filter(Boolean);
      for (const name of names) {
        const label = names.length === 1 && el.dataset.variantLabel ? el.dataset.variantLabel : null;
        if (!map.has(name)) map.set(name, label || humanize(name));
        else if (label) map.set(name, label);
      }
    }
    return [...map].map(([nom, label]) => ({ nom, label }));
  }

  const directions = collectDirections();
  let active = directions.find((d) => d.nom === params.get('v'))?.nom || directions[0]?.nom || null;
  let notesOn = params.get('notes') === '1';

  function apply() {
    for (const el of document.querySelectorAll('[data-variant]')) {
      const names = el.dataset.variant.split(/\s+/);
      if (active && !names.includes(active)) el.setAttribute('data-variant-off', '');
      else el.removeAttribute('data-variant-off');
    }
    const url = new URL(location.href);
    if (active) url.searchParams.set('v', active);
    history.replaceState(null, '', url);
    window.maquette.active = active;
    renderSwitcher();
    renderNotes();
  }

  function set(nom) {
    if (!directions.some((d) => d.nom === nom)) return false;
    active = nom;
    apply();
    return true;
  }

  function step(delta) {
    if (directions.length < 2) return;
    const i = directions.findIndex((d) => d.nom === active);
    set(directions[(i + delta + directions.length) % directions.length].nom);
  }

  function notes(on) {
    notesOn = on === undefined ? !notesOn : !!on;
    document.documentElement.classList.toggle('hx-notes', notesOn);
    renderSwitcher();
    renderNotes();
  }

  window.maquette = { directions, active, set, notes: (on) => notes(on) };

  // ---------- Sélecteur (shadow DOM) ----------
  let switcherRoot = null;
  let collapsed = false;

  function renderSwitcher() {
    if (capture) return;
    const noteCount = [...document.querySelectorAll('[data-note]')].filter(visible).length;
    if (directions.length < 2 && noteCount === 0) return;
    if (!switcherRoot) {
      const host = document.createElement('div');
      host.id = 'hx-switcher';
      host.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:2147483646;';
      document.body.appendChild(host);
      switcherRoot = host.attachShadow({ mode: 'open' });
    }
    const btns = directions.length > 1
      ? directions.map((d) => `<button class="dir${d.nom === active ? ' on' : ''}" data-nom="${d.nom}" title="?v=${d.nom}">${escapeHtml(d.label)}</button>`).join('')
      : '';
    switcherRoot.innerHTML = `
      <style>
        :host { all: initial; }
        .bar { font: 13px/1.3 system-ui, -apple-system, "Segoe UI", sans-serif; color: #1d1d1f;
               background: rgba(255,255,255,.97); border: 1px solid #c9c9cf; border-radius: 10px;
               box-shadow: 0 4px 16px rgba(0,0,0,.18); padding: 6px; display: flex; gap: 4px;
               align-items: center; flex-wrap: wrap; max-width: calc(100vw - 24px); }
        .tag { font-weight: 600; padding: 0 6px; color: #55555c; }
        button { font: inherit; border: 1px solid transparent; background: transparent; border-radius: 7px;
                 padding: 5px 9px; cursor: pointer; color: inherit; }
        button:hover { background: #eeeef2; }
        button:focus-visible { outline: 2px solid #2b59c3; outline-offset: 1px; }
        .dir.on { background: #1d1d1f; color: #fff; }
        .notes.on { background: #e8890c; color: #fff; }
        .min { color: #55555c; }
      </style>
      <div class="bar" role="toolbar" aria-label="Maquette : directions et notes">
        ${collapsed ? '' : (directions.length > 1 ? `<span class="tag">Directions</span>${btns}` : '')}
        ${collapsed || noteCount === 0 ? '' : `<button class="notes${notesOn ? ' on' : ''}" title="Touche N">Notes 🟠 ${noteCount}</button>`}
        <button class="min" title="${collapsed ? 'Afficher' : 'Réduire'}">${collapsed ? '◆ Maquette' : '–'}</button>
      </div>`;
    switcherRoot.querySelectorAll('.dir').forEach((b) => b.addEventListener('click', () => set(b.dataset.nom)));
    switcherRoot.querySelector('.notes')?.addEventListener('click', () => notes());
    switcherRoot.querySelector('.min').addEventListener('click', () => { collapsed = !collapsed; renderSwitcher(); });
  }

  // ---------- Étiquettes des notes 🟠 ----------
  let notesRoot = null;

  function visible(el) {
    return !el.closest('[data-variant-off]') && el.getClientRects().length > 0;
  }

  function renderNotes() {
    if (!notesRoot) {
      const host = document.createElement('div');
      host.id = 'hx-notes';
      host.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0;z-index:2147483645;';
      document.body.appendChild(host);
      notesRoot = host.attachShadow({ mode: 'open' });
    }
    if (!notesOn) { notesRoot.innerHTML = ''; return; }
    const items = [...document.querySelectorAll('[data-note]')].filter(visible);
    notesRoot.innerHTML = `<style>
        .n { position: absolute; width: max-content; max-width: 280px; transform: translateY(-100%); font: 12px/1.35 system-ui, sans-serif; color: #3d2400;
             background: #ffe3bd; border: 1px solid #e8890c; border-radius: 6px; padding: 3px 7px;
             box-shadow: 0 2px 6px rgba(0,0,0,.15); pointer-events: none; }
      </style>` + items.map((el) => {
        const r = el.getBoundingClientRect();
        const left = Math.max(4, Math.min(r.left, document.documentElement.clientWidth - 290) + scrollX);
        return `<div class="n" style="left:${left}px;top:${Math.max(30, r.top + scrollY - 4)}px">🟠 ${escapeHtml(el.dataset.note)}</div>`;
      }).join('');
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  document.addEventListener('keydown', (e) => {
    const t = e.target;
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (e.key === '[') step(-1);
    else if (e.key === ']') step(1);
    else if (e.key === 'n' || e.key === 'N') notes();
  });
  window.addEventListener('resize', () => notesOn && renderNotes());

  const start = () => { document.documentElement.classList.toggle('hx-notes', notesOn); apply(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
