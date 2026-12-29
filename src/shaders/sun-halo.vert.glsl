varying vec2 v;

void main(){
  v = position.xy / 100.;
  vec4 c = modelViewMatrix * vec4(0.,0.,0.,1.);
  gl_Position = projectionMatrix * (c + vec4(position.xy, 0., 0.));
}
