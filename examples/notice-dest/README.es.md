# Ejemplo: destino de un aviso

Una pantalla mínima que muestra cómo un plugin recibe el toque de uno de sus avisos push y lleva a la persona al lugar
correcto. Solo es un ejemplo para que lo lean los desarrolladores. Sin red.

## El flujo

1. Envías un aviso. Lleva `dest`: `"home"` o cualquier ref que tu plugin use para sus propios elementos (`"movie:2"`, `"series:1"`).
2. La persona lo toca.
3. Kino abre la pantalla de tu plugin en su ruta de inicio con `route.args = { "dest": "<dest>" }` (`"home"` o vacío: sin args).
4. Tú enrutas. Llega en `screen({ state, route })` en el primer dibujo y en el evento reservado `open` de `screenEvent` cuando la pantalla ya está viva.

Este ejemplo lee `route.args.dest`: una ref conocida (`movie:1`, `movie:2`, `series:1`) muestra el detalle de ese elemento;
una ausente o desconocida muestra el inicio (con la línea "No encontramos ese contenido" si es desconocida). Mira `plugin.js`, con muchos comentarios.

Para correr la prueba: `node --test examples/notice-dest/test/notice-dest.test.mjs`

## Enviar un aviso

En el panel de secretos de Kino (https://secrets.kinoverse.app/admin, con login de GitHub) puedes enviar un aviso a mano o
generar una llave de avisos (`kpn_...`) para automatizarlo desde tu servidor o tu CI:

`POST https://secrets.kinoverse.app/push/plugin` con `Authorization: Bearer kpn_...`

Cuerpo (JSON, máximo 8 KB): al menos uno de `es` / `en`, cada uno con `title` (hasta 65 caracteres) y `body` (hasta 240), ambos obligatorios; `dest` es opcional (por defecto `"home"`; sin espacios ni caracteres de control, hasta 200 caracteres). Con un solo idioma, ese texto le llega a todos.

```sh
curl -sS -X POST https://secrets.kinoverse.app/push/plugin \
  -H "Authorization: Bearer $KINO_PUSH_KEY" -H "Content-Type: application/json" \
  -d '{"es":{"title":"Nuevo capítulo","body":"Ya está el capítulo 5 de Mi Serie"},"en":{"title":"New episode","body":"Episode 5 of My Show is out"},"dest":"series:mi-serie"}'
```

| Código | Significado |
|---|---|
| 200 | Enviado. `{"send_id":"...","sent":{"es":{"topic":"plugin.demo.es","ok":true},...},"quota":{"day":1,"week":1,"left":0}}`. Si Google falla en un idioma, ese trae `{"ok":false,"error":"fcm_failed"}` y el aviso igual responde 200. |
| 400 | `{"error":"<código>","message":"..."}` con `missing_text`, `too_long`, `bad_text` o `bad_dest`; o `{"detail":"invalid_json"}`. |
| 401 | `{"detail":"bad_key"}`: llave ausente, desconocida o revocada. |
| 413 | `{"detail":"too_large"}`: más de 8 KB. |
| 429 | `rate_limited`: este plugin ya usó su cupo. |
| 502 / 503 | `token_failed` / `push_not_configured`: falla del servidor, reintenta más tarde. |

Cupo (ventanas móviles, compartido entre el panel y la API): como máximo 1 aviso en las últimas 24 h y 3 en los últimos 7x24 h. Un aviso cuenta una vez (es + en = 1) y solo si salió en al menos un idioma. Escríbelo en español, en inglés o en ambos.

Conviene saber:

- El aviso sale con el ícono y el nombre de tu plugin instalado.
- La gente puede silenciar el canal de tu plugin en los ajustes de Android.
- Los aparatos sin servicios de Google Play (Fire TV) no reciben push.
