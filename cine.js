/* MODO FOCO · piezas comunes de la web y del analizador:
   la escena (vídeos de fondo), el año de 365 días y la entrada de borroso a nítido. */
(function () {
  "use strict";
  var raiz = document.documentElement;
  raiz.classList.add("js");
  var base = document.currentScript.src.replace(/cine\.js.*$/, "");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var con = navigator.connection || {};
  var ligero = reduce || con.saveData || /(^|-)2g$/.test(con.effectiveType || "");   // solo foto, sin vídeo
  var CINE = window.CINE = { reduce: reduce };

  /* ── escena ── */
  var escena = document.querySelector(".escena"), planos = {}, actual = null;
  var velo = document.createElement("div"); velo.className = "velo";
  var vertical = window.matchMedia("(max-aspect-ratio: 4/5)");
  var pantalla = function () { return vertical.matches ? "v" : "h"; };
  function crear(nombre) {
    var o = pantalla(), id = nombre + "-" + o;
    if (planos[id]) return planos[id];
    var p = document.createElement("div"); p.className = "plano";
    p.style.backgroundImage = 'url("' + base + "video/" + id + '.jpg")';
    escena.insertBefore(p, velo);
    if (!ligero) {
      var v = document.createElement("video");
      v.muted = true; v.loop = true; v.playsInline = true; v.preload = "none";
      v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.tabIndex = -1;
      v.src = base + "video/" + id + ".mp4";
      v.addEventListener("playing", function () { v.classList.add("listo"); });
      p.appendChild(v); p.video = v;
    }
    return (planos[id] = p);
  }
  // si el navegador no deja reproducir (ahorro de batería), se queda la foto
  function play(p) { if (p && p.video) { var r = p.video.play(); if (r && r.catch) r.catch(function () {}); } }
  CINE.plano = function (nombre, oscuro) {
    if (!escena) return;
    escena.style.setProperty("--velo", oscuro == null ? ".4" : oscuro);
    var p = nombre && nombre !== "negro" ? crear(nombre) : null;
    if (p === actual) return;
    var antes = actual; actual = p; CINE.actual = p; CINE.nombre = nombre;
    if (p) { void p.offsetWidth; p.classList.add("on"); play(p); }
    if (antes) {
      antes.classList.remove("on");
      setTimeout(function () { if (antes !== actual && antes.video) antes.video.pause(); }, 1200);
    }
  };
  if (escena) {
    escena.appendChild(velo);
    vertical.addEventListener("change", function () { if (CINE.nombre) CINE.plano(CINE.nombre, escena.style.getPropertyValue("--velo")); });
    document.addEventListener("visibilitychange", function () {
      if (!actual || !actual.video) return;
      if (document.hidden) actual.video.pause(); else play(actual);
    });
    document.addEventListener("touchstart", function () { play(actual); }, { once: true, passive: true });
    // el plano de cada sección entra cuando la sección cruza el centro de la pantalla
    var secs = document.querySelectorAll("[data-plano]");
    if (secs.length) CINE.plano(secs[0].dataset.plano, secs[0].dataset.velo);
    if (secs.length > 1 && "IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (!e.isIntersecting) return;
          CINE.plano(e.target.dataset.plano, e.target.dataset.velo);
          document.dispatchEvent(new CustomEvent("plano", { detail: e.target }));
        });
      }, { rootMargin: "-50% 0px -50% 0px" });
      secs.forEach(function (s) { io.observe(s); });
    }
  }

  /* ── el año: 365 días que se apagan ── */
  var MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  var LARGO = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  // día número n del año → "2 de marzo"
  CINE.fecha = function (n) {
    n = Math.max(1, Math.min(365, Math.round(n)));
    for (var m = 0; m < 12; m++) { if (n <= LARGO[m]) return n + " de " + MESES[m]; n -= LARGO[m]; }
  };
  CINE.ano = function (el) {
    var dias = [];
    el.classList.add("ano"); el.setAttribute("role", "img"); el.textContent = "";
    LARGO.forEach(function (n, m) {
      var f = document.createElement("div"); f.className = "mes";
      var t = document.createElement("span"); t.textContent = MESES[m].slice(0, 3); f.appendChild(t);
      for (var i = 0; i < n; i++) { var d = document.createElement("i"); f.appendChild(d); dias.push(d); }
      el.appendChild(f);
    });
    var visto = 0, fin = 0, devueltos = 0, raf = 0;
    var pinta = function () {
      dias.forEach(function (d, i) {
        var off = i < visto, v = off && i >= visto - devueltos;
        d.className = v ? "vuelve" : off ? "off" : "";
      });
    };
    return {
      // apaga hasta el día n; cada(valor) sirve para contar a la vez
      apaga: function (n, dur, cada) {
        fin = Math.max(0, Math.min(365, Math.round(n))); devueltos = 0;
        el.setAttribute("aria-label", "Calendario de un año con " + fin + " de 365 días apagados");
        cancelAnimationFrame(raf);
        var de = visto, t0 = performance.now();
        if (reduce || !dur) { visto = fin; pinta(); if (cada) cada(1); return; }
        (function paso(t) {
          var p = Math.max(0, Math.min(1, (t - t0) / dur)), e = 1 - Math.pow(1 - p, 2.4);
          visto = Math.round(de + (fin - de) * e); pinta(); if (cada) cada(e);
          if (p < 1) raf = requestAnimationFrame(paso);
        })(t0);
      },
      devuelve: function (n) { cancelAnimationFrame(raf); visto = fin; devueltos = Math.min(fin, Math.round(n)); pinta(); }
    };
  };

  /* ── borroso → nítido ── */
  var els = document.querySelectorAll(".enfoca");
  if ("IntersectionObserver" in window) {
    var ver = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("visto"); ver.unobserve(e.target); } });
    }, { threshold: 0.12 });
    els.forEach(function (el) { ver.observe(el); });
  } else els.forEach(function (el) { el.classList.add("visto"); });
})();
