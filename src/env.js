export const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const LOW =
  window.matchMedia('(max-width: 768px)').matches || (navigator.hardwareConcurrency || 8) <= 4;

export function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}
