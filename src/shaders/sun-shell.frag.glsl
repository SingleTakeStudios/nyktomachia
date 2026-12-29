varying vec3 n, e, l;
varying float s, f;
uniform float time;

void main(){
  float d = dot(normalize(n), normalize(e)), r = length(l);
  vec3 back = vec3(1., .5, .18) * 1.6, c = d < 0. ? back * (.5 + .5 * s) : vec3(.03, .024, .036) * (.7 + s) + vec3(1., .42, .12) * pow(1. - d, 4.) * .9 + vec3(.6, .2, 1.) * smoothstep(.16, .08, r) * step(.8, s) * 1.6;
  gl_FragColor = vec4(c, 1.);
}
