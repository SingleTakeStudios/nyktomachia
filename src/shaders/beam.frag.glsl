varying vec2 v;
varying vec3 n, e;
uniform float t;

void main(){
  float f = pow(abs(dot(normalize(n), normalize(e))), 1.6);
  float b = .6 + .4 * sin(v.y * 90. - t * 9.) * sin(v.y * 31. + t * 4.);
  gl_FragColor = vec4(mix(vec3(.24,.95,.9), vec3(.7,.3,1.), v.y) * f * b * .8, 1.);
}
