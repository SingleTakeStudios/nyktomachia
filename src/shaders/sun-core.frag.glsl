varying vec3 n, e, o;
uniform float time;
#include <nykto_noise>

void main(){
  float f = max(dot(normalize(n), normalize(e)), 0.);
  vec3 q = normalize(o);
  float g = vfbm(q.xy * 9. + q.z * 5. + time * .05) + .5 * vfbm(q.yz * 21. - time * .08);
  gl_FragColor = vec4(mix(vec3(1., .3, .05), vec3(1., .72, .36), clamp(g * 1.1 * (.35 + f), 0., 1.)) * (1.1 + 2.2 * f), 1.);
}
