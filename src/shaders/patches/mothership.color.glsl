{
  float r = length(vP.xz), a = atan(vP.z, vP.x), dist = length(vViewPosition);
  float ring = floor(r / 58.), n = max(8., floor(ring * 5.)), cell = a / 6.28318 * n;
  vec2 id = vec2(ring, floor(cell)), f = vec2(fract(r / 58.), fract(cell));
  vec2 w = fwidth(vec2(r / 58., r * a / 58.)) + .012;
  float seam = max(smoothstep(w.x, 0., min(f.x, 1. - f.x)), smoothstep(w.x * 1.2, 0., min(f.y, 1. - f.y))) * smoothstep(.5, .1, w.x);
  diffuseColor.rgb *= (.62 + .75 * h21(id)) * (.75 + .5 * vfbm(vP.xz * .004)) * (1. - .6 * seam);
  float close = smoothstep(.02, .004, max(fwidth(vP.x), fwidth(vP.z)) / 48.);
  vec3 plate = texture2D(plates, vP.xz / 48.).rgb;
  diffuseColor.rgb *= mix(1., .1 + 3.4 * plate.b, close);
  gSlope = vec3(plate.r - .5, 0., .5 - plate.g) * 2.2 * close;
  vec2 q = vec2(r, r * a) / 11.;
  vec2 c = floor(q), g = abs(fract(q) - .5);
  float fine = smoothstep(.9, .2, fwidth(q.x));
  float busy = smoothstep(.46, .7, vfbm(vP.xz * .0065 + 7.));
  float on = step(.80, h21(c + floor(vP.y / 14.) * 3.1)) * busy;
  float dotw = smoothstep(.34, .2, max(g.x, g.y * 1.6));
  vec3 tone = mix(vec3(.62, .22, 1.), vec3(.2, .85, .8), step(.72, h21(c * 1.7)));
  gLamp = tone * on * mix(.045, dotw * .8, fine) * 1.6;
}
