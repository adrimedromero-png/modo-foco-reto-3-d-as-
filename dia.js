/* MODO FOCO · los días del reto: tu número, las tareas que se marcan y la cabecera. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var leer = function (k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } };
  var guardar = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  var dia = document.body.dataset.dia || "1";

  /* cabecera opaca al bajar */
  var cab = document.querySelector(".cabecera");
  var sol = function () { cab.classList.toggle("solida", scrollY > 40); };
  addEventListener("scroll", sol, { passive: true }); sol();

  /* tu número: el último informe del analizador, guardado en este navegador */
  var inf = leer("mf_informe") || leer("mf_primera");
  if (inf && inf.min > 0 && $("conNumero")) {
    $("sinNumero").hidden = true; $("conNumero").hidden = false;
    var dias = inf.min / 60 * 365 / 24, n = Math.min(365, Math.round(dias));
    var h = Math.floor(inf.min / 60), m = inf.min % 60;
    $("cifraNota").textContent = "Con tus " + h + " h " + (m ? m + " min " : "") + "al día. Tu captura de hoy es tu punto de partida: el día 3 la comparamos.";
    var ano = CINE.ano($("ano")), hecho = false, cifra = $("cifra");
    $("fecha").textContent = n >= 365 ? "El año entero, día y noche." : "Como no soltarlo del 1 de enero al " + CINE.fecha(Math.max(1, n)) + ", día y noche.";
    var lanzar = function () {
      if (hecho) return; hecho = true;
      ano.apaga(n, 2600, function (e) { cifra.textContent = Math.round(dias * e); });
    };
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es, o) { if (es[0].isIntersecting) { lanzar(); o.disconnect(); } }, { threshold: .35 }).observe($("conNumero"));
    } else lanzar();
  }

  /* pestañas iPhone / Android */
  document.querySelectorAll("[data-so]").forEach(function (b) {
    b.addEventListener("click", function () {
      document.querySelectorAll("[data-so]").forEach(function (x) { x.setAttribute("aria-selected", x === b ? "true" : "false"); });
      document.querySelectorAll("[data-so-panel]").forEach(function (p) { p.hidden = p.dataset.soPanel !== b.dataset.so; });
    });
  });
  if (/android/i.test(navigator.userAgent)) { var a = document.querySelector('[data-so="android"]'); if (a) a.click(); }

  /* tareas marcadas, guardadas por día */
  var clave = "mf_dia" + dia, estado = leer(clave) || {};
  var cajas = document.querySelectorAll("[data-t]");
  function pintar() {
    var total = cajas.length, hechas = 0;
    cajas.forEach(function (c) { if (c.checked) hechas++; var m = document.querySelector('[data-m="' + c.dataset.t + '"]'); if (m) m.classList.toggle("hecho", c.checked); });
    if (hechas === total && $("cierreTitulo")) {
      $("cierreTitulo").innerHTML = 'día ' + dia + ', <span class="caja clara">hecho.</span>';
      $("cierreTxt").textContent = "Lo has hecho todo. Fíjate en cómo te sientes al acostarte: es lo que vas a contar mañana.";
    }
  }
  cajas.forEach(function (c) {
    c.checked = !!estado[c.dataset.t];
    c.addEventListener("change", function () { estado[c.dataset.t] = c.checked; guardar(clave, estado); pintar(); });
  });
  pintar();
})();
