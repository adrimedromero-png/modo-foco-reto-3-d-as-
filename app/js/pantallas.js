/* Modo Foco · pantallas del día a día: primera vez, Hoy, noche, Semana, Retos, Más, SOS y pausa. */
(function () {
  'use strict';
  var MF = window.MF, D = MF.D, P = MF.P = {}, C = D.cfg, reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var st = D.st, hm = D.hm, ic = function (n) { return MF.icon(n); };
  function caja(t) { return '<span class="caja">' + esc(t) + '</span>'; }
  function btn(txt, act, cls, extra) { return '<button type="button" class="btn ' + (cls || '') + '" data-d="' + act + '" ' + (extra || '') + '>' + txt + '</button>'; }
  function a(txt, href, cls) { return '<a class="btn ' + (cls || '') + '" href="' + href + '">' + txt + '</a>'; }
  function sec(titulo, cuerpo, cls) { return '<section class="tramo ' + (cls || '') + '">' + (titulo ? '<h2>' + titulo + '</h2>' : '') + cuerpo + '</section>'; }
  function fila(href, t, sub, extra, act) { var tag = href ? 'a' : 'button'; return '<' + tag + (href ? ' href="' + href + '"' : ' type="button" data-d="' + act + '"') + ' class="fila"><span class="fila-t"><b>' + t + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</span>' + (extra || '') + ic('ir') + '</' + tag + '>'; }
  function chip(txt, on, act, val, cls) { return '<button type="button" class="chip ' + (cls || '') + '" aria-pressed="' + !!on + '" data-d="' + act + '" data-v="' + esc(val) + '">' + txt + '</button>'; }
  function escala(k, v, act) { var l = C().escalas[k]; return '<div class="escala" role="group">' + l.map(function (t, i) { return '<button type="button" aria-pressed="' + (v === i + 1) + '" data-d="' + act + '" data-k="' + k + '" data-v="' + (i + 1) + '"><i style="--n:' + (i + 1) + '"></i><span>' + esc(t) + '</span></button>'; }).join('') + '</div>'; }
  function ruleta(id, val, paso, max, et) { return '<div class="ruleta" data-ruleta="' + id + '" data-val="' + val + '" data-paso="' + paso + '" data-max="' + max + '"><button type="button" data-d="gira" data-s="-1" aria-label="menos ' + esc(et) + '">' + ic('menos') + '</button><output aria-live="polite">' + hm(val) + '</output><button type="button" data-d="gira" data-s="1" aria-label="más ' + esc(et) + '">' + ic('mas1') + '</button></div>'; }
  function go(h) { MF.router.go(h); }
  function refresca() { MF.router.refresca(); }
  function guarda(sinPintar) { if (!MF.save()) MF.ui.toast('no se ha podido guardar en este móvil'); if (!sinPintar) refresca(); }
  function min1(s) { return s.charAt(0).toLowerCase() + s.slice(1); }
  function nuevoId() { return 'x' + Date.now().toString(36) + Math.floor(Math.random() * 999); }

  /* ── la escena: la luz cambia con tu día ── */
  var LUZ = { manana: ['horizonte', '.12'], dia: ['banco', '.3'], tarde: ['cena', '.2'], noche: ['noche', '.12'] };
  P.escena = function (path) {
    if (!window.CINE) return;
    var m = D.momento(), p = LUZ[m], hero = path === '#/hoy' || path === '#/bienvenida' || path.indexOf('#/noche') === 0 || path.indexOf('#/inicio') === 0 || path === '#/estreno';
    if (path === '#/bienvenida') p = ['horizonte', '.1'];
    if (path.indexOf('#/inicio') === 0 || path === '#/estreno') p = ['horizonte', '.5'];
    if (path.indexOf('#/noche') === 0) p = ['noche', '.45'];
    CINE.plano(p[0], hero ? p[1] : '.82');
    document.body.dataset.momento = m;
  };

  /* ── el año: 365 días que se encienden (al revés que en el analizador) ── */
  function primerDia() { var f = Object.keys(st().dias).sort()[0], h = D.hoy(); return f && f < h ? f : h; }
  P.ano = function (nuevo) {
    var ini = D.fecha(primerDia()), y = ini.getFullYear(), m0 = ini.getMonth(), hoy = D.hoy(), pri = primerDia();
    // pasado el primer año, empieza por el mes en curso de hace once meses
    var act = D.fecha(hoy), dif = (act.getFullYear() - y) * 12 + act.getMonth() - m0; if (dif > 11) { m0 += dif - 11; }
    var html = '', n = 0;
    for (var i = 0; i < 12; i++) {
      var f = new Date(y, m0 + i, 1, 12), largo = new Date(f.getFullYear(), f.getMonth() + 1, 0).getDate(), c = '';
      for (var k = 1; k <= largo; k++) {
        var s = D.iso(new Date(f.getFullYear(), f.getMonth(), k, 12)), l = D.luz(s); if (l === 1) n++;
        c += '<i class="' + (l === 1 ? 'on' : l ? 'medio' : s < pri ? 'antes' : s > hoy ? 'luego' : '') + (s === hoy ? ' hoy' : '') + (nuevo && s === hoy ? ' nuevo' : '') + '"></i>';
      }
      html += '<div class="mes"><span>' + D.MESES[f.getMonth()].slice(0, 3) + '</span>' + c + '</div>';
    }
    return { n: n, html: '<div class="ano" role="img" aria-label="Calendario de un año: ' + n + (n === 1 ? ' día encendido' : ' días encendidos') + '">' + html + '</div>' };
  };

  /* ── gráficos: una sola serie, etiqueta solo donde hace falta, y tabla debajo ── */
  function columnas(o) {
    var vs = o.vals.map(function (x) { return x.v; }).filter(function (v) { return v != null; }), max = Math.max.apply(null, vs.concat([o.ref || 0, o.min || 60])) * 1.08, pico = Math.max.apply(null, vs.concat([0])), visto = false;
    return '<div class="cols ' + (o.cls || '') + '" style="--c:' + o.vals.length + '">' + (o.ref ? '<div class="ref" style="bottom:' + (o.ref / max * 100).toFixed(1) + '%"><span>' + esc(o.refTxt) + '</span></div>' : '') +
      o.vals.map(function (x) {
        var tag = x.href ? 'a' : 'span', et = !visto && x.v != null && x.v === pico && o.etiqueta && !(o.ref && Math.abs(pico - o.ref) / max < .16); if (et) visto = true;
        return '<' + tag + ' class="col ' + (x.on ? 'on' : '') + '" ' + (x.href ? 'href="' + x.href + '" ' : 'role="img" ') + 'aria-label="' + esc(x.titulo) + '" data-pista="' + esc(x.titulo) + '"><b style="height:' + (x.v == null ? 0 : Math.max(2, x.v / max * 100)).toFixed(1) + '%">' + (et ? '<em>' + esc(o.etiqueta(x.v)) + '</em>' : '') + '</b><small>' + esc(x.pie || '') + '</small></' + tag + '>';
      }).join('') + '</div>';
  }
  function barras(l, fmt, tope) { var max = tope ? tope : l.length ? Math.max.apply(null, l.map(function (x) { return x.v; })) : 1; return '<ul class="barras">' + l.map(function (x) { return '<li><span>' + esc(x.t) + (x.sub ? '<small>' + esc(x.sub) + '</small>' : '') + '</span><i><b class="' + (x.cls || '') + '" style="width:' + (max ? Math.max(1.5, x.v / max * 100) : 0).toFixed(1) + '%"></b></i><strong>' + esc(fmt(x.v, x)) + '</strong></li>'; }).join('') + '</ul>'; }
  function tabla(cab, filas) { return '<details class="numeros"><summary>ver los números</summary><div class="tabla"><table><thead><tr>' + cab.map(function (c) { return '<th scope="col">' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>' + filas.map(function (f) { return '<tr>' + f.map(function (c, i) { return i ? '<td>' + esc(c) + '</td>' : '<th scope="row">' + esc(c) + '</th>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div></details>'; }
  var INI = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
  function colsPantalla(dias, corto) {
    var hoy = D.hoy();
    return columnas({ cls: corto ? 'bajo' : '', ref: st().base, refTxt: 'al empezar, ' + hm(st().base), etiqueta: hm, vals: dias.map(function (s) {
      var v = D.pantalla(s), f = D.fecha(s); return { v: v, on: s === hoy, pie: dias.length > 7 ? (f.getDate() === 1 || f.getDate() % 7 === 1 ? f.getDate() : '') : INI[f.getDay()], href: s <= hoy ? '#/semana/dia/' + s : '', titulo: D.larga(s) + ': ' + (v == null ? 'sin apuntar' : hm(v)) };
    }) });
  }

  /* ════════ primera vez ════════ */
  P.bienvenida = function () { return MF.C.puerta(); };
  var ini = { paso: 0, abierto: null };
  var PASOS = ['objetivos', 'porque', 'apps', 'base', 'fin'];
  function pasoCab(i, n, atras) { return '<div class="paso-cab"><button type="button" class="redondo" data-d="' + atras + '" aria-label="atrás">' + ic('atras') + '</button><div class="avance" role="img" aria-label="paso ' + (i + 1) + ' de ' + n + '">' + Array.from({ length: n }, function (_, k) { return '<i class="' + (k <= i ? 'on' : '') + '"></i>'; }).join('') + '</div></div>'; }
  function editorObjetivo(o) {
    return '<form class="editor" data-d-form="objetivo" data-id="' + esc(o.id || '') + '"><label>qué quieres<input name="nombre" type="text" maxlength="40" required value="' + esc(o.nombre || '') + '" placeholder="aprender inglés"></label><label>qué harás en ese rato<input name="bloque" type="text" maxlength="40" value="' + esc(o.bloque || '') + '" placeholder="una clase, un paseo, 10 páginas"></label><div class="campo"><span>cuánto rato</span>' + ruleta('min', o.min || 30, 5, 240, 'minutos') + '</div><div class="campo"><span>cuándo te va mejor</span><div class="chips">' + C().momentos_dia.map(function (m) { return '<label class="chip-r"><input type="radio" name="momento" value="' + m[0] + '" ' + ((o.momento || 'tarde') === m[0] ? 'checked' : '') + '><span>' + m[1] + '</span></label>'; }).join('') + '</div></div><div class="acciones"><button class="btn primary" type="submit">guardar objetivo</button>' + btn('cancelar', 'obj-cancela') + '</div></form>';
  }
  function listaObjetivos() {
    return '<ul class="lista-obj">' + st().objetivos.map(function (o) { return '<li class="' + (o.pausado ? 'pausado' : '') + '">' + (ini.abierto === o.id ? editorObjetivo(o) : '<div><b>' + esc(o.nombre) + '</b><small>' + o.min + ' min de ' + esc(o.bloque || o.nombre) + ', ' + (C().momentos_dia.find(function (m) { return m[0] === o.momento; }) || ['', ''])[1] + (o.pausado ? ' · en pausa' : '') + '</small></div><button type="button" class="redondo" data-d="obj-edita" data-v="' + o.id + '" aria-label="cambiar ' + esc(o.nombre) + '">' + ic('lapiz') + '</button><button type="button" class="redondo" data-d="obj-quita" data-v="' + o.id + '" aria-label="quitar ' + esc(o.nombre) + '">' + ic('cerrar') + '</button>') + '</li>'; }).join('') + '</ul>';
  }
  function masObjetivos() {
    if (ini.abierto === 'nuevo') return editorObjetivo({});
    if (D.objetivos().length >= 3) return '<p class="nota">Tres son suficientes. Con menos, llegas antes.</p>';
    var ya = st().objetivos.map(function (o) { return o.nombre; });
    return '<div class="chips">' + C().objetivos.filter(function (o) { return ya.indexOf(o.nombre) < 0; }).map(function (o) { return chip(esc(o.nombre), false, 'obj-ejemplo', o.nombre); }).join('') + chip('escribir el mío', false, 'obj-nuevo', '', 'fuerte') + '</div>';
  }
  P.inicio = function () {
    var k = PASOS[ini.paso], h = '', pie = '';
    if (k === 'objetivos') { h = '<h1>¿qué quieres en tu ' + caja('vida?') + '</h1><p>Elige de uno a tres. Cada mañana te propondré un hueco para uno.</p>' + listaObjetivos() + masObjetivos(); pie = btn(D.objetivos().length ? 'seguir' : 'lo haré luego', 'ini-sigue', D.objetivos().length ? 'primary' : ''); }
    if (k === 'porque') { h = '<h1>¿para qué quieres tu ' + caja('tiempo?') + '</h1><p>Una frase tuya. Te la recordaré cuando más falte hace: al pulsar SOS.</p><label class="grande"><span class="oculto">tu porqué</span><textarea data-d-campo="porque" maxlength="120" rows="3" placeholder="para estar de verdad con mi familia">' + esc(MF.state.porque) + '</textarea></label>'; pie = btn('seguir', 'ini-sigue', 'primary'); }
    if (k === 'apps') { h = '<h1>¿qué apps te quitan ' + caja('tiempo?') + '</h1><p>Hasta cinco. Son las que miraremos juntos cada noche.</p>' + chipsApps(); pie = btn('seguir', 'ini-sigue', 'primary'); }
    if (k === 'base') {
      var an = null; try { an = JSON.parse(localStorage.getItem('mf_informe') || 'null'); } catch (e) {} if (st().base == null) st().base = an && an.min ? an.min : 240;
      h = '<h1>¿cuánto miras el móvil ' + caja('al día?') + '</h1><p>' + (an && an.min ? 'Este es tu número del analizador. Cámbialo si hace falta.' : 'Más o menos. Lo tienes en Ajustes, en Tiempo de uso.') + '</p>' + ruleta('base', st().base, 15, 1200, 'minutos') + '<p class="cuenta" data-cuenta>' + cuentaAno(st().base) + '</p>' + captura('base'); pie = btn('seguir', 'ini-sigue', 'primary');
    }
    if (k === 'fin') { h = '<h1>este es tu año. <br>vamos a ' + caja('encenderlo.') + '</h1><p>Cada día que cumplas tu hueco, se enciende uno. Ninguno se apaga después.</p>' + P.ano().html; pie = btn('ir a mi primer día', 'ini-fin', 'primary'); }
    return '<section class="paso-a-paso">' + pasoCab(ini.paso, PASOS.length, 'ini-atras') + '<div class="paso-c">' + h + '</div><div class="paso-pie acciones">' + pie + '</div></section>';
  };
  function cuentaAno(m) { return 'Son <b>' + Math.round(m * 365 / 1440) + ' días completos</b> cada año, día y noche. Es una estimación.'; }
  function chipsApps() {
    var ids = C().apps.map(function (x) { return x.id; }); st().apps.forEach(function (id) { if (ids.indexOf(id) < 0) ids.push(id); });
    return '<div class="chips">' + ids.map(function (id) { return chip(esc(D.nombreApp(id)), st().apps.indexOf(id) >= 0, 'app-vigila', id); }).join('') + '</div><form class="en-linea" data-d-form="app-nueva"><label><span class="oculto">otra app</span><input name="nombre" type="text" maxlength="28" placeholder="otra app"></label><button class="btn" type="submit">añadir</button></form>';
  }
  function captura(para) { return '<label class="btn sube"><input type="file" accept="image/*" data-d-captura="' + para + '">' + ic('foto') + '<span>leerlo de una captura</span></label><p class="nota" data-lector role="status">La captura se lee aquí mismo. No sale de tu móvil.</p>'; }

  /* ════════ hoy ════════ */
  var salta = 0, eligeHora = false, extra = false;
  P.hoy = function () {
    var s = D.hoy(), d = D.dia(s) || {}, m = D.momento(), act = D.huecoActual(s), h1, p = '', acc = '';
    if (m === 'noche' && !d.cerrado && (D.st().listo || D.objetivos().length)) {
      h1 = '¿cómo ha ido tu ' + caja('día?'); p = 'Un minuto y lo cierras.'; acc = a('cerrar el día', '#/noche', 'primary') + (act ? boton_hecho() : '');
    } else if (d.cerrado) {
      var dec = D.decidido(s), man = D.propuesta(D.suma(s, 1)); h1 = dec ? 'hoy, ' + hm(dec) + ' para ' + caja('ti.') : 'mañana es otro ' + caja('día.'); p = man ? 'Mañana, ' + man.min + ' min de ' + esc(man.bloque) + '. Ya puedes soltar el móvil.' : 'Ya puedes soltar el móvil.';
    } else { var hu = P.hueco(s); h1 = hu.h1; p = hu.p; acc = hu.acc; }
    return '<div class="hoy"><header class="portada"><p class="fecha">' + D.larga(s) + '</p><h1>' + h1 + '</h1><p>' + p + '</p><div class="acciones">' + acc + '</div></header><div class="hoja">' + MF.C.novedad() + lineas(s, d) + MF.S.tramoNormas(s) + (d.sueno == null && m !== 'noche' && !d.cerrado ? tramoSueno(d) : '') + tramoPantalla(s) + tramoConsejo(s) + tramoHabitos(s) + tramoObjetivos(s) + MF.S.prueba(s) + tramoCoach() + tramoAno() + '</div></div>';
  };
  /* el hueco del día: qué se propone y con qué botones */
  P.hueco = function (s) {
    var d = D.dia(s) || {}, act = D.huecoActual(s), hechos = D.huecos(s).filter(function (h) { return h.estado === 'hecho' || h.estado === 'medias'; }), prop = D.propuesta(s, salta), h1, p = '', acc = '';
    if (!D.st().objetivos.length) {
      h1 = 'hoy empieza por lo que ' + caja('quieres.'); p = 'Dime de uno a tres objetivos y cada mañana te propondré un hueco para uno.'; acc = a('elegir mis objetivos', D.st().base == null ? '#/inicio' : '#/mas/objetivos', 'primary');
    } else if (act) {
      h1 = 'a las ' + esc(act.hora) + ', ' + caja(act.bloque + '.'); p = act.min + ' minutos. Cuando acabes, mantén pulsado y enciende tu día.'; acc = boton_hecho() + (MF.C.abre('calendario') ? '<div class="cal">' + btn(ic('cal') + 'a mi calendario', 'ics') + a('a Google Calendar', esc(D.google(s, act)) + '" target="_blank" rel="noopener') + '</div>' : '') + '<button type="button" class="suelto" data-d="hueco-quita">cambiar de plan</button>';
    } else if (hechos.length && !extra) {
      h1 = 'hoy ya has encendido tu ' + caja('día.'); p = hm(D.decidido(s)) + ' para ' + esc(hechos.map(function (h) { return h.bloque; }).filter(function (x, i, l) { return l.indexOf(x) === i; }).join(' y ')) + '.'; acc = prop ? btn('añadir otro hueco', 'hueco-extra') : '';
    } else if (d.hoyno && !extra) {
      h1 = 'hoy, sin ' + caja('plan.'); p = 'Está bien. Mañana te propongo otro hueco.'; acc = btn('pensándolo mejor, sí', 'hueco-extra');
    } else if (prop) {
      h1 = 'hoy, ' + prop.min + ' min de ' + caja(prop.bloque + '.');
      p = 'A las ' + prop.hora + '. ¿Te va bien?';
      acc = (eligeHora ? '<form class="en-linea" data-d-form="hora"><label><span class="oculto">hora</span><input type="time" name="hora" value="' + prop.hora + '" required></label><button class="btn primary" type="submit">a esta hora</button></form>' : btn('lo hago', 'hueco-si', 'primary') + btn('cambiar la hora', 'hueco-hora')) +
        '<div class="sueltos">' + (D.objetivos().length > 1 ? '<button type="button" class="suelto" data-d="hueco-otro">otro objetivo</button>' : '') + '<button type="button" class="suelto" data-d="hueco-no">hoy no</button></div>';
    } else { h1 = 'hoy decides ' + caja('tú.'); p = 'Tus objetivos están en pausa.'; acc = a('ver mis objetivos', '#/mas/objetivos'); }
    return { h1: h1, p: p, acc: acc };
  };
  P.manten = function (k, t) { return '<button type="button" class="btn primary manten" data-manten="' + k + '"><i></i><span>' + t + '</span></button>'; };
  function boton_hecho() { return P.manten('hecho', 'mantén pulsado: lo he hecho'); }
  function tramoSueno(d) { return sec('¿cómo has dormido?', escala('sueno', d.sueno, 'bien')); }
  function lineas(s, d) {
    var l = [], r3 = D.reto3(s), r30 = D.reto30(s), r7 = D.reto7(s), g = MF.state.reto30, ayer = D.suma(s, -1), da = D.dia(ayer);
    var enReto = MF.C.fase() === 'reto', ult = Math.max.apply(null, [0].concat(Object.keys(g.registros || {}).map(Number)));
    if (g.started && g.unlocked && !r30 && MF.dayNumber(g.startDate, s) > 30 && Number(g.day) < 31) l.push(fila('#/reto30', 'reto de 30 días', 'te falta ver tu mes y cerrarlo'));
    if (!enReto) l.push(MF.S.linea(s));
    if (enReto && r30 - ult >= 3) l.push(fila('#/mas/herramientas/plan', 'qué bien que hayas vuelto', 'no pasa nada por parar. sigues en el día ' + r30));
    if (r30 && !enReto) l.push(fila('#/reto30', 'reto de 30 días, día ' + r30, esc(min1(MF.limpia((MF.data.retos.byDay[r30] || {}).titulo || 'ver la tarea')))));
    if (r3) l.push(fila('#/reto3/' + r3, 'reto de 3 días, día ' + r3, esc(min1(((MF.data.reto3.dias || [])[r3 - 1] || {}).resumen || 'ver la tarea'))));
    if (r7 && r7.activo) l.push(fila('#/reto7', esc(r7.titulo) + ', día ' + r7.n, esc(r7.def.dias[r7.n - 1])));
    if (st().compromiso && st().compromiso.semana === D.lunes(s)) l.push('<p class="fila fija"><span class="fila-t"><b>tu compromiso de esta semana</b><small>' + esc(st().compromiso.texto) + '</small></span></p>');
    (st().notas || []).filter(function (x) { return x.f < s; }).forEach(function (x) { l.push('<div class="fila"><span class="fila-t"><b>' + esc(x.t) + '</b><small>Lo soltaste con el SOS. Hazlo hoy o déjalo ir.</small></span><button type="button" class="btn small" data-d="nota-fuera" data-v="' + esc(x.id) + '">listo</button></div>'); });
    if (primerDia() < ayer && !(da && da.cerrado) && st().ayerVisto !== ayer) l.push('<div class="fila"><a class="fila-t" href="#/noche/' + ayer + '"><b>¿apuntamos lo de ayer?</b><small>Si no, no pasa nada.</small></a><button type="button" class="redondo" data-d="ayer-no" aria-label="cerrar aviso">' + ic('cerrar') + '</button></div>');
    if (D.fecha(s).getDay() === 0 && d.cerrado && MF.C.abre('semana')) l.push(fila('#/semana', 'tu semana está lista', 'mírala en un minuto'));
    l = l.filter(Boolean); return l.length ? '<section class="tramo filas">' + l.join('') + '</section>' : '';
  }
  function tramoPantalla(s) {
    var v = D.pantalla(s), sem = D.rango(D.suma(s, -6), 7), med = D.media(sem.map(D.pantalla).filter(function (x) { return x != null; })), b = st().base, dif = b != null && med != null ? Math.round(b - med) : null, d = D.dia(s) || {};
    var frase = v != null ? '<p class="cifra"><strong>' + hm(v) + '</strong> hoy' + (d.uso.origen === 'captura' ? ', leído de tu captura' : '') + '</p>' : med != null ? '<p class="cifra"><strong>' + hm(med) + '</strong> al día, de media</p>' : '<p>Apúntalo hoy y empezaremos a ver tu evolución.</p>';
    var ap = D.aperturas(s), cuenta = {}; ap.forEach(function (x) { cuenta[x.app] = (cuenta[x.app] || 0) + 1; });
    return sec('tu tiempo de pantalla', frase + (dif ? '<p class="sub">' + hm(Math.abs(dif)) + (dif > 0 ? ' menos que al empezar.' : ' más que al empezar.') + ' Estimación con lo que apuntas.</p>' : '') + (med != null ? colsPantalla(sem, true) : '') + (ap.length ? '<p class="sub">' + D.orden(cuenta).map(function (x) { return esc(D.nombreApp(x.id)) + ', ' + x.n + (x.n === 1 ? ' vez' : ' veces'); }).join(' · ') + '</p>' : '') +
      '<div class="acciones">' + a(v == null ? 'apuntar lo de hoy' : 'cambiarlo', '#/uso') + (MF.C.abre('semana') ? '<a class="suelto" href="#/semana">ver el análisis</a>' : '') + '</div>');
  }
  function tramoConsejo(s) { var r = D.recomienda(s); return r ? sec('para hoy', '<p class="consejo">' + esc(r.texto) + '</p><p class="sub">Por qué: ' + esc(min1(r.porque)) + '</p>', 'aparte') : ''; }
  function tramoHabitos(s) {
    var hs = st().habitos, d = (D.dia(s) || {}).habitos || {}, sem = D.rango(D.suma(s, -6), 7);
    return sec('tus hábitos', hs.length ? '<ul class="habitos">' + hs.map(function (h) {
      return '<li><button type="button" class="marca" aria-pressed="' + !!d[h.id] + '" data-d="habito" data-v="' + h.id + '"><i>' + ic('visto') + '</i><span>' + esc(h.nombre) + '</span></button><span class="puntos" role="img" aria-label="' + sem.filter(function (x) { return ((D.dia(x) || {}).habitos || {})[h.id]; }).length + ' de los últimos 7 días">' + sem.map(function (x) { return '<i class="' + (((D.dia(x) || {}).habitos || {})[h.id] ? 'on' : '') + '"></i>'; }).join('') + '</span></li>';
    }).join('') + '</ul><a class="suelto" href="#/mas/habitos">cambiar mis hábitos</a>' : '<p>Elige uno o dos gestos pequeños que quieras repetir.</p>' + a('elegir hábitos', '#/mas/habitos'));
  }
  function tramoObjetivos(s) {
    var os = D.objetivos(); if (!os.length) return '';
    return sec('tus objetivos esta semana', barras(os.map(function (o) { return { t: o.nombre, v: D.semanaDe(o.id, s), cls: 'luz' }; }), hm) + '<a class="suelto" href="#/mas/objetivos">cambiar mis objetivos</a>');
  }
  function tramoCoach() { return '<section class="tramo filas">' + fila('#/coach', 'tu coach', 'con inteligencia artificial. aún no está activo') + '</section>'; }
  function tramoAno() { var x = P.ano(); return sec(x.n ? x.n + (x.n === 1 ? ' día encendido' : ' días encendidos') : 'tu año, por encender', x.html + '<p class="sub">Un día se enciende cuando cumples tu hueco o tu reto. No se apaga nunca.</p>'); }

  P.lineas = lineas; P.fila = fila; P.piezas = { barras: barras, columnas: columnas, pasoCab: pasoCab, listaObjetivos: listaObjetivos, masObjetivos: masObjetivos };
  P.tramos = { sueno: tramoSueno, pantalla: tramoPantalla, consejo: tramoConsejo, habitos: tramoHabitos, objetivos: tramoObjetivos };

  /* ── encender el día ── */
  P.enciende = function (s, estado) {
    var h = D.huecoActual(s); if (h) h.estado = estado || 'hecho'; extra = false; MF.save(); prende(hm(h ? h.min : 0) + ' de ' + esc(h ? h.bloque : '') + '.');
  };
  P.enciendeReto = function (s) { marcaReto(s, '30', 'si'); MF.save(); prende('Día ' + D.reto30(s) + ' del reto, hecho.'); };
  function prende(txt) {
    var x = P.ano(true), c = document.createElement('div'); c.className = 'encendido'; c.setAttribute('role', 'dialog'); c.setAttribute('aria-modal', 'true'); c.setAttribute('aria-labelledby', 'enc-t');
    c.innerHTML = '<div class="destello"></div><div class="enc-c"><h2 id="enc-t">un día más, ' + '<span class="caja">encendido.</span></h2><p>' + txt + ' ' + (x.n === 1 ? 'El primero de tu año.' : 'Ya son ' + x.n + '.') + '</p>' + x.html + btn('seguir con mi día', 'enc-cierra', 'primary') + '</div>';
    document.body.appendChild(c); refresca(); atrapa(c);
  }

  /* ════════ tu uso: a mano o con captura ════════ */
  function formUso(s) {
    var u = (D.dia(s) || {}).uso || {}, ap = u.apps || {}, ids = st().apps.slice(); Object.keys(ap).forEach(function (id) { if (ids.indexOf(id) < 0) ids.push(id); });
    return '<div class="uso">' + captura('uso') + '<div class="campo"><span>en total</span>' + ruleta('total', u.total != null ? u.total : (st().base || 180), 15, 1440, 'tiempo total') + '</div>' + (ids.length ? '<div class="campo"><span>por app</span>' + ids.map(function (id) { return '<div class="uso-app"><b>' + esc(D.nombreApp(id)) + '</b>' + ruleta('app:' + id, ap[id] || 0, 15, 1440, D.nombreApp(id)) + '</div>'; }).join('') + '</div>' : '') + '<label class="campo"><span>desbloqueos (opcional)</span><input type="number" inputmode="numeric" min="0" max="999" data-desb value="' + esc(u.desbloqueos || '') + '" placeholder="0"></label></div>';
  }
  function leeUso(s) {
    var raiz = document.querySelector('.uso'); if (!raiz) return; var d = D.edita(s), u = d.uso || (d.uso = {}); u.apps = u.apps || {};
    raiz.querySelectorAll('[data-ruleta]').forEach(function (r) { var v = +r.dataset.val, k = r.dataset.ruleta; if (k === 'total') u.total = v; else { var id = k.slice(4); if (v > 0 || u.apps[id] != null || st().apps.indexOf(id) >= 0) u.apps[id] = v; } });
    var suma = Object.keys(u.apps).reduce(function (x, k) { return x + u.apps[k]; }, 0); if (suma > u.total) u.total = Math.min(1440, suma);
    var b = +raiz.querySelector('[data-desb]').value; if (b > 0) u.desbloqueos = Math.min(999, Math.round(b)); else delete u.desbloqueos;
    u.origen = raiz.dataset.origen || u.origen || 'manual';
  }
  P.uso = function (r) { var s = /^\d{4}-\d\d-\d\d$/.test(r && r[0]) ? r[0] : D.hoy(); return '<section class="pagina" data-dia="' + s + '"><h1>¿cuánto lo has ' + caja('mirado?') + '</h1><p class="sub">' + D.larga(s) + '. En el iPhone: Ajustes, Tiempo de uso, vista Día.</p>' + formUso(s) + '<div class="acciones">' + btn('guardar', 'uso-guarda', 'primary') + '</div></section>'; };

  /* ════════ la noche ════════ */
  var noche = { paso: 0, dia: '' };
  function pasosNoche(s) {
    var reto = D.reto3(s) || D.reto30(s) || (D.reto7(s) || {}).activo, C1 = MF.C;
    // durante el reto, primero el reto, y las preguntas nuevas llegan con su parte de la app
    if (C1.fase() === 'reto') return [reto ? 'reto' : '', 'uso', C1.abre('hueco') && (D.objetivos().length || D.huecos(s).length) ? 'hueco' : '', C1.abre('hueco') ? 'acercado' : '', C1.abre('descanso') ? 'sentir' : '', 'momentos', 'cierre'].filter(Boolean);
    var p = ['uso']; if (D.objetivos().length || D.huecos(s).length) p.push('hueco'); p.push('acercado'); if (C1.fase() === 'todo' && MF.S.normas().length) p.push('normas'); p.push('sentir', 'momentos'); if (reto) p.push('reto'); p.push('cierre'); return p;
  }
  function opciones(l, v, act, k) { return '<div class="opciones">' + l.map(function (x) { return '<button type="button" class="opcion" aria-pressed="' + (v === x[0]) + '" data-d="' + act + '" data-k="' + (k || '') + '" data-v="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>'; }
  var SI = [['si', 'sí'], ['a_medias', 'a medias'], ['no', 'no']];
  P.noche = function (r) {
    var s = /^\d{4}-\d\d-\d\d$/.test(r && r[0]) && r[0] <= D.hoy() ? r[0] : D.hoy(); if (noche.dia !== s) noche = { paso: 0, dia: s };
    var ps = pasosNoche(s), k = ps[Math.min(noche.paso, ps.length - 1)], d = D.edita(s), h = '', pie = btn('seguir', 'no-sigue', 'primary'), hoy = s === D.hoy(), ref = hoy ? 'hoy' : 'ese día';
    if (k === 'uso') { h = '<h1>¿cuánto has mirado el ' + caja('móvil?') + '</h1><p>' + (hoy ? 'Ajustes, Tiempo de uso, vista Día.' : D.larga(s) + '.') + '</p>' + formUso(s); pie += btn('hoy no lo apunto', 'no-salta'); }
    if (k === 'hueco') { var act = D.huecos(s).slice(-1)[0], pr = act || D.propuesta(s), v = act && act.estado !== 'aceptado' ? { hecho: 'si', medias: 'a_medias', no: 'no' }[act.estado] : ''; h = '<h1>¿has tenido tu ' + caja('hueco?') + '</h1><p>' + (act ? act.min + ' min de ' + esc(act.bloque) + ', a las ' + esc(act.hora) + '.' : 'Un rato para algo tuyo: ' + esc(pr ? pr.bloque : 'lo que querías') + '.') + '</p>' + opciones(SI, v, 'no-hueco'); pie = ''; }
    if (k === 'acercado') { h = '<h1>lo que has hecho con el móvil, ¿te ha ' + caja('acercado?') + '</h1><p>' + (D.objetivos().length ? 'A lo que quieres: ' + esc(D.objetivos().map(function (o) { return o.nombre; }).join(', ')) + '.' : 'A lo que quieres en tu vida.') + '</p>' + opciones([['si', 'sí'], ['poco', 'un poco'], ['no', 'no']], d.acercado, 'no-acerca'); pie = ''; }
    if (k === 'normas') h = MF.S.noche(s);
    if (k === 'sentir') h = '<h1>¿cómo ' + caja('estás?') + '</h1><div class="campo"><span>tu ánimo</span>' + escala('animo', d.animo, 'bien') + '</div><div class="campo"><span>tu energía</span>' + escala('energia', d.energia, 'bien') + '</div>' + (d.sueno == null ? '<div class="campo"><span>cómo dormiste anoche</span>' + escala('sueno', d.sueno, 'bien') + '</div>' : '') + '<div class="campo"><span>te has movido</span>' + '<div class="chips">' + [[0, 'nada'], [10, '10 min'], [20, '20 min'], [40, '40 min'], [60, '1 h o más']].map(function (x) { return chip(x[1], d.actividad === x[0], 'actividad', x[0]); }).join('') + '</div></div><div class="campo"><span>te sientes (opcional)</span><div class="chips">' + C().sentir.map(function (x) { return chip(x, (d.sentir || []).indexOf(x) >= 0, 'sentir', x); }).join('') + '</div></div>';
    if (k === 'momentos') h = '<h1>¿cuándo lo has cogido sin ' + caja('pensar?') + '</h1><p>Marca los que quieras, o ninguno.</p><div class="chips">' + ((MF.data.momentos || {}).chips || []).map(function (c) { return chip(esc(c.label), (d.momentos || []).indexOf(c.id) >= 0, 'momento', c.id); }).join('') + '</div>';
    if (k === 'reto') h = pasoReto(s);
    if (k === 'cierre') { d.cerrado = true; delete d.hoyno; MF.save(); h = cierre(s); pie = '<a class="btn primary" href="#/hoy">' + (hoy ? 'buenas noches' : 'listo') + '</a>'; }
    return '<section class="paso-a-paso" data-dia="' + s + '">' + (k === 'cierre' ? '' : pasoCab(noche.paso, ps.length - 1, 'no-atras')) + '<div class="paso-c">' + h + '</div><div class="paso-pie acciones">' + pie + '</div></section>';
  };
  function pasoReto(s) {
    var n = D.reto3(s), m = D.reto30(s), r7 = D.reto7(s), h = '<h1>y tu ' + caja('reto?') + '</h1>'; h = h.replace('y tu', '¿y tu');
    if (n) { var x = MF.state.reto3.registros[n] || {}, it = (MF.data.reto3.dias || [])[n - 1] || {}; h += '<div class="campo"><span>reto de 3 días, día ' + n + ': ' + esc(min1(it.resumen || '')) + '</span>' + opciones(SI, x.tarea, 'reto-marca', '3') + '<textarea rows="2" data-d-campo="nota3" placeholder="¿qué has notado? (opcional)" aria-label="qué has notado">' + esc(x.nota || '') + '</textarea></div>'; }
    if (m) { var y = MF.state.reto30.registros[m] || {}, i30 = MF.data.retos.byDay[m] || {}; h += '<div class="campo"><span>reto de 30 días, día ' + m + ': ' + esc(min1(MF.limpia(i30.titulo || ''))) + '</span>' + opciones(SI, y.tarea, 'reto-marca', '30') + '<span>concentración, del 1 al 5</span><div class="chips">' + [1, 2, 3, 4, 5].map(function (v) { return chip(v, +y.concentracion === v, 'conc30', v); }).join('') + '</div>' + (MF.limpia(i30.pregunta) ? '<textarea rows="2" data-d-campo="resp30" placeholder="' + esc(MF.limpia(i30.pregunta)) + '" aria-label="' + esc(MF.limpia(i30.pregunta)) + '">' + esc(y.respuesta || '') + '</textarea>' : '') + '</div>'; }
    if (r7 && r7.activo) h += '<div class="campo"><span>' + esc(r7.titulo) + ', día ' + r7.n + ': ' + esc(min1(r7.def.dias[r7.n - 1])) + '</span>' + opciones(SI, r7.dias[r7.n], 'reto-marca', '7') + '</div>';
    return h;
  }
  function cierre(s) {
    if (MF.C.fase() === 'reto' && D.reto30(s)) return MF.C.cierre(s);
    var dec = D.decidido(s), vig = D.vigilado(s), tot = D.pantalla(s), base = vig != null ? vig : tot, d = D.dia(s), man = D.propuesta(D.suma(s, 1)), pod = base ? D.podrias(base) : '', mom = (d.momentos || [])[0], alt = mom ? D.alternativa(mom, s) : '', plan = (d.reto30Mal ? '<a class="suelto" href="#/mas/herramientas/plan">abrir el plan para días malos</a>' : '');
    var h = '<h1>' + (dec ? hm(dec) + ' para ' + caja('ti.') : 'día ' + caja('cerrado.')) + '</h1>';
    h += dec ? '<p>Eso ya es tuyo.</p>' : '<p>Apuntarlo también es parte. Mañana hay otro hueco.</p>';
    if (dec || base) h += barras([{ t: 'para lo que quieres', v: dec, cls: 'luz' }].concat(base ? [{ t: vig != null ? 'en las apps que vigilas' : 'de pantalla', v: base }] : []), hm);
    if (pod && base > dec) h += '<p class="consejo">Con esos ' + hm(base) + ' caben ' + esc(pod) + '.</p>';
    h += MF.S.deNoche(s);
    if (alt) h += '<p>Mañana, ' + esc(D.nombreMomento(mom)) + ': ' + esc(min1(alt)) + '</p>';
    if (man && s === D.hoy()) h += '<p>Tu próximo hueco: ' + man.min + ' min de ' + esc(man.bloque) + '.</p>';
    return h + '<p class="nota">Estimación con lo que tú apuntas.</p>' + plan;
  }

  /* ════════ semana: análisis de día, semana y mes ════════ */
  P.semana = function (r) {
    var modo = ['dia', 'mes'].indexOf(r && r[0]) >= 0 ? r[0] : 'semana', ref = /^\d{4}-\d\d-\d\d$/.test((r || [])[r && r[0] === 'semana' || modo !== 'semana' ? 1 : 0]) ? r[r.length - 1] : D.hoy(), hoy = D.hoy(); if (ref > hoy) ref = hoy;
    var tabs = '<nav class="segmentos" aria-label="periodo">' + [['dia', 'día'], ['semana', 'semana'], ['mes', 'mes']].map(function (x) { return '<a href="#/semana/' + x[0] + '/' + ref + '" ' + (modo === x[0] ? 'aria-current="page"' : '') + '>' + x[1] + '</a>'; }).join('') + '</nav>';
    return '<div class="pagina informe">' + tabs + (modo === 'dia' ? infDia(ref) : infPeriodo(ref, modo)) + '</div>';
  };
  function mueve(antes, txt, desp) { return '<div class="mueve"><a class="redondo" href="' + antes + '" aria-label="anterior">' + ic('atras') + '</a><span>' + txt + '</span>' + (desp ? '<a class="redondo" href="' + desp + '" aria-label="siguiente">' + ic('ir') + '</a>' : '<span class="redondo off">' + ic('ir') + '</span>') + '</div>'; }
  function difTxt(a1, b1) { var x = Math.round(a1 - b1); return Math.abs(x) < 5 ? 'igual que antes' : hm(Math.abs(x)) + (x < 0 ? ' menos' : ' más'); }
  function infDia(s) {
    var d = D.dia(s), nav = mueve('#/semana/dia/' + D.suma(s, -1), D.larga(s), s < D.hoy() ? '#/semana/dia/' + D.suma(s, 1) : '');
    if (!d || !(d.uso || d.cerrado || (d.huecos || []).length || d.sueno)) return nav + '<h1>sin ' + caja('apuntar.') + '</h1><p>No pasa nada. Si te acuerdas, lo apuntas ahora.</p><div class="acciones">' + a('apuntar este día', '#/noche/' + s, 'primary') + '</div>';
    var u = d.uso || {}, h = nav + '<h1>' + (u.total != null ? hm(u.total) + ' de ' + caja('pantalla.') : hm(D.decidido(s)) + ' para ' + caja('ti.')) + '</h1>';
    var ap = D.orden(u.apps || {}).filter(function (x) { return x.n; }); if (ap.length) h += sec('por app', barras(ap.map(function (x) { return { t: D.nombreApp(x.id), v: x.n }; }), hm));
    if (u.desbloqueos) h += '<p class="sub">' + u.desbloqueos + ' desbloqueos.</p>';
    if ((d.huecos || []).length) h += sec('tu hueco', d.huecos.map(function (x) { return '<p>' + x.min + ' min de ' + esc(x.bloque) + ', a las ' + esc(x.hora) + ': <b>' + { hecho: 'hecho', medias: 'a medias', no: 'no salió', aceptado: 'pendiente' }[x.estado] + '</b></p>'; }).join(''));
    var E = C().escalas, b = [['sueno', 'descanso'], ['animo', 'ánimo'], ['energia', 'energía']].filter(function (x) { return d[x[0]] != null; }).map(function (x) { return [x[1], E[x[0]][d[x[0]] - 1]]; }); if (d.actividad != null) b.push(['actividad', d.actividad ? hm(d.actividad) : 'nada']); if ((d.sentir || []).length) b.push(['te sentiste', d.sentir.join(', ')]);
    if (b.length) h += sec('cómo estabas', '<dl class="datos">' + b.map(function (x) { return '<div><dt>' + x[0] + '</dt><dd>' + esc(x[1]) + '</dd></div>'; }).join('') + '</dl>');
    if ((d.momentos || []).length) h += sec('cuándo lo cogiste sin pensar', '<p>' + esc(d.momentos.map(D.nombreMomento).join(', ')) + '.</p>');
    return h + '<div class="acciones">' + a('cambiar este día', '#/noche/' + s) + '</div>';
  }
  function infPeriodo(ref, modo) {
    var mes = modo === 'mes', f = D.fecha(ref), ini1 = mes ? D.iso(new Date(f.getFullYear(), f.getMonth(), 1, 12)) : D.lunes(ref), n = mes ? new Date(f.getFullYear(), f.getMonth() + 1, 0).getDate() : 7, dias = D.rango(ini1, n), fin = D.suma(ini1, n - 1), hoy = D.hoy(), actual = fin >= hoy;
    var ant = mes ? D.suma(ini1, -1) : D.suma(ini1, -7), antIni = mes ? D.iso(new Date(f.getFullYear(), f.getMonth() - 1, 1, 12)) : ant, r = D.resumen(dias), q = D.resumen(D.rango(antIni, D.dias(antIni, ini1))), med = D.media(r.pantalla), medQ = D.media(q.pantalla), que = mes ? 'este mes' : 'esta semana';
    var nom = mes ? D.MESES[f.getMonth()] + ' de ' + f.getFullYear() : actual ? 'esta semana' : 'del ' + D.corta(ini1) + ' al ' + D.corta(fin), h = mueve('#/semana/' + modo + '/' + ant, nom, actual ? '' : '#/semana/' + modo + '/' + D.suma(fin, 1));
    var hay = r.pantalla.length + r.cerrados + r.encendidos;
    if (!hay) return h + '<h1>' + (actual ? 'se está ' + caja('llenando.') : 'sin ' + caja('apuntar.')) + '</h1><p>' + (actual ? 'Apunta tu primer día y aquí verás cuánto miras el móvil, cuándo, y cómo te sienta.' : 'De estos días no hay datos, y no pasa nada.') + '</p>' + (actual ? '<div class="acciones">' + a('apuntar hoy', '#/uso', 'primary') + '</div>' : '');
    h += '<h1>' + (r.decidido ? hm(r.decidido) + ' para ' + caja('ti.') : hm(med) + ' al día de ' + caja('pantalla.')) + '</h1><p class="sub">Todo son estimaciones con lo que tú apuntas.</p>';
    // tiempo de pantalla
    if (r.pantalla.length) h += sec('tu tiempo de pantalla', '<p class="cifra"><strong>' + hm(med) + '</strong> al día, de media</p>' + (medQ != null ? '<p class="sub">' + difTxt(med, medQ) + (Math.abs(med - medQ) < 5 ? '' : ' que ' + (mes ? 'el mes anterior' : 'la semana anterior')) + '.' + (r.desbloqueos.length ? ' ' + Math.round(D.media(r.desbloqueos)) + ' desbloqueos al día.' : '') + '</p>' : '') + colsPantalla(dias) + tabla(['día', 'pantalla', 'para ti'], dias.filter(function (s) { return D.dia(s); }).map(function (s) { return [D.corta(s), D.pantalla(s) == null ? 'sin apuntar' : hm(D.pantalla(s)), hm(D.decidido(s))]; })));
    var ap = D.orden(r.apps).filter(function (x) { return x.n; }).slice(0, 6); if (ap.length) h += sec('las apps que más usas', barras(ap.map(function (x) { var da = x.n / r.pantalla.length, db = q.apps[x.id] && q.pantalla.length ? q.apps[x.id] / q.pantalla.length : null; return { t: D.nombreApp(x.id), v: da, sub: db != null ? difTxt(da, db) + (Math.abs(da - db) < 5 ? '' : ' que antes') : '' }; }), hm) + '<p class="sub">Media al día.</p>');
    // cuándo
    var hs = Object.keys(r.horas).length, mo = D.orden(r.momentos).slice(0, 3); if (hs || mo.length) h += sec('cuándo se te va', (mo.length ? barras(mo.map(function (x) { return { t: D.nombreMomento(x.id), v: x.n }; }), function (v) { return v + (v === 1 ? ' vez' : ' veces'); }) : '') + (hs ? '<p class="sub">Aperturas por hora del día: ' + D.orden(r.aperturas).map(function (x) { return esc(D.nombreApp(x.id)) + ' ' + x.n; }).join(', ') + '.</p>' + columnas({ cls: 'bajo horas', min: 1, vals: Array.from({ length: 24 }, function (_, i) { return { v: r.horas[i] || 0, pie: i % 6 ? '' : i + ' h', titulo: 'de ' + i + ' a ' + (i + 1) % 24 + ': ' + (r.horas[i] || 0) + ' aperturas' }; }) }) : ''));
    // lo hecho y lo decidido
    var os = Object.keys(r.objetivos); if (os.length) h += sec('lo que has hecho', '<ul class="hecho">' + os.map(function (id) { var o = r.objetivos[id]; return '<li><b>' + esc(o.nombre) + '</b><span>' + hm(o.min) + '</span><small>' + [[o.hecho, 'hecho', 'hechos'], [o.medias, 'a medias', 'a medias'], [o.no, 'sin hacer', 'sin hacer']].filter(function (x) { return x[0]; }).map(function (x) { return x[0] + ' ' + (x[0] === 1 ? x[1] : x[2]); }).join(', ') + '</small></li>'; }).join('') + '</ul>');
    if (r.decidido || r.vigilado) h += sec('tiempo decidido y automático', barras([{ t: 'para lo que quieres', v: r.decidido, cls: 'luz' }, { t: 'en las apps que vigilas', v: r.vigilado }], hm) + (mes ? '' : tendencia(ini1)));
    h += MF.S.semana(dias);
    // bienestar
    var bs = [['sueno', 'descanso', 5], ['animo', 'ánimo', 5], ['energia', 'energía', 5], ['actividad', 'actividad', 60]].filter(function (x) { return r[x[0]].length; });
    if (bs.length) h += sec('cómo has estado', '<div class="bienestar">' + bs.map(function (x) { var m1 = D.media(r[x[0]]); return '<div><p><b>' + x[1] + '</b><span>' + (x[0] === 'actividad' ? hm(m1) + ' al día' : D.dec(m1) + ' de 5') + '</span></p>' + columnas({ cls: 'mini', min: x[2] * 0.92, vals: dias.map(function (s) { var v = (D.dia(s) || {})[x[0]]; return { v: v == null ? null : Math.min(v, x[2]), pie: '', titulo: D.larga(s) + ': ' + (v == null ? 'sin apuntar' : x[0] === 'actividad' ? hm(v) : C().escalas[x[0]][v - 1]) }; }) }) + '</div>'; }).join('') + '</div>' + (D.orden(r.sentir).length ? '<p class="sub">Lo que más te has sentido: ' + esc(D.orden(r.sentir).slice(0, 3).map(function (x) { return x.id; }).join(', ')) + '.</p>' : '') + (r.acercado.si + r.acercado.poco + r.acercado.no ? '<p class="sub">El móvil te acercó a lo que quieres ' + r.acercado.si + ' de ' + (r.acercado.si + r.acercado.poco + r.acercado.no) + ' días.</p>' : ''));
    // patrones
    var pt = D.patrones(actual ? hoy : fin); if (MF.C.abre('patrones')) h += sec('lo que dicen tus datos', pt.length ? '<ul class="patrones">' + pt.map(function (p) { return '<li>' + esc(p.texto) + '</li>'; }).join('') + '</ul><p class="sub">De tus últimas ocho semanas. Que coincidan no quiere decir que una cosa cause la otra.</p>' : '<p>Con una o dos semanas apuntadas empezarán a verse tus patrones: qué día pesa más, cómo te afecta dormir mal, a qué hora se te va.</p>', 'aparte');
    if (!mes && actual) { var mj = D.mejoras(D.resumen(D.rango(D.suma(hoy, -6), 7)), hoy), co = st().compromiso, el = co && co.semana === D.lunes(hoy) ? co.texto : ''; if (mj.length) h += sec('una mejora, solo una', '<div class="opciones">' + mj.map(function (t) { return '<button type="button" class="opcion texto" aria-pressed="' + (t === el) + '" data-d="compromiso" data-v="' + esc(t) + '">' + esc(t) + '</button>'; }).join('') + '</div><p class="sub">La que elijas te acompaña en Hoy hasta el domingo.</p>'); }
    var ra = D.racha(); h += '<p class="nota">' + r.cerrados + (r.cerrados === 1 ? ' noche apuntada' : ' noches apuntadas') + ' ' + que + (r.sos ? ' · paraste a tiempo con SOS ' + r.sos + (r.sos === 1 ? ' vez' : ' veces') + (P.sosMejor && P.sosMejor() ? ', y lo que mejor te funciona es «' + esc(P.sosMejor().titulo) + '»' : '') : '') + ' · seguidas: ' + ra.ahora + ', mejor: ' + ra.mejor + '</p>';
    return h + '<div class="acciones">' + btn('crear mi tarjeta para compartir', 'tarjeta', '', 'data-v="' + Math.round(r.decidido) + '" data-n="' + r.encendidos + '" data-q="' + (mes ? 'mi mes' : 'mi semana') + '"') + '</div><p class="nota" data-card-error role="status"></p>';
  }
  function tendencia(lun) {
    var ws = [3, 2, 1, 0].map(function (i) { return D.suma(lun, -7 * i); }).map(function (l) { return { l: l, r: D.resumen(D.rango(l, 7)) }; }); if (ws.filter(function (w) { return w.r.pantalla.length || w.r.decidido; }).length < 2) return '';
    return '<p class="sub">Para lo que quieres, en las últimas cuatro semanas.</p>' + columnas({ cls: 'bajo luz', etiqueta: hm, vals: ws.map(function (w) { return { v: w.r.decidido, pie: D.corta(w.l), titulo: 'semana del ' + D.corta(w.l) + ': ' + hm(w.r.decidido) + ' para ti' }; }) });
  }

  /* ════════ retos ════════ */
  function foto(href, img, t, sub, cls) { return '<a class="foto ' + (cls || '') + '" href="' + href + '" style="--f:url(/video/' + img + '.jpg)"><span><b>' + t + '</b><small>' + sub + '</small></span></a>'; }
  P.retos = function () {
    var r3 = MF.state.reto3, r30 = MF.state.reto30, n3 = r3.started ? MF.dayNumber(r3.startDate) : 0, n30 = r30.started ? MF.dayNumber(r30.startDate) : 0, r7 = D.reto7(D.hoy()), ev = st().evaluaciones, ul = ev[ev.length - 1], sug = D.sugerido7(), antes = MF.todayISO() < window.MF_CONFIG.FECHA_LANZAMIENTO;
    return '<div class="pagina retos"><h1>una temporada, un ' + caja('cambio.') + '</h1><p>Un reto dura unos días. Tu día a día sigue en Hoy.</p>' +
      (r3.started ? foto('#/reto3', 'manos-h', 'reto de 3 días', n3 > 3 || (r3.registros[3] || {}).tarea ? 'terminado' : 'día ' + n3 + ' de 3') : '') +
      foto('#/reto30', 'horizonte-h', 'reto de 30 días', !MF.acceso.abierto() ? (antes ? 'se abre el 7 de enero' : 'se abre con tu código') : !r30.started ? 'prepara tu día 1' : n30 > 30 ? 'terminado. este es tu sistema' : 'día ' + n30 + ' de 30', 'alta' + (r30.unlocked ? '' : ' cerrado')) +
      sec('siete días para una sola cosa', (r7 ? '<div class="filas">' + fila('#/reto7', esc(r7.titulo), r7.activo ? 'día ' + r7.n + ' de 7' : 'terminado. mira cómo ha ido') + '</div>' : sug ? '<p>Para ti, ahora: <b>' + esc(D.tit7(sug.def)) + '</b>. ' + esc(sug.porque) + '</p>' + a('verlo', '#/reto7/' + sug.def.id, 'primary') : '') + '<div class="filas">' + C().retos7.filter(function (x) { return !r7 || x.id !== r7.def.id; }).map(function (x) { return fila('#/reto7/' + x.id, esc(D.tit7(x)), esc(x.para)); }).join('') + '</div>') +
      sec('¿cómo estoy?', (ul ? '<p>La última vez, el ' + D.corta(ul.fecha) + ': <b>' + nota(ul.r) + ' de 30</b>' + (ev.length > 1 ? '. La primera, ' + nota(ev[0].r) + '.' : '.') + '</p>' : '<p>Seis frases para saber de dónde sales. Repítelo cada dos semanas.</p>') + a(ul ? 'repetirlo' : 'hacer la evaluación', '#/evaluacion') + (MF.C.fase() === 'todo' ? '<div class="filas">' + fila('#/revision', 'tu revisión de cada 30 días', MF.S.toca(D.hoy()) ? 'te toca. son dos minutos' : MF.S.faltan() ? 'la próxima, en ' + MF.S.faltan() + (MF.S.faltan() === 1 ? ' día' : ' días') : 'el test del primer día, otra vez') + '</div>' : '')) +
      '<section class="tramo filas">' + fila(r30.started ? '#/progreso30' : '#/mas/progreso', 'tu avance en los retos', 'días hechos y tiempo recuperado') + '</section></div>';
  };
  function nota(r) { return r.reduce(function (x, y) { return x + y; }, 0); }
  P.reto7 = function (r) {
    var s = D.hoy(), act = D.reto7(s), id = (r || [])[0], def = id ? C().retos7.find(function (x) { return x.id === id; }) : act && act.def; if (!def) return P.retos();
    var mio = act && act.def.id === def.id, h = '<div class="pagina"><h1>' + esc(D.tit7(def)) + '</h1><p>' + esc(def.para) + '</p>', hechos = mio ? Object.keys(act.dias).filter(function (k) { return act.dias[k] === 'si'; }).length : 0;
    if (mio && act.n > 7) h += '<p class="consejo">Siete días. ' + hechos + (hechos === 1 ? ' hecho.' : ' hechos.') + ' Quédate con lo que te haya servido.</p>';
    h += '<ol class="siete">' + def.dias.map(function (t, i) { var n = i + 1, e = mio ? act.dias[n] : '', hoy = mio && act.n === n, fut = mio && act.n < n; return '<li class="' + (hoy ? 'hoy' : '') + (fut ? ' luego' : '') + (e === 'si' ? ' hecho' : e === 'a_medias' || e === 'medias' ? ' medio' : '') + '"><i>' + n + '</i><div><p>' + esc(t) + '</p>' + (hoy ? opciones(SI, e, 'reto-marca', '7') : e ? '<small>' + { si: 'hecho', no: 'no salió', medias: 'a medias', a_medias: 'a medias' }[e] + '</small>' : '') + '</div></li>'; }).join('') + '</ol>';
    h += '<div class="acciones">' + (mio ? (act.n > 7 ? btn('cerrar este reto', 'r7-fin', 'primary') : btn('dejarlo aquí', 'r7-fin')) : btn(act && act.activo ? 'cambiar a este reto' : 'empezar hoy', 'r7-empieza', 'primary', 'data-v="' + def.id + '"')) + '</div>';
    return h + '</div>';
  };
  var evalR = [];
  P.evaluacion = function () {
    var ev = st().evaluaciones, ul = ev[ev.length - 1];
    if (ul && ul.fecha === D.hoy() && !evalR.length) { var pr = ev[0]; return '<div class="pagina"><h1>' + nota(ul.r) + ' de ' + caja('30.') + '</h1><p>' + (ev.length > 1 ? 'La primera vez, el ' + D.corta(pr.fecha) + ', fueron ' + nota(pr.r) + '.' : 'Este es tu punto de partida.') + '</p>' + barras(C().evaluacion.map(function (e, i) { return { t: { decidir: 'decidir', atencion: 'atención', descanso: 'descanso', presencia: 'presencia', tiempo: 'tiempo para lo tuyo', calma: 'calma' }[e[0]], v: ul.r[i], sub: ev.length > 1 ? 'la primera vez, ' + pr.r[i] : '' }; }), function (v) { return v + ' de 5'; }) + '<p class="sub">Es una foto de cómo te ves, no un diagnóstico. Vuelve a hacerla en dos semanas.</p><div class="acciones">' + a('volver a retos', '#/retos', 'primary') + '</div></div>'; }
    return '<div class="pagina"><h1>¿cómo ' + caja('estoy?') + '</h1><p>Contesta pensando en las dos últimas semanas.</p>' + C().evaluacion.map(function (e, i) { return '<div class="campo" role="group" aria-label="' + esc(e[1]) + '"><span class="pregunta">' + esc(e[1]) + '</span><div class="chips cinco">' + C().evaluacion_opciones.map(function (o, k) { return '<button type="button" class="chip" aria-pressed="' + (evalR[i] === k + 1) + '" data-d="eval" data-i="' + i + '" data-v="' + (k + 1) + '">' + o + '</button>'; }).join('') + '</div></div>'; }).join('') + '<div class="acciones">' + btn('ver cómo estoy', 'eval-guarda', 'primary', evalR.filter(Boolean).length < 6 ? 'disabled' : '') + '</div></div>';
  };

  /* ════════ más ════════ */
  P.mas = function () {
    if (MF.C.fase() === 'reto') return masReto();
    return '<div class="pagina"><h1>todo lo ' + caja('demás.') + '</h1>' +
      (MF.state.reto30.todo ? sec('solo para ti', '<div class="filas"><a class="fila" href="/app?dia=1"><span class="fila-t"><b>ver la app como un cliente</b><small>elige el día y mira qué tiene abierto. no toca tus datos</small></span>' + ic('ir') + '</a></div>') : '') +
      '<section class="tramo filas">' + fila('#/todo', 'todo lo que puedes hacer', 'la app entera, de un vistazo') + '</section>' + sec('tu plan', '<div class="filas">' + fila('#/mas/normas', 'tus tres normas', MF.S.normas().length ? MF.S.normas().length + (MF.S.normas().length === 1 ? ' escrita' : ' escritas') : 'lo que no quieres volver a perder') + fila('#/mas/objetivos', 'tus objetivos', esc(D.objetivos().map(function (o) { return o.nombre; }).join(', ')) || 'elige de uno a tres') + fila('#/mas/habitos', 'tus hábitos', st().habitos.length ? st().habitos.length + ' en marcha' : 'gestos pequeños que repetir') + fila('#/mas/apps', 'las apps que vigilas', esc(st().apps.map(D.nombreApp).join(', ')) || 'elige hasta cinco') + '</div>') +
      sec('tu ayuda', '<div class="filas">' + fila('#/coach', 'tu coach', 'aún no está activo') + fila('#/mas/herramientas', 'tus alternativas y herramientas', 'qué hacer en vez de coger el móvil') + fila('#/mas/herramientas/plan', 'plan para días malos', 'cuando todo se tuerce') + '</div>') +
      sec('conexiones', '<div class="filas">' + fila('#/mas/conexiones', 'qué se conecta con la app', 'captura, calendario, atajo y Apple Health') + '</div>') +
      sec('modo foco', '<div class="filas">' + fila('#/mas/guia', 'cómo usar la app', 'para empezar desde cero') + fila('#/descubre', 'qué es y cómo funciona', '') + fila('#/mas/camino', 'lo que viene', 'hacia dónde va la app, y los planes') + fila('#/mas/ajustes', 'ajustes', 'tus datos, privacidad, instalar y ayuda') + '</div>') + '</div>';
  };
  /* durante el reto, Más solo enseña lo que ya se ha abierto */
  function masReto() {
    var f = function (id, href, t, sub) { return MF.C.abre(id) ? fila(href, t, sub) : ''; };
    return '<div class="pagina"><h1>lo que ya ' + caja('tienes.') + '</h1><p>Irá creciendo con el reto.</p><section class="tramo filas">' +
      f('hueco', '#/mas/objetivos', 'tus objetivos', esc(D.objetivos().map(function (o) { return o.nombre; }).join(', ')) || 'elige de uno a tres') + f('habitos', '#/mas/habitos', 'tus hábitos', st().habitos.length ? st().habitos.length + ' en marcha' : 'los tres de tu rutina de mañana') +
      f('horas', '#/mas/apps', 'las apps que vigilas', esc(st().apps.map(D.nombreApp).join(', ')) || 'elige hasta cinco') + f('fondo', '#/mas/herramientas', 'tus herramientas', MF.C.abre('alternativas') ? 'tus alternativas y tu fondo de pantalla' : 'tu fondo de pantalla') +
      fila('#/mas/herramientas/plan', 'plan para días malos', 'cuando todo se tuerce') + '</section><section class="tramo filas">' + fila('#/descubre/funciona', 'cómo funciona el reto', '') + fila('#/mas/ajustes', 'ajustes', 'tus datos, privacidad, instalar y ayuda') + '</section></div>';
  }
  P.objetivos = function () { return '<div class="pagina"><h1>tus ' + caja('objetivos.') + '</h1><p>Hasta tres a la vez. Lo que ya has hecho no se borra si los cambias.</p>' + listaObjetivos() + masObjetivos() + '</div>'; };
  P.habitos = function () {
    var ya = st().habitos.map(function (h) { return h.nombre; });
    return '<div class="pagina"><h1>tus ' + caja('hábitos.') + '</h1><p>Mejor uno que salga que cinco que no. Los marcas en Hoy.</p><ul class="lista-obj">' + st().habitos.map(function (h) { return '<li><div><b>' + esc(h.nombre) + '</b></div><button type="button" class="redondo" data-d="hab-quita" data-v="' + h.id + '" aria-label="quitar ' + esc(h.nombre) + '">' + ic('cerrar') + '</button></li>'; }).join('') + '</ul>' + (ya.length < 6 ? '<div class="chips">' + C().habitos.filter(function (x) { return ya.indexOf(x) < 0; }).map(function (x) { return chip(esc(x), false, 'hab-mas', x); }).join('') + '</div><form class="en-linea" data-d-form="habito"><label><span class="oculto">otro hábito</span><input name="nombre" type="text" maxlength="60" placeholder="escribe el tuyo"></label><button class="btn" type="submit">añadir</button></form>' : '') + '</div>';
  };
  P.apps = function () { return '<div class="pagina"><h1>las que te quitan ' + caja('tiempo.') + '</h1><p>Hasta cinco. Las verás cada noche y en tu semana.</p>' + chipsApps() + '<div class="campo"><span>tu punto de partida: pantalla al día al empezar</span>' + ruleta('base', st().base || 240, 15, 1200, 'minutos') + '</div><label class="campo"><span>desde qué hora cierras el día</span><input type="time" data-d-campo="horaNoche" value="' + esc(st().horaNoche) + '"></label></div>'; };
  P.coach = function () {
    var c = C().coach, r = D.recomienda(D.hoy());
    return '<div class="pagina"><h1>tu coach, en ' + caja('camino.') + '</h1><p>Una inteligencia artificial que conocerá tus objetivos y tu día. <b>Todavía no está activa</b>, y no vamos a fingir que contesta.</p>' + sec('qué hará', '<dl class="pilares">' + c.hara.map(function (x) { return '<div><dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd></div>'; }).join('') + '</dl>') + sec('mientras tanto', (r ? '<p class="consejo">' + esc(r.texto) + '</p><p class="sub">Por qué: ' + esc(min1(r.porque)) + '</p>' : '') + '<p class="sub">Sale de reglas sencillas sobre lo que apuntas, no de una IA.</p><div class="filas">' + fila('#/semana', 'lo que dicen tus datos', 'tus patrones, en Semana') + '</div>', 'aparte') + sec('tu privacidad', '<p>' + esc(c.privacidad) + '</p>') + '</div>';
  };
  function estado(k) { return '<span class="estado ' + k + '">' + { ya: 'ya funciona', pronto: '7 de enero', camino: 'en camino', futuro: 'más adelante', prueba: 'en pruebas' }[k] + '</span>'; }
  P.conexiones = function () {
    var at = C().atajo, base = location.origin + '/app';
    return '<div class="pagina"><h1>lo que se ' + caja('conecta.') + '</h1><ul class="conex">' +
      '<li><div><b>captura de Tiempo de uso</b><p>La subes y la app lee tus horas, sin salir de tu móvil.</p></div>' + estado('ya') + '</li><li><div><b>tu calendario</b><p>Añade tu hueco al calendario del móvil o a Google Calendar, cuando tú quieras.</p></div>' + estado('ya') + '</li>' +
      '<li><div><b>atajo del iPhone</b><p>Cuenta cuántas veces abres una app y te pregunta «¿para qué?».</p></div>' + estado('prueba') + '</li><li><div><b>tiempo de uso automático</b><p>Horas, apps y aperturas sin apuntar nada. Necesita la versión de la App Store y de Google Play.</p></div>' + estado('camino') + '</li>' +
      '<li><div><b>Apple Health</b><p>Tu sueño y tu actividad, solos. También necesita la versión de la App Store.</p></div>' + estado('camino') + '</li><li><div><b>avisos inteligentes</b><p>Solo los que tú elijas, en el momento en que te sirvan.</p></div>' + estado('camino') + '</li></ul>' +
      sec('configurar el atajo del iPhone', '<p>' + esc(at.aviso) + '</p><h3>contar aperturas</h3><ol class="pasos">' + at.pasos_app.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol><div class="acciones">' + (st().apps.length ? st().apps : ['tiktok']).map(function (id) { return btn('copiar enlace de ' + esc(D.nombreApp(id)), 'copia', '', 'data-v="' + esc(base + '?abre=' + id) + '"'); }).join('') + '</div><h3>recordar la noche</h3><ol class="pasos">' + at.pasos_noche.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol><div class="acciones">' + btn('copiar enlace de la noche', 'copia', '', 'data-v="' + esc(base + '?noche=1') + '"') + btn('probar la pausa', 'pausa-prueba') + '</div><p class="sub">' + esc(at.nota) + '</p><p class="sub">En Android aún no hay un atajo así de sencillo.</p>') + '</div>';
  };
  P.camino = function () {
    return '<div class="pagina"><h1>hacia dónde ' + caja('vamos.') + '</h1><p>Empezamos por recuperar tu atención. Después, tu tiempo.</p>' + C().etapas.map(function (e) { return sec(esc(e.titulo), '<p>' + esc(e.texto) + '</p><ul class="conex">' + e.items.map(function (x) { return '<li><div><b>' + esc(x[1]) + '</b></div>' + (x[0] === 'ya' || x[0] === 'pronto' ? estado(x[0]) : '') + '</li>'; }).join('') + '</ul>'); }).join('') + sec('los planes', '<ul class="conex">' + C().planes.map(function (p) { return '<li><div><b>' + esc(p[0]) + '</b><p>' + esc(p[1]) + '</p></div>' + estado(p[2]) + '</li>'; }).join('') + '</ul>') + '</div>';
  };
  P.guia = function () {
    var g = C().guia || []; return '<div class="pagina"><h1>cómo se ' + caja('usa.') + '</h1>' + g.map(function (x) { return sec(esc(x.titulo), x.textos.map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') + (x.ruta ? '<a class="suelto" href="' + x.ruta + '">' + esc(x.enlace) + '</a>' : '')); }).join('') + '</div>';
  };

  /* ════════ SOS y pausa «¿para qué?» ════════ */
  var antesFoco = null, reloj = 0;
  function atrapa(c) { antesFoco = document.activeElement; document.getElementById('app').inert = true; var b = c.querySelector('button'); c.tabIndex = -1; (b || c).focus({ preventScroll: true }); }
  function cierraCapa() { clearInterval(reloj); document.querySelectorAll('.encendido,.capa').forEach(function (x) { x.remove(); }); document.getElementById('app').inert = false; if (antesFoco && antesFoco.isConnected) antesFoco.focus({ preventScroll: true }); }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && document.querySelector('.capa,.encendido')) cierraCapa(); });
  function capa(html) { cierraCapa(); var c = document.createElement('div'); c.className = 'capa'; c.setAttribute('role', 'dialog'); c.setAttribute('aria-modal', 'true'); c.setAttribute('aria-labelledby', 'capa-t'); c.innerHTML = '<button type="button" class="redondo cierra" data-d="capa-cierra" aria-label="cerrar">' + ic('cerrar') + '</button><div class="capa-c">' + html + '</div>'; document.body.appendChild(c); atrapa(c); return c; }
  function dentro(html) { clearInterval(reloj); var c = document.querySelector('.capa-c'); if (c) { c.innerHTML = html; c.parentNode.focus({ preventScroll: true }); c.parentNode.scrollTop = 0; } }
  function porque() { return MF.state.porque ? '<p class="mi-porque">' + esc(MF.limpia(MF.state.porque)) + '</p>' : ''; }
  // el SOS vive en sos.js; aquí solo se le presta la capa a pantalla completa
  P.capas = { abre: capa, dentro: dentro, cierra: cierraCapa, porque: porque, reloj: function (f, ms) { clearInterval(reloj); reloj = setInterval(f, ms); }, para: function () { clearInterval(reloj); } };
  P.pausa = function (id) {
    var s = D.hoy(), d = D.edita(s), l = d.aperturas || (d.aperturas = []), ah = D.ahora(), t = String(ah.getHours()).padStart(2, '0') + ':' + String(ah.getMinutes()).padStart(2, '0'), ul = l.filter(function (x) { return x.app === id; }).slice(-1)[0], mins = function (x) { var y = x.split(':'); return y[0] * 60 + +y[1]; };
    // si acabas de contestar por esta app, es la misma apertura: ni cuenta ni pregunta otra vez
    if (ul && ul.para && mins(t) - mins(ul.t) >= 0 && mins(t) - mins(ul.t) < 10) { MF.ui.toast('sigue. ya has decidido para qué.'); return; }
    l.push({ app: id, t: t, origen: 'atajo' }); MF.save(); var n = l.filter(function (x) { return x.app === id; }).length;
    capa('<h2 id="capa-t">¿para <span class="caja">qué?</span></h2><p>Has abierto ' + esc(D.nombreApp(id)) + (n > 1 ? '. Hoy van ' + n + ' veces.' : '.') + '</p>' + porque() + '<div class="opciones">' + [['algo', 'para algo concreto'], ['inercia', 'por inercia'], ['nose', 'no lo sé']].map(function (x) { return '<button type="button" class="opcion" data-d="para" data-v="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>');
  };

  /* ════════ acciones ════════ */
  function dia() { var e = document.querySelector('[data-dia]'); return e ? e.dataset.dia : D.hoy(); }
  function alterna(l, v) { var i = l.indexOf(v); if (i >= 0) l.splice(i, 1); else l.push(v); return l; }
  function sigueNoche() { noche.paso++; MF.save(); MF.router.render(); }
  var A = P.acciones = {
    'ini-sigue': function () { ini.paso++; ini.abierto = null; MF.save(); MF.router.render(); },
    'ini-atras': function () { if (!ini.paso) return go(MF.state.welcomeSeen ? '#/hoy' : '#/bienvenida'); ini.paso--; ini.abierto = null; MF.router.render(); },
    'ini-fin': function () { st().listo = true; MF.state.welcomeSeen = true; D.edita(D.hoy()); ini.paso = 0; MF.save(); go('#/hoy'); },
    'obj-ejemplo': function (e) { var o = C().objetivos.find(function (x) { return x.nombre === e.dataset.v; }); st().objetivos.push(Object.assign({ id: nuevoId() }, o)); guarda(); },
    'obj-nuevo': function () { ini.abierto = 'nuevo'; refresca(); }, 'obj-edita': function (e) { ini.abierto = e.dataset.v; refresca(); }, 'obj-cancela': function () { ini.abierto = null; refresca(); },
    'obj-quita': function (e) { st().objetivos = st().objetivos.filter(function (o) { return o.id !== e.dataset.v; }); guarda(); },
    'app-vigila': function (e) { var l = st().apps, v = e.dataset.v; if (l.indexOf(v) < 0 && l.length >= 5) return MF.ui.toast('con cinco es suficiente'); alterna(l, v); guarda(); },
    'hab-mas': function (e) { st().habitos.push({ id: nuevoId(), nombre: e.dataset.v }); guarda(); }, 'hab-quita': function (e) { st().habitos = st().habitos.filter(function (h) { return h.id !== e.dataset.v; }); guarda(); },
    habito: function (e) { var d = D.edita(D.hoy()); d.habitos = d.habitos || {}; d.habitos[e.dataset.v] = !d.habitos[e.dataset.v]; guarda(); },
    gira: function (e) { var r = e.closest('.ruleta'), v = Math.max(0, Math.min(+r.dataset.max, +r.dataset.val + e.dataset.s * r.dataset.paso)); if (r.dataset.ruleta === 'min') v = Math.max(5, v); r.dataset.val = v; r.querySelector('output').textContent = hm(v); if (r.dataset.ruleta === 'base') { st().base = v; MF.save(); var c = document.querySelector('[data-cuenta]'); if (c) c.innerHTML = cuentaAno(v); } },
    bien: function (e) { D.edita(dia())[e.dataset.k] = +e.dataset.v; guarda(); }, actividad: function (e) { D.edita(dia()).actividad = +e.dataset.v; guarda(); },
    sentir: function (e) { var d = D.edita(dia()); d.sentir = alterna(d.sentir || [], e.dataset.v); guarda(); }, momento: function (e) { var d = D.edita(dia()); d.momentos = alterna(d.momentos || [], e.dataset.v); guarda(); },
    'hueco-si': function () { acepta(); }, 'hueco-hora': function () { eligeHora = true; refresca(); }, 'hueco-otro': function () { salta++; refresca(); },
    'hueco-no': function () { D.edita(D.hoy()).hoyno = true; extra = false; guarda(); }, 'hueco-extra': function () { extra = true; delete D.edita(D.hoy()).hoyno; refresca(); },
    'hueco-quita': function () { var d = D.edita(D.hoy()); d.huecos = d.huecos.filter(function (h) { return h.estado !== 'aceptado'; }); extra = true; guarda(); },
    ics: function () { var s = D.hoy(), h = D.huecoActual(s); if (!h) return; var u = URL.createObjectURL(new Blob([D.ics(s, h)], { type: 'text/calendar;charset=utf-8' })), x = document.createElement('a'); x.href = u; x.download = 'modo-foco.ics'; document.body.appendChild(x); x.click(); x.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 8000); },
    'enc-cierra': function () { cierraCapa(); }, 'capa-cierra': function () { cierraCapa(); refresca(); },
    'ayer-no': function () { st().ayerVisto = D.suma(D.hoy(), -1); guarda(); },
    'uso-guarda': function () { leeUso(dia()); MF.save(); MF.ui.toast('guardado'); go('#/hoy'); },
    'no-sigue': function () { var s = dia(); if (document.querySelector('.uso')) leeUso(s); sigueNoche(); }, 'no-salta': sigueNoche, 'no-atras': function () { if (!noche.paso) return go('#/hoy'); noche.paso--; MF.router.render(); },
    'no-hueco': function (e) { var s = dia(), d = D.edita(s), l = d.huecos || (d.huecos = []), v = { si: 'hecho', a_medias: 'medias', no: 'no' }[e.dataset.v], h = l[l.length - 1]; if (!h) { h = D.propuesta(s); if (h && s < D.hoy()) h.hora = (C().horas || {})[(D.objetivo(h.obj) || {}).momento] || h.hora; if (h) l.push(h); } if (h) h.estado = v; sigueNoche(); },
    'no-acerca': function (e) { D.edita(dia()).acercado = e.dataset.v; sigueNoche(); },
    'reto-marca': function (e) { marcaReto(dia(), e.dataset.k, e.dataset.v); guarda(); }, conc30: function (e) { reg30(dia()).concentracion = e.dataset.v; guarda(); },
    compromiso: function (e) { var c = st().compromiso, l = D.lunes(D.hoy()); st().compromiso = c && c.semana === l && c.texto === e.dataset.v ? null : { semana: l, texto: e.dataset.v }; guarda(); },
    'r7-empieza': function (e) { var a7 = D.reto7(D.hoy()); if (a7 && a7.activo && !window.confirm('Vas a dejar «' + a7.titulo + '». ¿Empezamos este?')) return; archiva7(); st().reto7 = { id: e.dataset.v, inicio: D.hoy(), dias: {} }; MF.save(); go('#/reto7'); },
    'r7-fin': function () { archiva7(); st().reto7 = null; MF.save(); go('#/retos'); },
    eval: function (e) { evalR[+e.dataset.i] = +e.dataset.v; refresca(); }, 'eval-guarda': function () { var l = st().evaluaciones, s = D.hoy(); if (l.length && l[l.length - 1].fecha === s) l.pop(); l.push({ fecha: s, r: evalR.slice(0, 6) }); evalR = []; MF.save(); MF.router.render(); },
    copia: function (e) { var ok = function () { MF.ui.toast(e.dataset.que || 'enlace copiado'); }, no = function () { window.prompt('Copia este enlace:', e.dataset.v); }; if (navigator.clipboard) navigator.clipboard.writeText(e.dataset.v).then(ok, no); else no(); },
    'pausa-prueba': function () { var d = D.edita(D.hoy()), l = (d.aperturas || []).slice(); P.pausa(st().apps[0] || 'tiktok'); d.aperturas = l; P.prueba = true; MF.save(); },
    para: function (e) {
      var v = e.dataset.v, l = D.edita(D.hoy()).aperturas || [], u = l[l.length - 1]; if (u && !P.prueba) { u.para = v; MF.save(); } P.prueba = false;
      if (v === 'algo') return dentro('<h2 id="capa-t">a por <span class="caja">ello.</span></h2><p>Haz eso, y sal. Durante diez minutos no te vuelvo a preguntar.</p>' + btn('de acuerdo', 'capa-cierra', 'primary'));
      if (v === 'nose') return P.sos();
      P.sosBusca('inercia', 'Te has dado cuenta. Eso ya es la mitad.');
    },
    tarjeta: function (e) { MF.CanvasCard.show({ kind: 'periodo', titulo: e.dataset.q, cifra: hm(+e.dataset.v), dias: +e.dataset.n }).catch(function () { var x = document.querySelector('[data-card-error]'); if (x) x.textContent = 'No se ha podido crear la tarjeta. Prueba otra vez.'; }); },
    'ej-hora': function (e) { MF.horaPrueba = +e.dataset.v; pintaEjemplo(); if (location.hash === '#/hoy') MF.router.render(); else go('#/hoy'); }
  };
  function archiva7() { var x = st().reto7; if (x) st().retos7.push(x); }
  function acepta(hora) { var s = D.hoy(), h = D.propuesta(s, salta), d = D.edita(s); if (!h) return; if (hora) { h.hora = hora; var o = D.objetivo(h.obj); if (o) o.hora = hora; } h.estado = 'aceptado'; (d.huecos = d.huecos || []).push(h); delete d.hoyno; eligeHora = false; extra = false; salta = 0; guarda(); }
  function reg30(s) { var r = MF.state.reto30, n = D.reto30(s); return r.registros[n] || (r.registros[n] = { tarea: '', screenHours: '', unlocks: '', concentracion: '', respuesta: '', momentos: [] }); }
  function marcaReto(s, k, v) {
    var d = D.edita(s), u = d.uso || {}, hs = u.total != null ? String(Math.round(u.total / 6) / 10) : '', com = { tarea: v, momentos: (d.momentos || []).slice(), updatedAt: MF.todayISO() };
    if (k === '7') { var t = st().reto7, r7 = D.reto7(s); if (t && r7) t.dias[r7.n] = v; }
    if (k === '3') { var n = D.reto3(s), a3 = MF.state.reto3.registros[n] || {}; MF.state.reto3.registros[n] = Object.assign({ nota: '' }, a3, com, { screenHours: hs || a3.screenHours || '' }); }
    if (k === '30') { var x = reg30(s); Object.assign(x, com, { screenHours: hs || x.screenHours, unlocks: u.desbloqueos ? String(u.desbloqueos) : x.unlocks, savedAt: MF.todayISO() }); d.reto30Mal = v !== 'si'; MF.racha30(); }
  }

  /* mantener pulsado para encender el día (con teclado o lector de pantalla basta con activar) */
  var pulsa = 0;
  function lumbre(k) { if (k === 'reto') P.enciendeReto(D.hoy()); else P.enciende(D.hoy()); }
  function suelta() { clearTimeout(pulsa); pulsa = 0; document.querySelectorAll('.manten.va').forEach(function (x) { x.classList.remove('va'); }); }
  document.addEventListener('pointerdown', function (e) { var b = e.target.closest('[data-manten]'); if (!b || e.button) return; b.classList.add('va'); b.dataset.t = Date.now(); var k = b.dataset.manten; pulsa = setTimeout(function () { suelta(); lumbre(k); }, reduce ? 350 : 900); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (t) { document.addEventListener(t, function () { if (pulsa) { suelta(); MF.ui.toast('mantén pulsado un segundo'); } }); });
  document.addEventListener('contextmenu', function (e) { if (e.target.closest('[data-manten]')) e.preventDefault(); });

  document.addEventListener('click', function (e) {
    var m = e.target.closest('[data-manten]'); if (m && e.detail === 0 && !pulsa) return lumbre(m.dataset.manten);
    var c = e.target.closest('[data-d]'); if (c && A[c.dataset.d]) { e.preventDefault(); A[c.dataset.d](c); }
  });
  document.addEventListener('submit', function (e) {
    var f = e.target, k = f.dataset.dForm; if (!k) return; e.preventDefault(); var v = new FormData(f), n = String(v.get('nombre') || '').trim();
    if (k === 'hora') return acepta(v.get('hora'));
    if (!n) return;
    if (k === 'app-nueva') { var id = D.idApp(n); if (st().apps.indexOf(id) < 0) { if (st().apps.length >= 5) return MF.ui.toast('con cinco es suficiente'); st().apps.push(id); } }
    if (k === 'habito') st().habitos.push({ id: nuevoId(), nombre: n });
    if (k === 'objetivo') { var o = D.objetivo(f.dataset.id) || { id: nuevoId() }, mo = v.get('momento'); if (o.momento !== mo) delete o.hora; Object.assign(o, { nombre: n, bloque: String(v.get('bloque') || '').trim() || n, min: +f.querySelector('[data-ruleta]').dataset.val, momento: mo }); if (!f.dataset.id) st().objetivos.push(o); ini.abierto = null; }
    guarda();
  });
  document.addEventListener('input', function (e) {
    var k = e.target.dataset.dCampo, v = e.target.value; if (!k) return;
    if (k === 'porque') MF.state.porque = v.slice(0, 120); if (k === 'horaNoche' && v) st().horaNoche = v;
    if (k === 'nota3') { var n = D.reto3(dia()), r = MF.state.reto3.registros; (r[n] || (r[n] = { tarea: '', screenHours: '', momentos: [] })).nota = v; } if (k === 'resp30') reg30(dia()).respuesta = v;
    MF.save();
  });
  document.addEventListener('change', function (e) {
    var k = e.target.dataset.dCaptura, f = e.target.files && e.target.files[0]; if (!k || !f) return;
    var av = document.querySelector('[data-lector]'), pon = function (t) { if (av && av.isConnected) av.textContent = t; }; e.target.closest('label').classList.add('leyendo'); pon('preparando el lector…');
    MF.uso.leer(f, function (p) { pon('leyendo tus números… ' + Math.round(p * 100) + ' %'); }).then(function (r) {
      if (!av || !av.isConnected) return; if (!r) return pon('No hemos podido leerla bien. Ponlo tú con los botones.');
      if (k === 'base') { st().base = r.min; MF.save(); refresca(); return; }
      var s = dia(), d = D.edita(s); leeUso(s); d.uso.total = r.min; d.uso.origen = 'captura'; r.apps.forEach(function (x) { var id = D.idApp(x.nombre); if (id) d.uso.apps[id] = x.min; }); MF.save(); refresca();
      av = document.querySelector('[data-lector]'); pon('Leído. Revisa que esté bien y guarda.');
    }).catch(function () { pon('No hemos podido leerla. Ponlo tú con los botones.'); }).then(function () { var l = document.querySelector('.leyendo'); if (l) l.classList.remove('leyendo'); });
  });
  // pista al pasar el ratón o el foco por una columna
  function pista(e) { var c = e.target.closest && e.target.closest('[data-pista]'), t = document.querySelector('.pista'); if (!c) { if (t) t.remove(); return; } if (!t) { t = document.createElement('div'); t.className = 'pista'; t.setAttribute('aria-hidden', 'true'); document.body.appendChild(t); } t.textContent = c.dataset.pista; var r = c.getBoundingClientRect(), w = t.offsetWidth; t.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px'; t.style.top = Math.max(8, r.top - t.offsetHeight - 6) + 'px'; }
  document.addEventListener('pointerover', pista); document.addEventListener('focusin', pista);

  /* ════════ rutas y arranque ════════ */
  P.rutas = function () {
    var R = MF.router.ruta; R('#/bienvenida', P.bienvenida); R('#/inicio', P.inicio); R('#/hoy', P.hoy); R('#/uso', P.uso); R('#/noche', P.noche); R('#/semana', P.semana); R('#/progreso', P.semana); R('#/retos', P.retos); R('#/reto7', P.reto7); R('#/evaluacion', P.evaluacion);
    R('#/mas', P.mas); R('#/mas/objetivos', P.objetivos); R('#/mas/habitos', P.habitos); R('#/mas/apps', P.apps); R('#/mas/conexiones', P.conexiones); R('#/mas/camino', P.camino); R('#/mas/guia', P.guia); R('#/coach', P.coach); MF.S.rutas();
  };
  function pintaEjemplo() { var x = document.querySelector('.ejemplo'); if (!x) { x = document.createElement('div'); x.className = 'ejemplo'; document.body.appendChild(x); document.body.classList.add('con-ejemplo'); } var h = D.momento(); x.innerHTML = '<span>datos de ejemplo</span>' + [['manana', 'mañana', 8], ['dia', 'día', 14], ['tarde', 'tarde', 19], ['noche', 'noche', 22]].map(function (y) { return '<button type="button" data-d="ej-hora" data-v="' + y[2] + '" aria-pressed="' + (h === y[0]) + '">' + y[1] + '</button>'; }).join('') + '<a href="/app">salir</a>'; }
  P.arranca = function () {
    var q = new URLSearchParams(location.search), limpia = false;
    if (q.has('ejemplo')) { MF.demo = true; if (MF.horaPrueba == null) MF.horaPrueba = 8; D.ejemplo(); pintaEjemplo(); if (!location.hash) location.hash = '#/hoy'; return; }
    D.arranca(); MF.C.siembra();
    if (q.has('dia') && MF.C.vista(q.get('dia'))) { history.replaceState(null, '', location.pathname + '#/hoy'); return; }
    if (q.has('dia')) { q.delete('dia'); limpia = true; }
    if (q.has('noche')) { location.hash = '#/noche'; limpia = true; }
    if (q.has('reto') && !MF.state.reto3.started && MF.C.fase() === 'fuera') { location.replace('/'); return; }
    if (q.has('abre')) { var id = D.idApp(q.get('abre').slice(0, 28)); if (id) P.pendiente = id; limpia = true; }
    if (limpia) { ['noche', 'reto', 'abre'].forEach(function (k) { q.delete(k); }); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + (location.hash || '#/hoy')); }
  };
})();
