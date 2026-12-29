varying vec3 w;
uniform float time, alarm, power;

void main(){
  float k = .75 + .25 * sin(w.z * .18 - time * 2.);
  vec3 c = mix(vec3(.16, .85, .9), vec3(.62, .22, 1.3), step(.5, fract(w.y * .23 + .3))) * k * power;
  gl_FragColor = vec4(mix(c, vec3(2.4, .12, .08) * (.35 + .65 * pow(.5 + .5 * sin(time * 5. - w.z * .05), 2.)), alarm), 1.);
}
