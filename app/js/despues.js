/* Después del reto de 30 días: el estreno del día 31, las tres normas, la revisión de cada 30 días
   y el mapa con todo lo que tiene la app. Las normas viven donde siempre, en reto30.sistema.normas. */
(function () {
  'use strict';
  var MF = window.MF, D = MF.D, P = MF.P, S = MF.S = {}, Z = P.piezas, hm = D.hm, CADA = 30;
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function caja(t) { return '<span class="caja">' + esc(t) + '</span>'; }
  function a(t, href, cls) { return '<a class="btn ' + (cls || '') + '" href="' + href + '">' + t + '</a>'; }
  function btn(t, act, cls, extra) { return '<button type="button" class="btn ' + (cls || '') + '" data-d="' + act + '" ' + (extra || '') + '>' + t + '</button>'; }
  function sec(t, c, cls) { return '<section class="tramo ' + (cls || '') + '">' + (t ? '<h2>' + t + '</h2>' : '') + c + '</section>'; }
  function r30() { return MF.state.reto30; }
  function visto() { var s = D.st(); return s.visto || (s.visto = {}); }
  function ultimos(n, hasta) { return D.rango(D.suma(hasta || D.hoy(), 1 - n), n); }
  function mediaPantalla(n) { return D.media(ultimos(n).map(D.pantalla).filter(function (x) { return x != null; })); }

  /* ════════ las tres normas ════════ */
  var DE_MOMENTO = { cama: 'el móvil duerme fuera de la habitación', despertar: 'los primeros 20 minutos del día son sin móvil', comiendo: 'en la mesa no hay móviles', sofa: 'en el sofá, el móvil se queda en otro cuarto', trabajo: 'mientras trabajo, el móvil está en un cajón', bano: 'al baño voy sin móvil', esperando: 'cuando espero, no lo saco' };
  var OTRAS = ['las redes, una sola vez al día', 'si estoy con alguien, el móvil no está a la vista', 'antes de abrirlo, digo para qué', 'media hora sin pantallas antes de dormir'];
  S.normas = function () { return (r30().sistema.normas || []).map(function (x) { return String(x || '').trim(); }).filter(Boolean).slice(0, 3); };
  function mia() { return String(MF.limpia((r30().registros[24] || {}).respuesta) || '').trim().slice(0, 120); }   // la que escribió el día 24
  function ideas() {
    var l = [mia()], cuenta = {}, ya = S.normas(); ultimos(45).forEach(function (s) { ((D.dia(s) || {}).momentos || []).forEach(function (m) { cuenta[m] = (cuenta[m] || 0) + 1; }); });
    D.orden(cuenta).forEach(function (x) { l.push(DE_MOMENTO[x.id]); }); l = l.concat(DE_MOMENTO.cama, DE_MOMENTO.comiendo, OTRAS);
    return l.filter(function (x, i) { return x && l.indexOf(x) === i && ya.indexOf(x) < 0; }).slice(0, 6);
  }
  function editor() {
    var n = r30().sistema.normas, l = ideas();
    return '<div class="normas-ed">' + [0, 1, 2].map(function (i) { return '<label><span>' + (i + 1) + '</span><textarea rows="2" maxlength="120" data-norma="' + i + '" aria-label="norma ' + (i + 1) + '" placeholder="' + ['la que más te cambia el día', 'una más, si quieres', 'y otra, si quieres'][i] + '">' + esc(n[i] || '') + '</textarea></label>'; }).join('') + '</div>' +
      (S.normas().length < 3 && l.length ? '<div class="campo"><span>' + (mia() && l[0] === mia() ? 'la primera la escribiste el día 24' : 'por si te sirven') + '</span><div class="chips">' + l.map(function (t) { return '<button type="button" class="chip" data-d="norma-idea" data-v="' + esc(t) + '">' + esc(t) + '</button>'; }).join('') + '</div></div>' : '');
  }
  S.pantallaNormas = function () { return '<div class="pagina"><h1>tus tres ' + caja('normas.') + '</h1><p>Cortas y tuyas. Las ves cada mañana en Hoy, y por la noche te pregunto si las has cumplido.</p>' + editor() + '<div class="acciones">' + btn('listo', 'normas-listo', 'primary') + '</div></div>'; };
  function dada(s, t) { return ((D.dia(s) || {}).normas || {})[t]; }
  function cuenta(dias) {
    return S.normas().map(function (t) { var r = { t: t, si: 0, n: 0, v: 0 }; dias.forEach(function (s) { var x = dada(s, t); if (!x) return; r.n++; if (x === 'si') r.si++; r.v += x === 'si' ? 1 : x === 'a_medias' ? .5 : 0; }); return r; });
  }
  S.tramoNormas = function (s) {
    var l = S.normas(), sem = ultimos(7, s); if (!l.length) return sec('tus tres normas', '<p>Tres frases tuyas sobre el móvil. Son lo que evita que todo vuelva a ser como antes.</p>' + a('escribir mis normas', '#/mas/normas'));
    return sec('tus normas', '<ol class="normas">' + l.map(function (t) {
      var n = sem.filter(function (x) { return dada(x, t) === 'si'; }).length;
      return '<li><p>' + esc(t) + '</p><span class="puntos" role="img" aria-label="cumplida ' + n + ' de los últimos 7 días">' + sem.map(function (x) { var v = dada(x, t); return '<i class="' + (v === 'si' ? 'on' : v === 'a_medias' ? 'medio' : '') + '"></i>'; }).join('') + '</span></li>';
    }).join('') + '</ol><a class="suelto" href="#/mas/normas">cambiarlas</a>');
  };
  S.noche = function (s) {
    return '<h1>¿has cumplido tus ' + caja('normas?') + '</h1><p>Sin nota y sin castigo. Es para saber cuál te cuesta.</p>' + S.normas().map(function (t, i) {
      return '<div class="campo" role="group" aria-label="' + esc(t) + '"><span class="pregunta">' + esc(t) + '</span><div class="chips cinco">' + [['si', 'sí'], ['a_medias', 'a medias'], ['no', 'no']].map(function (x) { return '<button type="button" class="chip" aria-pressed="' + (dada(s, t) === x[0]) + '" data-d="norma-noche" data-i="' + i + '" data-v="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div></div>';
    }).join('');
  };
  S.deNoche = function (s) { var l = S.normas(), n = l.filter(function (t) { return dada(s, t) === 'si'; }).length, hay = l.some(function (t) { return dada(s, t); }); return hay ? '<p>' + (n === l.length ? (n === 1 ? 'Has cumplido tu norma.' : 'Has cumplido todas tus normas.') : n ? 'Has cumplido ' + n + ' de tus ' + l.length + ' normas.' : 'Hoy las normas no han salido. Mañana sigues.') + '</p>' : ''; };
  S.semana = function (dias) {
    var l = cuenta(dias).filter(function (x) { return x.n; });
    return l.length ? sec('tus normas', Z.barras(l.map(function (x) { return { t: x.t, v: x.v, de: x.n, cls: 'luz' }; }), function (v, x) { return D.dec(v) + ' de ' + x.de; }, Math.max.apply(null, l.map(function (x) { return x.n; }))) + '<p class="sub">Días cumplidos. Los que van a medias cuentan la mitad.</p>') : '';
  };

  /* ════════ el mapa: todo lo que tiene la app ════════ */
  S.MAPA = [
    ['cada día', [
      ['hueco', '#/hoy', 'un rato para lo que quieres', 'te propongo hora y objetivo, y lo llevas a tu calendario'],
      ['normas', '#/mas/normas', 'tus tres normas', 'tuyas, a la vista cada mañana'],
      ['habitos', '#/mas/habitos', 'tus hábitos', 'gestos pequeños que marcas con un toque'],
      ['uso', '#/uso', 'tus horas, leídas de una captura', 'sin escribir nada y sin salir de tu móvil'],
      ['noche', '#/noche', 'cerrar el día', 'cómo has dormido, cómo estás y qué te ha acercado']]],
    ['cuando te entren ganas', [
      ['sos', '', 'SOS', '47 cosas que hacer según dónde estés y cómo te sientas'],
      ['alternativas', '#/mas/herramientas', '50 cosas mejores que hacer scroll', 'y las tuyas propias'],
      ['plan', '#/mas/herramientas/plan', 'plan para días malos', 'para cuando todo se tuerce'],
      ['atajo', '#/mas/conexiones', 'la pregunta «¿para qué?»', 'sale al abrir la app que elijas. solo iPhone, en pruebas']]],
    ['para conocerte', [
      ['semana', '#/semana', 'tu semana', 'cuánto, cuándo y en qué apps'],
      ['mes', '#/semana/mes', 'tu mes', 'lo mismo, con más perspectiva'],
      ['patrones', '#/semana', 'lo que dicen tus datos', 'si duermes peor cuando miras más, qué día te pesa'],
      ['revision', '#/revision', 'tu revisión de cada 30 días', 'el test del primer día, otra vez'],
      ['evaluacion', '#/evaluacion', '¿cómo estoy?', 'seis frases, cada dos semanas']]],
    ['para ir a más', [
      ['reto7', '#/retos', 'siete retos de siete días', 'la cama, las mañanas, la mesa, volver a aburrirte'],
      ['objetivos', '#/mas/objetivos', 'tus objetivos', 'inglés, entrenar, tu proyecto. hasta tres a la vez'],
      ['ia', '#/reto30/bonus', 'la IA, a tu favor', 'preguntas ya escritas para la que uses'],
      ['fondo', '#/mas/herramientas', 'tu fondo de pantalla', 'con tu palabra']]]
  ];
  function mapa() {
    return S.MAPA.map(function (g) { return sec(g[0], '<div class="filas">' + g[1].map(function (x) { return x[0] === 'sos' ? '<button type="button" class="fila" data-action="sos"><span class="fila-t"><b>' + x[2] + '</b><small>' + x[3] + '</small></span>' + MF.icon('ir') + '</button>' : P.fila(x[1], x[2], x[3]); }).join('') + '</div>'); }).join('');
  }
  S.todo = function () { return '<div class="pagina"><h1>todo lo que puedes ' + caja('hacer.') + '</h1><p>No hace falta usarlo todo. Quédate con lo que te sirva.</p>' + mapa() + '<section class="tramo filas">' + P.fila('#/mas/camino', 'lo que viene', 'tu coach con inteligencia artificial, entre otras cosas') + '</section></div>'; };

  /* en Hoy, una cada día de las que aún no ha probado */
  var PRUEBA = [
    ['reto7', 'un reto de siete días', 'Para una sola cosa: la cama, la mesa, las mañanas. Un paso al día.', '#/retos', 'elegir uno', function (t) { return t.reto7 || t.retos7.length; }],
    ['mes', 'tu mes, entero', 'Ya tienes un mes apuntado. Mira qué ha cambiado y en qué apps.', '#/semana/mes', 'ver mi mes'],
    ['habitos', 'tus hábitos', 'Uno o dos gestos que quieras repetir. Los marcas aquí con un toque.', '#/mas/habitos', 'elegir uno', function (t) { return t.habitos.length; }],
    ['evaluacion', '¿cómo estoy?', 'Seis frases, un minuto. Repítelo cada dos semanas y verás si vas a mejor.', '#/evaluacion', 'hacerlo', function (t) { return t.evaluaciones.length; }],
    ['alternativas', 'tus propias alternativas', 'Escribe las tuyas y te las propondré cuando te entren ganas de móvil.', '#/mas/herramientas', 'añadir la mía', function () { return (MF.state.customAlternatives || []).length; }],
    ['ia', 'la IA, a tu favor', 'Preguntas ya escritas para que la IA que uses te ayude con tu objetivo.', '#/reto30/bonus', 'abrirlo'],
    ['fondo', 'tu fondo de pantalla', 'Con tu palabra, para que sea lo primero que veas al coger el móvil.', '#/mas/herramientas', 'hacerlo'],
    ['atajo', 'la pregunta «¿para qué?»', 'En el iPhone puede salir justo al abrir la app que más te cuesta. Está en pruebas.', '#/mas/conexiones', 'ver cómo se pone', function () { return /Android/.test(navigator.userAgent); }]
  ];
  S.prueba = function (s) {
    var t = D.st(), v = visto(), l = PRUEBA.filter(function (x) { return !v['p-' + x[0]] && !(x[5] && x[5](t)); }); if (!t.estreno || !l.length) return '';
    if (v.pruebaDia === s) return '';
    var x = l[0]; return sec('¿lo has probado?', '<p class="consejo">' + esc(x[1]) + '</p><p>' + esc(x[2]) + '</p><div class="acciones"><a class="btn" href="' + x[3] + '" data-prueba="' + x[0] + '">' + esc(x[4]) + '</a>' + '<button type="button" class="suelto" data-d="prueba-no" data-v="' + x[0] + '">ahora no</button></div>', 'aparte');
  };

  /* ════════ el estreno: día 31 ════════ */
  var paso = 0, PASOS = ['cambio', 'normas', 'tiempo', 'app', 'fin'];
  function ganado() { var b = D.st().base, m = mediaPantalla(7); return b != null && m != null ? Math.round(b - m) : 0; }
  S.estreno = function () {
    var k = PASOS[paso], h = '', pie = btn('seguir', 'est-sigue', 'primary'), g = ganado(), b = D.st().base, m = mediaPantalla(7);
    if (k === 'cambio') {
      var n = Object.keys(r30().registros).filter(function (i) { return r30().registros[i].tarea === 'si'; }).length;
      h = '<h1>ya no hay reto. <br>ahora mandas ' + caja('tú.') + '</h1><p>Durante 30 días te he dicho qué hacer. Desde hoy lo decides tú, y la app entera trabaja para que lo cumplas.</p>' +
        (m != null && b != null ? Z.barras([{ t: 'al empezar', v: b }, { t: 'esta última semana', v: m, cls: 'luz' }], hm) : '') + (n ? '<p class="cuenta"><b>' + n + (n === 1 ? ' día encendido' : ' días encendidos') + '</b> de 30. Esos ya no se apagan.</p>' : '') + (m != null && b != null ? '<p class="nota">Horas de pantalla al día. Estimación con lo que tú apuntas.</p>' : '');
      pie = btn('preparar mi app', 'est-sigue', 'primary');
    }
    if (k === 'normas') { h = '<h1>tus tres ' + caja('normas.') + '</h1><p>El reto te daba una tarea al día. Ahora tienes esto. Con una ya vale.</p>' + editor(); }
    if (k === 'tiempo') h = '<h1>' + (g >= 15 ? 'has ganado ' + hm(g).replace(/ /g, '&nbsp;') + ' al día. ¿para ' + caja('qué?') : '¿en qué quieres gastar tu ' + caja('tiempo?')) + '</h1><p>Elige de uno a tres. Cada mañana te propondré un hueco para uno.</p>' + Z.listaObjetivos() + Z.masObjetivos();
    if (k === 'app') h = '<h1>y esto es todo ' + caja('tuyo.') + '</h1><p>En el reto has visto una parte. Ahora está todo abierto, sin límite de días.</p><div class="mapa">' + S.MAPA.map(function (g1, i) { return '<div style="--f:url(/video/' + ['horizonte', 'manos', 'banco', 'cena'][i] + '-h.jpg)"><h2>' + g1[0] + '</h2><ul>' + g1[1].map(function (x) { return '<li>' + x[2] + '</li>'; }).join('') + '</ul></div>'; }).join('') + '</div><p class="nota">No hay que aprenderlo hoy. Cada día te enseñaré una cosa que aún no hayas probado.</p>';
    if (k === 'fin') { h = '<h1>este año lo enciendes ' + caja('tú.') + '</h1><p>Cada día que cumplas tu hueco se enciende uno más. Dentro de 30 días miramos juntos cómo vas.</p>' + P.ano().html; pie = btn('empezar', 'est-fin', 'primary'); }
    return '<section class="paso-a-paso estreno">' + Z.pasoCab(paso, PASOS.length, 'est-atras') + '<div class="paso-c">' + h + '</div><div class="paso-pie acciones">' + pie + '</div></section>';
  };

  /* ════════ la revisión de cada 30 días ════════ */
  var resp = [];
  function revs() { var t = D.st(); return t.revisiones || (t.revisiones = []); }
  function desde() { var l = revs(), t = D.st(); return l.length ? l[l.length - 1].fecha : r30().started ? D.suma(r30().startDate, 30) : t.estreno || ''; }
  S.toca = function (s) { var f = desde(); return !!f && MF.C.fase() === 'todo' && D.dias(f, s) >= CADA; };
  S.linea = function (s) { return S.toca(s) ? P.fila('#/revision', 'tu revisión de los 30 días', 'dos minutos para ver si mantienes el cambio') : ''; };
  S.faltan = function () { var f = desde(); return f ? Math.max(0, CADA - D.dias(f, D.hoy())) : 0; };
  function serie() {
    var t = (r30().guide || {}).testResults || {}, l = []; if (t.inicio) l.push({ t: 'al empezar el reto', v: +t.inicio.puntuacion }); if (t.dia29) l.push({ t: 'al acabarlo', v: +t.dia29.puntuacion });
    return l.concat(revs().map(function (x) { return { t: D.corta(x.fecha), v: x.puntuacion }; }));
  }
  function resultado() {
    var u = revs().slice(-1)[0], l = serie(), an = l.length > 1 ? l[l.length - 2].v : null, dif = an == null ? 0 : u.puntuacion - an, fin = r30().cierre.medicionFinal, h, p;
    if (an == null) { h = 'este es tu punto de ' + caja('partida.'); p = 'Dentro de 30 días lo repites y comparamos.'; }
    else if (dif < 0) { h = 'vas a ' + caja('mejor.'); p = 'Has bajado de ' + an + ' a ' + u.puntuacion + '. Lo que haces funciona.'; }
    else if (dif <= 2) { h = 'lo estás ' + caja('manteniendo.'); p = (dif ? 'De ' + an + ' a ' + u.puntuacion + ', casi igual. ' : '') + 'Mantenerlo sin nadie que te diga qué hacer es lo difícil.'; }
    else { h = 'se te está escapando un ' + caja('poco.'); p = 'De ' + an + ' a ' + u.puntuacion + '. Pasa, y es mejor verlo ahora que dentro de seis meses.'; }
    var out = '<div class="pagina"><h1>' + h + '</h1><p>' + p + '</p>' + sec('tu test', Z.barras(l.map(function (x, i) { return { t: x.t, v: x.v, cls: i === l.length - 1 ? 'luz' : '' }; }), function (v) { return v + ' de 33'; }, 33) + '<p class="sub">Cuanto más bajo, menos decide el móvil por ti. Te orienta, no es una prueba clínica.</p>');
    var pt = []; if (D.st().base != null) pt.push({ t: 'al empezar', v: D.st().base }); if (fin != null && isFinite(fin)) pt.push({ t: 'al acabar el reto', v: fin * 60 }); if (u.pantalla != null) pt.push({ t: 'estos 30 días', v: u.pantalla, cls: 'luz' });
    if (u.pantalla != null) out += sec('tus horas de pantalla al día', Z.barras(pt, hm) + '<p class="sub">Estimación con lo que tú apuntas.</p>');
    if (u.decidido) out += sec('para lo que quieres', '<p class="cifra"><strong>' + hm(u.decidido) + '</strong> en 30 días</p>');
    var ns = (u.normas || []).filter(function (x) { return x.n >= 3; }), peor = ns.slice().sort(function (x, y) { return x.v / x.n - y.v / y.n; })[0], sug = D.sugerido7();
    if (ns.length) out += sec('tus normas', Z.barras(ns.map(function (x) { return { t: x.t, v: Math.round(x.v / x.n * 100), cls: 'luz' }; }), function (v) { return v + ' %'; }, 100));
    out += sec('para los próximos 30 días', peor && peor.v / peor.n < .6 ? '<p class="consejo">Haz más fácil «' + esc(peor.t) + '».</p><p>Es la que más te cuesta. Una norma que casi nunca sale pide demasiado: recórtala o cámbiala.</p><div class="acciones">' + a('cambiar mis normas', '#/mas/normas') + '</div>'
      : dif > 2 && sug ? '<p class="consejo">Siete días de «' + esc(D.tit7(sug.def)) + '».</p><p>' + esc(sug.porque.charAt(0).toUpperCase() + sug.porque.slice(1)) + '</p><div class="acciones">' + a('ver el reto', '#/reto7/' + sug.def.id) + '</div>'
      : '<p class="consejo">Sigue igual, y sube una cosa.</p><p>Puede ser una norma nueva, un objetivo o un reto de siete días. Solo una.</p><div class="acciones">' + a('mis normas', '#/mas/normas') + a('ver los retos', '#/retos') + '</div>', 'aparte');
    return out + '<div class="acciones">' + a('volver a hoy', '#/hoy', 'primary') + '</div></div>';
  }
  S.revision = function () {
    var u = revs().slice(-1)[0], t = MF.data.test || {}, op = t.opciones || [], qs = t.preguntas || [], n = resp.filter(function (x) { return x != null; }).length;
    if (u && !resp.length && !S.toca(D.hoy())) return resultado() + '';
    return '<div class="pagina"><h1>¿sigues al ' + caja('mando?') + '</h1><p>Las mismas once preguntas del primer día. Contesta pensando en este último mes.</p>' + qs.map(function (q, i) {
      return '<div class="campo" role="group" aria-label="' + esc(MF.limpia(q.texto)) + '"><span class="pregunta">' + esc(MF.limpia(q.texto)) + '</span><div class="chips cinco">' + op.map(function (o) { return '<button type="button" class="chip" aria-pressed="' + (resp[i] === +o.valor) + '" data-d="rev" data-i="' + i + '" data-v="' + o.valor + '">' + esc(MF.limpia(o.texto).toLowerCase()) + '</button>'; }).join('') + '</div></div>';
    }).join('') + '<div class="acciones">' + btn('ver cómo voy', 'rev-guarda', 'primary', n < qs.length ? 'disabled' : '') + '</div></div>';
  };
  S.guardaRevision = function (rs) {
    var s = D.hoy(), dias = ultimos(CADA), r = D.resumen(dias), l = revs(); if (l.length && l[l.length - 1].fecha === s) l.pop();
    l.push({ fecha: s, puntuacion: rs.reduce(function (x, y) { return x + y; }, 0), respuestas: rs.slice(), pantalla: D.media(r.pantalla), decidido: r.decidido, encendidos: r.encendidos, normas: cuenta(dias).map(function (x) { return { t: x.t, v: x.v, n: x.n }; }) });
  };

  Object.assign(P.acciones, {
    'norma-idea': function (e) { var n = r30().sistema.normas, i = [0, 1, 2].find(function (k) { return !String(n[k] || '').trim(); }); if (i == null) return; n[i] = e.dataset.v; MF.save(); MF.router.refresca(); },
    'normas-listo': function () { r30().sistema.normas = S.normas().concat(['', '', '']).slice(0, 3); MF.save(); MF.ui.toast('guardado'); MF.router.go('#/hoy'); },
    'norma-noche': function (e) { var c = document.querySelector('[data-dia]'), d = D.edita(c ? c.dataset.dia : D.hoy()), t = S.normas()[+e.dataset.i]; d.normas = d.normas || {}; d.normas[t] = e.dataset.v; MF.save(); MF.router.refresca(); },
    'est-sigue': function () { paso = Math.min(PASOS.length - 1, paso + 1); MF.save(); MF.router.render(); },
    'est-atras': function () { if (!paso) return MF.router.go('#/hoy'); paso--; MF.router.render(); },
    'est-fin': function () { var t = D.st(); t.estreno = t.estreno || D.hoy(); t.listo = true; visto().todo = visto().todo || D.hoy(); visto().pruebaDia = D.hoy(); paso = 0; MF.save(); MF.router.go('#/hoy'); },
    'prueba-no': function (e) { visto()['p-' + e.dataset.v] = D.hoy(); visto().pruebaDia = D.hoy(); MF.save(); MF.router.refresca(); },
    rev: function (e) { resp[+e.dataset.i] = +e.dataset.v; MF.router.refresca(); },
    'rev-guarda': function () { var n = ((MF.data.test || {}).preguntas || []).length; if (resp.filter(function (x) { return x != null; }).length < n) return; S.guardaRevision(resp); resp = []; MF.save(); MF.router.render(); }
  });
  document.addEventListener('input', function (e) { var i = e.target.dataset.norma; if (i == null) return; r30().sistema.normas[+i] = e.target.value.slice(0, 120); MF.save(); });
  document.addEventListener('click', function (e) { var x = e.target.closest('[data-prueba]'); if (x) { visto()['p-' + x.dataset.prueba] = D.hoy(); visto().pruebaDia = D.hoy(); MF.save(); } });

  S.rutas = function () { var R = MF.router.ruta; R('#/estreno', S.estreno); R('#/revision', S.revision); R('#/todo', S.todo); R('#/mas/normas', S.pantallaNormas); };
})();
