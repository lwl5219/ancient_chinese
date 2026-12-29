// Load the catalog only for English. Data and scene builders share one language
// for their lifetime so quiz indices, IDs and numerical model data stay intact.
export const english = globalThis.document?.documentElement?.lang === 'en';
const catalog = english ? (await import('./english.js')).default : null;
export function tr(source) {
  return catalog ? catalog[source] : source;
}
