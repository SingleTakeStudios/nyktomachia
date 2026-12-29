varying vec2 v;
uniform float time, glow;
#include <nykto_noise>

// The matter that circles the hole: `v` runs from -1 to 1, the hole itself fills the inner fifth.
void main(){
  float r = length(v), a = atan(v.y, v.x);
  if (r > 1. || r < .17) discard;
  float turn = a + time * 1.6 / (r + .12) + 3.2 / (r + .2);
  float n = vfbm(vec2(cos(turn), sin(turn)) * (2.2 + r * 5.) + r * 9.);
  float band = smoothstep(.17, .24, r) * pow(1. - r, 1.7), heat = 1. - smoothstep(.18, .7, r);
  vec3 c = mix(vec3(.42, .12, 1.), vec3(1.5, .8, .35), heat) * (.35 + n * 1.7) * band * 1.25 + vec3(1.5, 1.1, .8) * exp(-pow((r - .19) / .014, 2.)) * .9;
  gl_FragColor = vec4(c * glow, 1.);
}
