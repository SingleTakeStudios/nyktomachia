varying vec3 c;
varying float fd;
uniform vec3 light;

void main(){
  gl_FragColor = vec4(c * light, 1.);
}
