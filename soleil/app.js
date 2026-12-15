// Choix de la version : scène 3D, ou version posée (sans WebGL / moins d'animations).
const still = new URLSearchParams(location.search).has('still');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const c = document.createElement('canvas');
const gl = c.getContext('webgl2') || c.getContext('webgl');
gl?.getExtension('WEBGL_lose_context')?.loseContext();
if ((reduce && !still) || !gl) document.body.classList.add('pose');
else import('./scene.js');
