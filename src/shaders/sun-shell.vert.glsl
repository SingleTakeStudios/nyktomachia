attribute vec3 mid;
attribute float seed;
uniform float k, time;
varying vec3 n, e, l;
varying float s, f;

void main(){
  s = seed;
  f = smoothstep(seed * .8, seed * .8 + .2, k);
  l = (position - mid) / 9.;
  vec3 d = normalize(mid);
  float a = (1. - f) * (2.2 + seed * 3.) + time * .01;
  mat2 R = mat2(cos(a), -sin(a), sin(a), cos(a));
  vec3 q = mid * (1. + (1. - f) * (.5 + seed * 2.4)) + (position - mid) * .93;
  q.xz = R * q.xz;
  d.xz = R * d.xz;
  n = normalMatrix * d;
  vec4 m = modelViewMatrix * vec4(q, 1.);
  e = -m.xyz;
  gl_Position = projectionMatrix * m;
}
