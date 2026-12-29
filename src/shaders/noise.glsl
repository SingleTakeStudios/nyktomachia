// Hash, value noise and fractal noise. Any shader can use it with: #include <nykto_noise>
float h21(vec2 p){
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.-2.*f);
  return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y);
}

float vfbm(vec2 p){
  float s = 0., a = .5;
  for(int i=0;i<4;i++){
    s += a*vnoise(p);
    p = p*2.03+17.;
    a *= .5;
  }
  return s;
}
