// How a coat of wax is drawn. The coat is a thin hard layer on top of the toy: every pixel works out which shard of
// the shell it belongs to, how far the nearest crack is, and what you would see there - the glossy top of the wax, the
// pale broken side of a shard, or the toy underneath. The numbers for each shard come from src/physics/wax-shell.js.
export const PLATES = 12; // big plates
export const SHARDS = 8; // shards in each plate

const WAX_VERTEX = `
attribute vec3 aRest;attribute vec3 aN0;attribute float aWax;attribute vec4 aWc;
varying vec3 vRest;varying vec3 vN0;varying float vWax;varying vec4 vWc;
`;

const WAX_FRAGMENT = `
uniform vec4 uBig[${PLATES}];uniform highp sampler2D uShards;uniform float uAny;uniform mat3 normalMatrix;
varying vec3 vRest;varying vec3 vN0;varying float vWax;varying vec4 vWc;
const float WX_THICK=.034;
float wxTop=0.;  // the glossy top of the wax shows here
float wxM=0.;    // any wax shows here, top or broken side
float wxCut=0.;  // the broken side of a shard
float wxShade=1.;// how dark it is down in the crack
float wxPale=0.; // wax goes white where it is strained
float wxStiff=0.;// 1 on a shard that has come loose from its neighbours
vec3 wxN=vec3(0.,1.,0.),wxWall=vec3(0.),wxCol=vec3(1.);
float wxBest=9.,bruise=0.;
vec4 shard(int x,int y){return texelFetch(uShards,ivec2(x,y),0);}
// the same bend as in wax-shell.js: straight cuts become kinked ones
vec3 wxTri(vec3 x){return abs(fract(x)-.5)-.25;}
vec3 wxWarp(vec3 p){return p+.15*wxTri(p.yzx*2.3+vec3(.1,.7,.4))+.055*wxTri(p.zxy*6.1+vec3(.3,.2,.9))+.012*wxTri(p.yzx*23.+vec3(.6,.1,.5));}
float wxHash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float wxNoise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(wxHash(i),wxHash(i+vec3(1,0,0)),f.x),mix(wxHash(i+vec3(0,1,0)),wxHash(i+vec3(1,1,0)),f.x),f.y),
  mix(mix(wxHash(i+vec3(0,0,1)),wxHash(i+vec3(1,0,1)),f.x),mix(wxHash(i+vec3(0,1,1)),wxHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
// the two nearest shards of plate p; w is 1 where the shard has fallen off
void wxNear(vec3 q,int p,out int ia,out vec4 a,out int ib,out vec4 b){
 float d1=1e9,d2=1e9;a=b=vec4(0.);ia=ib=p*${SHARDS};
 for(int k=0;k<${SHARDS};k++){int j=p*${SHARDS}+k;vec4 s=shard(j,0);vec3 e=q-s.xyz;float d=dot(e,e);
  if(d<d1){d2=d1;b=a;ib=ia;d1=d;a=s;ia=j;}else if(d<d2){d2=d;b=s;ib=j;}}
}
// how far the crack has run by now: 0 ahead of its tip, 1 well behind it
float wxRun(int p,int row){vec4 h=shard(p,row);return smoothstep(0.,.3,h.w-distance(vRest,h.xyz));}
// one crack at distance d, with the neighbour over there in direction dir
void wxEdge(float d,vec3 dir,float half_,bool gone,bool otherGone,float aa,vec3 into,float deep){
 float side=dot(into,dir)*deep; // how far sideways you look while looking down through the wax
 if(gone){
  if(otherGone)return;
  // the rim throws a shadow into the hole, longest from above
  float above=.5+.5*dir.y;
  wxShade=min(wxShade,1.-(.42+.25*above)*exp(-d/(.02+.035*above)));
  if(side>d&&d/side<wxBest){wxBest=d/side;wxCut=1.;wxWall=-dir;}
  return;
 }
 if(otherGone){wxPale=max(wxPale,.3*exp(-d/.006));wxN+=dir*(1.-smoothstep(0.,.02,d))*.7;return;}
 if(half_<=0.)return;
 float in_=(1.-smoothstep(half_-aa,half_+aa,d))*min(1.,half_/aa*1.3);
 if(in_>1.-wxTop){
  wxTop=1.-in_;
  float h=side>0.?(half_+d)/max(side,1e-4):(half_-d)/max(-side,1e-4);
  wxCut=h<1.?1.:0.;wxShade=mix(.8,.2,clamp(h,0.,1.));wxWall=side>0.?-dir:dir;
 }
 float lip=1.-smoothstep(half_,half_+.016+half_,d);
 wxN+=dir*lip*.55;
 wxPale=max(wxPale,(.34*exp(-max(0.,d-half_)/.0045)+.1*bruise*exp(-d/.045))*min(1.,half_/.002));
}
void waxLayer(vec3 eye){
 float aa=max(length(fwidth(vRest))*.6,1e-5); // the size of a pixel
 wxCol=vWc.rgb;
 float w=smoothstep(.12,.3,vWax);
 wxN=normalize(vN0);
 if(w<=0.)return;
 wxTop=1.;
 if(uAny>.5){
  vec3 q=wxWarp(vRest);
  float d1=1e9,d2=1e9;int ia=0,ib=0;
  for(int k=0;k<${PLATES};k++){vec3 e=q-uBig[k].xyz;float d=dot(e,e);if(d<d1){d2=d1;ib=ia;d1=d;ia=k;}else if(d<d2){d2=d;ib=k;}}
  vec4 A=uBig[ia],B=uBig[ib];
  vec3 dirB=normalize(B.xyz-A.xyz);
  float eB=max(0.,-dot(q-(A.xyz+B.xyz)*.5,dirB));
  if(A.w>.5||(B.w>.5&&eB<.09)){
   vec3 n0=wxN,into=-eye;float cosv=max(.28,dot(eye,n0)),deep=WX_THICK/cosv;
   // small bites out of the edges, so no crack has the same width all along
   float bite=wxNoise(vRest*34.),grit=wxNoise(vRest*95.);
   float wob=.3+1.9*bite*bite+.5*grit;
   bruise=smoothstep(.35,.8,wxNoise(vRest*9.));
   int sa=ia*${SHARDS},sb=sa;vec4 a=vec4(0.),b=vec4(0.);
   bool gone=false;float runS=0.,eS=9.;vec3 dirS=vec3(0.,1.,0.);
   if(A.w>1.5){wxNear(q,ia,sa,a,sb,b);gone=a.w>.5;dirS=normalize(b.xyz-a.xyz);eS=max(0.,-dot(q-(a.xyz+b.xyz)*.5,dirS));runS=wxRun(ia,3);}
   vec4 tA=shard(sa,1);
   if(gone){wxTop=0.;}
   else if(A.w>.5){wxN=normalize(n0+tA.xyz);wxStiff=A.w>1.5?1.:.75;}
   vec3 keep=wxN;wxN=vec3(0.);
   if(eS<.09){vec4 tB=shard(sb,1);
    wxEdge(eS,dirS,min(.013,(.0014+.02*length(tA.xyz-tB.xyz))*wob)*runS,gone,b.w>.5,aa,into,deep);}
   if(eB<.09){int nb=ib*${SHARDS},nc;vec4 c=vec4(0.),c2;
    if(B.w>1.5)wxNear(q,ib,nb,c,nc,c2);
    float run=max(A.w>.5?wxRun(ia,2):0.,B.w>.5?wxRun(ib,2):0.);
    wxEdge(eB,dirB,min(.017,(.0026+.022*length(tA.xyz-shard(nb,1).xyz))*wob)*run,gone,c.w>.5,aa,into,deep);}
   wxN=normalize(keep+wxN);
   if(gone&&wxBest<1.)wxShade=mix(.95,.5,wxBest);
   wxPale*=.25+1.3*grit*(.4+bite);
  }
 }
 // wax sets a little unevenly
 wxN+=.035*sin(vRest.yzx*11.+vRest.zxy*7.)+.012*sin(vRest.zxy*31.);
 wxTop*=w;wxCut*=w;wxShade=mix(1.,wxShade,w);
 wxM=max(wxTop,wxCut);
}
`;

