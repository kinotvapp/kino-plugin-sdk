// Screen drawing: a video shop drawn with apiVersion 44's node properties (hex colours, gradients, polygon, rotate, italic) and a font
// file of its own: Kanit Black Italic (SIL Open Font License, fonts/OFL.txt), trimmed to Latin letters.
// No inline picture stands in for a shape; the only image is a real photo.

// A still of Big Buck Bunny (Blender Foundation, CC BY 3.0: https://creativecommons.org/licenses/by/3.0/), cropped here.
const PHOTO = "https://peach.blender.org/wp-content/uploads/title_anouncement.jpg";

const PAGE = "#14121f";
const CARD = "#2a2640";
const TITLES = [
  ["Acción", "Action"], ["Comedia", "Comedy"], ["Terror", "Horror"], ["Drama", "Drama"],
  ["Aventura", "Adventure"], ["Animación", "Animation"], ["Misterio", "Mystery"], ["Clásicos", "Classics"],
];

const t = (es, en) => ({ text: es, textEn: en });
const gradient = (colors, rest) => ({ type: "gradient", colors, ...rest });

function page(caps) {
  // Copy this check: a Kino or a web client without `drawing` gets colour roles and straight boxes instead.
  const drawing = Array.isArray(caps) && caps.includes("drawing");
  const look = (drawn, plain = {}) => (drawing ? drawn : plain);
  // The font has a word of its own; without it (or if the file fails to load) `style` is what is drawn.
  const lettering = Array.isArray(caps) && caps.includes("fonts") ? { font: "kanit", size: 22, maxLines: 1 } : {};

  // A column that centres one line of text: the body of every sign, label, circle and bar.
  const plate = (props, text) => ({ type: "Column", mainAxisAlignment: "center", crossAxisAlignment: "center", ...props, children: [text] });
  const heading = (es, en) => ({ type: "Text", ...t(es, en), style: "h4" });

  const sign = plate({
    width: 320, height: 64,
    ...look({
      background: "#b3263e", border: { width: 2, color: "#ffd166" },
      polygon: [[0, 0.25], [0.07, 0], [0.93, 0], [1, 0.25], [1, 0.75], [0.93, 1], [0.07, 1], [0, 0.75]],
    }, { background: "primaryContainer" }),
  }, { type: "Text", ...t("Estrenos de la semana", "This week's releases"), style: "h3", ...lettering, ...look({ color: "#ffd166" }) });

  const label = plate({
    width: 160, height: 40, margin: 12,
    ...look({ background: "#ffd166", rotate: -8 }, { background: "primaryContainer" }),
  }, { type: "Text", ...t("LLEGÓ AYER", "NEW YESTERDAY"), style: "label", ...look({ color: "#14121f", italic: true }) });

  const circle = (n, size) => plate({
    width: size, height: size, borderRadius: "full",
    ...look({ background: "#2ec4b6" }, { background: "surfaceVariant" }),
  }, { type: "Text", text: String(n), style: "label" });

  // Two equal stops make the hard edge between the board's top and its front.
  const shelf = (props) => ({
    type: "Column", height: 16, ...props,
    ...look({ background: gradient(["#d29a5b", "#a9713a", "#6b4220", "#3d2410"], { stops: [0, 0.4, 0.4, 1] }) }, { background: "surfaceVariant" }),
    children: [],
  });

  const bar = (text, width) => plate({
    width, height: 32,
    ...look({
      background: gradient(["#ef476f", "#7b2cbf"], { angle: 90 }),
      polygon: [[0.08, 0], [1, 0], [0.92, 1], [0, 1]],
    }, { background: "primaryContainer" }),
  }, { type: "Text", ...text, style: "label" });

  const cutPhoto = (width, aspect) => ({
    type: "Image", url: PHOTO, width, aspect, alt: "Big Buck Bunny",
    ...look({ polygon: [[0, 0], [1, 0], [1, 0.75], [0, 1]] }),
  });

  const shaded = {
    type: "Stack", width: 320, children: [
      { type: "Image", url: PHOTO, width: 320, aspect: "16:9", alt: "Big Buck Bunny" },
      {
        type: "Column", padding: 12, mainAxisAlignment: "end",
        positioned: { left: 0, right: 0, bottom: 0, ...look({ height: 120 }) },
        ...look({ background: gradient(["#14121f00", "#14121fee"]) }, { background: "surface" }),
        children: [{ type: "Text", text: "Big Buck Bunny", style: "h3", ...look({ color: "#ffffff" }) }],
      },
    ],
  };

  const glow = plate({
    width: 320, height: 160,
    ...look({ background: gradient(["#ffd166b3", "#ffd16600"], { radius: 0.25 }) }, { background: "surface" }),
  }, { type: "Text", ...t("Noche de estreno", "Opening night"), style: "h3", ...look({ color: "#ffffff" }) });

  const card = (row, [es, en], i) => ({
    type: "Card", key: `card-${row}-${i}`, flush: true, gap: 0, width: 120, onTap: { event: "pick", arg: String(i) },
    ...look({ background: CARD, polygon: [[0, 0], [1, 0], [1, 0.94], [0.88, 1], [0, 1]] }, { background: "surfaceVariant" }),
    children: [
      {
        type: "Stack", width: 120, children: [
          cutPhoto(120, "2:3"),
          { ...circle(i + 1, 32), positioned: { top: 6, left: 6 } },
          plate({ positioned: { right: 4, bottom: 28, width: 80, height: 24 }, ...look({ background: "#ffd166", rotate: -8 }, { background: "primaryContainer" }) },
            { type: "Text", ...t("NUEVA", "NEW"), style: "label", ...look({ color: "#14121f", italic: true }) }),
        ],
      },
      bar(t(es, en), 120),
    ],
  });

  const rack = (row, es, en) => [
    heading(es, en),
    { type: "SingleChildScrollView", key: `rack-${row}`, direction: "horizontal", children: [
      { type: "Row", gap: 12, padding: 4, children: TITLES.map((title, i) => card(row, title, i)) },
    ] },
    shelf({ fill: true }),
  ];

  return {
    type: "SingleChildScrollView", key: "page", ...look({ background: PAGE }),
    children: [{
      type: "Column", padding: 16, gap: 12, children: [
        heading("Letrero", "Sign"), sign,
        heading("Etiqueta inclinada", "Tilted label"), label,
        heading("Círculo numerado", "Numbered circle"), circle(1, 48),
        heading("Estante de madera", "Wood shelf"), shelf({ width: 320 }),
        heading("Barra inclinada", "Slanted bar"), bar(t("Lo más visto", "Most watched"), 320),
        ...rack("a", "Recién llegadas", "Just in"),
        heading("Foto en diagonal", "Diagonal photo"), cutPhoto(320, "16:9"),
        heading("Degradado sobre foto", "Gradient over a photo"), shaded,
        heading("Resplandor", "Radial glow"), glow,
        ...rack("b", "Para volver a ver", "Watch again"),
        { type: "Text", ...t("Fotograma recortado de Big Buck Bunny, Blender Foundation, CC BY 3.0 (https://creativecommons.org/licenses/by/3.0/)", "Cropped still of Big Buck Bunny, Blender Foundation, CC BY 3.0 (https://creativecommons.org/licenses/by/3.0/)"), style: "caption" },
      ],
    }],
  };
}

export async function screen({ caps }) {
  return page(caps);
}

export async function screenEvent({ name, arg }) {
  const title = name === "pick" && TITLES[Number(arg)];
  return title ? { toast: title[0], toastEn: title[1] } : null;
}
