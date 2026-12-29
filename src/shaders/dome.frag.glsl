// A Warden's shield: amber glass that shows its hexagons where it is seen edge-on, and all of them when it stops a bullet.
varying vec3 n, e, o;
uniform float t, hit;

float hex(vec2 p){
  p.x *= 1.1547;
  p.y += mod(floor(p.x), 2.) * .5;
  p = abs(fract(p) - .5);
  return abs(max(p.x * 1.5 + p.y, p.y * 2.) - 1.);
}

void main(){
  float f = pow(1. - abs(dot(normalize(n), normalize(e))), 2.5);
  vec2 q = vec2(atan(o.z, o.x) * 5.1, o.y * 7.);
  float g = 1. - smoothstep(.03, .11, hex(q)), band = smoothstep(.12, 0., abs(fract(o.y * .5 - t * .22) - .5));
  float a = f * .55 + g * (f * .7 + hit * .5 + band * .25) + hit * .1 + .015;
  gl_FragColor = vec4(vec3(1., .66, .2) * a, 1.);
}
