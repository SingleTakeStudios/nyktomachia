varying vec3 n, e, o;

void main(){
  vec4 p = modelViewMatrix * vec4(position, 1.);
  o = position;
  n = normalMatrix * normal;
  e = -p.xyz;
  gl_Position = projectionMatrix * p;
}
