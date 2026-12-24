export const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const LOW =
  window.matchMedia('(max-width: 768px)').matches || (navigator.hardwareConcurrency || 8) <= 4;

// Controllo istantaneo: creare un contesto di prova costa centinaia di millisecondi.
// Se poi il contesto vero non si crea, failGL() passa comunque alla versione senza 3D.
export function hasWebGL() {
  return typeof WebGLRenderingContext !== 'undefined';
}
