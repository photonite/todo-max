import fallback from "./openmoji-fallback.json";

// The few emoji the Papelito set does not draw (mostly flags); every other one is the app's own drawing.
const openMojiOnly = new Set(fallback);

/** Where an emoji's drawing is: the app's own Papelito drawing, or OpenMoji's for an emoji the set does not have. */
export function openMojiUrl(code: string) {
  return openMojiOnly.has(code) ? `/openmoji/${code}.svg?v=17-color` : `/emoji/${code}.svg?v=papelito-1`;
}
