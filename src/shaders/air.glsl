// The air thins out with height: how much of the way to a point `up` metres above the camera and `dist` metres away counts for the haze.
float airTo(float up, float dist){
  float a = exp(-max(cameraPosition.y, 0.) / 2600.), d = up / 2600.;
  return dist * a * (abs(d) < .02 ? 1. : (1. - exp(-clamp(d, -9., 60.))) / d);
}
