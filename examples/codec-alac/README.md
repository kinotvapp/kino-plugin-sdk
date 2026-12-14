# Codec plugin (ALAC)

An example of a **codec plugin** (apiVersion 39, Kino 0.9.99): no logic, only the manifest's `codec` block, which names the companion
codec app (`package`) and the MIME types it decodes (`audio/alac`). Kino still requires an entry file, so `plugin.js` is a comment.

- Docs: <https://kinotvapp.github.io/kino-plugins/codec/>
- Public codec packs: [kino-codec-audio](https://github.com/kinotvapp/kino-codec-audio), [kino-codec-video](https://github.com/kinotvapp/kino-codec-video)
- Protocol: <https://github.com/kinotvapp/kino-codec-audio/blob/main/contract/PROTOCOL.md>

Check it: `node sdk/validate.mjs examples/codec-alac`
