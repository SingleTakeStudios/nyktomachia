varying vec3 w;

void main(){
  vec4 p = modelMatrix * instanceMatrix * vec4(position, 1.);
  w = p.xyz;
  gl_Position = projectionMatrix * viewMatrix * p;
}
