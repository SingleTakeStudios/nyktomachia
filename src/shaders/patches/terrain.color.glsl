vec2 p = vW.xz;
float h = vW.y, slope = 1. - normalize(vN2).y;
gRough = .95;
float n1 = vfbm(p * .011), n2 = vfbm(p * .09), n3 = vnoise(p * 1.7), dist = length(vW - cameraPosition);
vec3 grass = mix(vec3(.17,.185,.055), vec3(.34,.30,.12), smoothstep(.25,.7,n1)); // sun-dried Aegean scrub
grass = mix(grass, vec3(.47,.40,.22), smoothstep(.5,.75,n2) * .7);
#ifndef REAL_CITY
// patchwork farmland in the east
float farm = smoothstep(1500.,1800.,p.x) * smoothstep(-900.,-600.,p.y) * (1.-smoothstep(1900.,2200.,p.y)) * (1.-smoothstep(3500.,3700.,p.x)) * (1.-smoothstep(.03,.09,slope));
if (farm > 0.) {
  vec2 r = mat2(.94,-.34,.34,.94) * p / vec2(150.,105.);
  vec2 id = floor(r), f = fract(r);
  float k = h21(id);
  vec3 crop = k < .3 ? vec3(.46,.36,.10) : k < .55 ? vec3(.26,.29,.09) : k < .75 ? vec3(.33,.20,.11) : vec3(.40,.36,.15);
  float rows = .82 + .18 * sin((k < .5 ? r.x * 150. : r.y * 105.) * 2.1) * (1. - smoothstep(60.,220.,dist));
  float hedge = smoothstep(.0,.025,min(min(f.x,1.-f.x),min(f.y,1.-f.y)));
  grass = mix(grass, mix(vec3(.07,.13,.03), crop * rows, hedge), farm * .9);
}
#endif

vec3 rock = mix(vec3(.23,.21,.19), vec3(.36,.33,.29), n2) * (.75 + .5 * vnoise(vec2(h * .35, n2 * 6.)));
vec3 sand = mix(vec3(.72,.60,.40), vec3(.80,.70,.50), n2);
vec3 col = mix(sand, grass, smoothstep(3.2, 5.2, h + n2 * 1.6));
col = mix(col, rock, smoothstep(.16, .30, slope + n2 * .08));
col = mix(col, vec3(.13,.115,.11) * (.7 + n2), smoothstep(360., 470., h + n1 * 90.));
col = mix(col * vec3(.62,.56,.5), col, smoothstep(.1, 1.1, h)); // wet sand
float urban = 0.;
#ifdef REAL_CITY
col = mix(grass, rock, smoothstep(.16, .30, slope + n2 * .08)); // no beaches in a city
float gk = floor(texture2D(uGround, (p + (vec2(n3, n2) - .5) * 3.4) / (2. * HALF_WORLD) + .5).r * 255. + .5); // the codes of realcity/map.ts
float steep = smoothstep(.10, .24, slope + n2 * .05), marble = step(2.5, gk) * step(gk, 3.5);
if (gk > 5.5) { // the ice of a river: dark glass with cracks, and what the wind left on it
  float crack = smoothstep(.028, .0, abs(vfbm(p * .045 + n2) - .5)) + .6 * smoothstep(.02, .0, abs(vfbm(p * .16) - .47)) * (1. - smoothstep(60., 200., dist));
  col = mix(vec3(.10,.19,.26) * (.75 + .6 * n2), vec3(.62,.76,.84), clamp(crack, 0., 1.) * .75);
  gRough = .22;
} else if (gk < .5 || gk > 4.5) { // cast paving, patched for decades
  vec2 slab = abs(fract(p * .4) - .5);
  float seam = smoothstep(.47, .5, max(slab.x, slab.y)) * (1. - smoothstep(20., 60., dist));
  col = mix(vec3(.31,.295,.27) * (.78 + .45 * n2) * (1. - .25 * seam), rock, steep * .7);
} else if (gk < 1.5) col = mix(mix(col, vec3(.13,.16,.05) * (.7 + .7 * n2), .35), vec3(.46,.40,.32) * (.7 + .5 * n2), steep);
else if (gk < 2.5) col = mix(vec3(.45,.37,.26) * (.75 + .45 * n2), vec3(.50,.45,.38) * (.65 + .6 * n2), steep);
else if (gk < 3.5) { vec2 slab = abs(fract(p * .7) - .5); col = vec3(.60,.57,.51) * (.8 + .3 * n2) * (1. - .2 * smoothstep(.46, .5, max(slab.x, slab.y)) * (1. - smoothstep(20., 60., dist))); }
else if (slope > .012 && n2 > -1.) col = vec3(.66,.63,.57) * (.82 + .25 * n2) * (.72 + .28 * smoothstep(.0, .3, abs(fract(h / .42) - .5) * 2.)); // the marble tiers of the stadium
else col = mix(vec3(.30,.13,.09), vec3(.14,.27,.12), step(.5, h21(floor(p / 60.)))) * (.8 + .3 * n2);
#else
for (int i = 0; i < TOWN_COUNT; i++) {
  vec2 q = abs(p - uTowns[i].xy) - uTowns[i].zw;
  float w = 1. - smoothstep(-2., 12., max(q.x, q.y));
  urban = max(urban, w * (i == 0 ? 1. : .0));
}

