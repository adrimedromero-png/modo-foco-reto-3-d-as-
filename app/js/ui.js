(function () {
  'use strict';
  var MF = window.MF = window.MF || {};
  var paths = [
    { id: 'descubre', label: 'Descubre', icon: 'descubre', href: '#/descubre' },
    { id: 'reto3', label: 'Reto 3 días', icon: 'reto3', href: '#/reto3' },
    { id: 'reto30', label: 'Reto 30 días', icon: 'reto30', href: '#/reto30' },
    { id: 'hoy', label: 'Hoy', icon: 'hoy', href: '#/hoy' },
    { id: 'mas', label: 'Más', icon: 'mas', href: '#/mas/progreso' }
  ];
  var icons = {
    hoy: '<path d="m3 10 9-7 9 7"/><path d="M5 9v12h14V9M9 21v-7h6v7"/>',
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
      var selected = path.indexOf('#/descubre') === 0 ? 'descubre' : (path.indexOf('#/mas') === 0 || path.indexOf('#/progreso') === 0 ? 'mas' : path.replace('#/', '').split('/')[0]);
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
