varying vec3 w;
uniform vec3 hor, top, sunCol, sunDir;
uniform float time, night, inv, up;
uniform vec4 gap; // the hole over the map: centre, inner and outer radius
#include <nykto_noise>

void main(){
  float dist = distance(cameraPosition, w), away = length(w.xz - gap.xy);
  vec2 q = w.xz * .00021 + vec2(time * .0011, time * .0004);
  float n = vfbm(q + vfbm(q * 2.3) * .55), fine = vfbm(q * 7.);
  float f = n * .82 + fine * .18, open = 1. - smoothstep(gap.z, gap.w, away);
  float a = smoothstep(mix(.12, .47, open), mix(.34, .66, open), f);
  float lit = clamp((f - vfbm(q + sunDir.xz * .16)) * 2.6 + .6, 0., 1.3);
  vec3 c = mix(hor * .55 + top * .15, sunCol * .5 + hor * .5, lit) * mix(1., .55, night);
  c += inv * vec3(.5, .12, .85) * smoothstep(.05, 0., abs(vfbm(q * .8 - time * .01) - .5)) * .45;
  c = mix(c, hor, 1. - exp(-pow(dist / 42000., 2.)));
  gl_FragColor = vec4(c, a * up);
}
