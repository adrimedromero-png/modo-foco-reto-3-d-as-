// Modo Foco · alta de contactos en Systeme.io desde los formularios de la web.
// La clave va en Vercel → Settings → Environment Variables → SYSTEME_API_KEY (nunca en el código).
const API = "https://api.systeme.io/api";

// Etiqueta según de dónde viene el formulario (campo "origen").
const ETIQUETAS = {
  "reto-portada": "reto3dias",
  "reto": "reto3dias",
  "foco": "reto3dias",
  "lista-30": "lista-lanzamiento",
};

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

module.exports = async (req, res) => {
  if (req.method !== "POST") { res.status(405).json({ ok: false }); return; }
  const key = process.env.SYSTEME_API_KEY;
  if (!key) { res.status(503).json({ ok: false, error: "sin-clave" }); return; }

  let b = req.body || {};
  if (typeof b === "string") { try { b = JSON.parse(b); } catch (e) { b = {}; } }
  if (b["bot-field"]) { res.status(200).json({ ok: true }); return; } // trampa para bots

  const email = String(b.email || "").trim().toLowerCase().slice(0, 200);
  const nombre = String(b.nombre || "").trim().slice(0, 80);
  const origen = String(b.origen || "").trim().slice(0, 40);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !b.acepto) {
    res.status(400).json({ ok: false, error: "datos" }); return;
  }

  try {
    const contacto = await idContacto(email, nombre, key);
    const etiqueta = await idEtiqueta(ETIQUETAS[origen] || "reto3dias", key);
    const t = await sys("/contacts/" + contacto + "/tags", key, { method: "POST", body: JSON.stringify({ tagId: etiqueta }) });
    if (!t.ok && t.status !== 422) throw new Error("asignar " + t.status); // 422 = ya la tenía
    res.status(200).json({ ok: true });
  } catch (e) {
    console.error("systeme", e.message);
    res.status(502).json({ ok: false, error: "systeme" });
  }
};
