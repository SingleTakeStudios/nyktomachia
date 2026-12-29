{
  vec3 a = abs(vG);
  vec2 u = a.y > .6 ? vW.xz : a.x > a.z ? vW.zy : vW.xy;
  vec2 c = u / vec2(2.4, 1.8), id = floor(c + vec2(.5 * mod(floor(c.y), 2.), 0.)), f = abs(fract(c + vec2(.5 * mod(floor(c.y), 2.), 0.)) - .5);
  float w = fwidth(u.x) + fwidth(u.y);
  float seam = smoothstep(.5 - .012 - w * .3, .5, max(f.x, f.y)) * smoothstep(1.2, .1, w);
  diffuseColor.rgb *= (.55 + .8 * h21(id)) * (.7 + .6 * vfbm(u * .5)) * (1. - .75 * seam);
}
