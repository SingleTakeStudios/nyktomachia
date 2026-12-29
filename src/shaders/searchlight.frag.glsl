varying float y;
varying vec3 n, e;
uniform vec3 c;

void main(){
  float f = pow(abs(dot(normalize(n), normalize(e))), 2.2);
  gl_FragColor = vec4(c * f * (1. - y) * smoothstep(0., .004, y), 1.);
}
