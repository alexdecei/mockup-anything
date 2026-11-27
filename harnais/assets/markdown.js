/*
 * Rendu markdown minimal, sans dépendance — harnais mockup-anything.
 * Sert à lire le README d'une conception dans le hub et dans le sélecteur.
 * Couvre : titres, paragraphes, listes (- * 1.), cases [ ] [x], tableaux |…|, citations,
 * blocs de code ```, code `en ligne`, **gras**, *italique*, liens [texte](url), filets ---.
 * Le front matter YAML (--- … ---) est ignoré. Le HTML brut est échappé.
 * Navigateur : window.hxMarkdown(source) ; Node : import puis globalThis.hxMarkdown(source).
 * Ce fichier fait partie du harnais : ne pas le modifier dans un dépôt produit.
 */
(function (g) {
  'use strict';
  var esc = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  function inline(s) {
    var codes = [];
    s = esc(s).replace(/`([^`]+)`/g, function (m, c) { codes.push(c); return '\u0000' + (codes.length - 1) + '\u0000'; });
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (m, t, u) {
      var safe = /^(https?:|mailto:|#|\.{0,2}\/|[\w.-]+(\/|\.html|\.md|$))/i.test(u) ? u : '#';
      var ext = /^https?:/i.test(safe) ? ' target="_blank" rel="noopener"' : '';
      return '<a href="' + safe + '"' + ext + '>' + t + '</a>';
    });
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/__([^_]+)__/g, '<strong>$1</strong>');
    s = s.replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?!\w)/g, '$1<em>$2</em>');
    s = s.replace(/(^|[\s(])_([^_\s][^_]*?)_(?=[\s).,;:!?]|$)/g, '$1<em>$2</em>');
    return s.replace(/\u0000(\d+)\u0000/g, function (m, i) { return '<code>' + codes[+i] + '</code>'; });
  }

  function cells(line) {
    return line.trim().replace(/^\|/, '').replace(/\|$/, '').split(/(?<!\\)\|/).map(function (c) { return c.trim().replace(/\\\|/g, '|'); });
  }

  function md(src) {
    var lines = String(src || '').replace(/\r\n?/g, '\n').split('\n');
    if (lines[0] === '---') {
      var end = lines.indexOf('---', 1);
      if (end > 0) lines = lines.slice(end + 1);
    }
    var out = [];
    var i = 0;
    var para = [];
    var flush = function () { if (para.length) { out.push('<p>' + inline(para.join(' ')) + '</p>'); para = []; } };

    while (i < lines.length) {
      var l = lines[i];
      var m;
      if (/^\s*$/.test(l)) { flush(); i++; continue; }
      if ((m = l.match(/^```(.*)$/))) {
        flush();
        var code = [];
        i++;
        while (i < lines.length && !/^```/.test(lines[i])) code.push(lines[i++]);
        i++;
        out.push('<pre tabindex="0"><code>' + esc(code.join('\n')) + '</code></pre>');
        continue;
      }
      if ((m = l.match(/^(#{1,6})\s+(.*)$/))) {
        flush();
        var n = Math.min(6, m[1].length + 1); // # du README → h2 : le titre de page reste unique
        out.push('<h' + n + '>' + inline(m[2]) + '</h' + n + '>');
        i++; continue;
      }
      if (/^(-{3,}|\*{3,})\s*$/.test(l)) { flush(); out.push('<hr>'); i++; continue; }
      if (/^\s*\|/.test(l) && i + 1 < lines.length && /^\s*\|?\s*:?-{2,}/.test(lines[i + 1])) {
        flush();
        var head = cells(l);
        i += 2;
        var rows = [];
        while (i < lines.length && /^\s*\|/.test(lines[i])) rows.push(cells(lines[i++]));
        out.push('<div class="md-table" tabindex="0"><table><thead><tr>' + head.map(function (c) { return '<th scope="col">' + inline(c) + '</th>'; }).join('') +
          '</tr></thead><tbody>' + rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + inline(c) + '</td>'; }).join('') + '</tr>'; }).join('') +
          '</tbody></table></div>');
        continue;
      }
      if (/^>\s?/.test(l)) {
        flush();
        var q = [];
        while (i < lines.length && /^>\s?/.test(lines[i])) q.push(lines[i++].replace(/^>\s?/, ''));
        out.push('<blockquote>' + md(q.join('\n')) + '</blockquote>');
        continue;
      }
      if (/^\s*([-*+]|\d+[.)])\s+/.test(l)) {
        flush();
        var ordered = /^\s*\d/.test(l);
        var items = [];
        while (i < lines.length && /^\s*([-*+]|\d+[.)])\s+/.test(lines[i])) {
          var item = lines[i].replace(/^\s*([-*+]|\d+[.)])\s+/, '');
          i++;
          while (i < lines.length && /^\s{2,}\S/.test(lines[i]) && !/^\s*([-*+]|\d+[.)])\s+/.test(lines[i])) item += ' ' + lines[i++].trim();
          var box = item.match(/^\[([ xX])\]\s+(.*)$/);
          items.push(box
            ? '<li class="tache"><span class="case' + (box[1] === ' ' ? '' : ' faite') + '" aria-hidden="true">' + (box[1] === ' ' ? '' : '✓') + '</span>' +
              '<span class="visually-hidden">' + (box[1] === ' ' ? 'À faire : ' : 'Fait : ') + '</span>' + inline(box[2]) + '</li>'
            : '<li>' + inline(item) + '</li>');
        }
        out.push((ordered ? '<ol>' : '<ul>') + items.join('') + (ordered ? '</ol>' : '</ul>'));
        continue;
      }
      para.push(l.trim());
      i++;
    }
    flush();
    return out.join('\n');
  }

  g.hxMarkdown = md;
})(typeof window !== 'undefined' ? window : globalThis);
