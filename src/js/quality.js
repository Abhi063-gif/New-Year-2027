// Decides once how much the device should be asked to do.
export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const coarsePointer = matchMedia('(pointer: coarse)').matches;
export const smallScreen = () => innerWidth <= 800;

function hasWebGL() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch { return false; }
}

const lowPower = (navigator.deviceMemory ?? 8) <= 2 || (navigator.hardwareConcurrency ?? 8) <= 2 || navigator.connection?.saveData === true;
export const use3D = !lowPower && hasWebGL();

const light = coarsePointer || smallScreen();
export const tier = {
  dpr: Math.min(devicePixelRatio || 1, light ? 1.5 : 1.75),
  stars: light ? 64 : 110,    // sparks per firework
  trail: light ? 7 : 11,      // points drawn along each spark's tail
  bursts: light ? 9 : 16,     // fireworks alive at once
  dust: light ? 70 : 170,
  shadow: light ? 512 : 1024, // shadow map size
};
