/* Modo Foco · el día a día: datos, cuentas y recomendaciones (sin pantallas).
   Todo vive en MF.state.diario, dentro de la misma clave modofoco_v1 de siempre. */
(function () {
  'use strict';
  var MF = window.MF = window.MF || {}, D = MF.D = {};
  var CFG = function () { return (MF.data && MF.data.diario) || {}; };
  D.cfg = CFG;
  D.st = function () { return MF.state.diario; };

  /* ── fechas ── */
  function p2(n) { return String(n).padStart(2, '0'); }
  var iso = D.iso = function (d) { return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); };
  var fecha = D.fecha = function (s) { return new Date(s + 'T12:00:00'); };
  D.suma = function (s, n) { var d = fecha(s); d.setDate(d.getDate() + n); return iso(d); };
  D.dias = function (a, b) { return Math.round((fecha(b) - fecha(a)) / 864e5); };
  D.ahora = function () { var d = new Date(); if (MF.horaPrueba != null) d.setHours(MF.horaPrueba, 10, 0, 0); return d; };
  // de madrugada sigue siendo «hoy»: el día se cierra a las 4:00
  D.hoy = function () { var s = MF.todayISO(); return D.ahora().getHours() < 4 && MF.horaPrueba == null ? D.suma(s, -1) : s; };
  D.lunes = function (s) { return D.suma(s, -((fecha(s).getDay() + 6) % 7)); };
  D.rango = function (desde, n) { var r = []; for (var i = 0; i < n; i++) r.push(D.suma(desde, i)); return r; };
  D.DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  D.MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  D.larga = function (s) { var d = fecha(s); return D.DIAS[d.getDay()] + ', ' + d.getDate() + ' de ' + D.MESES[d.getMonth()]; };
  D.corta = function (s) { var d = fecha(s); return d.getDate() + ' ' + D.MESES[d.getMonth()].slice(0, 3); };
  function minHora(h) { var a = String(h).split(':'); return +a[0] * 60 + (+a[1] || 0); }
  D.momento = function () {
    var d = D.ahora(), m = d.getHours() * 60 + d.getMinutes();
    if (m < 240 || m >= minHora(D.st().horaNoche)) return 'noche';
    return m < 720 ? 'manana' : m < 1080 ? 'dia' : 'tarde';
  };
  D.hm = function (min) {
    min = Math.max(0, Math.round(min || 0)); var h = Math.floor(min / 60), m = min % 60;
    return h ? h + ' h' + (m ? ' ' + m + ' min' : '') : m + ' min';
  };

  /* ── un día ── */
  D.dia = function (s) { return D.st().dias[s] || null; };
  D.edita = function (s) { var d = D.st().dias; return d[s] || (d[s] = {}); };
  D.huecos = function (s) { var d = D.dia(s); return (d && d.huecos) || []; };
  D.huecoActual = function (s) { var h = D.huecos(s); for (var i = h.length - 1; i >= 0; i--) if (h[i].estado === 'aceptado') return h[i]; return null; };
  function valor(h) { return h.estado === 'hecho' ? h.min : h.estado === 'medias' ? h.min / 2 : 0; }
  D.decidido = function (s, obj) { return D.huecos(s).reduce(function (a, h) { return a + (!obj || h.obj === obj ? valor(h) : 0); }, 0); };
  D.luzHueco = function (s) { var h = D.huecos(s); return h.some(function (x) { return x.estado === 'hecho'; }) ? 1 : h.some(function (x) { return x.estado === 'medias'; }) ? 0.5 : 0; };
  // un día se enciende con el hueco o con el reto de 30 días
  D.luz = function (s) { var n = D.reto30(s), t = n ? (MF.state.reto30.registros[n] || {}).tarea : ''; return Math.max(D.luzHueco(s), t === 'si' ? 1 : t === 'a_medias' ? 0.5 : 0); };
  D.pantalla = function (s) { var d = D.dia(s); return d && d.uso && d.uso.total != null ? d.uso.total : null; };
  D.vigilado = function (s) {
    var d = D.dia(s); if (!d || !d.uso || !d.uso.apps) return null;
    var hay = false, t = D.st().apps.reduce(function (a, id) { if (d.uso.apps[id] != null) { hay = true; return a + d.uso.apps[id]; } return a; }, 0);
    return hay ? t : null;
  };
  D.aperturas = function (s) { var d = D.dia(s); return (d && d.aperturas) || []; };
  D.nombreApp = function (id) { var a = (CFG().apps || []).find(function (x) { return x.id === id; }); return a ? a.nombre : (D.st().nombres[id] || id); };
  D.idApp = function (nombre) {
    var n = String(nombre || '').trim(), l = n.toLowerCase(); if (!l) return '';
    var a = (CFG().apps || []).find(function (x) { return x.nombre.toLowerCase() === l || x.id === l || (x.alias || []).indexOf(l) >= 0; });
    if (a) return a.id;
    var id = l.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'app';
    D.st().nombres[id] = n.slice(0, 28); return id;
  };

  /* ── objetivos y hueco del día ── */
  D.objetivos = function () { return D.st().objetivos.filter(function (o) { return !o.pausado; }); };
  D.objetivo = function (id) { return D.st().objetivos.find(function (o) { return o.id === id; }); };
  D.semanaDe = function (id, s) { return D.rango(D.lunes(s), 7).reduce(function (a, x) { return a + D.decidido(x, id); }, 0); };
  D.propuesta = function (s, salta) {
    var obs = D.objetivos(); if (!obs.length) return null;
    var orden = obs.map(function (o, i) { return { o: o, min: D.semanaDe(o.id, s), i: (i + D.dias('2026-01-05', s)) % obs.length }; })
      .sort(function (a, b) { return a.min - b.min || a.i - b.i; });
    var o = orden[(salta || 0) % orden.length].o, hora = o.hora || (CFG().horas || {})[o.momento] || '19:00';
    if (s === D.hoy()) {   // si su hora ya ha pasado, el siguiente rato posible
      var d = D.ahora(), ya = d.getHours() * 60 + d.getMinutes();
      if (d.getHours() >= 4 && minHora(hora) < ya) { var sig = Math.ceil((ya + 15) / 15) * 15; hora = sig < 1410 ? p2(Math.floor(sig / 60)) + ':' + p2(sig % 60) : '23:30'; }
    }
    return { obj: o.id, nombre: o.nombre, bloque: o.bloque || o.nombre, min: o.min, hora: hora };
  };

  /* ── calendario: nada pasa por un servidor ── */
  function sello(s, hora, mas) { var d = new Date(s + 'T' + hora + ':00'); d.setMinutes(d.getMinutes() + (mas || 0)); return iso(d).replace(/-/g, '') + 'T' + p2(d.getHours()) + p2(d.getMinutes()) + '00'; }
  D.ics = function (s, h) {
    var t = ('modo foco · ' + h.min + ' min de ' + h.bloque).replace(/[\\;,]/g, '\\$&').replace(/\n/g, ' ');
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Modo Foco//App//ES', 'BEGIN:VEVENT', 'UID:' + s + '-' + h.hora.replace(':', '') + '-' + h.obj + '@modofoco', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]|\.\d+/g, ''),
      'DTSTART:' + sello(s, h.hora), 'DTEND:' + sello(s, h.hora, h.min), 'SUMMARY:' + t, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + t, 'TRIGGER:-PT10M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n') + '\r\n';
  };
  D.google = function (s, h) { return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent('modo foco · ' + h.min + ' min de ' + h.bloque) + '&dates=' + sello(s, h.hora) + '/' + sello(s, h.hora, h.min); };

  /* ── resumen de un periodo ── */
  function media(a) { return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : null; }
  D.media = media;
  D.resumen = function (dias) {
    var r = { dias: dias, pantalla: [], decidido: 0, vigilado: 0, apps: {}, objetivos: {}, momentos: {}, sentir: {}, acercado: { si: 0, poco: 0, no: 0 }, horas: {}, aperturas: {}, desbloqueos: [], cerrados: 0, encendidos: 0, sos: 0, habitos: 0 };
    ['sueno', 'animo', 'energia', 'actividad'].forEach(function (k) { r[k] = []; });
    dias.forEach(function (s) {
      var d = D.dia(s); if (!d) return;
      var p = D.pantalla(s); if (p != null) r.pantalla.push(p);
      r.decidido += D.decidido(s); r.vigilado += D.vigilado(s) || 0; if (D.luz(s)) r.encendidos++; if (d.cerrado) r.cerrados++; r.sos += d.sos || 0;
      if (d.uso && d.uso.desbloqueos) r.desbloqueos.push(d.uso.desbloqueos);
      var a = (d.uso && d.uso.apps) || {}; Object.keys(a).forEach(function (id) { r.apps[id] = (r.apps[id] || 0) + a[id]; });
      D.huecos(s).forEach(function (h) { var o = r.objetivos[h.obj] || (r.objetivos[h.obj] = { nombre: h.nombre, min: 0, hecho: 0, medias: 0, no: 0 }); o.min += valor(h); if (h.estado !== 'aceptado') o[h.estado]++; else if (s < D.hoy()) o.no++; });
      (d.momentos || []).forEach(function (m) { r.momentos[m] = (r.momentos[m] || 0) + 1; });
      (d.sentir || []).forEach(function (m) { r.sentir[m] = (r.sentir[m] || 0) + 1; });
      if (d.acercado) r.acercado[d.acercado]++;
      D.aperturas(s).forEach(function (x) { r.aperturas[x.app] = (r.aperturas[x.app] || 0) + 1; var h = +x.t.split(':')[0]; r.horas[h] = (r.horas[h] || 0) + 1; });
      ['sueno', 'animo', 'energia', 'actividad'].forEach(function (k) { if (d[k] != null) r[k].push(d[k]); });
      r.habitos += Object.keys(d.habitos || {}).filter(function (k) { return d.habitos[k]; }).length;
    });
    return r;
  };
  D.orden = function (o) { return Object.keys(o).map(function (k) { return { id: k, n: o[k] }; }).sort(function (a, b) { return b.n - a.n || (a.id < b.id ? -1 : 1); }); };
  D.nombreMomento = function (id) { var c = ((MF.data.momentos || {}).chips || []).find(function (x) { return x.id === id; }); return c ? c.label : id; };
  D.conDatos = function () { return Object.keys(D.st().dias).filter(function (s) { return D.pantalla(s) != null || D.huecos(s).length || D.dia(s).cerrado; }).sort(); };
  D.racha = function () {
    var fs = Object.keys(D.st().dias).filter(function (s) { return D.dia(s).cerrado; }).sort(), run = 0, best = 0, prev = null;
    fs.forEach(function (s) { run = prev && D.dias(prev, s) === 1 ? run + 1 : 1; best = Math.max(best, run); prev = s; });
    return { ahora: prev && D.dias(prev, D.hoy()) <= 1 ? run : 0, mejor: best };
  };

  /* ── patrones: solo cuando hay datos para decirlo ── */
  D.patrones = function (hasta) {
    var fs = D.rango(D.suma(hasta, -55), 56).filter(function (s) { return D.dia(s); }), out = [];
    // compara la media de «que» entre los días que cumplen algo y los que no (mínimo 3 y 3, y diferencia clara)
    function compara(cond, que, umbral) {
      var a = [], b = []; fs.forEach(function (s) { var c = cond(s), v = que(s); if (c == null || v == null) return; (c ? a : b).push(v); });
      if (a.length < 3 || b.length < 3) return null; var x = media(a), y = media(b);
      return Math.abs(x - y) >= umbral(y) ? { a: x, b: y, n: a.length + b.length } : null;
    }
    var d = D.dia, pant = D.pantalla, r;
    if ((r = compara(function (s) { var v = d(s).sueno; return v == null ? null : v <= 2; }, pant, function (y) { return Math.max(20, y * 0.12); })))
      out.push({ id: 'sueno', texto: r.a > r.b ? 'los días que duermes mal, miras el móvil ' + D.hm(r.a - r.b) + ' más.' : 'los días que duermes mal, miras el móvil ' + D.hm(r.b - r.a) + ' menos.', n: r.n });
    var ps = fs.map(pant).filter(function (v) { return v != null; }).sort(function (a, b) { return a - b; }), med = ps.length ? ps[Math.floor(ps.length / 2)] : 0;
    var menos = function (s) { var v = pant(s); return v == null ? null : v < med; };
    if ((r = compara(menos, function (s) { return d(s).animo; }, function () { return 0.5; })))
      out.push({ id: 'animo', texto: 'tu ánimo es ' + (r.a > r.b ? 'mejor' : 'más bajo') + ' los días de menos pantalla: ' + dec(r.a) + ' sobre 5, frente a ' + dec(r.b) + '.', n: r.n });
    if ((r = compara(menos, function (s) { return d(s).energia; }, function () { return 0.5; })))
      out.push({ id: 'energia', texto: 'tienes ' + (r.a > r.b ? 'más' : 'menos') + ' energía los días de menos pantalla: ' + dec(r.a) + ' sobre 5, frente a ' + dec(r.b) + '.', n: r.n });
    if ((r = compara(function (s) { return D.huecos(s).length || (d(s).cerrado && D.st().objetivos.length) ? D.luzHueco(s) === 1 : null; }, pant, function (y) { return Math.max(20, y * 0.12); })) && r.a < r.b)
      out.push({ id: 'hueco', texto: 'los días que cumples tu hueco, usas el móvil ' + D.hm(r.b - r.a) + ' menos.', n: r.n });
    if ((r = compara(function (s) { var v = d(s).actividad; return v == null ? null : v >= 20; }, function (s) { return d(s).animo; }, function () { return 0.5; })) && r.a > r.b)
      out.push({ id: 'actividad', texto: 'los días que te mueves 20 minutos o más, tu ánimo sube: ' + dec(r.a) + ' sobre 5, frente a ' + dec(r.b) + '.', n: r.n });
    // el día de la semana que más pesa
    if (ps.length >= 10) {
      var por = {}; fs.forEach(function (s) { var v = pant(s); if (v != null) { var k = fecha(s).getDay(); (por[k] = por[k] || []).push(v); } });
      var peor = Object.keys(por).filter(function (k) { return por[k].length > 1; }).map(function (k) { return { k: +k, m: media(por[k]) }; }).sort(function (a, b) { return b.m - a.m; })[0], total = media(ps);
      if (peor && peor.m > total * 1.2) out.push({ id: 'dia', dia: peor.k, texto: 'el ' + D.DIAS[peor.k] + ' es tu día de más pantalla: ' + D.hm(peor.m) + ' de media.', n: ps.length });
    }
    var hs = {}, tot = 0; fs.forEach(function (s) { D.aperturas(s).forEach(function (x) { var h = +x.t.split(':')[0]; hs[h] = (hs[h] || 0) + 1; tot++; }); });
    if (tot >= 12) { var h = +D.orden(hs)[0].id; out.push({ id: 'hora', texto: 'la hora en la que más abres tus apps: de ' + h + ' a ' + (h + 1) % 24 + '.', n: tot }); }
    return out;
  };
  function dec(n) { return (Math.round(n * 10) / 10).toString().replace('.', ','); }
  D.dec = dec;

  /* ── recomendación de hoy y mejoras de la semana: reglas a la vista, no IA ── */
  D.recomienda = function (s) {
    var R = CFG().recomendaciones || {}, hoy = D.dia(s) || {}, sem = D.resumen(D.rango(D.suma(s, -7), 7)), mom = D.orden(sem.momentos)[0], lista = [];
    if (hoy.sueno != null && hoy.sueno <= 2) lista.push(['hoy, tu hueco antes de las redes. con sueño cuesta más parar.', 'has apuntado que has dormido ' + CFG().escalas.sueno[hoy.sueno - 1] + '.']);
    var dia = D.patrones(s).find(function (p) { return p.id === 'dia'; });
    if (dia && dia.dia === fecha(s).getDay()) lista.push(['decide ahora a qué hora sueltas hoy el móvil.', dia.texto]);
    if (mom && mom.n > 1 && R[mom.id]) lista.push([R[mom.id], '«' + D.nombreMomento(mom.id) + '» es donde más lo has cogido sin pensar esta semana.']);
    var app = D.orden(sem.apps)[0], tot = sem.pantalla.reduce(function (a, b) { return a + b; }, 0);
    if (app && tot && app.n / tot > 0.3) lista.push(['hoy, abre ' + D.nombreApp(app.id) + ' en una sola franja y ciérrala.', 'se lleva el ' + Math.round(app.n / tot * 100) + ' % de tu pantalla.']);
    var alt = D.alternativa(mom && mom.id, s);
    if (alt) lista.push(['cuando te salga cogerlo sin motivo: ' + alt.charAt(0).toLowerCase() + alt.slice(1), sem.pantalla.length ? 'es una de tus alternativas al móvil.' : 'cuando apuntes unos días, esto saldrá de tus datos.']);
    if (!lista.length) return null;
    // las primeras mandan; a partir de ahí, cambia cada día
    var ix = hoy.sueno != null && hoy.sueno <= 2 || (dia && dia.dia === fecha(s).getDay()) ? 0 : D.dias('2026-01-05', s) % lista.length;
    return { texto: lista[ix][0], porque: lista[ix][1] };
  };
  D.alternativa = function (momento, semilla) {
    var propias = (MF.state.customAlternatives || []).filter(function (x) { return !x.momento || x.momento === momento; }).map(function (x) { return x.texto; });
    var mapa = (MF.data.momentos || {}).mapa || {}, sit = mapa[momento] || momento, gs = (MF.data.alternativas || {}).situaciones || [];
    var g = gs.find(function (x) { return x.id === sit; }) || gs.find(function (x) { return x.id === 'aburrimiento'; }) || gs[0];
    var lista = propias.length ? propias : ((g && g.lista) || []).filter(function (x) { return x.gratis; }).map(function (x) { return MF.limpia(x.texto); }).filter(Boolean);
    if (!lista.length) return '';
    return lista[semilla ? Math.abs(D.dias('2026-01-05', semilla)) % lista.length : Math.floor(Math.random() * lista.length)];
  };
  D.mejoras = function (r, hasta) {
    var out = [], R = CFG().recomendaciones || {}, pat = D.patrones(hasta), mom = D.orden(r.momentos)[0], app = D.orden(r.apps)[0], dia = pat.find(function (p) { return p.id === 'dia'; });
    if (mom && R[mom.id]) out.push(R[mom.id].replace(/^(esta noche|mañana|hoy), /, 'cada día, '));
    D.objetivos().forEach(function (o) { var x = r.objetivos[o.id]; if (r.decidido && !x && out.length < 3) out.push('prueba ' + (o.bloque || o.nombre) + ' a otra hora: esta semana no ha encontrado su hueco.'); });
    if (dia) out.push('el ' + D.DIAS[dia.dia] + ', el móvil en otra habitación después de cenar.');
    if (app && r.pantalla.length) out.push('abrir ' + D.nombreApp(app.id) + ' solo en una franja al día.');
    if (r.sueno.length && media(r.sueno) < 3) out.push('sin pantallas la última media hora antes de dormir.');
    return out.slice(0, 3);
  };
  D.podrias = function (min) {
    var o = D.objetivos().filter(function (x) { return x.min <= min; }).sort(function (a, b) { return b.min - a.min; })[0]; if (!o) return '';
    var n = Math.floor(min / o.min); return n + (n === 1 ? ' rato' : ' ratos') + ' de ' + o.min + ' min de ' + (o.bloque || o.nombre);
  };

  /* ── retos en marcha, vistos desde un día concreto ── */
  D.reto3 = function (s) { var r = MF.state.reto3; if (!r.started) return 0; var n = MF.dayNumber(r.startDate, s); return n >= 1 && n <= 3 && s >= r.startDate ? n : 0; };
  D.reto30 = function (s) { var r = MF.state.reto30; if (!r.started || !r.unlocked) return 0; var n = MF.dayNumber(r.startDate, s); return n >= 1 && n <= 30 && s >= r.startDate ? n : 0; };
  D.reto7 = function (s) {
    var a = D.st().reto7; if (!a) return null; var def = (CFG().retos7 || []).find(function (x) { return x.id === a.id; }); if (!def) return null;
    var n = D.dias(a.inicio, s) + 1; return { def: def, n: n, activo: n >= 1 && n <= 7, dias: a.dias, titulo: D.tit7(def) };
  };
  D.tit7 = function (def) { var a = D.orden(D.resumen(D.rango(D.suma(D.hoy(), -13), 14)).apps)[0]; return def.titulo.replace('{app}', D.nombreApp(a ? a.id : D.st().apps[0] || 'tu app')); };
  D.sugerido7 = function () {
    var r = D.resumen(D.rango(D.suma(D.hoy(), -13), 14)), m = D.orden(r.momentos)[0], l = CFG().retos7 || [];
    if (m) { var x = l.find(function (y) { return y.momentos.indexOf(m.id) >= 0; }); if (x) return { def: x, porque: '«' + D.nombreMomento(m.id) + '» es tu momento más automático.' }; }
    var a = D.orden(r.apps)[0], t = r.pantalla.reduce(function (p, q) { return p + q; }, 0);
    if (a && t && a.n / t > 0.3) return { def: l.find(function (y) { return y.id === 'menos'; }), porque: D.nombreApp(a.id) + ' es donde más tiempo se te va.' };
    if (r.sueno.length > 2 && media(r.sueno) < 3) return { def: l[0], porque: 'estás durmiendo peor de lo que te gustaría.' };
    return null;
  };

  /* ── primera vez con esta versión: se aprovecha lo que ya había, sin tocarlo ── */
  D.arranca = function () {
    var st = D.st(); if (st.migrado) return;
    [MF.state.reto3, MF.state.reto30].forEach(function (r) {
      if (!r || !/^\d{4}-\d\d-\d\d$/.test(r.startDate || '')) return;
      Object.keys(r.registros || {}).forEach(function (n) { D.deRegistro(D.suma(r.startDate, +n - 1), r.registros[n]); });
    });
    var h = MF.state.reto3.baselineHours; if (h == null) h = MF.state.reto30.baselineHours;
    if (st.base == null && h != null && +h > 0) st.base = Math.round(h * 60);
    st.migrado = true; MF.save();
  };
  // copia al diario lo apuntado en el registro de un reto, sin pisar nada
  D.deRegistro = function (s, x) {
    if (!x || !/^\d{4}-\d\d-\d\d$/.test(s) || s > D.suma(D.hoy(), 1)) return;
    var d = D.edita(s);
    if (x.screenHours !== '' && x.screenHours != null && isFinite(+x.screenHours) && !(d.uso && d.uso.total != null)) d.uso = Object.assign(d.uso || { apps: {} }, { total: Math.round(+x.screenHours * 60), origen: 'manual' });
    if ((x.momentos || []).length && !d.momentos) d.momentos = x.momentos.slice();
  };

  /* ── cuatro semanas de ejemplo (nunca se guardan) ── */
  D.ejemplo = function () {
    var st = D.st(), hoy = D.hoy(), seed = 7, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    MF.state.welcomeSeen = true; MF.state.porque = 'para estar de verdad con mi familia';
    Object.assign(st, { listo: true, migrado: true, base: 312, apps: ['tiktok', 'instagram', 'youtube'], compromiso: null,
      objetivos: [{ id: 'o1', nombre: 'aprender inglés', bloque: 'inglés', min: 30, momento: 'tarde' }, { id: 'o2', nombre: 'entrenar', bloque: 'entreno', min: 45, momento: 'tarde' }, { id: 'o3', nombre: 'leer más', bloque: 'lectura', min: 20, momento: 'noche' }],
      habitos: [{ id: 'h1', nombre: 'el móvil duerme fuera de la habitación' }, { id: 'h2', nombre: 'comer sin el móvil en la mesa' }, { id: 'h3', nombre: 'moverme 20 minutos' }] });
    var os = st.objetivos;
    for (var i = 34; i >= 0; i--) {
      var s = D.suma(hoy, -i), dow = fecha(s).getDay(), t = (34 - i) / 34, malo = rnd() < 0.34 - t * 0.12, sue = malo ? 1 + Math.round(rnd()) : 3 + Math.round(rnd() * 2);
      if (i > 0 && rnd() < 0.08) continue;
      var tot = Math.round(300 - t * 105 + (malo ? 55 : 0) + (dow === 0 ? 75 : 0) + rnd() * 50 - 25), hecho = rnd() < 0.5 + t * 0.32 - (malo ? 0.25 : 0), o = os[(34 - i) % 3], d = st.dias[s] = { sueno: sue };
      if (i === 0) { d.huecos = []; d.habitos = {}; break; }
      d.uso = { total: tot, desbloqueos: Math.round(tot / 3.1), origen: 'captura', apps: { tiktok: Math.round(tot * 0.36), instagram: Math.round(tot * 0.22), youtube: Math.round(tot * 0.14), whatsapp: Math.round(tot * 0.15) } };
      d.huecos = [{ obj: o.id, nombre: o.nombre, bloque: o.bloque, min: o.min, hora: '19:00', estado: hecho ? 'hecho' : rnd() < 0.4 ? 'medias' : 'no' }];
      d.animo = Math.max(1, Math.min(5, Math.round(3.4 + t * 0.7 - (malo ? 1.1 : 0) + (hecho ? 0.5 : -0.3) + rnd() - 0.5))); d.energia = Math.max(1, Math.min(5, sue + (rnd() < 0.5 ? 0 : 1) - (malo ? 0 : 1)));
      d.actividad = Math.round(rnd() * 5) * 10; d.acercado = hecho ? 'si' : rnd() < 0.5 ? 'poco' : 'no'; d.sentir = hecho ? ['realizado'] : malo ? ['cansado', 'disperso'] : ['tranquilo'];
      d.momentos = rnd() < 0.6 ? ['cama'] : rnd() < 0.6 ? ['sofa'] : ['despertar']; d.habitos = { h1: rnd() < 0.4 + t * 0.4, h2: rnd() < 0.7, h3: d.actividad >= 20 }; d.cerrado = true; d.sos = rnd() < 0.3 ? 1 : 0;
      d.aperturas = []; for (var k = 0; k < 4; k++) d.aperturas.push({ app: k % 2 ? 'instagram' : 'tiktok', t: p2(rnd() < 0.5 ? 22 : 8 + Math.floor(rnd() * 14)) + ':10', para: rnd() < 0.6 ? 'inercia' : 'algo' });
    }
    MF.state.reto30.sistema.normas = ['el móvil duerme fuera de la habitación', 'en la mesa no hay móviles', 'las redes, una sola vez al día']; st.estreno = D.suma(hoy, -20);
    MF.state.reto30.sistema.normas.forEach(function (t, k) { for (var j = 1; j < 21; j++) { var e = st.dias[D.suma(hoy, -j)]; if (e) (e.normas = e.normas || {})[t] = (j * (k + 2)) % 5 < 4 - k ? 'si' : j % 3 ? 'a_medias' : 'no'; } });
    st.reto7 = { id: 'cama', inicio: D.suma(hoy, -3), dias: { 1: 'si', 2: 'medias', 3: 'si' } };
    st.sos = [['nombra', 'distraerme', 'sofa', 1], ['nombra', 'distraerme', 'espera', 1], ['ojos', 'descansar', 'trabajo', 0.5]].map(function (x, i) { return { f: D.suma(hoy, i - 4), h: 22, busca: x[1], sitio: x[2], id: x[0], v: x[3], min: 2 }; });
    st.evaluaciones = [{ fecha: D.suma(hoy, -29), r: [2, 2, 2, 3, 2, 1] }, { fecha: D.suma(hoy, -14), r: [3, 3, 2, 3, 3, 2] }];
  };
})();
