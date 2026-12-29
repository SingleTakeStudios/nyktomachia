varying vec3 n, e, o;
uniform float t, k;

// A glass bell: clear in the middle, pale at the rim, with the marks of a clock face that no hand passes any more.
void main(){
  float f = pow(1. - abs(dot(normalize(n), normalize(e))), 3.);
  float a = atan(o.x, o.z) / 6.2831853, h = o.y;
  float minute = smoothstep(.42, .5, abs(fract(a * 60.) - .5)) * smoothstep(.05, .0, abs(h - .10)) * .5;
  float hour = smoothstep(.47, .5, abs(fract(a * 12.) - .5)) * smoothstep(.12, .0, abs(h - .13));
  float band = smoothstep(.006, .0, abs(h - .02)) + .5 * smoothstep(.004, .0, abs(h - .2));
  float tick = smoothstep(.012, .0, abs(fract(a - floor(t) / 60. + .5) - .5)) * smoothstep(.2, .0, h);
  float v = f * .55 + .035 + minute + hour * .8 + band * .6 + tick * .5;
  gl_FragColor = vec4(mix(vec3(.62, .80, .95), vec3(1., .86, .55), clamp(minute + hour + band, 0., 1.)), clamp(v, 0., .85) * k);
}
