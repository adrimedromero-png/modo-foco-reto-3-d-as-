// Modo Foco · alta de contactos en Systeme.io desde los formularios de la web.
// La clave va en Vercel → Settings → Environment Variables → SYSTEME_API_KEY (nunca en el código).
const { sys, idEtiqueta, idContacto } = require("./_systeme.js");

// Etiqueta según de dónde viene el formulario (campo "origen").
const ETIQUETAS = {
  "reto-portada": "reto3dias",
  "reto": "reto3dias",
  "foco": "reto3dias",
  "lista-30": "lista-lanzamiento",
};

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
