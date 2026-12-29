varying vec3 m;
varying float s, k, l;
uniform float time;
uniform vec4 gates[GATES]; // x, z, half width, how far open
uniform vec4 hits[RIPPLES];
#include <nykto_noise>
#include <nykto_mist>

void main(){
  float dist = distance(cameraPosition, m), y = clamp(m.y / TOP, 0., 1.), hole = 0., frame = 0.;
  for (int i = 0; i < GATES; i++) {
    float d = distance(m.xz, gates[i].xy), h = gates[i].z * gates[i].w;
    hole = max(hole, 1. - smoothstep(h * .9, h + .001, d));
    frame = max(frame, step(.01, gates[i].w) * exp(-pow((d - h) / (h * .06 + 1.), 2.)));
  }
  vec3 c;
  if (k >= 0.) { // the ray from a ship down to the wall
    float run = vfbm(vec2(l * 5., k * 9. + time * .9));
    c = vec3(.45, .2, 1.) * pow(1. - abs(l), 1.6) * (.1 + run * .3) * (.35 + k);
  } else {
    vec2 q = vec2(s, m.y);
    float near = exp(-dist / (TOP * .45));
    float slow = vfbm(q * vec2(.0042, .0017) + vec2(time * .02, -time * .1));
    float quick = vfbm(q * vec2(.021, .008) + vec2(slow * 4., -time * .55));
    float veins = pow(1. - abs(2. * slow - 1.), 14.), sparks = pow(1. - abs(2. * quick - 1.), 10.) * near;
    c = vec3(.42, .14, .95) * (.05 + slow * slow * .7) + vec3(.2, .72, 1.) * veins * .5 + vec3(.6, .5, 1.) * sparks * .6;
    c *= mix(.42, 1., near) * mix(1., .1, smoothstep(.5, 1., y));
    c += vec3(.35, .3, 1.) * exp(-max(m.y, 0.) / 26.) * .5; // where it meets the ground
    vec2 g = abs(fract(q / 80.) - .5);
    for (int i = 0; i < RIPPLES; i++) {
      float d = distance(m, hits[i].xyz), t = hits[i].w, fade = max(0., 1. - t / 1.4);
      if (fade > 0.) c += (vec3(.45, .6, 1.) * exp(-pow((d - t * 330.) / 26., 2.)) + vec3(.8, .5, 1.) * exp(-d / 40.) + vec3(.4, .35, 1.) * smoothstep(.44, .5, max(g.x, g.y)) * smoothstep(280., 0., d)) * fade * fade;
    }
    c *= 1. - hole;
    c += vec3(1.2, .8, .3) * frame * mix(1., .06, smoothstep(.45, .9, y)) * (.35 + quick * .6);
  }
  c *= 1. - mistTo(m.y, distance(cameraPosition, m)) * .94;
  gl_FragColor = vec4(c / (1. + max(c.r, max(c.g, c.b)) * .8), 1.);
}
