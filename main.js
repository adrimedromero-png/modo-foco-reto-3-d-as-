(function () {
  var cab = document.querySelector(".cabecera");
  if (cab) {
    var onScroll = function () { cab.classList.toggle("solida", window.scrollY > 20); };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  var q = new URLSearchParams(location.search);
  var form = document.querySelector("form#formReto");
  if (form) {
    if (q.get("o") && form.elements.origen) form.elements.origen.value = q.get("o").slice(0, 40);
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var honeypot = form.elements["bot-field"];
      if (honeypot && honeypot.value) { location.href = "/gracias"; return; }
      var datos = {};
      Array.prototype.forEach.call(form.elements, function (el) {
        if (!el.name || el.name === "bot-field") return;
        datos[el.name] = el.type === "checkbox" ? el.checked : el.value;
      });
      var btn = form.querySelector("button[type=submit]");
      var aviso = form.querySelector(".aviso-envio");
      var texto = btn ? btn.textContent : "";
      if (aviso) { aviso.textContent = ""; aviso.hidden = true; }
      if (btn) { btn.disabled = true; btn.textContent = "un momento…"; }
      fetch("/api/suscribir", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(datos) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return r.ok && j.ok === true; }); })
        .then(function (ok) { if (ok) { location.href = "/gracias"; return; } throw new Error("no"); })
        .catch(function () {
          if (btn) { btn.disabled = false; btn.textContent = texto; }
          if (aviso) { aviso.textContent = "No hemos podido apuntarte. Revisa el email y vuelve a probar en un momento."; aviso.hidden = false; }
        });
    });
  }

  var els = document.querySelectorAll(".enfoca");
  if (!els.length) return;
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) { if (entry.isIntersecting) { entry.target.classList.add("visto"); io.unobserve(entry.target); } });
    }, { threshold: 0.15 });
    els.forEach(function (el) { io.observe(el); });
  } else { els.forEach(function (el) { el.classList.add("visto"); }); }
})();