// put into the toy's own shader, after its picture or paint has been read
const WAX_COLOR = `
waxLayer(normalize(vViewPosition*normalMatrix));
if(wxTop+wxCut>0.||wxShade<1.){
 vec3 under=mix(diffuseColor.rgb*wxShade,mix(wxCol,vec3(.9),.13)*.86*wxShade,wxCut);
 vec3 top=mix(mix(diffuseColor.rgb,wxCol*.86,vWc.a),vec3(.92),wxPale);
 diffuseColor.rgb=mix(under,top,wxTop);
}
`;
const WAX_ROUGH = 'roughnessFactor=mix(roughnessFactor,mix(.72,.24+.5*wxPale,wxTop),wxM);';
const WAX_METAL = 'metalnessFactor*=1.-wxM;';
const WAX_NORMAL = `
if(wxM>0.){
 vec3 g=normalize(vNormal);
 vec3 f=normalize(normalMatrix*(wxCut>wxTop?wxWall+.5*normalize(vN0):wxN));
 #ifdef DOUBLE_SIDED
 g*=faceDirection;f*=faceDirection;
 #endif
 // whole wax follows the toy; a loose shard keeps its own flat facing
 vec3 own=normalize(mix(g+(f-normalize(normalMatrix*vN0)),f,max(wxStiff,wxCut)));
 normal=normalize(mix(normal,own,wxM*.88));
 clearcoatNormal=normalize(mix(clearcoatNormal,own,wxM*.94));
}
`;
// light goes a little way into wax and comes out again, so its shaded side is never quite dark
const WAX_GLOW = 'totalEmissiveRadiance+=wxCol*vWc.a*(.05*wxTop+.05*wxCut*wxShade);';
const WAX_COAT =
  'material.clearcoat=mix(material.clearcoat,.75*wxTop*(1.-wxPale),wxM);material.clearcoatRoughness=mix(material.clearcoatRoughness,.12,wxM);';

/** Adds the wax layer to a toy's shader. @param {any} sh */
export function addWaxLayer(sh) {
  sh.vertexShader =
    WAX_VERTEX +
    sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest=aRest;vN0=aN0;vWax=aWax;vWc=aWc;');
  let f = sh.fragmentShader;
  for (const [after, code] of [
    ['color_fragment', WAX_COLOR],
    ['roughnessmap_fragment', WAX_ROUGH],
    ['metalnessmap_fragment', WAX_METAL],
    ['clearcoat_normal_fragment_maps', WAX_NORMAL],
    ['emissivemap_fragment', WAX_GLOW],
    ['lights_physical_fragment', WAX_COAT],
  ])
    f = f.replace(`#include <${after}>`, `#include <${after}>\n${code}`);
  sh.fragmentShader = WAX_FRAGMENT + f;
}
