varying vec3 n, p;
uniform vec3 sun;
uniform float warmth;

void main(){
  vec3 N = normalize(n), V = normalize(cameraPosition - p);
  float k = pow(clamp(dot(N, V) * -1.35, 0., 1.), 4.5) * smoothstep(-.25, .5, dot(N, sun));
  gl_FragColor = vec4(vec3(.3,.58,1.) * k * 2.4 * mix(.14, 1., warmth), 1.);
}
