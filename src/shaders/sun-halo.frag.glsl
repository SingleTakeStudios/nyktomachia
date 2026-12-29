varying vec2 v;
uniform float k;

void main(){
  float r = length(v);
  gl_FragColor = vec4(vec3(1., .5, .2) * exp(-max(r - .9, 0.) * 1.15) * smoothstep(7., 4., r) * mix(.85, .16, k), 1.);
}
