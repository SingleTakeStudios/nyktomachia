varying vec4 vF;
varying vec3 vWp;
uniform float uNight, uPower;
#ifdef REAL_CITY
varying float vSky;
uniform float uSnow;
#endif
float gR = .85;
float gM = 0.;
vec3 gE = vec3(0.);

float hh(vec2 p){
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float vnoiseS(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.-2.*f);
  return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);
}
