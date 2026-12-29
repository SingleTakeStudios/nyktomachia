varying float y;
varying vec3 n, e, vW;

void main(){
  y = position.y;
  vec4 m = modelViewMatrix * vec4(position,1.);
  vW = (modelMatrix * vec4(position,1.)).xyz;
  n = normalMatrix * normal;
  e = -m.xyz;
  gl_Position = projectionMatrix * m;
}
