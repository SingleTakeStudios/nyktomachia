uniform float h, k, r;
varying float vA;

void main(){
  vec4 p = modelViewMatrix * vec4(position - vec3(0., (1. - k) * (1. - k) * 30., 0.), 1.);
  vA = k * smoothstep(.4, 1.5, -p.z) * smoothstep(r * 3., r, -p.z);
  gl_PointSize = clamp(h * .05 / max(-p.z, .1), 1., 9.);
  gl_Position = projectionMatrix * p;
}
