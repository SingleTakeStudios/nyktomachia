varying vec2 v;
varying vec3 n, p;
uniform sampler2D day, detail, clouds;
uniform vec3 sun;
uniform float time, warmth;

void main(){
  vec3 c = texture2D(day, v).rgb;
  vec2 q = vec2((v.x * 360. - 180. - DETAIL_LON) / DETAIL_LON_SPAN, (v.y * 180. - 90. - DETAIL_LAT) / DETAIL_LAT_SPAN);
  vec2 e = smoothstep(vec2(0.), vec2(.12), q) * smoothstep(vec2(0.), vec2(.12), 1. - q);
  c = mix(c, texture2D(detail, q).rgb, e.x * e.y);
  vec3 N = normalize(n), V = normalize(cameraPosition - p);
  float sea = smoothstep(.0, .03, c.b - c.r * 1.1), l = dot(N, sun), lit = smoothstep(-.12, .35, l);
  c = mix(c * vec3(.86,.84,.8), c * 1.6 + vec3(.004,.03,.075), sea);
  float cl = texture2D(clouds, v + vec2(time * .0006, 0.)).r;
  float near = smoothstep(130., 260., length(cameraPosition));
  float shade = texture2D(clouds, v + vec2(time * .0006 - .0012, .0006)).r;
  c *= 1. - shade * .35 * near;
  c += sea * vec3(1.,.9,.7) * pow(max(dot(N, normalize(sun + V)), 0.), 50.) * .16;
  c = mix(c, vec3(.95), cl * mix(.45, .9, near));
  float rim = pow(1. - max(dot(N, V), 0.), 3.2);
  gl_FragColor = vec4(min(c, vec3(.5)) * lit * 1.35 + vec3(.25,.5,1.) * rim * lit * .9 + c * .012, 1.);
  gl_FragColor.rgb *= mix(vec3(.10, .05, .055), vec3(1.), warmth);
}
