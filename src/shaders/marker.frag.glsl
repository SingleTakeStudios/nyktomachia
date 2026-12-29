varying float y;
uniform float t;

void main(){
  float a = pow(1. - y, 2.) * (.55 + .2 * sin(t * 4.));
  gl_FragColor = vec4(vec3(1.,.62,.16) * a * 2., 1.);
}
