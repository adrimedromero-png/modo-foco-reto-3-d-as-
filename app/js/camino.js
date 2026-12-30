/* El reto de 30 días es la puerta de la app: quien entra sin código ve la portada, y las demás partes se abren
   cuando el reto las necesita. Aquí se decide qué está abierto cada día y se pintan la portada, la instalación, Hoy y el progreso. */
(function () {
  'use strict';
  var MF = window.MF, D = MF.D, P = MF.P, C = MF.C = {}, cfg = window.MF_CONFIG, CLAVE = 'mf_codigo';
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function caja(t) { return '<span class="caja">' + esc(t) + '</span>'; }
  function a(t, href, cls) { return '<a class="btn ' + (cls || '') + '" href="' + href + '">' + t + '</a>'; }
  function btn(t, act, cls, extra) { return '<button type="button" class="btn ' + (cls || '') + '" data-d="' + act + '" ' + (extra || '') + '>' + t + '</button>'; }
  function sec(t, c, cls) { return '<section class="tramo ' + (cls || '') + '">' + (t ? '<h2>' + t + '</h2>' : '') + c + '</section>'; }
  function r30() { return MF.state.reto30; }
  function dato(n) { return (MF.data.retos.byDay || {})[n] || {}; }
  // las dos últimas palabras van en la caja si la última es corta
  function titular(t) { var p = String(MF.limpia(t) || '').trim().split(' '), n = p.length > 2 && p[p.length - 1].length < 5 ? 2 : 1, fin = p.splice(-n).join(' '); return (p.length ? esc(p.join(' ')) + ' ' : '') + caja(fin + '.'); }

  /* ── qué se abre y cuándo ── */
  C.PARTES = [
    { id: 'base', dia: 1, t: 'hoy, la noche y el SOS', p: 'Por la mañana lees el reto del día. Por la noche pulsas «cerrar el día» y apuntas cómo ha ido. Si te entran ganas de coger el móvil sin motivo, pulsa SOS. Lo demás irá apareciendo cuando lo necesites.' },
    { id: 'horas', dia: 5, t: 'tus horas de pantalla', p: 'Haz una captura de Tiempo de uso y la app lee tus números, sin sacarlos de tu móvil. Así ves cuánto miras y en qué apps.', ir: '#/uso', enlace: 'apuntar mis horas', casa: '#/uso' },
    { id: 'semana', dia: 7, t: 'tu semana', p: 'Tus siete días de un vistazo: cuánto has mirado el móvil, cuándo y en qué. Ábrela una vez a la semana y elige una sola mejora.', ir: '#/semana', enlace: 'ver mi semana' },
    { id: 'fondo', dia: 9, t: 'tu fondo de pantalla', p: 'Hoy limpias la pantalla de inicio. Aquí haces un fondo con tu palabra, para que lo primero que veas al coger el móvil sea tuyo.', ir: '#/mas/herramientas', enlace: 'hacer mi fondo' },
    { id: 'descanso', dia: 12, t: 'cómo duermes y cómo estás', p: 'Esta noche el móvil duerme fuera. Desde hoy te pregunto cómo has dormido y cómo te sientes. Son dos toques, y luego verás si una cosa va con la otra.' },
    { id: 'alternativas', dia: 15, t: '50 cosas mejores que hacer scroll', p: 'Hoy eliges tus tres recambios. Aquí tienes ideas para la cama, el sofá, el transporte o el cansancio. Guarda las que te gusten y añade las tuyas.', ir: '#/mas/herramientas', enlace: 'elegir mis recambios' },
    { id: 'hueco', dia: 17, t: 'tu hueco del día', p: 'Ya sabes soltar el móvil. Ahora toca llenar ese rato con algo que quieras. Elige de uno a tres objetivos y cada día te propongo un hueco para uno.', ir: '#/mas/objetivos', enlace: 'elegir mis objetivos' },
    { id: 'habitos', dia: 22, t: 'tus hábitos', p: 'Las tres cosas de tu rutina de mañana, en una lista. Las marcas en Hoy con un toque.', ir: '#/mas/habitos', enlace: 'poner mis tres cosas' },
    { id: 'ia', dia: 22, t: 'bonus: tu IA, a tu favor', p: 'Unas preguntas ya escritas para que la inteligencia artificial que uses te ayude con tu objetivo, en vez de quitarte tiempo.', ir: '#/reto30/bonus', enlace: 'abrir el bonus' },
    { id: 'patrones', dia: 25, t: 'lo que dicen tus datos', p: 'Llevas más de tres semanas apuntando. Ya se puede ver qué día te pesa más y en qué momento se te va. Y cada mañana tendrás una recomendación sacada de ahí.', ir: '#/semana', enlace: 'ver mis patrones' },
    { id: 'calendario', dia: 28, t: 'tu hueco, en tu calendario', p: 'Hoy proteges un rato de tu próxima semana. Cuando aceptes un hueco, puedes llevarlo a tu calendario con un toque.', ir: '#/hoy', enlace: 'verlo en hoy' },
    { id: 'todo', dia: 31, t: 'la app entera', p: 'Has acabado el reto y ahora mandas tú. Prepara tus tres normas, elige en qué gastas el tiempo que has ganado y mira todo lo que se abre.', ir: '#/estreno', enlace: 'estrenar mi app', casa: '#/todo' }
  ];
  function parte(id) { return C.PARTES.find(function (x) { return x.id === id; }); }
  C.dia = function () { return r30().started ? Math.max(1, MF.dayNumber(r30().startDate, D.hoy())) : 0; };
  /* fuera: sin código · guia: con código, preparando el día 1 · reto: días 1 a 30 · todo: reto terminado, o la persona que lleva la app */
  C.fase = function () {
    var r = r30();
    if (MF.demo) return MF.vista ? (MF.vista > 30 ? 'todo' : 'reto') : 'todo';
    if (!MF.acceso.abierto()) return 'fuera';
    if (r.todo) return 'todo';
    if (!r.started) return 'guia';
    return Number(r.day) >= 31 || C.dia() > 30 ? 'todo' : 'reto';
  };
  C.abre = function (id) { var f = C.fase(); return f === 'todo' || (f === 'reto' && C.dia() >= parte(id).dia); };

  /* ── cada dirección, con la parte a la que pertenece ── */
  var DE = { '#/uso': 'base', '#/semana': 'semana', '#/progreso': 'semana', '#/mas': 'semana', '#/mas/apps': 'horas', '#/mas/objetivos': 'hueco', '#/inicio': 'hueco', '#/mas/habitos': 'habitos', '#/mas/herramientas': 'fondo', '#/mas/guia': 'todo', '#/mas/conexiones': 'todo', '#/mas/camino': 'todo', '#/coach': 'todo', '#/retos': 'todo', '#/reto7': 'todo', '#/evaluacion': 'todo', '#/estreno': 'todo', '#/revision': 'todo', '#/todo': 'todo', '#/mas/normas': 'todo' };
  function base(path) { var t = path.split('/'); while (t.length > 1) { var k = t.join('/'); if (DE[k]) return k; t.pop(); } return ''; }
  /* devuelve la pantalla que toca en lugar de la pedida, o nada si puede abrirse */
  C.pantalla = function (path) {
    var f = C.fase(), r = path.replace('#/', '').split('/')[0];
    if (path === '#/instalar') return C.instalar;
    if (r === 'reto3') return MF.state.reto3.started ? null : function () { return f === 'fuera' ? C.puerta() : C.reto3web(); };
    if (r === 'descubre' || r === 'dev' || path === '#/mas/ajustes') return null;
    if (f === 'fuera') return path === '#/codigo' ? C.codigo : C.puerta;
    if (path === '#/codigo' || r === 'bienvenida') path = '#/hoy';
    if (f === 'todo') return path === '#/progreso30' ? C.progreso : path === '#/hoy' ? P.hoy : null;
    if (f === 'guia') return MF.guia30;
    if (path === '#/hoy') return C.hoy;
    if (path === '#/progreso30' || path === '#/mas/progreso' || path === '#/reto30/progreso') return C.progreso;
    if (path.indexOf('#/reto30/registro') === 0) return function () { var n = +path.split('/')[3] || C.dia(); return P.noche([D.suma(r30().startDate, n - 1)]); };
    if (path === '#/mas/herramientas/plan') return null;
    var k = base(path); return k && !C.abre(DE[k]) ? function () { return C.cerrada(parte(DE[k])); } : null;
  };
  C.cerrada = function (x) { return '<div class="pagina"><h1>esto se abre el ' + caja('día ' + Math.min(x.dia, 30) + '.') + '</h1><p>' + esc(x.t.charAt(0).toUpperCase() + x.t.slice(1)) + '. Cada parte llega cuando el reto la necesita, para que sepas para qué sirve.</p><div class="acciones">' + a('volver a hoy', '#/hoy', 'primary') + a('ver mi progreso', '#/progreso30') + '</div></div>'; };
  C.reto3web = function () { return '<div class="pagina"><h1>el reto de 3 días está en ' + caja('la web.') + '</h1><p>Aquí sigues con tu reto de 30 días.</p><div class="acciones">' + a('volver a hoy', '#/hoy', 'primary') + a('ir a la web', '/') + '</div></div>'; };

  /* ── la barra: crece con el reto ── */
  var TAB = { hoy: ['hoy', 'hoy', '#/hoy'], semana: ['semana', 'semana', '#/semana'], retos: ['retos', 'retos', '#/retos'], progreso: ['progreso', 'reto30', '#/progreso30'], mas: ['más', 'mas', '#/mas'] };
  C.barra = function () {
    var f = C.fase(), l = f === 'todo' ? ['hoy', 'semana', 'retos', 'mas'] : f === 'reto' ? (C.abre('semana') ? ['hoy', 'semana', 'progreso', 'mas'] : ['hoy', 'progreso']) : [], nav = document.querySelector('.primary-nav'), k = l.join();
    document.body.classList.toggle('sin-nav', !l.length); if (!nav || nav.dataset.k === k) return; nav.dataset.k = k;
    var sos = '<button class="sos-fab" type="button" data-action="sos" aria-label="SOS: tengo ganas de coger el móvil"><span>sos</span></button>', it = l.map(function (id) { var t = TAB[id]; return '<a href="' + t[2] + '" data-tab="' + id + '">' + MF.icon(t[1]) + '<span>' + t[0] + '</span></a>'; });
    it.splice(l.length / 2, 0, sos); nav.innerHTML = l.length ? it.join('') : ''; nav.style.gridTemplateColumns = l.length === 2 ? '1fr 78px 1fr' : '';
  };

  /* ════════ la puerta: sin código ════════ */
  var ua = navigator.userAgent, iOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), android = /Android/.test(ua), verOtro = '', instalador = null;
  var deOtraApp = /Instagram|FBAN|FBAV|musical_ly|BytedanceWebview|GSA\/|Line\//.test(ua) || (iOS && !/Safari\//.test(ua));
  function instalada() { return navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches; }
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); instalador = e; if (MF.router.parse() === '#/instalar') MF.router.refresca(); });
  function guardado() { try { return localStorage.getItem(CLAVE) || ''; } catch (e) { return ''; } }
  C.recuerda = function (cod) { try { if (cod) localStorage.setItem(CLAVE, cod); else localStorage.removeItem(CLAVE); } catch (e) {} };
  function form() {
    return '<form class="access-form codigo" data-action="access"><label for="access-code">tu código<input id="access-code" name="code" type="text" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" maxlength="40" placeholder="MF-XXXX-XXXX-XXXX" value="' + esc(MF.acceso.enlace || guardado()) + '"></label><button class="btn primary" type="submit">entrar</button><p class="form-error" id="access-error" aria-live="polite"></p></form>';
  }
  function habia() { var s = MF.state; return s.reto30.started || Object.keys(D.st().dias).length > 0 || D.objetivos().length > 0; }
  function deAntes() {
    var h = ''; if (habia()) h += '<p class="nota">Lo que ya habías apuntado sigue guardado en este móvil. Vuelve en cuanto escribas tu código. <a href="#/mas/ajustes">Hacer una copia</a></p>';
    return h + (MF.state.reto3.started ? '<a class="suelto" href="#/reto3">seguir con mi reto de 3 días</a>' : '');
  }
  C.puerta = function () {
    var antes = MF.todayISO() < cfg.FECHA_LANZAMIENTO;
    if (instalada()) return '<section class="portada"><h1>ya la tienes en tu ' + caja('móvil.') + '</h1><p>Escribe el código que te llegó por email. Solo hace falta una vez.</p>' + form() + deAntes() + '<div class="sueltos"><a class="suelto" href="' + esc(cfg.URL_LANDING) + '">no tengo código</a></div></section>';
    return '<section class="portada"><h1>tú, otra vez <br>al ' + caja('mando.') + '</h1><p>Un reto de 30 días para que el móvil deje de llevarse tu tiempo. Un paso pequeño cada día.</p><div class="acciones">' + a('tengo un código', '#/instalar', 'primary') + a(antes ? 'reservar el reto de 30 días' : 'conseguir el reto de 30 días', esc(cfg.URL_LANDING)) + '</div>' + deAntes() + '<p class="nota">' + (antes ? 'El reto empieza el 7 de enero. ' : '') + '¿Prefieres probar antes? <a href="/">Empieza por el reto gratis de 3 días</a>.</p></section>';
  };
  C.codigo = function () { return '<div class="pagina"><h1>escribe tu ' + caja('código.') + '</h1><p>Te llegó por email con tu compra. Da igual en mayúsculas o en minúsculas.</p>' + form() + '<a class="suelto" href="#/instalar">cómo ponerla en mi móvil</a></div>'; };

  /* ════════ instalar: primero el icono, después el código ════════ */
  C.instalar = function () {
    var dentro = C.fase() !== 'fuera', sis = verOtro || (android ? 'android' : 'iphone'), cod = MF.acceso.enlace || guardado(), pc = !iOS && !android, h = '';
    if (!dentro && instalada()) return C.puerta();
    h += '<div class="pagina"><h1>primero, ponla en tu ' + caja('móvil.') + '</h1><p>' + (sis === 'iphone' ? 'Tarda un minuto. Hazlo antes de escribir el código: en el iPhone, lo que apuntes en Safari no pasa al icono.' : 'Tarda un minuto. Así la abres como cualquier otra app.') + '</p>';
    if (pc && !verOtro) h += '<p class="consejo">Abre esta dirección en tu móvil: ' + esc(location.host) + '/app</p>';
    if (deOtraApp) h += '<div class="aviso-in"><p><b>Estás dentro de otra app.</b> Desde aquí no se puede instalar. Copia la dirección y ábrela en ' + (sis === 'iphone' ? 'Safari' : 'Chrome') + '.</p>' + btn('copiar la dirección', 'copia', '', 'data-v="' + esc(location.origin + '/app' + (cod ? '?acceso=' + encodeURIComponent(cod) : '')) + '"') + '</div>';
    var pasos = sis === 'iphone' ? ['Abre esta página en Safari.', 'Pulsa el botón de compartir, el cuadrado con la flecha hacia arriba. Si no lo ves, está dentro de los tres puntos.', 'Baja y elige «Añadir a pantalla de inicio». Si no sale, pulsa «Ver más».', 'Si aparece «Abrir como app web», déjalo activado. Pulsa «Añadir».'] : ['Abre esta página en Chrome.', 'Pulsa los tres puntos de arriba.', 'Elige «Instalar app» o «Añadir a pantalla de inicio».'];
    if (sis === 'android' && instalador) h += '<div class="acciones">' + btn('instalar ahora', 'instala', 'primary') + '</div>';
    h += '<ol class="pasos grandes">' + pasos.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '<li>Cierra esto y abre Modo Foco desde el icono nuevo.' + (dentro ? '' : ' Ahí escribes tu código.') + '</li></ol>';
    if (!dentro && cod) h += '<div class="tu-codigo"><small>tu código</small><b>' + esc(cod) + '</b>' + btn('copiarlo', 'copia', 'small', 'data-v="' + esc(cod) + '" data-que="código copiado"') + '</div>';
    h += '<div class="sueltos">' + '<button type="button" class="suelto" data-d="otro-movil" data-v="' + (sis === 'iphone' ? 'android' : 'iphone') + '">' + (sis === 'iphone' ? 'tengo un Android' : 'tengo un iPhone') + '</button>' + (dentro ? '' : '<a class="suelto" href="#/codigo">seguir aquí sin instalarla</a>') + '</div>';
    return h + '</div>';
  };

  /* ════════ hoy, durante el reto ════════ */
  function visto() { var s = D.st(); return s.visto || (s.visto = {}); }
  /* una novedad cada vez: la más antigua sin ver */
  function novedad() {
    var n = C.dia(), f = C.fase(), v = visto(); if (r30().todo && !MF.vista) return '';
    var x = C.PARTES.filter(function (y) { return !v[y.id] && (f === 'todo' ? y.id === 'todo' : y.dia <= n); })[0]; if (!x || (f === 'todo' && !r30().started)) return '';
    return '<section class="novedad" aria-labelledby="nov-t"><small>' + (x.id === 'base' ? 'para empezar' : x.dia === n ? 'hoy se abre' : 'ya está abierto') + '</small><h2 id="nov-t">' + esc(x.t) + '</h2><p>' + esc(x.p) + '</p><div class="acciones">' + (x.ir ? '<a class="btn primary" href="' + x.ir + '" data-visto="' + x.id + '">' + esc(x.enlace) + '</a>' : '') + btn(x.ir ? 'luego' : 'entendido', 'visto', x.ir ? '' : 'primary', 'data-v="' + x.id + '"') + '</div></section>';
  }
  C.novedad = novedad;
  function pasosHoy(x) {
    return sec('qué hacer hoy', '<ol class="pasos grandes">' + (x.pasos || []).map(function (t) { return '<li>' + esc(MF.limpia(t)) + '</li>'; }).join('') + '</ol>' + (MF.limpia(x.por_que) ? '<p class="sub">' + esc(MF.limpia(x.por_que)) + '</p>' : '') + (MF.limpia(x.alternativa) ? '<p class="sub"><b>Si hoy no encaja:</b> ' + esc(MF.limpia(x.alternativa)) + '</p>' : ''));
  }
  C.hoy = function () {
    var s = D.hoy(), n = C.dia(), real = MF.dia30(), x = dato(n), d = D.dia(s) || {}, m = D.momento(), hecho = (r30().registros[n] || {}).tarea === 'si', h1 = titular(x.titulo), p = '', acc = '', cuerpo = '', T = P.tramos;
    if (n >= 29 || real >= 29) {
      var fin = real >= 30; h1 = fin ? 'cierra el ' + caja('círculo.') : 'vuelve a ' + caja('mirarte.'); p = fin ? 'Tu mes en números, tu carta del primer día y tus tres normas para seguir. Al terminar se abre la app entera.' : 'Repite el test del primer día. Contesta la verdad, aunque el resultado no sea el que esperabas.';
      acc = a(fin ? 'ver mi mes' : 'repetir el test', '#/reto30', 'primary') + (m === 'noche' && !d.cerrado ? a('cerrar el día', '#/noche') : '');
    } else if (d.cerrado) {
      h1 = 'día ' + n + ', ' + caja(hecho ? 'encendido.' : 'cerrado.'); p = 'Mañana: ' + esc(String(MF.limpia(dato(n + 1).titulo) || '')) + '. Ya puedes soltar el móvil.';
    } else if (m === 'noche') {
      h1 = '¿cómo ha ido tu ' + caja('día?'); p = 'Un minuto y lo cierras.'; acc = a('cerrar el día', '#/noche', 'primary');
    } else if (hecho) { p = 'Hecho. Esta noche cierras el día en un minuto.'; }
    else { p = 'Los pasos están aquí abajo. Cuando lo hayas hecho, mantén pulsado y enciende tu día.'; acc = D.reto30(s) ? P.manten('reto', 'mantén pulsado: lo he hecho') : ''; }
    if (n < 29) cuerpo += pasosHoy(x);
    cuerpo += novedad() + P.lineas(s, d);
    if (C.abre('hueco')) { var h = P.hueco(s); cuerpo += sec('tu hueco de hoy', '<p class="consejo">' + h.h1.replace(/<[^>]+>/g, '') + '</p><p>' + h.p + '</p>' + (h.acc ? '<div class="acciones">' + h.acc + '</div>' : '')); }
    if (C.abre('descanso') && d.sueno == null && m !== 'noche' && !d.cerrado) cuerpo += T.sueno(d);
    if (C.abre('horas')) cuerpo += T.pantalla(s);
    if (C.abre('patrones')) cuerpo += T.consejo(s);
    if (C.abre('habitos')) cuerpo += T.habitos(s);
    if (C.abre('hueco')) cuerpo += T.objetivos(s);
    return '<div class="hoy"><header class="portada"><p class="fecha">día ' + Math.min(n, 30) + ' de 30</p><h1>' + h1 + '</h1><p>' + p + '</p><div class="acciones">' + acc + '</div></header><div class="hoja">' + cuerpo + '</div></div>';
  };

  /* ════════ progreso: los 30 días y lo que se va abriendo ════════ */
  var FASES = [['mira', 1, 7], ['ponle obstáculos', 8, 14], ['cámbialo', 15, 21], ['quédatelo', 22, 28], ['cierra', 29, 30]];
  C.progreso = function () {
    var n = Math.min(C.dia(), 30), reg = r30().registros || {}, hechos = 0, medios = 0;
    var g = FASES.map(function (f) {
      var c = ''; for (var i = f[1]; i <= f[2]; i++) { var t = (reg[i] || {}).tarea, e = t === 'si' ? 'on' : t === 'a_medias' ? 'medio' : '', fut = i > n; if (e === 'on') hechos++; if (e === 'medio') medios++; c += fut ? '<span class="luego" aria-label="día ' + i + ', aún no ha llegado">' + i + '</span>' : '<a href="#/reto30/dia/' + i + '" class="' + e + (i === n ? ' hoy' : '') + '" aria-label="día ' + i + ', ' + (t === 'si' ? 'hecho' : t === 'a_medias' ? 'a medias' : t === 'no' ? 'no salió' : 'sin apuntar') + '">' + i + '</a>'; }
      return '<div class="fase30"><small>' + f[0] + '</small><div>' + c + '</div></div>';
    }).join('');
    var racha = Number(r30().bestStreak) || 0, l = C.PARTES.filter(function (x) { return x.id !== 'base'; });
    return '<div class="pagina"><h1>día ' + n + ' de ' + caja('30.') + '</h1><p>' + (hechos ? hechos + (hechos === 1 ? ' día encendido' : ' días encendidos') + (medios ? ' y ' + medios + ' a medias' : '') + '. Los que no salieron no restan.' : 'Cada día que hagas el reto, se enciende uno. Ninguno se apaga después.') + '</p><div class="treinta">' + g + '</div>' + (racha > 1 ? '<p class="nota">Tu mejor racha: ' + racha + ' días seguidos.</p>' : '') +
      sec('lo que se va abriendo', '<p class="sub">Cada parte llega cuando el reto la necesita.</p><ol class="abre">' + l.map(function (x) { var ya = C.abre(x.id), ir = x.casa || x.ir; return '<li class="' + (ya ? 'ya' : '') + '"><small>' + (x.dia > 30 ? 'al acabar' : 'día ' + x.dia) + '</small>' + (ya && ir ? '<a href="' + ir + '">' + esc(x.t) + '</a>' : '<span>' + esc(x.t) + '</span>') + '</li>'; }).join('') + '</ol>') +
      '<section class="tramo filas">' + P.fila('#/mas/herramientas/plan', 'plan para días malos', 'cuando todo se tuerce') + P.fila('#/mas/ajustes', 'ajustes y ayuda', 'tus datos, privacidad e instalar') + '</section></div>';
  };

  /* ── al cerrar la noche, durante el reto ── */
  C.cierre = function (s) {
    var n = D.reto30(s), t = (r30().registros[n] || {}).tarea, d = D.dia(s) || {}, dec = D.decidido(s), mom = (d.momentos || [])[0], alt = mom ? D.alternativa(mom, s) : '', man = dato(n + 1), abre = C.PARTES.filter(function (x) { return x.dia === n + 1; });
    return '<h1>día ' + n + ', ' + caja(t === 'si' ? 'encendido.' : 'cerrado.') + '</h1><p>' + (t === 'si' ? 'Uno más. No se apaga nunca.' : t === 'a_medias' ? 'A medias también cuenta.' : 'Hoy no ha salido, y no pasa nada. Mañana sigues, no se empieza de cero.') + (dec ? ' Y ' + D.hm(dec) + ' para ti.' : '') + '</p>' +
      (alt ? '<p>Mañana, ' + esc(D.nombreMomento(mom)) + ': ' + esc(alt.charAt(0).toLowerCase() + alt.slice(1)) + '</p>' : '') + (s === D.hoy() && MF.limpia(man.titulo) ? '<p class="consejo">Mañana: ' + esc(MF.limpia(man.titulo)) + '.</p>' : '') + (s === D.hoy() && abre.length ? '<p>Y se abre ' + (n >= 30 ? 'la app entera' : abre.length > 1 ? 'algo nuevo en la app' : '«' + esc(abre[0].t) + '»') + '.</p>' : '') + (d.reto30Mal ? '<a class="suelto" href="#/mas/herramientas/plan">abrir el plan para días malos</a>' : '');
  };

  /* lo que ya contó en la guía sirve para el día a día, sin pisar nada */
  C.siembra = function () {
    var g = r30().guide || {}, d0 = g.dia0 || {}, st = D.st(); if (st.sembrado || !r30().started) return;
    if (st.base == null) st.base = Number(d0.real) > 0 ? Math.round(+d0.real) : Number(g.hours) > 0 ? Math.round(g.hours * 60) : null;
    if (!st.apps.length) (d0.apps || []).forEach(function (x) { var id = D.idApp(x); if (id && st.apps.indexOf(id) < 0 && st.apps.length < 5) st.apps.push(id); });
    st.sembrado = true; MF.save();
  };

  /* ════════ ver la app como un cliente, en el día que se quiera (nada se guarda) ════════ */
  C.vista = function (n) {
    n = Math.round(+n) || 1; n = n > 45 ? 61 : n > 31 ? 45 : Math.max(1, n); if (!r30().todo || !MF.acceso.abierto()) return false;
    MF.demo = true; MF.vista = n; if (MF.horaPrueba == null) MF.horaPrueba = 10; MF.state = MF.vacio();
    var r = r30(), hoy = D.hoy(), st = D.st(), ini = D.suma(hoy, 1 - n), i;
    Object.assign(MF.state, { welcomeSeen: true, porque: 'para estar de verdad con mi familia' });
    Object.assign(r, { unlocked: true, started: true, startDate: ini, baselineHours: 5.2, goalMinutes: 45, day: n > 30 ? 31 : n === 30 ? 30 : 0 });
    Object.assign(r.guide, { complete: true, hours: 5, dia0: { real: 312, desbloqueos: 96, apps: ['TikTok', 'Instagram', ''], objetivo: 45 }, compromiso: { anchor: 'calma', objective: 'aprender inglés', answers: [] }, testResults: { inicio: { puntuacion: 19, respuestas: [] }, dia29: n > 29 ? { puntuacion: 9, respuestas: [] } : null } });
    Object.assign(st, { migrado: true, listo: true }); C.siembra();
    if (n > 17) st.objetivos = [{ id: 'o1', nombre: 'aprender inglés', bloque: 'inglés', min: 30, momento: 'tarde' }, { id: 'o2', nombre: 'leer más', bloque: 'lectura', min: 20, momento: 'noche' }];
    if (n > 22) st.habitos = [{ id: 'h1', nombre: 'agua antes que móvil' }, { id: 'h2', nombre: 'abrir la ventana' }, { id: 'h3', nombre: 'la ropa, lista la noche antes' }];
    if (n > 31) { r.sistema.normas = ['el móvil duerme fuera de la habitación', 'en la mesa no hay móviles', 'las redes, una sola vez al día']; st.estreno = D.suma(ini, 30); r.cierre.medicionFinal = 3; visto()['p-reto7'] = 1; }
    for (i = 1; i < n; i++) {
      var s = D.suma(ini, i - 1), tot = Math.round(310 - Math.min(i, 32) * 4 + (i % 7 === 3 ? 50 : 0) - (i % 3) * 14), t = i % 8 === 6 ? 'a_medias' : i % 11 === 10 ? 'no' : 'si', d = st.dias[s] = { cerrado: true, momentos: [i % 3 ? 'cama' : 'sofa'], uso: { total: tot, origen: 'manual', apps: { tiktok: Math.round(tot * .38), instagram: Math.round(tot * .22) } } };
      if (i > 30) { d.normas = {}; r.sistema.normas.forEach(function (x, k) { d.normas[x] = (i * (k + 2)) % 5 < 3 - k ? 'si' : i % 3 ? 'a_medias' : 'no'; }); }
      else r.registros[i] = { tarea: t, screenHours: String(Math.round(tot / 6) / 10), unlocks: '', concentracion: String(2 + (i > 9) + (i > 20)), respuesta: '', momentos: d.momentos };
      if (i >= 12) { d.sueno = 2 + (i % 3); d.animo = 3 + (i % 2); d.energia = 2 + (i % 3); }
      if (i > 17) d.huecos = [{ obj: i % 2 ? 'o1' : 'o2', nombre: i % 2 ? 'aprender inglés' : 'leer más', bloque: i % 2 ? 'inglés' : 'lectura', min: i % 2 ? 30 : 20, hora: '19:00', estado: i % 5 ? 'hecho' : 'no' }];
    }
    MF.racha30(); C.PARTES.forEach(function (x) { if (x.dia < n) visto()[x.id] = 1; });
    var b = document.querySelector('.ejemplo'); if (!b) { b = document.createElement('div'); document.body.appendChild(b); document.body.classList.add('con-ejemplo'); } b.className = 'ejemplo vista';
    b.innerHTML = '<button type="button" data-d="vista-dia" data-v="' + vecino(n, -1) + '" aria-label="día anterior"' + (n < 2 ? ' disabled' : '') + '>' + MF.icon('atras') + '</button><b>' + (n === 31 ? 'al acabar' : 'día ' + n) + '</b><button type="button" data-d="vista-dia" data-v="' + vecino(n, 1) + '" aria-label="día siguiente"' + (n > 60 ? ' disabled' : '') + '>' + MF.icon('ir') + '</button>' + [[10, 'mañana'], [22, 'noche']].map(function (y) { return '<button type="button" data-d="vista-hora" data-v="' + y[0] + '" aria-pressed="' + (MF.horaPrueba === y[0]) + '">' + y[1] + '</button>'; }).join('') + '<a href="/app">salir</a>';
    return true;
  };
  /* después del reto se salta a un día normal (45) y al de la primera revisión (61) */
  function vecino(n, d) { return d > 0 ? (n < 31 ? n + 1 : n < 45 ? 45 : 61) : n > 45 ? 45 : n > 31 ? 31 : n - 1; }
  function otraVista(n) { var todo = r30(); todo.todo = true; C.vista(n); MF.router.go('#/hoy'); }

  Object.assign(P.acciones, {
    visto: function (e) { visto()[e.dataset.v] = D.hoy(); MF.save(); MF.router.refresca(); },
    'otro-movil': function (e) { verOtro = e.dataset.v; MF.router.refresca(); },
    instala: function () { if (!instalador) return; var x = instalador; instalador = null; x.prompt(); x.userChoice.then(function () { MF.router.refresca(); }, function () {}); },
    'vista-dia': function (e) { otraVista(+e.dataset.v); }, 'vista-hora': function (e) { MF.horaPrueba = +e.dataset.v; otraVista(MF.vista); }
  });
  document.addEventListener('click', function (e) { var x = e.target.closest('[data-visto]'); if (x) { visto()[x.dataset.visto] = D.hoy(); MF.save(); } });
})();
