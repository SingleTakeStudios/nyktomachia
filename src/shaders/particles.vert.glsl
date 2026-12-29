attribute vec4 color;
attribute float size;
varying vec4 c;
uniform float h;

void main(){
  c = color;
  vec4 m = modelViewMatrix * vec4(position,1.);
  gl_Position = projectionMatrix * m;
  gl_PointSize = min(size * h / -m.z, 420.);
}
