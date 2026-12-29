#ifdef USE_FOG
uniform vec3 fogColor;
varying float vFogDepth;
varying float vFogUp;
#ifdef FOG_EXP2
uniform float fogDensity;
#else
uniform float fogNear, fogFar;
#endif
#include <nykto_air>
#endif
