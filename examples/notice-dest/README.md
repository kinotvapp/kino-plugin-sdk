# Notice destination example

A tiny screen that shows how a plugin catches a tap on one of its push notices and takes the person to the right place.
Example only, for developers to read. No network.

## The flow

1. You send a notice. It carries `dest`: `"home"`, or any ref string your plugin uses for its own items (`"movie:2"`, `"series:1"`).
2. The person taps it.
3. Kino opens your plugin's screen at its start route with `route.args = { "dest": "<dest>" }` (`"home"` or empty: no args at all).
4. You route. It arrives in `screen({ state, route })` on the first render and in the reserved `open` event of `screenEvent` when the screen is already alive.

This example reads `route.args.dest`: a known ref (`movie:1`, `movie:2`, `series:1`) shows that item's detail; a missing or
unknown one shows home (with a "couldn't find that item" line for an unknown ref). See `plugin.js`, heavily commented.

Run the test: `node --test examples/notice-dest/test/notice-dest.test.mjs`

## Sending a notice

In the Kino secrets panel (https://secrets.kinoverse.app/admin, GitHub login) you can send a notice by hand, or generate a
notices key (`kpn_...`) to automate it from your server or CI:

`POST https://secrets.kinoverse.app/push/plugin` with `Authorization: Bearer kpn_...`

Body (JSON, at most 8 KB): at least one of `es` / `en`, each with `title` (up to 65 chars) and `body` (up to 240 chars), both required; `dest` is optional (default `"home"`; no spaces or control characters, up to 200 chars). With one language, the same text goes to everyone.

```sh
curl -sS -X POST https://secrets.kinoverse.app/push/plugin \
  -H "Authorization: Bearer $KINO_PUSH_KEY" -H "Content-Type: application/json" \
  -d '{"es":{"title":"Nuevo capítulo","body":"Ya está el capítulo 5 de Mi Serie"},"en":{"title":"New episode","body":"Episode 5 of My Show is out"},"dest":"series:mi-serie"}'
```

| Code | Meaning |
|---|---|
| 200 | Sent. `{"send_id":"...","sent":{"es":{"topic":"plugin.demo.es","ok":true},...},"quota":{"day":1,"week":1,"left":0}}`. If Google fails for a language, that one is `{"ok":false,"error":"fcm_failed"}` and the notice still returns 200. |
| 400 | `{"error":"<code>","message":"..."}` with `missing_text`, `too_long`, `bad_text` or `bad_dest`; or `{"detail":"invalid_json"}`. |
| 401 | `{"detail":"bad_key"}`: missing, unknown or revoked key. |
| 413 | `{"detail":"too_large"}`: over 8 KB. |
| 429 | `rate_limited`: this plugin already used its quota. |
| 502 / 503 | `token_failed` / `push_not_configured`: server side, retry later. |

Quota (rolling windows, shared between the panel and the API): at most 1 notice in the last 24 h and 3 in the last 7x24 h. A notice counts once (es + en = 1), and only if it went out in at least one language. Write it in Spanish, English or both.

Good to know:

- The notice shows with your installed plugin's own icon and name.
- People can mute your plugin's channel in Android settings.
- Devices without Google Play services (Fire TV) don't get push.
