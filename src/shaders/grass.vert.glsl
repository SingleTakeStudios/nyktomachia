attribute vec3 off;
uniform sampler2D uH, uR;
uniform vec3 cam;
uniform float time;
uniform vec4 towns[TOWN_COUNT + 1];
#ifdef REAL_CITY
uniform sampler2D uGround;
#endif
varying vec3 c;
varying float fd;
#include <nykto_noise>

float H(ivec2 i){
  return texelFetch(uH, clamp(i, ivec2(0), ivec2(GRID - 1)), 0).r;
}

float ground(vec2 p){
  vec2 f = (p + HALF_WORLD) / CELL;
  ivec2 i = ivec2(floor(f));
  f = fract(f);
  float a = H(i), b = H(i+ivec2(1,0)), d = H(i+ivec2(0,1)), e = H(i+ivec2(1,1));
  return f.x > f.y ? a + (b-a)*f.x + (e-b)*f.y : a + (e-d)*f.x + (d-a)*f.y;
}

#ifdef REAL_CITY
#define LOWEST step(2., h)
#else
#define LOWEST smoothstep(5.2, 6.6, h)
#endif

void main(){
  vec2 p = off.xy + floor((cam.xz - off.xy) / PATCH_SIZE + .5) * PATCH_SIZE;
  float h = ground(p), d = distance(p, cam.xz);
  vec4 r = texture2D(uR, ((p + HALF_WORLD) / CELL + .5) / float(GRID));
  float s = smoothstep(54., 38., d) * smoothstep(.0, 2.5, r.z - mod(r.w, 100.) - 2.) * LOWEST * (1. - smoothstep(330., 380., h));
  s *= smoothstep(.55, .2, abs(ground(p + vec2(2.,0.)) - h) * .5);
#ifdef REAL_CITY
  s *= step(abs(texture2D(uGround, p / (2. * HALF_WORLD) + .5).r * 255. - 1.), .5);
#else
  for (int i = 0; i < TOWN_COUNT + 1; i++) {
    vec2 q = abs(p - towns[i].xy) - towns[i].zw;
    if (i == 0 || i == TOWN_COUNT) s *= smoothstep(6., 14., max(q.x, q.y));
  }
#endif
  float n = vfbm(p * .011), tall = (.55 + off.z * .7) * (.7 + n);
  float a = off.z * 40.;
  mat2 R = mat2(cos(a), -sin(a), sin(a), cos(a));
  vec3 q = position * vec3(1.5, tall, 1.5);
  q.xz = R * q.xz;
  q.x += position.y * (sin(time * 1.7 + p.x * .3 + p.y * .2) * .16 + .06);
  vec3 w = vec3(p.x, h, p.y) + q * s;
  c = mix(vec3(.17,.17,.05), mix(vec3(.38,.35,.12), vec3(.58,.48,.24), n * .6 + off.z * .3), position.y * 1.7);
  fd = d;
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
}