col = mix(col, vec3(.33,.315,.29) * (.85 + .3 * n2), urban * .92);
#endif
col *= .88 + .24 * n3 * (1. - smoothstep(40., 160., dist));
#ifdef REAL_CITY
// blend only between points that belong to the same kind of street: mixing two would invent a third, and saw teeth along the kerb
vec2 rg = (p + HALF_WORLD) / CELL, rf = fract(rg);
ivec2 ri = ivec2(floor(rg));
vec4 rd = vec4(0., 0., 0., texelFetch(uRoad, ivec2(rg + .5), 0).w);
float rsum = 0.;
for (int k = 0; k < 4; k++) {
  ivec2 o = ivec2(k & 1, k >> 1);
  vec4 q = texelFetch(uRoad, ri + o, 0);
  float w = (o.x == 1 ? rf.x : 1. - rf.x) * (o.y == 1 ? rf.y : 1. - rf.y) * step(abs(q.w - rd.w), .01);
  rd.xyz += q.xyz * w;
  rsum += w;
}
rd.xyz /= max(rsum, .001);
float onFoot = step(160., rd.w);
#else
vec4 rd = texture2D(uRoad, ((p + HALF_WORLD) / CELL + .5) / float(GRID));
#endif
float isUrb = step(60., rd.w), hw = mod(rd.w, 100.), d = rd.z, aa = fwidth(d) + .04;
if (d < 30.) {
  float walk = isUrb * (1. - smoothstep(hw + 3.6, hw + 3.6 + aa, d));
  vec2 tile = abs(fract(p * .5) - .5);
  float seam = smoothstep(.46, .49, max(tile.x, tile.y)) * (1. - smoothstep(20., 60., dist));
  col = mix(col, vec3(.50,.48,.44) * (.9 + .2 * n2) * (1. - .25 * seam), walk);
  float curb = isUrb * smoothstep(hw - aa, hw, d) * (1. - smoothstep(hw + .3, hw + .3 + aa, d));
  col = mix(col, vec3(.66), curb);
  float dirt = (1. - isUrb) * (1. - smoothstep(hw + .2, hw + 2.6 + n2 * 2., d));
  col = mix(col, vec3(.36,.29,.20), dirt * .8);
  float road = 1. - smoothstep(hw - .1, hw + aa, d);
  vec3 tar = vec3(.075,.077,.083) * (.8 + .5 * n2 + .25 * n3 * (1. - smoothstep(15., 50., dist)));
  tar *= 1. - .22 * smoothstep(1.1, .3, abs(d - hw * .5)); // tyre-polished lanes
  float s = rd.y, mark = 0., yel = 0.;
#ifdef REAL_CITY
  if (onFoot > .5) { // streets for people
    vec2 q = abs(fract(p * 1.1) - .5);
    tar = vec3(.44,.41,.36) * (.8 + .35 * n2) * (1. - .28 * smoothstep(.42, .48, max(q.x, q.y)) * (1. - smoothstep(15., 45., dist)));
  } else if (hw > 3.4 && s > hw + 3.) {
    if (hw > 4.6) mark = (1. - smoothstep(.07, .07 + aa, abs(rd.x))) * step(.5, fract(s / 6.));
    if (s < hw + 6. && s > hw + 3.4) mark = step(.5, fract(rd.x * .9 + .1)) * step(d, hw - .5);
  }
  if (hw < 3.9 && onFoot < .5) tar *= 1.25;
#else
  if (s > hw + 3.) {
    yel = isUrb > .5 ? (1. - smoothstep(.09, .09 + aa, abs(abs(rd.x) - .2))) : (1. - smoothstep(.1, .1 + aa, abs(rd.x))) * step(.45, fract(s / 9.));
    mark = 1. - smoothstep(.08, .08 + aa, abs(d - (hw - .5)));
    if (isUrb > .5 && s < hw + 6.) mark = step(.5, fract(rd.x * .8 + .1)) * step(d, hw - .7); // zebra crossing
  }
#endif
  tar = mix(tar, vec3(.8), yel * .85 * step(.02, isUrb + 1. - step(s, hw + 7.)));
  tar = mix(tar, vec3(.8), mark * .8);
  col = mix(col, tar, road);
  // lamp pools: street lights sit at regular distances along every urban edge
  float lamp = smoothstep(26., 0., abs(s - 27.)) * smoothstep(24., 2., d);
  gGlow = col * vec3(1., .74, .42) * isUrb * uNight * uPower * (.35 + 2.6 * lamp * lamp);
  gRough = mix(gRough, .78, road);
}

