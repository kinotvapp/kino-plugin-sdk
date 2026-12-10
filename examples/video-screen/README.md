# Video screen: the `video` node

[Español](README.es.md)

A plugin screen (apiVersion 36) with Kino's embedded player on top and the plugin's own channels as a list under it. Tapping a row
sets `state.channel`; the re-render gives the same `video` node (same `key`) a new `source: { channel }` and Kino switches the picture.

- One `video` per screen, with a `key`; not drawn in pop-ups or the player panel.
- Keep the node and its `key` in the landscape tree: a sideways phone goes full screen while the video opens or plays, and OK on the TV
  takes the focused video full screen, without rebuffering.
- DRM, `clockLive`, sources that need the person, and 18+ channels while 18+ is unlocked show "full player only"; while 18+ is locked, an
  18+ channel shows the 18+ lock text.
- The channels and addresses are placeholders: use your own.
