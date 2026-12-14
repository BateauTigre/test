// Trajet de la caméra : un plan-séquence découpé en segments, avec un arrêt par pièce.
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Vue de départ (dehors) puis les 4 arrêts
export const START = { pos: V(3.4, 1.55, 11.5), look: V(0.1, 1.35, 0) };

export const STOPS = [
  { room: 'entree', pos: V(0.62, 1.6, -0.45), look: V(-0.05, 1.12, -3.45), fov: 58 },
  { room: 'salon', pos: V(-2.2, 1.52, -5.25), look: V(-6.3, 0.72, -1.45), fov: 54 },
  { room: 'cuisine', pos: V(-1.05, 1.62, -4.15), look: V(1.45, 0.92, -8.9), fov: 54 },
  { room: 'chambre', pos: V(4.4, 1.55, -3.95), look: V(7.25, 0.7, -7.35), fov: 56 },
];

// segments : points de passage de la caméra et de la cible regardée
export const SEGMENTS = [
  { // dehors -> porte -> entrée
    dur: 11.5,
    pos: [START.pos, V(2.3, 1.58, 7.2), V(0.55, 1.6, 3.4), V(0.05, 1.6, 1.6), V(0.0, 1.6, 0.3), V(0.3, 1.6, -0.35), STOPS[0].pos],
    look: [START.look, V(0.0, 1.3, 0), V(0.0, 1.3, 0), V(0.0, 1.35, -1.0), V(0.0, 1.3, -3.0), V(-0.05, 1.15, -3.45), STOPS[0].look],
    door: [0.3, 0.52], // la porte s'ouvre pendant cette portion du segment
  },
  { // entrée -> salon
    dur: 7.5,
    pos: [STOPS[0].pos, V(-0.35, 1.58, -0.95), V(-1.5, 1.56, -0.95), V(-2.6, 1.54, -1.9), V(-2.75, 1.53, -3.9), STOPS[1].pos],
    look: [STOPS[0].look, V(-3.0, 1.25, -2.6), V(-6.5, 1.1, -1.6), V(-7.0, 0.95, -2.0), V(-6.6, 0.8, -1.7), STOPS[1].look],
  },
  { // salon -> cuisine (le regard balaie le coin repas)
    dur: 7,
    pos: [STOPS[1].pos, V(-2.0, 1.56, -5.6), V(-1.55, 1.6, -4.8), STOPS[2].pos],
    look: [STOPS[1].look, V(-5.6, 0.9, -8.6), V(-1.5, 0.95, -9.6), STOPS[2].look],
  },
  { // cuisine -> chambre
    dur: 8,
    pos: [STOPS[2].pos, V(0.9, 1.6, -4.55), V(2.6, 1.58, -4.5), V(3.55, 1.56, -4.45), V(4.15, 1.55, -4.3), STOPS[3].pos],
    look: [STOPS[2].look, V(3.0, 1.2, -5.5), V(6.0, 1.3, -4.6), V(7.0, 1.1, -5.6), V(7.3, 0.85, -6.8), STOPS[3].look],
  },
].map((s) => ({ ...s, posC: new THREE.CatmullRomCurve3(s.pos, false, 'centripetal'), lookC: new THREE.CatmullRomCurve3(s.look, false, 'centripetal') }));

// fin de la visite : la caméra glisse lentement vers la fenêtre de la chambre
export const OUTRO = { dur: 9, posC: new THREE.CatmullRomCurve3([STOPS[3].pos, V(4.9, 1.5, -4.6), V(5.3, 1.45, -6.2)]), lookC: new THREE.CatmullRomCurve3([STOPS[3].look, V(7.0, 1.1, -9.0), V(6.8, 1.35, -10.5)]) };

export const smoother = (t) => t * t * t * (t * (t * 6 - 15) + 10);
// accélération / décélération douces mais vitesse de croisière régulière (plus « steadicam » qu'un smoothstep)
export function cruise(t, a = 0.22) {
  const v = 1 / (1 - a); // vitesse de croisière
  if (t < a) return (v * t * t) / (2 * a);
  if (t > 1 - a) { const u = 1 - t; return 1 - (v * u * u) / (2 * a); }
  return v * (t - a / 2);
}

// tremblement de caméra portée (stabilisée) : somme de sinus aux fréquences non multiples
export function handheld(t, amp = 1) {
  const s = (f, p) => Math.sin(t * f + p);
  return {
    x: (s(0.73, 0.1) * 0.6 + s(1.71, 2.0) * 0.3 + s(3.1, 4.1) * 0.1) * 0.006 * amp,
    y: (s(0.91, 1.3) * 0.6 + s(2.3, 0.4) * 0.3 + s(4.7, 2.7) * 0.1) * 0.005 * amp,
    z: (s(0.57, 3.1) * 0.7 + s(1.9, 1.1) * 0.3) * 0.004 * amp,
    roll: (s(0.43, 0.7) * 0.7 + s(1.3, 2.2) * 0.3) * 0.0028 * amp,
  };
}

export function roomAt(p) {
  // près de la porte on passe déjà à la lumière de l'entrée (les murs extérieurs gardent la leur)
  if (p.z > 0.05) return p.z < 3.5 && Math.abs(p.x) < 2 ? 'entree' : 'ext';
  if (p.x > -1.5 && p.x < 1.5 && p.z > -3.5) return 'entree';
  if (p.x > 4) return 'chambre';
  if (p.x <= -1.5 && p.z > -5.4) return 'salon';
  return 'cuisine';
}
