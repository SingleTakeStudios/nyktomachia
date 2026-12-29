varying vec3 n, e, m;

void main(){
  vec4 p = modelViewMatrix * vec4(position,1.);
  m = (modelMatrix * vec4(position,1.)).xyz;
  n = normalMatrix * normal;
  e = -p.xyz;
  gl_Position = projectionMatrix * p;
}
