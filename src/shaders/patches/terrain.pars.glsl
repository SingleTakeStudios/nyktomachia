varying vec3 vW;
varying vec3 vN2;
uniform sampler2D uRoad;
uniform float uNight, uPower;
uniform vec4 uCreep[4], uCover;
vec3 gGlow = vec3(0.);
uniform vec4 uTowns[TOWN_COUNT];
float gRough;
#ifdef REAL_CITY
uniform sampler2D uGround;
uniform float uSnow;
#endif
#include <nykto_noise>
