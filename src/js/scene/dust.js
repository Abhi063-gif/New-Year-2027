import { AdditiveBlending, BufferAttribute, BufferGeometry, Points, ShaderMaterial } from 'three';

// Slow gold dust, shared by every scene.
export function goldDust(count, spread) {
  const p = new Float32Array(count * 3), s = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    p.set([(Math.random() - 0.5) * spread.x, (Math.random() - 0.5) * spread.y, (Math.random() - 0.65) * spread.z], i * 3);
    s.set([Math.random(), 0.025 + Math.random() ** 3 * 0.075], i * 2);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(p, 3)); g.setAttribute('aSeed', new BufferAttribute(s, 2));
  const m = new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uScale: { value: 1 }, uFade: { value: 1 }, uH: { value: spread.y } },
    vertexShader: `attribute vec2 aSeed; uniform float uTime, uScale, uH; varying float vA;
      void main(){ vec3 p = position; float s = aSeed.x * 6.283;
        p.y = mod(p.y + uH * .5 + uTime * (.06 + aSeed.x * .12), uH) - uH * .5;
        p.x += sin(uTime * .22 + s) * .5; p.z += cos(uTime * .17 + s) * .4;
        vA = .3 + .7 * pow(.5 + .5 * sin(uTime * (.5 + aSeed.x) + s * 3.), 2.);
        vA *= smoothstep(.5, .36, abs(p.y / uH));
        vec4 mv = modelViewMatrix * vec4(p, 1.); gl_PointSize = max(1., aSeed.y * uScale / -mv.z); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uFade; varying float vA; void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = exp(-d * d * 4.5) - .012; if (a <= 0.) discard;
      a *= vA * uFade; gl_FragColor = vec4(vec3(1., .78, .4) * a, a); }`,
  });
  const points = new Points(g, m); points.frustumCulled = false;
  return points;
}
