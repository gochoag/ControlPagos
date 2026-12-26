# El TTL de Cloudflare sobrescribe el `Cache-Control` de los estáticos

| | |
|---|---|
| **Fecha** | 2026-12-23 |
| **Tipo** | Configuración de CDN, funcional (no es vulnerabilidad) |
| **Severidad** | Media |
| **Ámbito** | `https://controlpagos.cfd/static/**` y `/service-worker.js` |
| **Estado** | Corregido y verificado en producción el 2026-12-23 (Browser Cache TTL en Respect Existing Headers) |

## Descripción

Flask sirve los estáticos con `Cache-Control: no-cache`, pero el cliente recibe `max-age=14400`. El valor coincide con el Browser Cache TTL por defecto de Cloudflare (4 h).

## Evidencia

Respuestas de producción del 2026-12-23:

| Recurso | `Cache-Control` recibido |
|---|---|
| `/static/js/core/app.js` | `max-age=14400` |
| `/static/js/core/api.js` | `max-age=14400` |
| `/static/css/style.css` | `max-age=14400` |
| `/service-worker.js` | `max-age=14400` |

En `controlpagos/blueprints/web.py`, `service_worker()` fija `no-cache` de forma explícita, así que el cambio ocurre después de la app.

## Causa

Cloudflare reemplaza la cabecera cuando el valor del origen es menor que su Browser Cache TTL ([documentación](https://developers.cloudflare.com/cache/how-to/edge-browser-cache-ttl/set-browser-ttl/)). La documentación no detalla el caso `no-cache`; se deduce de la respuesta observada. Confirmado en el panel el 2026-12-23: la zona tiene Browser Cache TTL en **4 hours** (14400 s), el mismo valor que recibe el cliente.

## Impacto

Los assets no llevan hash ni versión en la URL. Tras un despliegue, el navegador puede combinar HTML nuevo con JS/CSS antiguos durante un máximo de 4 h.

El service worker no lo evita: su `fetch(event.request)` también pasa por la caché HTTP del navegador. Contradice el comentario de `controlpagos/static/service-worker.js` («En línea siempre se obtiene la versión publicada más reciente»).

## Corrección

En el panel de Cloudflare, zona `controlpagos.cfd`:

**Caching > Configuration > Browser Cache TTL > Respect Existing Headers**

No requiere cambios de código ni despliegue. Purgar la caché de Cloudflare no elimina las copias que ya están en los navegadores: esas caducan solas.

**Alternativa en código:** versionar las URL de los assets (`app.js?v=<hash>`) en `templates/index.html` y `templates/login.html`, y en la lista `SHELL_FILES` del service worker.

## Verificación

```powershell
curl.exe -sI https://controlpagos.cfd/static/js/core/app.js
```

- [x] `/static/js/core/app.js` devuelve `Cache-Control: no-cache`, y `304` si el archivo no cambió (2026-12-23).
- [x] `/service-worker.js` devuelve `Cache-Control: no-cache` (2026-12-23).
- [ ] Tras el siguiente despliegue, una recarga normal carga el JS nuevo.
