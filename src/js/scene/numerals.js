import { BoxGeometry, Color, ExtrudeGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, PMREMGenerator, Scene, ShapePath } from 'three';
import glyphs from './numerals.json';

export function numeralGeometry(ch, segments = 10) {
  const path = new ShapePath();
  for (const [type, ...n] of glyphs[ch].c) {
    if (type === 'M') path.moveTo(n[0], n[1]);
    else if (type === 'L') path.lineTo(n[0], n[1]);
    else if (type === 'Q') path.quadraticCurveTo(n[0], n[1], n[2], n[3]);
    else if (type === 'C') path.bezierCurveTo(n[0], n[1], n[2], n[3], n[4], n[5]);
  }
  const g = new ExtrudeGeometry(path.toShapes(), { depth: 150, curveSegments: segments, bevelEnabled: true, bevelThickness: 16, bevelSize: 9, bevelOffset: -5, bevelSegments: 3 });
  g.translate(-glyphs[ch].w / 2, -354, -75);
  g.scale(0.001, 0.001, 0.001);
  return g;
}
export const advance = (ch) => glyphs[ch].w / 1000;

// Polished metal with a foil gradient down each numeral, so flat faces still catch light like struck brass.
export const goldMaterial = () => {
  const m = new MeshStandardMaterial({ color: '#ffffff', metalness: 1, roughness: 0.2 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFoil;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFoil = vec3(position.x, position.y / 0.708 + 0.5, step(0.5, abs(normal.z)));');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vFoil;').replace('#include <color_fragment>', `#include <color_fragment>
      float fy = clamp(vFoil.y + vFoil.x * 0.12, 0.0, 1.0);
      vec3 deep = vec3(0.40, 0.19, 0.045), warm = vec3(0.86, 0.52, 0.17), pale = vec3(1.0, 0.86, 0.56);
      vec3 foil = mix(warm, deep, smoothstep(0.02, 0.36, fy)); foil = mix(foil, pale, smoothstep(0.40, 0.47, fy)); foil = mix(foil, warm, smoothstep(0.47, 0.74, fy)); foil = mix(foil, pale, smoothstep(0.76, 1.0, fy));
      diffuseColor.rgb = mix(vec3(0.62, 0.35, 0.10), foil, vFoil.z);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * mix(0.02, 0.2, vFoil.z);');
  };
  return m;
};

// A small photographic studio: warm softboxes in a dark room give brushed gold its contrast.
export function studioEnvironment(renderer) {
  const room = new Scene(); room.background = new Color('#0a0608');
  const box = new BoxGeometry(1, 1, 1);
  const panel = (color, power, [x, y, z], [w, h, d]) => {
    const m = new Mesh(box, new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power) }));
    m.position.set(x, y, z); m.scale.set(w, h, d); room.add(m);
  };
  panel('#fff1d2', 9, [0, 9, 3], [11, 0.2, 4]);      // overhead strip
  panel('#ffd58a', 5, [-9, 2, 4], [0.2, 9, 3]);      // left key
  panel('#fff7e6', 6, [8, 3, 6], [0.2, 6, 1.6]);     // right edge
  panel('#b30e4c', 3.2, [6, -5, 5], [7, 0.2, 5]);    // burgundy floor bounce
  panel('#ffb95e', 2.6, [-4, -6, 6], [6, 0.2, 3]);   // house lights from below
  panel('#ffe2ac', 1.15, [0, 2.5, 13], [22, 9, 0.2]);   // wide warm wall behind the camera
  panel('#fff4dc', 3.4, [-3.4, 2, 12.6], [1.1, 9, 0.2]); // two vertical strips that sweep across as the year turns
  panel('#fff4dc', 2.6, [4.2, 2, 12.6], [0.7, 9, 0.2]);
  const pmrem = new PMREMGenerator(renderer);
  const texture = pmrem.fromScene(room, 0.025).texture;
  pmrem.dispose(); box.dispose();
  room.traverse((o) => o.material?.dispose());
  return texture;
}
