varying vec3 n, e, o;

void main(){
  o = position;
  n = normalMatrix * normal;
  vec4 m = modelViewMatrix * vec4(position,1.);
  e = -m.xyz;
  gl_Position = projectionMatrix * m;
}
