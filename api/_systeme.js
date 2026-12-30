// Llamadas a Systeme.io que comparten suscribir.js y empezar.js.
const API = "https://api.systeme.io/api";

async function sys(path, key, opts = {}) {
  const r = await fetch(API + path, {
    ...opts,
    headers: { "X-API-Key": key, "Content-Type": "application/json", Accept: "application/json", ...(opts.headers || {}) },
  });
  const txt = await r.text();
  let data = null;
  try { data = txt ? JSON.parse(txt) : null; } catch (e) { data = txt; }
  return { ok: r.ok, status: r.status, data };
}

async function idEtiqueta(nombre, key) {
  const q = await sys("/tags?query=" + encodeURIComponent(nombre) + "&limit=50", key);
  const t = q.ok && q.data && (q.data.items || []).find((x) => x.name === nombre);
  if (t) return t.id;
  const c = await sys("/tags", key, { method: "POST", body: JSON.stringify({ name: nombre }) });
  if (c.ok && c.data && c.data.id) return c.data.id;
  throw new Error("etiqueta " + c.status);
}

async function idContacto(email, nombre, key) {
  const body = { email, locale: "es" };
  if (nombre) body.fields = [{ slug: "first_name", value: nombre }];
  const c = await sys("/contacts", key, { method: "POST", body: JSON.stringify(body) });
  if (c.ok && c.data && c.data.id) return c.data.id;
  // ya existe: lo buscamos
  const b = await sys("/contacts?email=" + encodeURIComponent(email) + "&limit=10", key);
  const ex = b.ok && b.data && (b.data.items || []).find((x) => (x.email || "").toLowerCase() === email);
  if (ex) return ex.id;
  throw new Error("contacto " + c.status);
}

module.exports = { sys, idEtiqueta, idContacto };
