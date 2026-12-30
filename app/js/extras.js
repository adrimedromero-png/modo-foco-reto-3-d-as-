/* Reto de 30 días: fondo de pantalla con tu palabra, bonus de IA y emails del reto. */
(function () {
  'use strict';
  var MF = window.MF, esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  function guia() { return MF.state.reto30.guide || (MF.state.reto30.guide = {}); }
  function palabra() { return String((guia().compromiso || {}).anchor || '').trim(); }
  function aviso(t) { MF.ui.toast(t); }
  function capa(html, etiqueta) {
    var c = document.createElement('div'); c.className = 'share-card-modal'; c.setAttribute('role', 'dialog'); c.setAttribute('aria-modal', 'true'); c.setAttribute('aria-label', etiqueta); c.innerHTML = '<div class="share-card-content fondo-c">' + html + '</div>';
    document.body.appendChild(c); return c;
  }

  /* ── fondo de pantalla ── */
  function lienzo(txt, estilo) {
    var r = Math.max(2, window.devicePixelRatio || 1), sw = Math.min(screen.width, screen.height), sh = Math.max(screen.width, screen.height), movil = sw <= 540;
    var W = movil ? Math.round(sw * r) : 1179, H = movil ? Math.round(sh * r) : 2556, c = document.createElement('canvas'); c.width = W; c.height = H;
    var x = c.getContext('2d'), lista = document.fonts ? document.fonts.load('900 80px "Inter Display"').catch(function () {}) : Promise.resolve();
    var img = estilo === 'liso' ? Promise.resolve(null) : new Promise(function (ok) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { ok(null); }; i.src = '/video/' + (estilo === 'noche' ? 'noche' : 'horizonte') + '-v.jpg'; });
    return Promise.all([img, lista]).then(function (v) {
      var i = v[0]; x.fillStyle = '#0D0C0B'; x.fillRect(0, 0, W, H);
      if (i) {
        var e = Math.max(W / i.naturalWidth, H / i.naturalHeight), iw = i.naturalWidth * e, ih = i.naturalHeight * e; x.drawImage(i, (W - iw) / 2, (H - ih) / 2, iw, ih);
        var g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(13,12,11,.62)'); g.addColorStop(.45, 'rgba(13,12,11,.3)'); g.addColorStop(1, 'rgba(13,12,11,.72)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      } else { var s = x.createLinearGradient(0, 0, 0, H); s.addColorStop(0, '#0D0C0B'); s.addColorStop(1, '#2A2724'); x.fillStyle = s; x.fillRect(0, 0, W, H); }
      // la palabra va por debajo del reloj y de los avisos, y por encima de los botones de la pantalla de bloqueo
      var t = txt.toLowerCase(), px = W * .115, fuente = function () { x.font = '900 ' + px + 'px "Inter Display", Inter, sans-serif'; if ('letterSpacing' in x) x.letterSpacing = (-px * .045) + 'px'; };
      fuente(); while (x.measureText(t).width > W * .7 && px > 20) { px -= 2; fuente(); }
      var an = x.measureText(t).width, bw = an + px * .5, bh = px * 1.3, bx = (W - bw) / 2, by = H * .74, rd = px * .22;
      x.fillStyle = '#F3F1EC'; x.beginPath(); x.moveTo(bx + rd, by); x.arcTo(bx + bw, by, bx + bw, by + bh, rd); x.arcTo(bx + bw, by + bh, bx, by + bh, rd); x.arcTo(bx, by + bh, bx, by, rd); x.arcTo(bx, by, bx + bw, by, rd); x.fill();
      x.fillStyle = '#141312'; x.textBaseline = 'alphabetic'; x.textAlign = 'left'; x.fillText(t, bx + px * .25, by + px * .94);
      return new Promise(function (ok, mal) { c.toBlob(function (b) { b ? ok(b) : mal(new Error('png')); }, 'image/png'); });
    });
  }
  function abreFondo() {
    var estilo = 'amanecer', url = '', archivo = null, turno = 0;
    var c = capa('<label class="fondo-p">tu palabra<input type="text" maxlength="16" autocomplete="off" value="' + esc(palabra()) + '" placeholder="energía"></label><p class="muted">Una sola palabra que solo tú entiendas. Nunca tu objetivo: la verá cualquiera que mire tu móvil.</p>' +
      '<div class="chips" role="group" aria-label="fondo">' + [['amanecer', 'amanecer'], ['noche', 'noche'], ['liso', 'liso']].map(function (e) { return '<button type="button" class="chip" data-estilo="' + e[0] + '" aria-pressed="' + (e[0] === estilo) + '">' + e[1] + '</button>'; }).join('') + '</div>' +
      '<img alt="" hidden><div class="actions"><button type="button" class="btn primary" data-guarda disabled>guardar</button><button type="button" class="btn" data-cierra>cerrar</button></div>' +
      '<details><summary>cómo ponerlo en tu móvil</summary><p><strong>iPhone:</strong> guarda la imagen en Fotos. Ábrela, pulsa Compartir y elige usarla como fondo de pantalla. Ponla en la pantalla de bloqueo.</p><p><strong>Android:</strong> abre la imagen en tu galería, busca la opción de usarla como fondo y elige la pantalla de bloqueo.</p></details><p class="muted" role="status"></p>', 'tu fondo de pantalla');
    var campo = c.querySelector('input'), im = c.querySelector('img'), b = c.querySelector('[data-guarda]'), st = c.querySelector('[role=status]'), espera = 0;
    function pinta() {
      var t = campo.value.trim(), n = ++turno; b.disabled = true; if (!t) { im.hidden = true; st.textContent = 'escribe tu palabra y verás tu fondo.'; return; }
      st.textContent = ''; lienzo(t, estilo).then(function (blob) {
        if (n !== turno || !c.isConnected) return; if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(blob); archivo = new File([blob], 'modo-foco-fondo.png', { type: 'image/png' });
        im.src = url; im.alt = 'Fondo de pantalla con la palabra ' + t; im.hidden = false; b.disabled = false;
      }, function () { if (n === turno) st.textContent = 'no se ha podido crear la imagen. prueba otra vez.'; });
    }
    function cierra() { turno++; if (url) URL.revokeObjectURL(url); document.removeEventListener('keydown', tecla); c.remove(); }
    function tecla(e) { if (e.key === 'Escape') cierra(); }
    document.addEventListener('keydown', tecla);
    campo.addEventListener('input', function () { clearTimeout(espera); espera = setTimeout(pinta, 250); });
    c.addEventListener('click', function (e) {
      var k = e.target.closest('[data-estilo]'); if (k) { estilo = k.dataset.estilo; c.querySelectorAll('[data-estilo]').forEach(function (z) { z.setAttribute('aria-pressed', String(z === k)); }); pinta(); return; }
      if (e.target === c || e.target.closest('[data-cierra]')) { cierra(); return; }
      if (e.target.closest('[data-guarda]') && archivo) {
        var g = guia(), t = campo.value.trim(); g.compromiso = g.compromiso || {}; if (t && t !== g.compromiso.anchor) { g.compromiso.anchor = t; } g.fondo = true; MF.save();
        var baja = function () { var a = document.createElement('a'); a.href = url; a.download = 'modo-foco-fondo.png'; document.body.appendChild(a); a.click(); a.remove(); st.textContent = 'guardada. ahora ponla de fondo.'; };
        if (navigator.maxTouchPoints && navigator.canShare && navigator.canShare({ files: [archivo] })) navigator.share({ files: [archivo] }).then(function () { st.textContent = 'guardada. ahora ponla de fondo.'; }, function (x) { if (x && x.name !== 'AbortError') baja(); }); else baja();
      }
    });
    pinta();
  }

  /* ── bonus de IA ── */
  function diaReto() { var r = MF.state.reto30; return r.started ? Math.max(Number(r.day) >= 29 ? Number(r.day) : 0, MF.dayNumber(r.startDate)) : 0; }
  function bonus() { return MF.data.bonus_ia || {}; }
  function abierto() { return MF.acceso.abierto() && !!bonus().pasos && diaReto() >= (bonus().desde || 22); }
  function pantalla() {
    var b = bonus(), n = 0, ob = (guia().compromiso || {}).objective || (MF.D.objetivos()[0] || {}).nombre || 'recuperar mi tiempo', a = String(MF.limpia(ob) || 'recuperar mi tiempo').trim().replace(/[.]+$/, '');
    if (!abierto()) return '<section class="panel stack"><span class="eyebrow">bonus de la semana 4</span><h1>tu IA, a tu favor</h1><p class="lead">Se abre el día 22 de tu reto.</p><a class="btn" href="#/reto30">volver al reto</a></section>';
    return '<section class="panel stack bonus"><span class="eyebrow">bonus de la semana 4</span><h1>' + esc(b.titulo) + '</h1><p class="lead">' + esc(b.entrada) + '</p><ol class="reto-steps">' + b.pasos.map(function (p) {
      var t = p.prompt ? p.prompt.replace('{ancla}', a) : ''; return '<li><strong>' + esc(p.titulo) + '</strong><p>' + esc(p.texto) + '</p>' + (t ? '<blockquote id="prompt-' + (++n) + '">' + esc(t) + '</blockquote><button type="button" class="btn small" data-extra="copia" data-de="prompt-' + n + '">copiar la pregunta</button>' : '') + '</li>';
    }).join('') + '</ol><h2>los límites</h2><ul>' + b.limites.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul><a class="btn" href="#/reto30">volver al reto</a></section>';
  }
  function copia(el) {
    var t = el.textContent, elige = function () { var s = getSelection(), r = document.createRange(); r.selectNodeContents(el); s.removeAllRanges(); s.addRange(r); aviso('mantén pulsado el texto y elige copiar'); };
    if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { aviso('copiado'); }, elige); else elige();
  }

  /* ── emails del reto: solo si la persona quiere ── */
  function formEmail() {
    if (!window.EMAILS_RETO30) return '';
    var e = MF.state.reto30.email || {};
    return '<section class="card stack email30"><h2>¿te aviso por email?</h2><p>Cada mañana, el reto del día. Cada noche, un recordatorio corto. Es opcional.</p><label>tu email<input type="email" name="email30" autocomplete="email" inputmode="email" value="' + esc(e.email || '') + '"></label><label class="acepta"><input type="checkbox" name="acepto30"' + (e.email ? ' checked' : '') + '><span>Quiero recibir los emails del reto. Puedo darme de baja cuando quiera. <a href="/privacidad" target="_blank" rel="noopener">Privacidad</a></span></label><p class="form-error" role="alert"></p></section>';
  }
  /* devuelve false si hay que corregir algo; sin email se sigue igual */
  function leeEmail() {
    var c = document.querySelector('.email30'); if (!c) return true;
    var i = c.querySelector('[name=email30]'), e = i.value.trim().toLowerCase(), ok = c.querySelector('[name=acepto30]').checked, er = c.querySelector('.form-error'); er.textContent = '';
    if (!e) { if (ok) { er.textContent = 'escribe tu email o quita la marca.'; i.focus(); return false; } return true; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) { er.textContent = 'revisa tu email.'; i.focus(); return false; }
    if (!ok) { er.textContent = 'marca la casilla para recibir los emails, o borra tu email y sigue sin ellos.'; return false; }
    MF.state.reto30.email = { email: e, pend: ['guia'] }; return true;
  }
  function avisa(momento) {
    var e = MF.state.reto30.email; if (!e || !e.email || MF.demo) return; e.pend = e.pend || []; if (momento && e.pend.indexOf(momento) < 0) e.pend.push(momento); MF.save(); envia();
  }
  var enviando = false;
  function envia() {
    var e = MF.state.reto30.email, m = e && e.pend && e.pend[0], cod = MF.state.reto30.acceso; if (!m || !cod || enviando || MF.demo) return; enviando = true;
    fetch('/api/empezar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ codigo: cod, email: e.email, momento: m, acepto: true }) }).then(function (r) { enviando = false; if (r.ok || r.status === 400) { e.pend = e.pend.filter(function (x) { return x !== m; }); MF.save(); envia(); } }, function () { enviando = false; });
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-extra]'); if (!b) return;
    if (b.dataset.extra === 'fondo') abreFondo(); else if (b.dataset.extra === 'copia') copia(document.getElementById(b.dataset.de));
  });
  MF.X = { bonus: pantalla, bonusAbierto: abierto, botonFondo: function () { return '<button type="button" class="btn" data-extra="fondo">hacer mi fondo de pantalla</button>'; }, formEmail: formEmail, leeEmail: leeEmail, avisa: avisa, envia: envia };
})();
