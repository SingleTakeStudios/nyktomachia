uniform float time, amount;
uniform vec3 eye;
attribute float tail; // 0 at the lower end of a streak, 1 at the upper
varying float vA;
void main() {
  vec3 p = position;
  float k = fract(p.x * 7.13 + p.z * 3.7);
  vec3 fall = vec3(-3.2, -24. - k * 7., 1.6);
  p += fall * time;
  p = mod(p - eye, BOX) - BOX * .5 + eye;
  p -= fall * tail * .034;
  vec4 v = viewMatrix * vec4(p, 1.);
  float d = length(v.xyz);
  vA = amount * smoothstep(BOX * .5, BOX * .3, d) * smoothstep(.8, 3., d) * step(k, amount + .02) * (.2 + .8 * (1. - tail));
  gl_Position = projectionMatrix * v;
}
