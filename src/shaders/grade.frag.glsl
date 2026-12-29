varying vec2 v;
uniform sampler2D tDiffuse;
uniform float hurt, over, fade, veil, rush, mute;

void main(){
  vec2 c = v - .5;
  float r = dot(c, c);
  vec2 ab = c * r * .035 * over;
  vec3 k = vec3(texture2D(tDiffuse, v + ab).r, texture2D(tDiffuse, v).g, texture2D(tDiffuse, v - ab).b);
  if (rush > .01) {
    vec3 s = k;
    for (int i = 1; i < 7; i++) s += texture2D(tDiffuse, v - c * r * rush * .055 * float(i)).rgb;
    k = s / 7.;
  }
  float l = dot(k, vec3(.3,.59,.11));
  k = min(k, vec3(1.));
  k = mix(vec3(l), k, 1.12 - over * .35);
  k = mix(k, k * vec3(1.04, 1., .95), 1. - l);
  k = mix(k, vec3(l) * vec3(1.15,.8,1.25), over * .35);
  if (mute > .001) { // an old film, in which only their violet keeps its colour
    float own = smoothstep(.10, .30, min(k.r, k.b) - k.g), g = dot(k, vec3(.3,.59,.11));
    k = mix(k, clamp(pow(g, .82) * 1.2 - .02, 0., 1.) * vec3(1.03, 1., .93), mute * (1. - own));
  }
  k *= 1. - r * (.55 + mute * .35);
  k = mix(k, vec3(.55,.02,.03), hurt * smoothstep(.12, .5, r));
  gl_FragColor = vec4(mix(k, vec3(.93,.96,1.), veil) * (1. - fade), 1.);
}
