import * as T from '../lib/three.js';

// see-through skins for toys with something inside
function clearMat(mat, def) {
  const m = new T.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.06,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    transparent: true,
    opacity: 1,
    depthWrite: false,
    envMapIntensity: 1.1,
  });
  const J = def.jelly || 0;
  m.customProgramCacheKey = () => 'sq-clear' + J;
  m.onBeforeCompile = (sh) => {
    mat.onBeforeCompile(sh);
    // glassy: nearly invisible face on, brighter at the rim, and highlights stay solid; wax covers it
    // jelly: coloured all the way through, glowing where the light comes out again
    const thin = J ? `mix(${J.toFixed(3)},.9,rim)` : 'mix(.09,.8,rim)';
    const glow = J ? 'outgoingLight=mix(outgoingLight,diffuseColor.rgb*(1.05-.35*rim),.45*(1.-clamp(vWax,0.,1.)))+hi*.25;' : '';
    sh.fragmentShader = sh.fragmentShader.replace(
      '#include <opaque_fragment>',
      `float rim=pow(1.-clamp(dot(normalize(vViewPosition),normalize(normal)),0.,1.),2.2);
    float hi=max(reflectedLight.directSpecular.r+clearcoatSpecularDirect.r*material.clearcoat+max(0.,reflectedLight.indirectSpecular.r-.35)*.5,0.);
    ${glow}
    float al=clamp(max(${thin},smoothstep(.1,.9,hi)),0.,.95);
    // at the very edge the clear coat would go black; keep it as light as the skin itself
    gl_FragColor=vec4(max(outgoingLight,diffuseColor.rgb*.8*rim),mix(al,.97,clamp(vWax*1.3,0.,1.)));`,
    );
  };
  return m;
}
// fish keep their own colours: drawn after the water, a little see-through so they still look under it
function swimMat(mat, def) {
  const m = new T.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.4,
    clearcoat: 0.3,
    transparent: true,
    opacity: 0.86,
    envMapIntensity: 0.4,
  });
  m.color.setScalar(0.75);
  m.customProgramCacheKey = () => 'sq-swim';
  m.onBeforeCompile = mat.onBeforeCompile;
  return m;
}

export { clearMat, swimMat };
