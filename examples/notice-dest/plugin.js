// Notice destination: an example of routing a tapped push notice. When the person taps a notice, Kino opens this
// plugin's screen at its start route with `route.args = { dest: "<dest>" }` ("home" or empty -> no args at all).
// `dest` is any ref string YOUR plugin uses for its items; here "movie:1", "movie:2" and "series:1". No network.

export const ITEMS = [
  { ref: "movie:1", title: "First Movie", titleEn: "First Movie", kind: "Película", kindEn: "Movie" },
  { ref: "movie:2", title: "Second Movie", titleEn: "Second Movie", kind: "Película", kindEn: "Movie" },
  { ref: "series:1", title: "The Series", titleEn: "The Series", kind: "Serie", kindEn: "Series" },
];

const find = (ref) => ITEMS.find((i) => i.ref === ref);

/** Turn the destination of a notice into state: a known ref opens its detail, anything else shows home. */
export function route2state(route) {
  const dest = route && route.args && route.args.dest; // no args at all = plain open or a "home" notice
  if (dest === undefined || dest === null || dest === "") return { item: null, missing: false };
  if (find(dest)) return { item: dest, missing: false };
  // An unknown ref (an old notice, an item you removed): fall back to home and say so.
  return { item: null, missing: true };
}

/** The screen as a pure view of the state. */
export function view(state) {
  const item = find(state && state.item);
  if (item) {
    return {
      type: "Scaffold",
      appBar: { type: "AppBar", title: item.title, titleEn: item.titleEn },
      body: {
        type: "Column",
        key: "detail",
        children: [
          { type: "Text", text: item.kind + " · " + item.ref, textEn: item.kindEn + " · " + item.ref },
          { type: "Button", key: "back", label: "Inicio", labelEn: "Home", onTap: { event: "home" } },
        ],
      },
    };
  }
  const children = ITEMS.map((i) => ({
    type: "ListTile", key: "row-" + i.ref.replace(":", "-"), title: i.title, subtitle: i.kind, subtitleEn: i.kindEn,
    onTap: { event: "pick", arg: i.ref },
  }));
  if (state && state.missing) {
    children.unshift({ type: "Text", key: "missing", text: "No encontramos ese contenido.", textEn: "We couldn't find that item." });
  }
  return {
    type: "Scaffold",
    appBar: { type: "AppBar", title: "Inicio", titleEn: "Home" },
    body: { type: "Column", key: "home", children: [{ type: "ListView", items: children }] },
  };
}

// First render: a plugin that is not open yet gets the notice's args here.
export async function screen({ state, route }) {
  const s = state && ("item" in state || "missing" in state) ? state : route2state(route);
  return view(s);
}

// Already open (the screen was alive and the person tapped a notice): Kino sends the reserved `open` event.
export async function screenEvent({ name, arg, route }) {
  switch (name) {
    case "open": return { state: route2state(route) };
    case "pick": return find(arg) ? { state: { item: arg, missing: false } } : null;
    case "home": return { state: { item: null, missing: false } };
    default: return null;
  }
}
