attribute vec3 at;
attribute vec4 size;
varying vec2 v;
varying vec2 k;
varying float dist, high;
uniform float time;

void main(){
  vec2 d = cameraPosition.xz - at.xz;
  float l = max(length(d), .01);
  vec3 side = vec3(d.y, 0., -d.x) / l;
  v = vec2(position.x + .5, position.y);
  k = size.zw;
  float lean = size.w > .5 ? 0. : pow(position.y, 1.5) * size.y * .3;
  vec3 w = at + (size.w > .5 ? vec3(d.x, 0., d.y) / l * min(size.x * .5, l * .4) : vec3(0.)) + side * position.x * size.x * (size.w > .5 ? 1. : .55 + position.y * 1.5) + vec3(lean, position.y * size.y, lean * .45);
  high = w.y;
  dist = length(cameraPosition - w);
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
}
