varying vec2 v;
uniform float time;
#include <nykto_noise>

void main(){
  float n = vfbm(v * .35 + vec2(0., time * .4)), l = smoothstep(.06, .0, abs(fract(v.y * .5 - time * .3) - .5));
  gl_FragColor = vec4(vec3(.42, .16, .95) * (.35 + n) + vec3(.2, .8, 1.) * l * .5, .93);
}
