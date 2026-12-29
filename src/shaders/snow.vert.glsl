uniform float time, amount;
uniform vec3 eye;
varying float vA;
void main() {
  vec3 p = position;
  float k = fract(p.x * 7.13 + p.z * 3.7); // every flake falls a little differently
  p.y -= time * (1.6 + k * 1.5);
  p.x += time * (1.1 + k * .8) + sin(time * (1. + k) + p.z) * .35;
  p.z += time * .5 + cos(time * (1.2 + k) + p.x * .5) * .35;
  p = mod(p - eye, BOX) - BOX * .5 + eye;
  vec4 v = viewMatrix * vec4(p, 1.);
  float d = length(v.xyz);
  vA = amount * smoothstep(BOX * .5, BOX * .34, d) * smoothstep(.6, 2., d) * step(k, amount + .02);
  gl_Position = projectionMatrix * v;
  gl_PointSize = clamp((46. + 60. * k) / d, 2., 13.);
}
