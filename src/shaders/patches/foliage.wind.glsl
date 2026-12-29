{
  vec2 o = instanceMatrix[3].xz;
  float k = position.y * .012, g = .6 + .4 * sin(wind * .5 + o.x * .02);
  transformed.x += (sin(wind * 1.3 + o.x * .3 + position.z) + .4 * sin(wind * 4.1 + position.x * 5. + o.y)) * k * g;
  transformed.z += sin(wind * 1.7 + o.y * .3 + position.x * 2.) * k * .7 * g;
}
