uniform vec3 light;
varying float vA;
void main() {
  float a = smoothstep(.5, .12, length(gl_PointCoord - .5)) * vA;
  if (a < .01) discard;
  gl_FragColor = vec4(light * 1.5 + .12, a);
}
