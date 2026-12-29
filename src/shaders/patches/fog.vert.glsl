#ifdef USE_FOG
vFogDepth = - mvPosition.z;
vFogUp = dot(viewMatrix[1].xyz, mvPosition.xyz);
#endif
