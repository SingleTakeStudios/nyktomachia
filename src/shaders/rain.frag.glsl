uniform vec3 light;
varying float vA;
void main() {
  if (vA < .01) discard;
  gl_FragColor = vec4(light * 1.1 + vec3(.10, .12, .15), vA * .42);
}
