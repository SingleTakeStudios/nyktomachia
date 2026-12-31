/** Every shader in the game, loaded as text. `patches/` holds pieces that are inserted into the built-in materials of three.js. Constants such as GRID reach the GLSL through `defines` on the material. */
import {ShaderChunk} from 'three';
import air from './air.glsl?raw';
import fogParsFrag from './patches/fog.pars.frag.glsl?raw';
import fogParsVert from './patches/fog.pars.vert.glsl?raw';
import fogVert from './patches/fog.vert.glsl?raw';
import mist from './mist.glsl?raw';
import noise from './noise.glsl?raw';

(ShaderChunk as Record<string, string>).nykto_noise = noise;
(ShaderChunk as Record<string, string>).nykto_mist = mist; // three.js resolves #include <nykto_noise> from here
// The haze of three.js knows nothing of height. Here it does, for every material: a ship ten kilometres up is clear of it.
Object.assign(ShaderChunk, {
  nykto_air: air,
  fog_pars_vertex: fogParsVert,
  fog_vertex: fogVert,
  fog_pars_fragment: fogParsFrag,
  fog_fragment: ShaderChunk.fog_fragment.replaceAll(
    'vFogDepth',
    'airTo(vFogUp, vFogDepth)',
  ),
});

export {default as atmosphereFrag} from './atmosphere.frag.glsl?raw';
export {default as blastFrag} from './blast.frag.glsl?raw';
export {default as blastVert} from './blast.vert.glsl?raw';
export {default as beamFrag} from './beam.frag.glsl?raw';
export {default as beamVert} from './beam.vert.glsl?raw';
export {default as cityGlowFrag} from './city-glow.frag.glsl?raw';
export {default as cityGlowVert} from './city-glow.vert.glsl?raw';
export {default as cloudsFrag} from './clouds.frag.glsl?raw';
export {default as cloudsVert} from './clouds.vert.glsl?raw';
export {default as copyFrag} from './copy.frag.glsl?raw';
export {default as copyVert} from './copy.vert.glsl?raw';
export {default as deckGlowFrag} from './deck-glow.frag.glsl?raw';
export {default as deckGlowVert} from './deck-glow.vert.glsl?raw';
export {default as domeFrag} from './dome.frag.glsl?raw';
export {default as domeVert} from './dome.vert.glsl?raw';
export {default as earthFrag} from './earth.frag.glsl?raw';
export {default as earthVert} from './earth.vert.glsl?raw';
export {default as forceFieldFrag} from './force-field.frag.glsl?raw';
export {default as forceFieldVert} from './force-field.vert.glsl?raw';
export {default as gradeFrag} from './grade.frag.glsl?raw';
export {default as gradeVert} from './grade.vert.glsl?raw';
export {default as grassFrag} from './grass.frag.glsl?raw';
export {default as grassVert} from './grass.vert.glsl?raw';
export {default as holeDiscFrag} from './hole-disc.frag.glsl?raw';
export {default as holeDiscVert} from './hole-disc.vert.glsl?raw';
export {default as markerFrag} from './marker.frag.glsl?raw';
export {default as markerVert} from './marker.vert.glsl?raw';
export {default as oceanFrag} from './ocean.frag.glsl?raw';
export {default as oceanVert} from './ocean.vert.glsl?raw';
export {default as plasmaFrag} from './plasma.frag.glsl?raw';
export {default as plasmaVert} from './plasma.vert.glsl?raw';
export {default as particlesFrag} from './particles.frag.glsl?raw';
export {default as particlesVert} from './particles.vert.glsl?raw';
export {default as searchlightFrag} from './searchlight.frag.glsl?raw';
export {default as searchlightVert} from './searchlight.vert.glsl?raw';
export {default as shieldFrag} from './shield.frag.glsl?raw';
export {default as shieldVert} from './shield.vert.glsl?raw';
export {default as skyFrag} from './sky.frag.glsl?raw';
export {default as skyVert} from './sky.vert.glsl?raw';
export {default as rainFrag} from './rain.frag.glsl?raw';
export {default as rainVert} from './rain.vert.glsl?raw';
export {default as snowFrag} from './snow.frag.glsl?raw';
export {default as snowVert} from './snow.vert.glsl?raw';
export {default as smokeFrag} from './smoke.frag.glsl?raw';
export {default as snowStillVert} from './snow-still.vert.glsl?raw';
export {default as stillFrag} from './still.frag.glsl?raw';
export {default as stillVert} from './still.vert.glsl?raw';
export {default as smokeVert} from './smoke.vert.glsl?raw';
export {default as sunCoreFrag} from './sun-core.frag.glsl?raw';
export {default as sunCoreVert} from './sun-core.vert.glsl?raw';
export {default as sunHaloFrag} from './sun-halo.frag.glsl?raw';
export {default as sunHaloVert} from './sun-halo.vert.glsl?raw';
export {default as sunShellFrag} from './sun-shell.frag.glsl?raw';
export {default as sunShellVert} from './sun-shell.vert.glsl?raw';
export {default as deckPlatesColor} from './patches/deck-plates.color.glsl?raw';
export {default as facadeReal} from './patches/facade.real.color.glsl?raw';
export {default as facadeColor} from './patches/facade.color.glsl?raw';
export {default as facadePars} from './patches/facade.pars.glsl?raw';
export {default as foliageWind} from './patches/foliage.wind.glsl?raw';
export {default as mothershipColor} from './patches/mothership.color.glsl?raw';
export {default as terrainColor} from './patches/terrain.color.glsl?raw';
export {default as terrainPars} from './patches/terrain.pars.glsl?raw';
