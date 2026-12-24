import * as T from '../lib/three.js';

function furShells(geo, F, parent, w, ftex, map) {
  if (!geo.attributes.aRest)
    geo.setAttribute('aRest', new T.BufferAttribute(Float32Array.from(geo.attributes.position.array), 3));
  if (!geo.attributes.aFur)
    geo.setAttribute('aFur', new T.BufferAttribute(new Float32Array(geo.attributes.position.count).fill(w ?? 1), 1));
  const n = window.matchMedia && matchMedia('(pointer:coarse)').matches ? Math.round(F.n * 0.65) : F.n,
    out = [];
  for (let k = 1; k <= n; k++) {
    const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
    m.userData.h = k / n;
    if (map) m.map = map;
    const fc = !!(ftex && geo.attributes.aFUV);
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uH = { value: m.userData.h };
      if (fc) {
        sh.uniforms.uFace = { value: ftex };
        sh.vertexShader =
          'attribute vec2 aFUV;\nattribute float aFW;\nvarying vec2 vFUV;\nvarying float vFW;\n' +
          sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFUV=aFUV;vFW=aFW;');
        sh.fragmentShader =
          'uniform sampler2D uFace;\nvarying vec2 vFUV;\nvarying float vFW;\n' +
          sh.fragmentShader.replace(
            '#include <color_fragment>',
            '#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,texture2D(uFace,vFUV).rgb,vFW);',
          );
      }
      sh.vertexShader =
        'attribute vec3 aRest;\nattribute float aFur;\nuniform float uH;\nvarying vec3 vRest;\nvarying float vFur;\n' +
        sh.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvRest=aRest;vFur=aFur;float fl=FURLEN*aFur*uH;transformed+=normal*fl+vec3(FURCOMB)*fl*uH;',
        );
      sh.fragmentShader =
        'uniform float uH;\nvarying vec3 vRest;\nvarying float vFur;\nfloat fh(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}\n' +
        sh.fragmentShader.replace(
          '#include <color_fragment>',
          '#include <color_fragment>\n{if(vFur<.05)discard;vec3 q=vRest*FURDEN;float r=fh(floor(q));if(r<uH*uH*.8+uH*.15)discard;diffuseColor.rgb*=mix(.5,1.15,uH)*(.86+.28*fh(floor(q)+3.1));}',
        );
      sh.vertexShader = sh.vertexShader.replace('FURLEN', F.len.toFixed(4)).replace('FURCOMB', F.comb);
      sh.fragmentShader = sh.fragmentShader.replace('FURDEN', F.den.toFixed(1));
      if (map)
        sh.fragmentShader = sh.fragmentShader.replace(
          '#include <lights_physical_fragment>',
          '#include <lights_physical_fragment>\nmaterial.specularColor*=.3;material.specularColorBlended*=.3;',
        );
    };
    m.customProgramCacheKey = () => 'fur' + F.len + F.den + F.comb + fc + !!map;
    const s = new T.Mesh(geo, m);
    parent.add(s);
    out.push(s);
  }
  return out;
}

export { furShells };
