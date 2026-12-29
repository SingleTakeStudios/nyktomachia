varying vec3 d;
uniform vec3 top, hor, sunCol, sunDir;
uniform float time, night, inv, cage, stars, space, twin, high; // high: 0 on the ground, 1 where the air ends
#include <nykto_noise>
#include <nykto_mist>

void main(){
  vec3 v = normalize(d);
  float y = max(v.y, 0.), s = max(dot(v, sunDir), 0.);
  vec3 c = mix(hor, top, pow(smoothstep(-.02, .75, y), .62));
  c += sunCol * (pow(s, 6.) * .13 + pow(s, 60.) * .3) * (1. - night * .7) * (1. - cage * .75);
  c += sunCol * smoothstep(.99935, .9996, s) * mix(14., 2.2, night) * (1. - cage * .85);
  if (twin > .5) { // the second sun, smaller and bluer, a little behind the first
    float t = max(dot(v, normalize(sunDir + vec3(.32, .1, -.22))), 0.);
    c += vec3(.75, .88, 1.) * (smoothstep(.99982, .9999, t) * 7. + pow(t, 90.) * .2) * (1. - night * .8);
  }
  if (space > .5) { // stars all round, and the river of them in the middle
    vec3 a = abs(v); vec2 q = a.y > a.x && a.y > a.z ? v.xz / a.y : a.x > a.z ? v.yz / a.x + 7. : v.xy / a.z + 13.;
    vec2 g = q * 120., id = floor(g); float h = h21(id), belt = exp(-pow(dot(v, normalize(vec3(.35, .8, -.48))) * 3.2, 2.));
    c += step(.985 - belt * .02, h) * smoothstep(.42, .05, length(fract(g) - .5)) * (.4 + 1.6 * fract(h * 917.)) * mix(vec3(.75, .85, 1.), vec3(1., .8, .62), fract(h * 331.));
    c += belt * (vec3(.16, .10, .26) * vfbm(q * 3.) + vec3(.20, .10, .07) * pow(vfbm(q * 5. + 3.), 3.)) * .8;
  } else if (v.y > 0.) {
    vec2 st = v.xz / (v.y + .12) * 90.;
    float star = step(.992, h21(floor(st))) * smoothstep(.45, .1, length(fract(st) - .5));
    c += star * stars * max(night, high) * smoothstep(.05, .3, v.y) * 1.3;
    vec2 q = v.xz / (v.y + .09) * 1.15 + time * .004;
    float f = vfbm(q + vfbm(q * 1.7) * .7);
    float cl = (1. - smoothstep(0., .12, high)) * smoothstep(.47, .78, f) * smoothstep(.015, .2, v.y);
    float lit = clamp((f - vfbm(q + sunDir.xz * .16 + .01)) * 3.2 + .62, 0., 1.4);
    vec3 cc = mix(hor * .62 + top * .2, sunCol * .55 + hor * .5, lit);
    c = mix(c, cc, cl * mix(.88, .5, night));
    // energy veins around the invasion
    float vein = smoothstep(.06, .0, abs(vfbm(q * .8 - time * .012) - .5));
    c += inv * vein * cl * vec3(.5, .12, .85) * .8;
  }
  if (cage > .001) { // the shell of mirrors round the sun, wider than the sun itself
    vec3 X = normalize(cross(vec3(0., 1., 0.), sunDir)), Y = cross(sunDir, X);
    vec2 q = vec2(dot(v, X), dot(v, Y)) / .125;
    float r = length(q);
    if (dot(v, sunDir) > 0. && r < 3.) {
      c += vec3(1., .42, .12) * exp(-max(r - 1., 0.) * 3.) * .2 * cage * smoothstep(.8, 1., r);
      if (r < 1.) {
        vec3 n = vec3(q, sqrt(1. - r * r));
        float s1 = sin(.42), c1 = cos(.42);
        n.xy = mat2(c1, s1, -s1, c1) * n.xy;
        float a = fract(atan(n.x, n.z) / 6.28318 + time * .0015), row = floor(asin(clamp(n.y, -1., 1.)) / 3.14159 * 15. + 7.5), m = max(4., floor(30. * cos((row - 7.) / 15. * 3.14159)));
        vec2 f = vec2(fract(a * m), fract(asin(clamp(n.y, -1., 1.)) / 3.14159 * 15. + 7.5));
        float id = h21(vec2(row, floor(a * m)) + 3.), gap = min(min(f.x, 1. - f.x), min(f.y, 1. - f.y)), there = step(id, cage * .985);
        vec3 hot = mix(vec3(.8, .2, .04) * .7, vec3(1., .5, .2) * 1.9, smoothstep(1., .1, r)), plate = vec3(.022, .017, .024) * (.6 + id) + vec3(1., .38, .1) * pow(1. - n.z, 3.) * .13;
        c = mix(c + hot * .22, mix(hot, plate, smoothstep(.02, .085, gap)), there);
        if (cage > .9) c = mix(c, hot, (1. - there) * .9);
      }
    }
  }
  gl_FragColor = vec4(mix(c, mistCol(mix(hor, top, .18)), mistUp(v.y)), 1.);
}