#ifdef REAL_CITY
if (uSnow > .003) { // thin where the ground is steep, worn off in the lanes, and gone in patches as it melts
  float drift = smoothstep(.62, .30, slope) * smoothstep(1.02 - uSnow, 1.32 - uSnow, .30 + n2 * .5 + n1 * .35);
  float lane = (1. - smoothstep(hw - .9, hw + .1, d)) * step(d, 30.), track = smoothstep(1.0, .35, abs(d - hw * .5));
  drift *= 1. - lane * mix(.45, .93, track);
  if (gk > 5.5) drift *= smoothstep(.46, .62, n1 * .7 + n2 * .3);
  col = mix(col, vec3(.66,.71,.78) * (.92 + .1 * n3 + .06 * n2), drift * .94);
  gRough = mix(gRough, .8, drift);
}
#endif

for (int i = 0; i < 4; i++) {
  vec4 k = uCreep[i];
  float q = distance(p, k.xy);
  if (k.w > .01 && q < k.z * 1.25) { // black soil with light running through it
    float edge = q / k.z + (n2 - .5) * .7, on = smoothstep(1., .55, edge) * k.w, vein = smoothstep(.045, .0, abs(vfbm(p * .16 + n2) - .47)) * (1. - smoothstep(90., 260., dist));
    col = mix(col, vec3(.035,.022,.05) * (.6 + n2), on * .92);
    gGlow = gGlow * (1. - on) + vec3(.5,.13,.85) * vein * on * .55;
  }
}

col *= 1. - uCover.w * .72 * smoothstep(uCover.z * 1.06, uCover.z * .9, distance(p, uCover.xy));
#ifdef THEIRS
col = mix(vec3(dot(col, vec3(.3, .55, .15))), col, .35) * THEIRS;
#endif
diffuseColor.rgb = col;
