// The look of a loose sheet of wax: the toy's own colours show through where it lies on the toy, as they do in the whole
// coat; it is white where it has lifted and brightest at the broken edge. The part of the coat that has not broken into sheets is drawn on the toy itself, by wax-glsl.js.
import * as T from '../lib/three.js';
import { WAX_NOISE } from './wax-glsl.js';
import { scene } from './scene.js';

const HEAD = `
varying float vDeep;varying float vVeil;varying vec3 vAt;varying vec3 vWaxCol;uniform float uFrost;
${WAX_NOISE}
`;

/** @param {T.MeshPhysicalMaterial} toy the look of the toy it came off @returns {T.MeshPhysicalMaterial} */
export function sheetMat(toy) {
  const m = new T.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.42,
    clearcoat: 0.3,
    clearcoatRoughness: 0.28,
    envMap: scene.environment,
    envMapIntensity: toy.envMapIntensity,
    color: toy.color,
    map: toy.map,
  });
  const frost = { value: 0 };
  m.userData.frost = frost;
  m.customProgramCacheKey = () => 'wax-sheet';
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uFrost = frost;
    sh.vertexShader =
      'attribute vec2 aSheet;attribute vec3 aAt;attribute vec3 aWaxCol;varying float vDeep;varying float vVeil;varying vec3 vAt;varying vec3 vWaxCol;\n' +
      sh.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvDeep=aSheet.x;vVeil=aSheet.y;vAt=aAt;vWaxCol=aWaxCol;',
      );
    sh.fragmentShader =
      HEAD +
      sh.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          vec3 wax=vWaxCol;
          float bite=wxNoise(vAt*30.),vary=smoothstep(.25,.75,wxNoise(vAt*7.+3.7)),aa=max(length(fwidth(vAt))*.6,1e-5);
          // vDeep: how far in from the broken edge; below 0 on the broken side itself
          float edge=exp(-max(vDeep,0.)/.012),lip=1.-smoothstep(.0025,.0055+aa,vDeep);
          float frost=uFrost*(.3+.7*exp(-max(vDeep,0.)/.06));
          frost=clamp(max(frost,edge*(.12+.35*vary+.2*bite))*(.85+.3*wxNoise(vAt*110.)),0.,1.);
          float pale=max(lip*(.15+.5*vary),step(vDeep,-.5)*.45);
          vec3 milk=mix(wax,vec3(.9),.12)*.88,white=mix(wax,vec3(.92),.55)*.92;
          diffuseColor.rgb=mix(mix(diffuseColor.rgb,mix(milk,white,frost),mix(vVeil,.96+.04*uFrost,frost)),vec3(.93),pale);`,
        )
        .replace(
          '#include <clearcoat_normal_fragment_maps>',
          `#include <clearcoat_normal_fragment_maps>
          {vec3 w=.03*sin(vAt.yzx*11.+vAt.zxy*7.)+.014*sin(vAt.zxy*31.);normal=normalize(normal+w);clearcoatNormal=normalize(clearcoatNormal+w);}`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.05;',
        );
  };
  return m;
}
