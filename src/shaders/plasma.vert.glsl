attribute float along, fan, side;
varying vec3 m;
varying float s, k, l;

void main(){
  m = (modelMatrix * vec4(position, 1.)).xyz;
  s = along;
  k = fan;
  l = side;
  gl_Position = projectionMatrix * viewMatrix * vec4(m, 1.);
}
