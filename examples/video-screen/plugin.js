// Video screen: an example of the `video` node (apiVersion 36). The screen draws Kino's own player on top, showing the
// channel in `state.channel`, and the plugin's channels as a list under it. Tapping a row only changes the state: the
// re-render gives the same `video` node (same `key`) a new `source`, and Kino switches the picture.
//
// Placeholder channels: replace the codes and the addresses with your own. `source.channel` must be one of YOUR live channels.

export const CHANNELS = [
  { id: "one", title: "Channel One", url: "https://cdn.example/one.m3u8" },
  { id: "two", title: "Channel Two", url: "https://cdn.example/two.m3u8" },
  { id: "three", title: "Channel Three", url: "https://cdn.example/three.m3u8" },
];

/** The channel code the screen shows: the kept one if it is still ours, else the first channel. */
export function current(state) {
  const code = state && state.channel;
  return CHANNELS.some((c) => c.id === code) ? code : CHANNELS[0].id;
}

/** The screen as a pure view of the state. */
export function view(state) {
  const code = current(state);
  return {
    type: "Scaffold",
    appBar: { type: "AppBar", title: "Video en pantalla", titleEn: "Video on screen" },
    body: {
      type: "Column",
      children: [
        // Keep this `key` (and one video per screen): the landscape tree must carry the same node so Kino keeps the picture.
        { type: "video", key: "tv", source: { channel: code }, aspect: "16:9" },
        {
          type: "ListView",
          items: CHANNELS.map((c) => ({
            type: "ListTile",
            key: "row-" + c.id,
            title: c.title,
            subtitle: c.id === code ? "Reproduciendo" : undefined,
            subtitleEn: c.id === code ? "Playing" : undefined,
            onTap: { event: "pick", arg: c.id },
          })),
        },
      ],
    },
  };
}

export async function screen({ state }) {
  return view(state);
}

export async function screenEvent({ name, arg }) {
  if (name !== "pick" || !CHANNELS.some((c) => c.id === arg)) return null;
  return { state: { channel: String(arg) } };
}

export async function liveCategories() {
  return [{ id: "all", title: "Canales / Channels" }];
}

export async function liveChannels() {
  return CHANNELS.map((c, i) => ({ id: c.id, title: c.title, ref: "live:" + c.id, number: i + 1 }));
}

export async function resolve(ref) {
  const c = CHANNELS.find((x) => "live:" + x.id === String(ref));
  if (!c) throw kino.error("not_found", "ref");
  return { url: c.url, mime: "application/x-mpegURL" };
}

// Kino asks every plugin to declare `search` or `home`; here a search over the same channels.
export async function search({ query }) {
  const q = String((query && query.query) || query || "").toLowerCase();
  return CHANNELS.filter((c) => c.title.toLowerCase().includes(q)).map((c) => ({
    id: c.id, title: c.title, kind: "live", ref: "live:" + c.id,
  }));
}
