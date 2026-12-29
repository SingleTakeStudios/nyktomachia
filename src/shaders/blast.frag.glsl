varying vec3 n, e, p;
uniform float fade, time;
uniform vec3 color;
#include <nykto_noise>

// A ball of light that is brightest at its edge, with fire crawling over it.
void main(){
  float rim = 1. - abs(dot(normalize(n), normalize(e)));
  float f = vfbm(p.xy * 5. + p.z * 3. + time * 1.5);
  gl_FragColor = vec4(color * (pow(rim, 2.6) * smoothstep(1., .86, rim) * 1.5 + pow(1. - rim, 2.) * .35 * fade) * (.45 + f * 1.1) * fade, 1.);
}
