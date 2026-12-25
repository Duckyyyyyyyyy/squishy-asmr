// How a coat of wax is drawn. The coat is a thin milky layer on top of the toy. Every pixel works out which piece of the
// broken shell it belongs to and how far the nearest crack is, and from that what you would see there: clear wax stuck to
// the toy, frosted wax that has lifted off it, a neighbour's edge riding over, or the bare toy where a piece has dropped.
// The cuts form a tree (each one splits one piece in two), which src/physics/wax-shell.js grows as the wax breaks.
export const PIECES = 128; // most pieces the shell can break into

export const WAX_NOISE = `
float wxHash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float wxNoise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(wxHash(i),wxHash(i+vec3(1,0,0)),f.x),mix(wxHash(i+vec3(0,1,0)),wxHash(i+vec3(1,1,0)),f.x),f.y),
  mix(mix(wxHash(i+vec3(0,0,1)),wxHash(i+vec3(1,0,1)),f.x),mix(wxHash(i+vec3(0,1,1)),wxHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
// the pores of a peel: the slope of small round pits
vec3 wxPores(vec3 p){p*=19.;vec3 c=floor(p),s=vec3(0.);for(int k=0;k<8;k++){vec3 o=c+vec3(k&1,(k>>1)&1,(k>>2)&1)-.0;vec3 e=p-o-.5*vec3(wxHash(o),wxHash(o+3.),wxHash(o+5.));s+=e*exp(-dot(e,e)*14.);}return s*2.2;}
`;

const WAX_VERTEX = `
attribute vec3 aRest;attribute vec3 aN0;attribute vec3 aGrow;attribute float aWax;attribute float aFat;attribute vec4 aWc;
varying vec3 vRest;varying vec3 vN0;varying float vWax;varying vec4 vWc;
`;

