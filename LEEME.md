# Publicar en Vercel

1. Crea un repositorio nuevo, por ejemplo `modofoco-reto`, y sube el contenido de esta carpeta.
2. En Vercel, ve a **Add New → Project** e importa el repositorio. Elige **Other** como Framework Preset; no hay build.
3. En **Settings → Environment Variables**, añade `SYSTEME_API_KEY` con la clave de Systeme.io (**Settings → Public API Keys** en Systeme). Nunca la pongas en el código.
4. Haz el deploy. `vercel.json` ya incluye `cleanUrls: true`, así que las URLs funcionan sin `.html`.
5. Antes de publicar de cara al público, rellena los huecos entre corchetes de `privacidad.html` y `aviso-legal.html` (nombre, NIF, dirección y fecha) y borra los recuadros de nota al responsable.

La captura se analiza en tu propio navegador y no se sube a ningún servidor. En Systeme.io, el contacto queda con la etiqueta `reto3dias`.

## Acceso al reto de 30 días

Los 30 días están en `api/_reto30.js` y solo salen del servidor con un código válido (`api/acceso.js`). En `api/_codigos.js` hay huellas, nunca códigos. No copies esos textos dentro de `app/`: ahí los vería cualquiera.
