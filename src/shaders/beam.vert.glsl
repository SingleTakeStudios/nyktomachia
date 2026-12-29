varying vec2 v;
varying vec3 n, e;

void main(){
  v = uv;
  vec4 m = modelViewMatrix * vec4(position,1.);
  n = normalMatrix * normal;
  e = -m.xyz;
  gl_Position = projectionMatrix * m;
}
