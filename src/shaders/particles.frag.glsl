varying vec4 c;

void main(){
  float d = length(gl_PointCoord - .5) * 2.;
  float a = smoothstep(1., .15, d);
  if (a < .01) discard;
  gl_FragColor = vec4(c.rgb * a, c.a * a);
}
