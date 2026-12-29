vec2 p = vW.xz;
float h = vW.y, slope = 1. - normalize(vN2).y;
gRough = .95;
float n1 = vfbm(p * .011), n2 = vfbm(p * .09), n3 = vnoise(p * 1.7), dist = length(vW - cameraPosition);
vec3 grass = mix(vec3(.17,.185,.055), vec3(.34,.30,.12), smoothstep(.25,.7,n1)); // sun-dried Aegean scrub
grass = mix(grass, vec3(.47,.40,.22), smoothstep(.5,.75,n2) * .7);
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

vec3 rock = mix(vec3(.23,.21,.19), vec3(.36,.33,.29), n2) * (.75 + .5 * vnoise(vec2(h * .35, n2 * 6.)));
vec3 sand = mix(vec3(.72,.60,.40), vec3(.80,.70,.50), n2);
vec3 col = mix(sand, grass, smoothstep(3.2, 5.2, h + n2 * 1.6));
col = mix(col, rock, smoothstep(.16, .30, slope + n2 * .08));
col = mix(col, vec3(.13,.115,.11) * (.7 + n2), smoothstep(360., 470., h + n1 * 90.));
col = mix(col * vec3(.62,.56,.5), col, smoothstep(.1, 1.1, h)); // wet sand
float urban = 0.;
for (int i = 0; i < TOWN_COUNT; i++) {
  vec2 q = abs(p - uTowns[i].xy) - uTowns[i].zw;
  float w = 1. - smoothstep(-2., 12., max(q.x, q.y));
  urban = max(urban, w * (i == 0 ? 1. : .0));
}

col = mix(col, vec3(.33,.315,.29) * (.85 + .3 * n2), urban * .92);
col *= .88 + .24 * n3 * (1. - smoothstep(40., 160., dist));
vec4 rd = texture2D(uRoad, ((p + HALF_WORLD) / CELL + .5) / float(GRID));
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
  if (s > hw + 3.) {
    yel = isUrb > .5 ? (1. - smoothstep(.09, .09 + aa, abs(abs(rd.x) - .2))) : (1. - smoothstep(.1, .1 + aa, abs(rd.x))) * step(.45, fract(s / 9.));
    mark = 1. - smoothstep(.08, .08 + aa, abs(d - (hw - .5)));
    if (isUrb > .5 && s < hw + 6.) mark = step(.5, fract(rd.x * .8 + .1)) * step(d, hw - .7); // zebra crossing
  }
  tar = mix(tar, vec3(.8), yel * .85 * step(.02, isUrb + 1. - step(s, hw + 7.)));
  tar = mix(tar, vec3(.8), mark * .8);
  col = mix(col, tar, road);
  // lamp pools: street lights sit at regular distances along every urban edge
  float lamp = smoothstep(26., 0., abs(s - 27.)) * smoothstep(24., 2., d);
  gGlow = col * vec3(1., .74, .42) * isUrb * uNight * uPower * (.35 + 2.6 * lamp * lamp);
  gRough = mix(gRough, .78, road);
}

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
diffuseColor.rgb = col;