const WAX_FRAGMENT = `
uniform highp sampler2D uShards;uniform float uAny;uniform vec4 uCoat;uniform vec4 uCoat2;uniform mat3 normalMatrix;
varying vec3 vRest;varying vec3 vN0;varying float vWax;varying vec4 vWc;
float wxTop=0.;  // the top of the wax shows here
float wxM=0.;    // any wax shows here, top or broken side
float wxCut=0.;  // the broken side of a sheet
float wxShade=1.;// shadow in a crack or beside a raised edge
float wxPale=0.; // a bright broken edge
float wxFrost=0.;// lifted off the toy: air behind it, so it turns white
float wxSpark=0.; // a fleck of glitter
float wxStiff=0.;// 1 on a piece that keeps its own flat facing
vec3 wxN=vec3(0.,1.,0.),wxWall=vec3(0.),wxCol=vec3(1.);
float wxNext=9.; // how far the second nearest crack is
vec4 shard(int x,int y){return texelFetch(uShards,ivec2(x,y),0);}
// the same bend as in wax-shell.js
vec3 wxTri(vec3 x){return abs(fract(x)-.5)-.25;}
vec3 wxWarp(vec3 p){return p+.05*wxTri(p.yzx*1.9+vec3(.1,.7,.4))+.006*wxTri(p.yzx*17.+vec3(.6,.1,.5));}
${WAX_NOISE}// Walk down the cuts to the piece this spot is in. Also finds the nearest crack that has run this far: how far off it is,
// which cut it is, which way it lies and how open it is. 'flip' takes the other side of one cut, to find the neighbour.
int wxFind(vec3 q,int flip,out float near,out int at,out vec3 dir,out float run){
 int k=0;near=wxNext=9.;at=-1;dir=vec3(0.);run=0.;
 for(int i=0;i<16;i++){
  vec4 s=shard(k,0),f=shard(k,1);
  vec3 e=q-s.xyz;float l=length(e),a=l-s.w,b=f.w-dot(q,f.xyz),o=max(a,b);
  bool inside=o<0.;
  if(k==flip)inside=!inside;
  else if(abs(o)<wxNext){vec4 h=shard(k,2);float r=smoothstep(0.,.25,h.w-distance(vRest,h.xyz));
   if(r>0.&&abs(o)>=near)wxNext=abs(o);
   else if(r>0.){wxNext=near;near=abs(o);at=k;run=r;dir=(a>b?e/max(l,1e-4):-f.xyz)*(inside?1.:-1.);}}
  vec4 c=shard(k,3);int j=int(inside?c.x:c.y);
  if(j<0)return -1-j;
  k=j;
 }
 return 0;
}
void waxLayer(vec3 eye){
 float aa=max(length(fwidth(vRest))*.6,1e-5); // the size of a pixel
 wxCol=vWc.rgb;
 float w=smoothstep(.12,.3,vWax);
 wxN=normalize(vN0);
 if(w<=0.)return;
 wxTop=1.;
 if(uAny>.5){
  vec3 q=wxWarp(vRest),n0=wxN,dir,skip;float d,run,x1,x2;int at,x3;
  int me=wxFind(q,-1,d,at,dir,run);
  vec4 A=shard(me,4),A2=shard(me,5);
  bool gone=A2.x>.5;
  // most of the lifting is at a piece's edges; its middle stays stuck longest
 float up=.22+.5*A2.y*A2.y;
 wxFrost=A2.y*(up+(1.-up)*exp(-d/.045));wxStiff=A2.z;wxN=normalize(n0+A.xyz);
  if(gone)wxTop=0.;
  if(at>=0&&d<.12){
   // in the corner between two cracks both fade, so neither is cut off short
   float room=smoothstep(0.,.03,wxNext-d);
   dir=normalize(dir-n0*dot(dir,n0));
   int you=wxFind(q+dir*(d+.003),at,x1,x3,skip,x2);
   vec4 B=shard(you,4),B2=shard(you,5);
   bool open_=B2.x>.5;
   float bite=wxNoise(vRest*30.),grit=wxNoise(vRest*110.);
   // no crack looks the same all along: here a bright line, there only a shadow, there almost closed
   float vary=smoothstep(.25,.75,wxNoise(vRest*7.+float(at)*3.7));
   // light falls from the upper right, so an edge on that side throws the longer shadow
   float lit=.4+.6*clamp(dot(dir,vec3(.35,.8,.3))+.3,0.,1.);
   if(gone){
    if(!open_){
     vec3 into=-eye;float side=dot(into,dir)*.024/max(.28,dot(eye,n0));
     wxShade=1.-(.4+.35*lit)*exp(-d/(.016+.04*lit));
     if(side>d){wxCut=1.;wxWall=-dir;wxShade=mix(1.,.65,d/side);}
    }
   }else if(open_){
    // a free edge: bright, and a little lifted
    wxPale=max(wxPale,.55*(1.-smoothstep(.003,.006+aa,d)));wxFrost=max(wxFrost,.5*exp(-d/.03));
    wxN+=dir*(1.-smoothstep(0.,.014,d))*.5;
   }else{
    float step_=(B.w-A.w)*run*(.25+.75*room),over=clamp(step_*1.9,0.,.034)*(.6+.8*bite);
    float edge=run*clamp(.45+length(A.xyz-B.xyz)*1.5+abs(step_)*40.,0.,1.);
    if(step_>0.&&d<over){
     // the neighbour rides over this piece: here you see its edge
     wxFrost=B2.y*.9;wxStiff=B2.z;wxN=normalize(n0+B.xyz);
     float e=over-d;
     wxPale=max(wxPale,(.25+.6*vary)*edge*(1.-smoothstep(.0025,.0055+aa,e)));wxFrost=max(wxFrost,.45*exp(-e/.03)*edge);
     wxN-=dir*(1.-smoothstep(0.,.01,e))*.45;
    }else if(step_>0.){
     // and this is its shadow
     float e=d-over;
     wxShade=1.-edge*(.38+.42*lit)*exp(-e/(.006+step_*1.3))*(.3+.7*room);
    }else{
     wxPale=max(wxPale,(.08+.5*vary)*edge*(1.-smoothstep(.0025,.005+aa,d)));wxFrost=max(wxFrost,.4*exp(-d/.03)*edge);
     wxN+=dir*(1.-smoothstep(0.,.01,d))*.35*edge;
    }
    // the crack itself: a hair wide, a little more where the two sides have tipped apart
    float wide=(.0013+.004*bite*min(1.,length(A.xyz-B.xyz)))*run,c=abs(step_>0.?d-over:d);
    wxShade*=1.-.72*(1.-smoothstep(wide-aa,wide+aa,c))*min(1.,wide/aa)*(.5+.5*edge);
    // strained wax goes white in fine veins
    wxFrost=max(wxFrost,run*(.04+.3*vary+.45*bite*vary)*exp(-d/.012));
   }
   wxFrost*=.8+.4*grit;
  }
  wxFrost=clamp(wxFrost,0.,1.);
 }
 // wax sets a little unevenly
 if(uCoat2.x>0.)wxN+=uCoat2.x*.5*(vec3(wxHash(floor(vRest*150.)),wxHash(floor(vRest*150.)+3.),wxHash(floor(vRest*150.)+5.))-.5);
 if(uCoat2.w>0.)wxN+=uCoat2.w*wxPores(vRest);
 wxN+=.03*sin(vRest.yzx*11.+vRest.zxy*7.)+.014*sin(vRest.zxy*31.);
 wxTop*=w;wxCut*=w;wxShade=mix(1.,wxShade,w);
 wxM=max(wxTop,wxCut);
}
`;

