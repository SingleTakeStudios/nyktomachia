// Fog that lies on the ground and thins out with height. uMist: density at sea level, 1 / height at which it has thinned to a third, and how much brighter it is than the sky behind it.
uniform vec4 uMist;
vec3 mistCol(vec3 fog){ return mix(fog + vec3(.92, .97, 1.08) * uMist.z, vec3(1.25, .8, .42) * dot(fog, vec3(.35, .5, .15)) + vec3(.12, .072, .03), uMist.w); }
float mistTo(float y, float dist){
  float a = exp(-max(cameraPosition.y, 0.) * uMist.y), b = exp(-max(y, 0.) * uMist.y), d = (max(y, 0.) - max(cameraPosition.y, 0.)) * uMist.y;
  return 1. - exp(-uMist.x * dist * (abs(d) < .02 ? a : (a - b) / d));
}
// towards the sky: `up` is the sine of the angle above the horizon
float mistUp(float up){ return uMist.x <= 0. ? 0. : 1. - exp(-uMist.x / uMist.y * exp(-max(cameraPosition.y, 0.) * uMist.y) / max(up, .004)); }
