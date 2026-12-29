varying vec3 w;
uniform sampler2D uH;
uniform float time, night, dens, mud;
uniform vec3 sunDir, sunCol, hor, top;
#include <nykto_noise>
#include <nykto_mist>
#include <nykto_air>

float H(ivec2 i){
  return texelFetch(uH, clamp(i, ivec2(0), ivec2(GRID - 1)), 0).r;
}

float ground(vec2 p){
  vec2 f = (p + HALF_WORLD) / CELL;
  ivec2 i = ivec2(floor(f));
  f = fract(f);
  return mix(mix(H(i), H(i+ivec2(1,0)), f.x), mix(H(i+ivec2(0,1)), H(i+ivec2(1,1)), f.x), f.y);
}

void main(){
  vec3 V = cameraPosition - w;
  float dist = length(V);
  V /= dist;
  vec2 p = w.xz;
  bool inside = max(abs(p.x), abs(p.y)) < HALF_WORLD;
  float depth = inside ? w.y - ground(p) : 40.;
  float e = .35, fade = 1. / (1. + dist * .006);
  vec2 q1 = p * .16 + vec2(time*.35, time*.2), q2 = p * .41 - vec2(time*.3, -time*.42), q3 = p * .03 + time * .05;
  #define W(o) (vnoise(q1+(o)*.16) * .55 + vnoise(q2+(o)*.41) * .25 + vnoise(q3+(o)*.03) * 1.2)
  float h0 = W(vec2(0.));
  vec3 N = normalize(vec3((h0 - W(vec2(e,0.))) * fade * .9, e, (h0 - W(vec2(0.,e))) * fade * .9));
  float fr = .03 + .97 * pow(clamp(1. - dot(N, V), 0., 1.), 5.);
  vec3 R = reflect(-V, N);
  vec3 sky = mix(hor, top * .75, smoothstep(0., .6, R.y));
  vec3 deep = mix(vec3(.006,.07,.13), vec3(.05,.07,.07), mud), mid = mix(vec3(.01,.26,.32), vec3(.13,.13,.10), mud), shal = mix(vec3(.16,.60,.56), vec3(.26,.22,.15), mud);
  float light = mix(1., .16, night);
  vec3 c = mix(shal, mid, smoothstep(.3, 5., depth));
  c = mix(c, deep, smoothstep(3., 26., depth));
  c *= light * (.75 + .5 * h0 * .5);
  c = mix(c, sky, clamp(fr + mud * .16, 0., .85));
  c += sunCol * pow(max(dot(R, sunDir), 0.), 240.) * 5. * (1. - night * .6);
  float wave = sin(depth * 2.6 + time * 1.1 + vfbm(p * .08) * 7.);
  float foam = smoothstep(1.7, 0., depth) * smoothstep(.15, .85, wave * .5 + .5 - .25 + vnoise(p * 1.6) * .4);
  foam = max(foam, smoothstep(.35, 0., depth));
  foam = max(foam, smoothstep(.83, .95, vfbm(p * .05 + time * .06)) * .4 * fade);
  foam *= 1. - mud * .75;
  c = mix(c, vec3(.92,.96,.97) * mix(1., .28, night), foam * .85);
  float f = 1. - exp(-pow(airTo(w.y - cameraPosition.y, dist) * dens, 2.));
  c = mix(c, hor, f);
  c = mix(c, mistCol(hor), mistTo(w.y, dist));
  gl_FragColor = vec4(c, clamp(.55 + depth * .16 + foam + fr, 0., 1.) );
  if (depth < -.6) discard;
}
