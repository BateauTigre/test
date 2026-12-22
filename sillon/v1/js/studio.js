// Studio photo caché dans la scène : le métal ne vaut que ce qu'il reflète.
import * as THREE from '../vendor/three-r188.min.js';
export function studio(renderer) {
  const s = new THREE.Scene();
  const room = new THREE.Mesh(new THREE.SphereGeometry(100, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec3 d;void main(){float y=d.y*.5+.5;float v=mix(.10,.62,smoothstep(.12,.9,y));v+=.62*exp(-pow(length(d.xy-vec2(.05,.12))/.34,2.))*step(0.,d.z);v*=mix(1.,.4,smoothstep(.45,1.,abs(d.x)));gl_FragColor=vec4(vec3(v)*vec3(.96,.99,1.04),1.);}' }));
  s.add(room);
  const panel = (w, h, i, p, tint = '#fff') => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(tint).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); s.add(m); };
  panel(46, 26, 3.4, [-26, 34, 34]);            // grande boîte à lumière, hors axe
  panel(4, 70, 7, [52, 6, 22]);                 // réglette droite
  panel(3, 60, 5, [-56, -4, 8]);                // réglette gauche
  panel(60, 5, 2.2, [6, -40, 30], '#fff1e4');   // rappel chaud, en bas
  panel(30, 30, 1.6, [10, 20, -50]);
  const pm = new THREE.PMREMGenerator(renderer); const t = pm.fromScene(s, 0.012, 0.1, 200).texture; pm.dispose(); return t;
}
