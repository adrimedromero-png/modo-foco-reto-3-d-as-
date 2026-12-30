(function () {
  'use strict';
  var MF = window.MF = window.MF || {};
  var paths = [
    { id: 'hoy', label: 'hoy', icon: 'hoy', href: '#/hoy' },
    { id: 'semana', label: 'semana', icon: 'semana', href: '#/semana' },
    { id: 'retos', label: 'retos', icon: 'retos', href: '#/retos' },
    { id: 'mas', label: 'más', icon: 'mas', href: '#/mas' }
  ];
  var icons = {
    hoy: '<path d="M2 18h20M6 18a6 6 0 0 1 12 0M12 5v3M4.5 9.5l2 1.6M19.5 9.5l-2 1.6"/>',
    semana: '<path d="M4 20v-6M9.3 20V8M14.6 20v-9M20 20V4"/>',
    retos: '<path d="M6 21V4M6 4.5c4-2.4 8 2.4 12 0v8.6c-4 2.4-8-2.4-12 0"/>',
    ir: '<path d="m9 5 7 7-7 7"/>', atras: '<path d="m15 5-7 7 7 7"/>', cerrar: '<path d="M6 6l12 12M18 6 6 18"/>', visto: '<path d="m5 12.5 4.5 4.5L19 7.5"/>', menos: '<path d="M5 12h14"/>', mas1: '<path d="M5 12h14M12 5v14"/>',
    lapiz: '<path d="m4 20 1-4L16 5l3 3L8 19l-4 1ZM13.5 7.5l3 3"/>', cal: '<rect x="4" y="5.5" width="16" height="15" rx="3"/><path d="M8 3v4M16 3v4M4 10.5h16"/>', foto: '<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M8 12h8"/>',
    reto3: '<circle cx="6" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="18" cy="12" r="2"/>',
    reto30: '<rect x="4" y="6" width="16" height="15" rx="2"/><path d="M8 3v6m8-6v6M4 11h16"/>',
    progreso: '<path d="M4 19V9m5 10V5m6 14v-7m5 7V3"/>',
    mas: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    descubre: '<circle cx="11" cy="11" r="7"/><path d="m16 16 5 5M11 8v3l2 2"/>',
    herramientas: '<path d="M14 6 6 14m2-10 2 2-6 6 4 4 6-6 2 2 5-5-3-3-5 4Z"/>',
    ajustes: '<circle cx="12" cy="12" r="3"/><path d="m19 13 2 1-2 4-2-1a8 8 0 0 1-2 1l-.5 2h-5L9 18a8 8 0 0 1-2-1l-2 1-2-4 2-1a8 8 0 0 1 0-2l-2-1 2-4 2 1a8 8 0 0 1 2-1l.5-2h5L15 6a8 8 0 0 1 2 1l2-1 2 4-2 1a8 8 0 0 1 0 2Z"/>',
  };
  MF.icon = function (name) { return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">' + (icons[name] || icons.mas) + '</svg>'; };
  MF.ui = {
    paths: paths,
    updateNav: function (path) {
      var r = path.replace('#/', '').split('/')[0], raiz = ['hoy', 'semana', 'retos', 'mas'], fase = MF.C && MF.data ? MF.C.fase() : 'todo', reto = fase === 'reto', dentroDe = r === 'reto3' || r === 'descubre' || path === '#/mas/ajustes', puerta = fase === 'fuera' && !dentroDe && r !== 'instalar' && r !== 'codigo', plano = puerta || r === 'inicio' || (r === 'estreno' && fase === 'todo') || (r === 'noche' && fase !== 'guia');
      if (MF.C && MF.data) MF.C.barra();
      var selected = raiz.indexOf(r) >= 0 ? r : /^(reto|evaluacion|revision)/.test(r) ? 'retos' : r === 'uso' || r === 'coach' ? 'hoy' : r === 'progreso' ? 'semana' : 'mas';
      if (reto && (r === 'progreso30' || r === 'reto30' || path === '#/mas/ajustes' && !MF.C.abre('semana'))) selected = 'progreso'; else if (r === 'progreso30') selected = 'retos';
      document.body.classList.toggle('sin-barra', plano);
      // botón atrás en las pantallas de dentro
      var at = document.querySelector('.atras-cab'), dentro = !plano && path !== '#/hoy' && path !== '#/retos' && path !== '#/mas' && r !== 'semana' && !(reto && r === 'progreso30') && !(fase === 'guia' && !dentroDe && r !== 'instalar'), p = path.split('/');
      if (at) { at.hidden = !dentro; at.setAttribute('href', fase === 'fuera' || fase === 'guia' || r === 'uso' || r === 'coach' ? '#/hoy' : reto && (r === 'reto30' || !MF.C.abre('semana')) ? '#/progreso30' : r === 'instalar' ? '#/mas/ajustes' : r === 'mas' && p.length > 3 ? '#/mas/herramientas' : r === 'mas' || r === 'descubre' || r === 'todo' ? '#/mas' : /^reto(3|30)$/.test(r) && p.length > 2 ? '#/' + r : '#/retos'); }
      if (MF.P) MF.P.escena(puerta ? '#/bienvenida' : path);
      document.querySelectorAll('.primary-nav a').forEach(function (a) {
        if (a.dataset.tab === selected) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
      });
    },
    bind: function () {},
    toast: function (message) {
      try { var toast = document.querySelector('.toast'); if (!toast) return; toast.textContent = message; toast.classList.add('show'); window.setTimeout(function () { toast.classList.remove('show'); }, 2400); } catch (e) {}
    }
  };
})();
