varying vec3 n, e, p;

void main(){
  p = position;
  vec4 m = modelViewMatrix * vec4(position, 1.);
  n = normalMatrix * normal;
  e = -m.xyz;
  gl_Position = projectionMatrix * m;
}
