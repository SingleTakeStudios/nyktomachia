varying vec2 v;

void main(){
  v = position.xz;
  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.);
}
