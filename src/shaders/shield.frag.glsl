varying vec3 n, e, m;
uniform float a;
uniform vec4 hits[RIPPLES];

void main(){
  float f = pow(1. - abs(dot(normalize(n), normalize(e))), 2.);
  vec3 c = vec3(.5,.25,1.) * (f + .06) * a;
  vec2 g = abs(fract(m.xz / 90.) - .5);
  for (int i = 0; i < RIPPLES; i++) {
    float d = distance(m, hits[i].xyz), t = hits[i].w, fade = max(0., 1. - t / 1.1);
    if (fade > 0.) c += (vec3(.45,.6,1.) * exp(-pow((d - t * 330.) / 26., 2.)) + vec3(.8,.5,1.) * exp(-d / 34.) * fade + vec3(.4,.35,1.) * smoothstep(.44, .5, max(g.x, g.y)) * smoothstep(240., 0., d) * .8) * fade * fade;
  }
  gl_FragColor = vec4(c / (1. + max(c.r, max(c.g, c.b)) * 1.6), 1.);
}
