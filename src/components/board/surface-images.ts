/** The image files a surface is drawn with (the rest are drawn by the styles alone), as the styles name them. */
const FILES: Record<string, string[]> = {
  cork: ["cork.jpg"],
  wood: ["wood.jpg"],
  bamboo: ["bamboo.jpg"],
  felt: ["felt.jpg"],
  baize: ["felt.jpg"],
  linen: ["linen.jpg"],
  styrofoam: ["styrofoam-grain.svg", "styrofoam-beads.svg"],
  chalkboard: ["chalkboard.svg"],
};

const asked = new Set<string>();

/**
 * Fetches a surface's images ahead of opening its board. The board crossfades in from a picture taken as it opens, and a surface
 * whose image is still on its way would be in that picture blank and then pop in after it.
 */
export function warmSurface(surface: string) {
  for (const file of FILES[surface] ?? []) {
    if (asked.has(file)) continue;
    asked.add(file);
    const image = new Image();
    image.src = `/surfaces/${file}`;
    // Decoded too, as that is the other wait before it can be painted.
    image.decode().catch(() => {});
  }
}
