{
  float k = vF.z;
  vec2 uv = vF.xy;
  vec3 V = normalize(vWp - cameraPosition);
  float dist = length(vWp - cameraPosition);
  diffuseColor.rgb *= .94 + .06 * hh(floor(vWp.xz * 2.) + floor(vWp.y * 2.));
  vec3 skyR = mix(vec3(.10,.17,.24), vec3(.34,.50,.62), clamp(V.y * -.5 + .55 + sin(vWp.x * .05 + vWp.z * .07 + vWp.y * .11) * .18, 0., 1.)) * mix(1., .15, uNight);
  if (k > .5 && k < 1.5) {
    vec2 cell = vec2(4.3, 3.3);
    vec2 id = floor(uv / cell), f = fract(uv / cell);
    vec2 aa = fwidth(uv / cell) + .001;
    float far = smoothstep(.25, .8, max(aa.x, aa.y));
    vec2 lo = vec2(.37,.24), hi = vec2(.63,.74);
    vec2 e = smoothstep(lo - aa, lo + aa, f) * (1. - smoothstep(hi - aa, hi + aa, f));
    float gap = step(.34, hh(id * 2.3 + vF.w * 1.3));
    float win = mix(e.x * e.y, .24, far) * gap; // some bays are plain wall
    float r = hh(id + vF.w * 3.7);
    vec3 glass = skyR * (.75 + .5 * r);
    glass = mix(glass, vec3(.75,.7,.62) * .5, step(.72, r) * step(.55, f.y)); // blinds
    float lit = step(1. - .48 * uPower, hh(id * 1.7 + vF.w)) * uNight;
    vec3 warm = mix(vec3(1.,.72,.38), vec3(.75,.88,1.), step(.8, r));
    diffuseColor.rgb = mix(diffuseColor.rgb, glass, win);
    gR = mix(.85, .16, win);
    gM = win * .25;
    gE = warm * lit * win * (.5 + .7 * r);
    { // a pair of painted shutters, some of them closed
      vec2 q = vec2(abs(f.x - .5), f.y);
      float shut = step(.8, hh(id + vF.w)), a = smoothstep(shut > .5 ? -.1 : .13, shut > .5 ? -.09 : .14, q.x) * (1. - smoothstep(.26 - shut * .13, .27 - shut * .13, q.x)) * step(.22, q.y) * step(q.y, .76) * (1. - far * .6) * gap;
      vec3 paint = mix(vec3(.02,.12,.42), mix(vec3(.05,.22,.3), vec3(.09,.17,.1), step(.5, hh(vec2(vF.w, 5.)))), step(.6, hh(vec2(vF.w, 2.)))) * (.8 + .2 * step(.5, fract(uv.y * 9.)));
      diffuseColor.rgb = mix(diffuseColor.rgb, paint, a);
      gE *= 1. - a;
      gR = mix(gR, .6, a);
    }
    diffuseColor.rgb *= 1. - .3 * smoothstep(.17, .2, f.y) * (1. - smoothstep(.2, .235, f.y)) * (1. - far) * gap * step(abs(f.x - .5), .17); // sills
  } else if (k > 1.5) {
    float y = uv.y - 3.;
    vec2 f = vec2(fract(uv.x / 5.), y);
    float bay = step(.06, f.x) * step(f.x, .94) * step(.5, y) * step(y, 3.1);
    float id = floor(uv.x / 5.) + vF.w;
    vec3 disp = mix(vec3(.85,.5,.3), vec3(.3,.6,.7), hh(vec2(id, 3.))) * (.35 + .5 * vnoiseS(uv * 1.5 + id));
    diffuseColor.rgb = mix(diffuseColor.rgb, mix(skyR, disp, .45), bay);
    gR = mix(.8, .15, bay);
    gE = bay * (disp + .25) * mix(.05, .55 * uPower, uNight);
    float sign = step(3.2, y) * step(y, 3.5) * step(.12, f.x) * step(f.x, .88);
    gE += sign * vec3(1.,.78,.45) * mix(.08, 1.1 * uPower, uNight);
  }
  gE += diffuseColor.rgb * vec3(1.,.74,.42) * uNight * uPower * .5 * exp(-max(vWp.y - 8., 0.) * .16);
}
