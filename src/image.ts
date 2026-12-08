const widthWord = /^w(?:idth)?:((?:\d*\.)?\d+(?:%|ch|cm|em|ex|in|mm|pc|pt|px)?|auto)$/i;

export const imageSizes: [string, string | null][] = [
  ["Auto", null],
  ["Small", "30%"],
  ["Half", "50%"],
  ["Full", "100%"],
];

const words = (alt: string) => alt.split(/\s+/).filter(Boolean);

export function imageAlt(alt: string) {
  const all = words(alt);
  const raw = all.map((w) => widthWord.exec(w)?.[1]).filter(Boolean).pop();
  const width = !raw || raw.toLowerCase() === "auto" ? null : /^[\d.]+$/.test(raw) ? `${raw}px` : raw;
  return { alt: all.filter((w) => !widthWord.test(w)).join(" "), width };
}

export function withImageWidth(alt: string, width: string | null) {
  const kept = words(alt).filter((w) => !widthWord.test(w));
  return (width ? [...kept, `w:${width}`] : kept).join(" ");
}
