varying vec2 v;
varying vec2 k;
varying float dist, high;
uniform float time, dens, dark;
uniform vec3 fogC;
#include <nykto_noise>
#include <nykto_mist>

void main(){
  float x = abs(v.x - .5) * 2., clear = 1. - mistTo(high, dist), haze = exp(-pow(dist * dens, 2.)) * clear;
  if (k.y > .5) {
    vec2 p = vec2(v.x * 3. + k.x, v.y * 2.4 - time * 1.9);
    float n = vfbm(p + vfbm(p * 1.7) * .8), body = (1. - x * 1.15) * 1.25 - v.y * 1.05 + (n - .5) * 1.5;
    float a = smoothstep(.08, .5, body) * smoothstep(0., .06, v.y);
    vec3 c = mix(vec3(1., .16, .02), vec3(1., .62, .16), smoothstep(.2, .85, body)) * 1.7;
    if (a < .01) discard;
    gl_FragColor = vec4(c * a * haze, a * .25);
    return;
  }
  vec2 p = vec2(v.x * 2.2 + k.x, v.y * 4.5 - time * .16);
  float n = vfbm(p + vfbm(p * 1.3 + 3.) * .9), a = smoothstep(1., .35, x + (n - .5) * .9) * smoothstep(.22, .62, n + .16) * smoothstep(0., .05, v.y) * pow(max(1. - v.y, 0.), .8) * smoothstep(1., .9, v.y) * .86 * smoothstep(3., 14., dist);
  a *= clear;
  if (a < .01) discard;
  vec3 c = mix(vec3(.018, .017, .02), fogC * .42, .25 + n * .5) + vec3(1., .3, .06) * exp(-v.y * 13.) * .7 * n;
  c = mix(fogC, c, haze);
  gl_FragColor = vec4(c * a, a);
}
