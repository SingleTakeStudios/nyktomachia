varying vec2 v;

void main(){
  v = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
}
