// The look of a loose sheet of wax: the toy's own colours show through where it lies on the toy, as they do in the whole
// coat; it is white where it has lifted and brightest at the broken edge. The part of the coat that has not broken into sheets is drawn on the toy itself, by wax-glsl.js.
import * as T from '../lib/three.js';
import { WAX_NOISE } from './wax-glsl.js';
import { scene } from './scene.js';

const HEAD = `
varying float vDeep;varying float vVeil;varying vec3 vAt;varying vec3 vWaxCol;uniform float uFrost;uniform vec4 uCoat;uniform vec4 uCoat2;uniform vec3 uLayer[14];uniform float uLayers;varying float vUp;
${WAX_NOISE}
`;

/**
 * @param {T.MeshPhysicalMaterial} toy the look of the toy it came off
 * @param {any} coat the shell it was part of: what it is made of and its layers
 * @returns {T.MeshPhysicalMaterial}
 */
export function sheetMat(toy, coat) {
  const m = new T.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: coat.kind.rough,
    metalness: coat.uniforms.uCoat2.value.y,
    clearcoat: Math.max(0.02, coat.kind.gloss),
    clearcoatRoughness: coat.kind.gloss > 0.9 ? 0.05 : 0.28,
    envMap: scene.environment,
    envMapIntensity: toy.envMapIntensity,
    color: toy.color,
    map: toy.map,
  });
  const frost = { value: 0 };
  // its own copy: the coat may change while this sheet is still falling
  const made = coat.uniforms.uCoat.value.clone();
  const made2 = coat.uniforms.uCoat2.value.clone();
  const count = coat.layers.length;
  const stripes = Array.from({ length: 14 }, (_, k) => coat.layers[Math.min(k, Math.max(0, count - 1))] || new T.Color(1, 1, 1));
  m.userData.frost = frost;
  m.customProgramCacheKey = () => 'wax-sheet';
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uFrost = frost;
    sh.uniforms.uCoat = { value: made };
    sh.uniforms.uCoat2 = { value: made2 };
    sh.uniforms.uLayer = { value: stripes };
    sh.uniforms.uLayers = { value: Math.max(1, count) };
    sh.vertexShader =
      'attribute float aUp;varying float vUp;attribute vec2 aSheet;attribute vec3 aAt;attribute vec3 aWaxCol;varying float vDeep;varying float vVeil;varying vec3 vAt;varying vec3 vWaxCol;\n' +
      sh.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvDeep=aSheet.x;vVeil=aSheet.y;vAt=aAt;vWaxCol=aWaxCol;vUp=aUp;',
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
          float side=step(vDeep,-.5),pale=max(lip*(.15+.5*vary),side*.3)*uCoat.w;
          if(side>.5&&uLayers>1.5){
            // the broken side shows every layer that was put on
            float z=clamp(vUp,0.,.999)*uLayers,f=fract(z);wax=uLayer[int(z)];pale*=.12;frost*=.12;
            wax*=1.-.35*(1.-smoothstep(0.,.12+fwidth(z),min(f,1.-f)))*step(.5,z)*step(z,uLayers-.5);
          }else if(uLayers>1.5&&vUp<.5&&side<.5)wax=uLayer[0];
          vec3 milk=mix(wax,vec3(.9),uCoat.z)*.88,white=mix(wax,vec3(.92),.55*uCoat.w)*.92;
          milk*=1.-uCoat2.x*(.28*wxHash(floor(vAt*150.))-.08);
          diffuseColor.rgb=mix(mix(diffuseColor.rgb,mix(milk,white,frost),mix(max(vVeil,side*.97),.96+.04*uFrost,frost)),vec3(.93),pale);
          if(uCoat2.z>0.){vec3 cell=floor(vAt*70.);float g=step(.86,wxHash(cell))*uCoat2.z*(1.-side);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.95),.5+.5*cos(6.28*(wxHash(cell+7.)+vec3(0.,.33,.67))),.55),g*.75);}`,
        )
        .replace(
          '#include <clearcoat_normal_fragment_maps>',
          `#include <clearcoat_normal_fragment_maps>
          {vec3 w=.03*sin(vAt.yzx*11.+vAt.zxy*7.)+.014*sin(vAt.zxy*31.);w-=uCoat2.w*wxPores(vAt)*(1.-step(vDeep,-.5));normal=normalize(normal+w);clearcoatNormal=normalize(clearcoatNormal+w);}`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.05;',
        );
  };
  return m;
}
