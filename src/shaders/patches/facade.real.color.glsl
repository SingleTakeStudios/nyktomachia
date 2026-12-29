// The real cities: apartment blocks with balconies, shutters and awnings over closed shops, old houses, offices, stone and marble.
{
  float k = vF.z, sd = vF.w;
  vec2 uv = vF.xy;
  vec3 V = normalize(vWp - cameraPosition);
  float dist = length(vWp - cameraPosition), grime = vnoiseS(vWp.xz * .23 + vWp.y * .11) * .6 + vnoiseS(vWp.xz * 1.9 + vWp.y * .7) * .4;
  vec3 skyR = mix(vec3(.10,.17,.24), vec3(.34,.50,.62), clamp(V.y * -.5 + .55 + sin(vWp.x * .05 + vWp.z * .07 + vWp.y * .11) * .18, 0., 1.)) * mix(1., .15, uNight);
  vec3 base = diffuseColor.rgb;
  vec2 px = fwidth(uv); // before any branch, where it is still defined
  if (k < 4.5 && k > .5) {
    bool front = k > 2.5 && k < 3.5, old = k < 1.5;
    float gf = old ? 3.6 : 4.;
    base *= .80 + .24 * grime;
    base *= 1. - .22 * smoothstep(.6, 1., vnoiseS(vec2(uv.x * 1.3, uv.y * .08) + sd)); // rain streaks
    if (uv.y < gf && !old && k > 2.5) {
      float wide = 4.6, id = floor(uv.x / wide) + sd * 3.1, r = hh(vec2(id, 7.));
      vec2 f = vec2(fract(uv.x / wide), uv.y);
      vec2 aa = vec2(px.x / wide, px.y) + .002;
      float bay = smoothstep(.05, .05 + aa.x, f.x) * (1. - smoothstep(.95 - aa.x, .95, f.x)) * smoothstep(.12, .12 + aa.y, f.y) * (1. - smoothstep(2.95, 2.95 + aa.y, f.y)) * (front ? 1. : step(.6, r));
      vec3 shut = mix(vec3(.34,.35,.36), mix(vec3(.16,.22,.3), vec3(.36,.31,.25), hh(vec2(id, 1.))), step(.5, hh(vec2(id, 2.)))) * (.72 + .28 * smoothstep(.2, .5, abs(fract(uv.y * 8.) - .5)) );
      vec2 g = uv * vec2(.9, 1.3) + id * 3.7; // spray paint on the roller shutters
      float n = vnoiseS(g * 1.6), tag = smoothstep(.52, .56, n) * (1. - smoothstep(.66, .70, n)) + smoothstep(.72, .75, vnoiseS(g * 3.1 + 9.));
      vec3 ink = .5 + .5 * cos(6.283 * (hh(vec2(id, 5.)) + floor(vnoiseS(g * .8) * 3.) * .31 + vec3(0., .33, .67)));
      shut = mix(shut, ink * .55, tag * step(.35, hh(vec2(id, 4.))) * step(f.y, 2.5) * .85);
      float open = step(.72, r);
      vec3 disp = skyR * .7 + vec3(.12,.10,.07) * vnoiseS(uv * 1.5 + id);
      base = mix(base * .92, mix(shut, disp, open), bay);
      gR = mix(.85, mix(.6, .15, open), bay);
      float lit = open * step(1. - .7 * uPower, hh(vec2(id, 11.)));
      gE = bay * lit * vec3(1.,.74,.42) * .75 * uNight * (.4 + vnoiseS(uv * 2. + id));
      float sign = step(3.12, f.y) * step(f.y, 3.72) * step(.1, f.x) * step(f.x, .9) * step(.55, hh(vec2(id, 8.))) * (front ? 1. : 0.);
      base = mix(base, .12 + .5 * (.5 + .5 * cos(6.283 * (hh(vec2(id, 6.)) + vec3(.1, .4, .7)))), sign * .8);
      gE += sign * lit * base * 2.2 * uNight;
    } else {
      float bw = old ? 2.9 : 3.3, fh = old ? 3.4 : 3.1;
      vec2 c = vec2(uv.x / bw, (uv.y - (old ? .3 : gf)) / fh), id = floor(c), f = fract(c), aa = px / vec2(bw, fh) + .001;
      float far = smoothstep(.22, .7, max(aa.x, aa.y)), r = hh(id + sd * 3.7), r2 = hh(id * 1.7 + sd), balc = front ? step(.22, hh(vec2(floor(id.x / 2.), sd))) : 0.;
      vec2 lo = balc > .5 ? vec2(.14, .02) : vec2(.32, .30), hi = balc > .5 ? vec2(.86, .76) : vec2(.68, .76);
      if (old) { lo = vec2(.33, .22); hi = vec2(.67, .78); }
      vec2 e = smoothstep(lo - aa, lo + aa, f) * (1. - smoothstep(hi - aa, hi + aa, f));
      float win = mix(e.x * e.y, .26, far);
      vec3 glass = skyR * (.7 + .5 * r);
      float frame = 1. - smoothstep(.0, .035 + aa.x, abs(f.x - .5));
      glass = mix(glass, vec3(.62), frame * (1. - far) * .8);
      float roll = r2 < .55 ? (r2 < .3 ? 0. : .25 + r2) : 1., top = hi.y - (hi.y - lo.y) * (1. - roll); // rolled-down blinds
      vec3 blind = mix(vec3(.72,.69,.62), mix(vec3(.30,.22,.15), vec3(.55,.60,.58), step(.5, hh(vec2(sd, 3.)))), step(.5, hh(vec2(sd, 2.)))) * (.8 + .2 * step(.4, fract(uv.y * 11.)));
      float shutter = step(top, f.y) * step(roll, .99) ;
      if (old) { shutter = step(.13, abs(f.x - .5)) + step(.6, r2); blind = mix(vec3(.05,.20,.16), mix(vec3(.08,.18,.33), vec3(.26,.14,.08), step(.6, hh(vec2(sd, 5.)))), step(.4, hh(vec2(sd, 4.)))) * (.8 + .2 * step(.5, fract(uv.y * 9.))); shutter = min(shutter, 1.); }
      vec3 pane = mix(glass, blind, shutter * (1. - far * .5));
      base = mix(base, pane, win);
      gR = mix(.88, mix(.16, .7, shutter), win);
      gM = win * .2 * (1. - shutter);
      float lit = step(1. - .40 * uPower, hh(id * 1.7 + sd * 1.3)) * uNight * (1. - shutter * .85);
      gE = mix(vec3(1.,.70,.36), vec3(.72,.86,1.), step(.8, r)) * lit * win * (.45 + .7 * r);
      if (balc > .5) { // the shade under the slab above, and the edge of the slab
        base *= 1. - .42 * smoothstep(.55, .98, f.y) * (1. - far * .5);
        base = mix(base, vec3(.80,.77,.71) * (.8 + .2 * grime), step(.955, f.y) * (1. - far * .4));
        float para = (1. - smoothstep(.29, .29 + aa.y, f.y)) * smoothstep(60., 110., dist); // far away the railing is only painted
        vec3 rail = mix(diffuseColor.rgb * 1.02, vec3(.32,.36,.38), step(.5, hh(vec2(sd, 12.))));
        base = mix(base, rail, para * .85);
        gE *= 1. - para * .8;
        float aw = step(.62, hh(id.yy * 2.3 + sd)) * smoothstep(60., 110., dist) * step(.62, f.y) * step(f.y, .95);
        base = mix(base, mix(vec3(.62,.55,.40), mix(vec3(.12,.28,.18), vec3(.55,.26,.10), step(.5, hh(vec2(sd, 14.)))), step(.4, hh(vec2(sd, 13.)))), aw * .9);
      }
      if (old) base = mix(base, vec3(.92,.88,.78), step(.93, f.y) * .7 * (1. - far));
    }
  } else if (k > 4.5 && k < 5.5) { // flat roofs: patched concrete and silver waterproofing
    float p = hh(vec2(sd, 1.));
    base = mix(base, p < .3 ? vec3(.62,.63,.62) : p < .5 ? vec3(.44,.25,.18) : base, .55) * (.70 + .5 * grime);
    vec2 q = abs(fract(uv * .33) - .5);
    base *= 1. - .16 * smoothstep(.47, .5, max(q.x, q.y));
  } else if (k > 5.5 && k < 6.5) { // offices: bands of tinted glass
    vec2 c = vec2(uv.x / 1.6, (uv.y - .4) / 3.4), id = floor(c), f = fract(c), aa = px / vec2(1.6, 3.4) + .001;
    float far = smoothstep(.3, .9, max(aa.x, aa.y)), band = smoothstep(.24, .24 + aa.y, f.y) * (1. - smoothstep(.94 - aa.y, .94, f.y)), bar = mix(smoothstep(.03, .03 + aa.x, f.x) * (1. - smoothstep(.97 - aa.x, .97, f.x)), .9, far), win = band * bar;
    base = mix(base * (.75 + .25 * grime), skyR * mix(vec3(.55,.75,.8), vec3(.85,.7,.5), step(.6, hh(vec2(sd, 2.)))) * (.75 + .35 * hh(id + sd)), win);
    gR = mix(.7, .1, win);
    gM = win * .45;
    gE = vec3(.85,.92,1.) * step(1. - .3 * uPower, hh(floor(id * vec2(.34, 1.)) + sd)) * uNight * win * .55;
  } else if (k > 6.5 && k < 7.5) { // dressed stone with tall arched windows
    vec2 c = vec2(uv.x / 4.4, uv.y / 5.2), id = floor(c), f = fract(c), aa = px / vec2(4.4, 5.2) + .001;
    vec2 b = vec2(uv.x / 1.1 + .5 * mod(floor(uv.y / .5), 2.), uv.y / .5);
    vec2 j = abs(fract(b) - .5);
    base *= (.84 + .2 * grime) * (.93 + .12 * hh(floor(b))) * (1. - .22 * smoothstep(.46, .5, max(j.x, j.y)) * (1. - smoothstep(25., 70., dist)));
    float arch = length(vec2((f.x - .5) * 4.4, max(0., (f.y - .62) * 5.2))), win = (1. - smoothstep(.62, .62 + aa.x * 4., arch)) * smoothstep(.2, .2 + aa.y, f.y);
    base = mix(base, skyR * .55, win);
    gR = mix(.85, .25, win);
    gE = vec3(1.,.66,.32) * win * uNight * uPower * .5 * step(.4, hh(id + sd));
  } else if (k > 7.5 && k < 8.5) { // clay tiles
    float w = abs(fract(uv.x * 3.6) - .5) * 2., near = 1. - smoothstep(20., 70., dist);
    base *= (.72 + .45 * grime) * mix(1., .55 + .6 * w, near) * mix(1., .8 + .2 * step(.18, fract(uv.y * 2.4)), near);
  } else if (k > 8.5 && k < 9.5) { // iron railings
    if (uv.y < .86 && fract(uv.x * 8.) > .24) discard;
    gR = .5;
  } else if (k > 9.5 && k < 10.5) { // awnings
    base *= (.82 + .25 * grime) * mix(1., .72, step(.5, fract(uv.x * 1.6)) * step(.5, hh(vec2(sd, 9.))));
  } else if (k > 13.5) { // theirs: grown rather than built, in rings, with a light behind some of the scales
    vec2 c = vec2(uv.x / 1.7 + .5 * mod(floor(uv.y / 1.5), 2.), uv.y / 1.5), id = floor(c), f = fract(c) - .5; float near = 1. - smoothstep(40., 190., dist), r = length(f * vec2(1., 1.08)), cell = smoothstep(.5, .36, r);
    base *= (.72 + .4 * grime) * mix(1., .62 + .5 * cell, near) * (.92 + .12 * hh(id));
    float on = step(.80, hh(id + sd * 1.7)) * step(1.6, uv.y), glow = on * mix(.3, smoothstep(.34, .22, r), near), seam = smoothstep(.10, .0, abs(fract(uv.y / 9.) - .5)) * step(.6, hh(vec2(sd, floor(uv.y / 9.))));
    base = mix(base, vec3(.05, .04, .06), smoothstep(.36, .30, r) * on * near * .8); gR = .55; gM = .12;
    vec3 lamp = mix(vec3(1., .62, .26), vec3(.35, .95, .88), step(.62, hh(vec2(sd, 4.)))); gE = lamp * (glow * (.25 + .95 * uNight) + seam * .18 * (.4 + uNight)) * (.25 + .75 * uPower);
  } else if (k > 12.5) { // the quay: big worn blocks, green where the water reaches
    vec2 c = vec2(uv.x / 1.8 + .5 * mod(floor(vWp.y / .62), 2.), vWp.y / .62), j = abs(fract(c) - .5);
    base *= (.70 + .4 * grime) * (.9 + .2 * hh(floor(c))) * (1. - .3 * smoothstep(.46, .5, max(j.x, j.y)) * (1. - smoothstep(20., 60., dist)));
    base = mix(base, vec3(.10,.13,.08) * (.6 + grime), smoothstep(1.1, .2, vWp.y));
  } else if (k > 11.5) { // Roman and Byzantine masonry: rubble in mortar, with belts of brick in some
    float row = floor(uv.y / .34), near = 1. - smoothstep(25., 80., dist);
    vec2 c = vec2(uv.x / .62 + .37 * hh(vec2(row, sd)) + .5 * mod(row, 2.), uv.y / .34), j = abs(fract(c) - .5);
    float belt = step(500., sd) * step(.72, fract(uv.y / 2.1));
    vec3 stone = base * (.62 + .5 * grime) * mix(1., (.78 + .44 * hh(floor(c))) * (1. - .34 * smoothstep(.38, .5, max(j.x, j.y))), near);
    vec2 b = vec2(uv.x / .34 + .5 * mod(floor(uv.y / .085), 2.), uv.y / .085), q = abs(fract(b) - .5);
    vec3 brick = vec3(.36,.15,.085) * (.75 + .5 * grime) * mix(1., .85 + .3 * hh(floor(b)) - .3 * smoothstep(.3, .5, q.y), near);
    base = mix(stone, brick, belt);
    gR = .92;
  } else if (k > 10.5) { // Pentelic marble, honey-coloured with age
    base = mix(vec3(.80,.74,.62), vec3(.66,.52,.34), smoothstep(.35, .8, grime)) * (.82 + .3 * vnoiseS(vWp.xy * 3.1 + vWp.z * 2.7));
    gR = .62;
  }
  if (uSnow > .003) base = mix(base, vec3(.68,.73,.80) * (.9 + .16 * grime), smoothstep(.45, .8, vSky) * smoothstep(1. - uSnow, 1.25 - uSnow, .3 + grime * .6) * .93); // roofs and ledges
  diffuseColor.rgb = base;
  gE += diffuseColor.rgb * vec3(1.,.74,.42) * uNight * uPower * .5 * exp(-max(uv.y - 1., 0.) * .2) * step(.5, k) * step(k, 7.5);
}