// put into the toy's own shader, after its picture or paint has been read
const WAX_COLOR = `
waxLayer(normalize(vViewPosition*normalMatrix));
if(wxTop+wxCut>0.||wxShade<1.){
 vec3 milk=mix(wxCol,vec3(.9),uCoat.z)*.88,white=mix(wxCol,vec3(.92),.55*uCoat.w)*.92;
 float dust=uCoat2.x>0.?wxHash(floor(vRest*150.)):0.;milk*=1.-uCoat2.x*(.28*dust-.08);
 vec3 under=mix(diffuseColor.rgb,white,wxCut);
 vec3 top=mix(diffuseColor.rgb,mix(milk,white,wxFrost),mix(vWc.a,.93,wxFrost));
 top=mix(top,vec3(.93),wxPale*uCoat.w);
 if(uCoat2.z>0.){vec3 cell=floor(vRest*70.);float h=wxHash(cell);wxSpark=step(.86,h)*uCoat2.z*wxTop;top=mix(top,mix(vec3(.95),.5+.5*cos(6.28*(wxHash(cell+7.)+vec3(0.,.33,.67))),.55),wxSpark*.75);}
 diffuseColor.rgb=mix(under,top,wxTop)*wxShade;
}
`;
const WAX_ROUGH = 'roughnessFactor=mix(roughnessFactor,mix(.75,uCoat.x+.2*wxFrost,wxTop),wxM);';
const WAX_METAL = 'metalnessFactor=mix(metalnessFactor,max(uCoat2.y,wxSpark*.6),wxM);';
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
const WAX_GLOW = 'totalEmissiveRadiance+=wxCol*vWc.a*(.06*wxTop+.05*wxCut)*wxShade;';
const WAX_COAT =
  'material.clearcoat=mix(material.clearcoat,uCoat.y*wxTop*(1.-.6*wxFrost),wxM);material.clearcoatRoughness=mix(material.clearcoatRoughness,.28,wxM);';

/** Adds the wax layer to a toy's shader. @param {any} sh */
export function addWaxLayer(sh, hull = false) {
  sh.vertexShader =
    WAX_VERTEX +
    (hull ? 'attribute vec3 aOut;attribute vec3 aHn;uniform float uHull;\n' : '') +
    sh.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nvRest=aRest;transformed+=(objectNormal+aGrow-aN0)*aFat;vN0=aN0;vWax=aWax;vWc=aWc;' +
        (hull ? 'if(uHull>.5&&aFat>0.){transformed+=aOut;vN0=aHn;vNormal=normalize(normalMatrix*(objectNormal+aHn-aN0));}' : ''),
    );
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
