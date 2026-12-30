/* Modo Foco · SOS: qué buscas, dónde estás, algo que haces ahora y si te ha servido.
   Lo que aprende se queda en MF.state.diario.sos, solo en este móvil. */
(function () {
  'use strict';
  var MF = window.MF, D = MF.D, P = MF.P, K = P.capas, A = P.acciones, st = D.st, S = null;
  function C() { return (MF.data || {}).sos || {}; }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function btn(t, act, cls, v) { return '<button type="button" class="btn ' + (cls || '') + '" data-d="' + act + '"' + (v != null ? ' data-v="' + esc(v) + '"' : '') + '>' + t + '</button>'; }
  function suelto(t, act, v) { return '<button type="button" class="suelto" data-d="' + act + '"' + (v != null ? ' data-v="' + esc(v) + '"' : '') + '>' + t + '</button>'; }
  function caja(t) { return '<span class="caja">' + esc(t) + '</span>'; }
  // la última palabra del título va en la caja
  function titulo(t) { var i = t.lastIndexOf(' '); return '<h2 id="capa-t">' + esc(t.slice(0, i + 1)) + caja(t.slice(i + 1) + '.') + '</h2>'; }
  function azar(l) { return l[Math.floor(Math.random() * l.length)]; }
  function log() { return st().sos || (st().sos = []); }
  function hora() { return D.ahora().getHours(); }
  function cabe(x) { var h = hora(); return !x.horas || (x.horas === 'dia' ? h >= 9 && h < 22 : h >= 18 || h < 4); }

  /* ── todo lo que se puede proponer: lo tuyo y lo de la app ── */
  function todas() {
    var l = [], c = C();
    D.objetivos().forEach(function (o) {
      var propias = (c.objetivos || {})[o.nombre];
      (propias || c.objetivo_libre || []).forEach(function (x) {
        l.push(Object.assign({}, x, propias ? {} : { id: x.id + '-' + o.id }, { titulo: x.titulo.replace('{bloque}', o.bloque || o.nombre), objetivo: o.nombre }));
      });
    });
    (MF.state.customAlternatives || []).forEach(function (x) { l.push({ id: 'p-' + x.id, titulo: String(x.texto).replace(/[.\s]+$/, ''), linea: 'La escribiste tú para un momento así.', tipo: 'tiempo', min: 5, durante: 'El móvil, boca abajo.', mia: true }); });
    return l.concat(c.actividades || []);
  }
  function nota(x, busca) {
    var suma = 1, peso = 2, ult = log().slice(-1)[0], mia = log().filter(function (r) { return r.id === x.id && r.busca === busca; }).slice(-1)[0];
    log().forEach(function (r) { if (r.id !== x.id) return; var w = r.busca === busca ? 1 : 0.5; suma += w * r.v; peso += w; });
    return suma / peso + (x.objetivo || x.mia ? 0.12 : 0) + (mia && mia.v === 1 ? 0.12 : 0) - (ult && ult.id === x.id && ult.v < 1 ? 0.4 : 0) + Math.random() * 0.08;
  }
  function lista(busca, sitio) {
    var aqui = todas().filter(function (x) { return cabe(x) && (x.mia ? sitio !== 'calle' : x.sitios.indexOf(sitio) >= 0); }), l = aqui.filter(function (x) { return x.mia || x.busca.indexOf(busca) >= 0; });
    function ordena(m) { return m.map(function (x) { return { x: x, n: nota(x, busca) }; }).sort(function (a, b) { return b.n - a.n; }).map(function (o) { return o.x; }); }
    // si hay muy pocas de lo que buscas, detrás van otras que sí se pueden hacer donde estás
    return ordena(l).concat(l.length < 3 ? ordena(aqui.filter(function (x) { return l.indexOf(x) < 0; })) : []);
  }
  P.sosMejor = function () {
    var m = {}; log().forEach(function (r) { var o = m[r.id] || (m[r.id] = { n: 0, v: 0 }); o.n++; o.v += r.v; o.r = r; });
    var id = Object.keys(m).filter(function (k) { return m[k].n >= 2 && m[k].v / m[k].n >= 0.75; }).sort(function (a, b) { return m[b].v - m[a].v; })[0], x = id && todas().find(function (t) { return t.id === id; });
    return x && cabe(x) ? Object.assign({ ultimo: m[id].r }, x) : null;
  };
  // primero los sitios donde sueles pulsar SOS a esta hora; luego, tus momentos de riesgo
  function sitios() {
    var h = hora(), n = {}, mapa = (MF.data.momentos || {}).mapa || {}, r = D.resumen(D.rango(D.suma(D.hoy(), -29), 30));
    log().forEach(function (x) { var d = Math.abs(x.h - h); n[x.sitio] = (n[x.sitio] || 0) + (Math.min(d, 24 - d) <= 2 ? 3 : 1); });
    D.orden(r.momentos).forEach(function (x, i) { var k = mapa[x.id] || (x.id === 'despertar' ? 'cama' : x.id); n[k] = (n[k] || 0) + Math.max(0, 1 - i * 0.3); });
    if (h >= 21 || h < 4) { n.cama = (n.cama || 0) + 0.5; n.sofa = (n.sofa || 0) + 0.5; }
    return (C().sitios || []).slice().sort(function (a, b) { return (n[b[0]] || 0) - (n[a[0]] || 0); });
  }

  // el plano de fondo acompaña a lo que buscas, y se apaga mientras lo haces
  function plano(hace) { var c = document.querySelector('.capa'); if (!c) return; if (S.busca) c.dataset.plano = S.busca; if (hace) c.dataset.hace = ''; else delete c.dataset.hace; }

  /* ── 1. qué buscas ── */
  P.sos = function () {
    S = { vistas: [] }; var m = P.sosMejor();
    K.abre('<h2 id="capa-t">¿qué estás ' + caja('buscando?') + '</h2>' + K.porque() + (m ? '<button type="button" class="opcion luz" data-d="sos-mejor"><b>' + esc(m.titulo) + '</b><small>lo que mejor te funciona</small></button>' : '') +
      '<div class="opciones">' + (C().busca || []).map(function (b) { return '<button type="button" class="opcion" data-d="sos-busca" data-v="' + b[0] + '"><b>' + esc(b[1]) + '</b><small>' + esc(b[2]) + '</small></button>'; }).join('') + '</div>' + btn('respirar un minuto, ya', 'sos-aire') + '<p class="nota">' + esc(C().ayuda || '').replace(/\b(024|112)\b/g, '<a href="tel:$1">$1</a>') + '</p>');
  };
  /* ── 2. dónde estás ── */
  P.sosBusca = function (b, antes) {
    S = { vistas: [], busca: b }; plano();
    K.dentro('<h2 id="capa-t">¿dónde ' + caja('estás?') + '</h2>' + (antes ? '<p>' + esc(antes) + '</p>' : '') + '<div class="chips grandes">' + sitios().map(function (x) { return '<button type="button" class="chip" data-d="sos-sitio" data-v="' + x[0] + '">' + esc(x[1]) + '</button>'; }).join('') + '</div>');
  };
  /* ── 3. una propuesta, no una lista ── */
  function propone() {
    var l = lista(S.busca, S.sitio), x = l.find(function (y) { return S.vistas.indexOf(y.id) < 0; });
    if (!x) { S.vistas = S.x ? [S.x.id] : []; x = l.find(function (y) { return S.vistas.indexOf(y.id) < 0; }) || l[0]; }
    if (!x) x = (C().actividades || [])[0]; if (!x) return K.cierra();
    ensena(x);
  }
  function ensena(x) {
    plano(); S.x = x; S.vistas.push(x.id); S.tema = x.temas ? azar(x.temas) : '';
    var antes = log().filter(function (r) { return r.id === x.id; }).slice(-1)[0];
    var por = antes && antes.v === 1 ? 'la última vez te sirvió' : x.objetivo ? 'por tu objetivo de ' + x.objetivo : x.mia ? 'una de las tuyas' : '';
    K.dentro((por ? '<p class="mi-porque">' + esc(por) + '</p>' : '') + titulo(x.titulo) + '<p>' + esc(x.linea) + '</p>' + (S.tema ? '<p class="tema">' + esc(S.tema) + '</p>' : '') + '<p class="nota">' + x.min + (x.min === 1 ? ' minuto' : ' minutos') + '</p><div class="acciones">' + btn(x.listo || 'empezar', 'sos-empieza', 'primary') + btn('otra idea', 'sos-otra') + '</div>');
  }

  /* ── 4. lo hacéis juntos ── */
  function sol(p) { return '<div class="sol" aria-hidden="true"><i style="transform:translateY(' + (100 - p * 100) + '%)"></i></div>'; }
  function pintaSol(p) { var i = document.querySelector('.sol i'); if (i) i.style.transform = 'translateY(' + (100 - Math.min(1, p) * 100).toFixed(2) + '%)'; }
  function mmss(s) { return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  var T = {
    aire: function () {
      K.dentro('<h2 id="capa-t" class="oculto">respirar un minuto</h2><div class="respira"><i></i><p aria-live="polite">coge aire</p></div><p class="nota" data-queda>un minuto</p>' + btn('ya está', 'sos-fin'));
      var t0 = Date.now(), p = document.querySelector('.respira p'), q = document.querySelector('[data-queda]'), ult = '';
      K.reloj(function () { var t = Math.floor((Date.now() - t0) / 1000), f = t % 10 < 4 ? 'coge aire' : 'suéltalo despacio'; if (t >= 60) return valora(); if (f !== ult) p.textContent = ult = f; q.textContent = 'quedan ' + (60 - t) + ' s'; }, 250);
    },
    pasos: function (x) {
      var i = -1, t0, total = x.pasos.length;
      S.sigue = function () {
        i++; if (i >= total) return valora(); t0 = Date.now();
        K.dentro(sol(0) + '<p class="nota centro">' + (i + 1) + ' de ' + total + '</p><h2 id="capa-t" class="paso-t">' + esc(x.pasos[i].t) + '</h2>' + btn(i === total - 1 ? 'ya está' : 'siguiente', 'sos-sigue'));
        K.reloj(function () { var p = (Date.now() - t0) / 1000 / x.pasos[i].s; pintaSol(p); if (p >= 1) S.sigue(); }, 250);
      };
      S.sigue();
    },
    cuenta: function (x) {
      var items = x.temasItems ? azar(x.temasItems) : x.items, total = items ? items.length : x.n, n = 0;
      S.sigue = function () { n++; if (n >= total && !(items && x.id === 'siete')) { pintaSol(1); K.para(); return setTimeout(function () { if (document.querySelector('.toca')) valora(); }, 500); } if (n >= total) return valora(); pinta(); };
      function pinta() { var e = document.querySelector('.toca'); if (e) { document.querySelector('[data-item]').textContent = items ? items[n] : S.tema; e.querySelector('b').textContent = n; pintaSol(n / total); } }
      K.dentro('<h2 id="capa-t" class="paso-t" data-item aria-live="polite">' + esc(items ? items[0] : S.tema) + '</h2><button type="button" class="toca" data-d="sos-sigue" aria-label="una más">' + sol(0) + '<b>0</b></button><p class="nota centro">' + (items ? 'Toca el círculo para seguir.' : 'Toca el círculo con cada una. Son ' + total + '.') + '</p>' + suelto('ya está', 'sos-fin'));
    },
    tiempo: function (x) {
      var fin = Date.now() + x.min * 6e4;
      K.dentro(sol(0) + '<p class="reloj" role="timer">' + mmss(x.min * 60) + '</p><h2 id="capa-t" class="paso-t">' + esc(S.haz || x.titulo) + '</h2><p>' + esc(x.durante) + '</p><p class="nota">Puedes bloquear el móvil. El tiempo sigue contando, aunque no suena al acabar.</p>' + btn('ya está', 'sos-fin'));
      var r = document.querySelector('.reloj');
      K.reloj(function () { var q = Math.ceil((fin - Date.now()) / 1000); if (q <= 0) return valora(); r.textContent = mmss(q); pintaSol(1 - q / (x.min * 60)); }, 500);
    },
    guarda: function (x) { valora(x.durante, 'cuando vuelvas, dime si te ha servido.'); },
    escribe: function (x) { K.dentro(titulo(x.titulo) + '<label class="grande"><span class="oculto">lo que te ronda</span><textarea rows="5" maxlength="280" data-sos="nota" placeholder="' + esc(x.ejemplo) + '"></textarea></label><p class="nota">Se queda en tu móvil.</p>' + btn('soltarlo', 'sos-suelta', 'primary')); },
    evito: function (x) { K.dentro('<h2 id="capa-t">' + esc(x.pregunta) + '</h2><label class="grande"><span class="oculto">lo que evitas</span><input data-sos="evito" maxlength="80" autocomplete="off" placeholder="' + esc(x.ejemplo) + '"></label><h3>¿y el primer gesto, el más pequeño?</h3><label class="grande"><span class="oculto">primer gesto</span><input data-sos="gesto" maxlength="80" autocomplete="off" placeholder="abrir el documento"></label>' + btn('empezar cinco minutos', 'sos-gesto', 'primary')); },
    persona: function (x) {
      var g = st().gente || []; S.msg = azar(x.mensajes);
      K.dentro('<h2 id="capa-t">¿a ' + caja('quién?') + '</h2>' + (g.length ? '<div class="chips">' + g.map(function (n) { return '<button type="button" class="chip" data-d="sos-gente" data-v="' + esc(n) + '">' + esc(n) + '</button>'; }).join('') + '</div>' : '') + '<label class="grande"><span class="oculto">nombre</span><input data-sos="quien" maxlength="30" autocomplete="off" placeholder="un nombre"></label><label class="grande"><span>tu mensaje</span><textarea rows="3" maxlength="280" data-sos="msg">' + esc(S.msg) + '</textarea></label><p class="nota">Lo envías tú, desde la app que elijas. Después, sal.</p><div class="acciones">' + btn('elegir dónde enviarlo', 'sos-envia', 'primary') + btn('otro mensaje', 'sos-msg') + '</div>');
    }
  };
  function empieza() { plano(true); S.haz = ''; (T[S.x.tipo] || T.tiempo)(S.x); }
  function campo(k) { var e = document.querySelector('[data-sos="' + k + '"]'); return e ? e.value.trim() : ''; }

  /* ── 5. ¿te ha servido? ── */
  function valora(arriba, abajo) {
    K.para(); if (S.dicho) return; S.dicho = true; plano();
    var d = D.edita(D.hoy()); d.sos = (d.sos || 0) + 1;
    S.r = { f: D.hoy(), h: hora(), busca: S.busca, sitio: S.sitio, id: S.x.id, v: 0.5, min: S.x.min }; MF.save();
    K.dentro((arriba ? '<h2 id="capa-t" class="paso-t">' + esc(arriba) + '</h2><p>' + esc(abajo) + '</p>' : '<h2 id="capa-t">¿te ha ' + caja('servido?') + '</h2>') + '<div class="opciones tres">' + [[1, 'sí'], [0.5, 'un poco'], [0, 'no']].map(function (o) { return '<button type="button" class="opcion" data-d="sos-vale" data-v="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div><p class="nota">Así, la próxima vez te propongo antes lo que te funciona.</p>');
  }
  function apunta(v) { S.r.v = v; log().push(S.r); if (log().length > 300) log().shift(); MF.save(); }

  Object.assign(A, {
    'sos-busca': function (e) { P.sosBusca(e.dataset.v); },
    'sos-sitio': function (e) { S.sitio = e.dataset.v; propone(); },
    'sos-mejor': function () { var m = P.sosMejor(); if (!m) return; S.busca = m.ultimo.busca; S.sitio = m.ultimo.sitio; ensena(m); },
    'sos-aire': function () { S.busca = 'descansar'; S.sitio = 'otro'; S.x = (C().actividades || []).find(function (x) { return x.tipo === 'aire'; }) || { id: 'aire', tipo: 'aire', min: 1 }; empieza(); },
    'sos-otra': propone, 'sos-empieza': empieza, 'sos-fin': function () { valora(); }, 'sos-sigue': function () { if (S.sigue) S.sigue(); },
    'sos-vale': function (e) {
      var v = +e.dataset.v; apunta(v);
      if (v === 0) { S.dicho = false; return K.dentro('<h2 id="capa-t">vale, esa ' + caja('no.') + '</h2><p>Queda apuntado: saldrá menos. ¿Probamos con otra?</p><div class="acciones">' + btn('sí, otra', 'sos-otra', 'primary') + btn('lo dejo aquí', 'capa-cierra') + '</div>'); }
      var n = D.rango(D.lunes(D.hoy()), 7).reduce(function (a, s) { return a + ((D.dia(s) || {}).sos || 0); }, 0);
      K.dentro('<h2 id="capa-t">has decidido ' + caja('tú.') + '</h2>' + K.porque() + '<p>' + (n > 1 ? 'Esta semana ya has parado a tiempo ' + n + ' veces. ' : '') + 'Ahora deja el móvil donde no lo veas.</p>' + btn('volver', 'capa-cierra', 'primary'));
    },
    'sos-suelta': function () { var t = campo('nota'); if (t) (st().notas = st().notas || []).push({ id: 'n' + Date.now(), t: t, f: D.hoy() }); valora(t ? 'suelto.' : '', 'Mañana lo tendrás en Hoy. Ahora ya no te toca sujetarlo. ¿Te ha servido?'); },
    'sos-gesto': function () { S.haz = campo('gesto') || campo('evito') || 'el primer paso, sin pensarlo'; T.tiempo(Object.assign({}, S.x, { durante: 'Solo cinco minutos. Después decides si sigues.' })); },
    'sos-gente': function (e) { var q = document.querySelector('[data-sos="quien"]'); if (q) q.value = e.dataset.v; },
    'sos-msg': function () { var l = S.x.mensajes.filter(function (m) { return m !== S.msg; }), m = document.querySelector('[data-sos="msg"]'); S.msg = azar(l); if (m) m.value = S.msg; },
    'sos-envia': function () {
      var n = campo('quien'), m = campo('msg') || S.msg, g = st().gente || (st().gente = []), hecho = function () { valora('enviado o no, te has acordado' + (n ? ' de ' + n : '') + '.', '¿te ha servido?'); };
      if (n) { st().gente = [n].concat(g.filter(function (x) { return x !== n; })).slice(0, 5); MF.save(); }
      if (navigator.share) navigator.share({ text: m }).then(hecho, function (er) { if (!er || er.name !== 'AbortError') location.href = 'sms:?&body=' + encodeURIComponent(m); });
      else { location.href = 'sms:?&body=' + encodeURIComponent(m); hecho(); }
    },
    'nota-fuera': function (e) { st().notas = (st().notas || []).filter(function (x) { return x.id !== e.dataset.v; }); MF.save(); MF.router.refresca(); }
  });
})();
