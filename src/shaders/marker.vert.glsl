varying float y;

void main(){
  y = position.y;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
}
