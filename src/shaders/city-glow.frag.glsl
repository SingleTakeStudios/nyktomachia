varying vec2 v;

void main(){
  float r = length(v);
  gl_FragColor = vec4(vec3(1.5, .12, .3) * pow(max(1. - r, 0.), 1.6), 1.);
}
