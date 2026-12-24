// Wax cracks are drawn per pixel: the boundaries between plates (and, once a plate has split, between
// its small pieces) become thin sharp lines with a faint pale edge, only where there is wax.
const CRACK_GLSL = `
uniform vec3 uSB[8];uniform vec3 uSS[56];uniform float uPS[56];uniform float uStage[8];uniform float uAny;
varying vec3 vRest;
float diffuseColorHalo=0.;
float edgeDist(vec3 p,vec3 a,vec3 b){return dot(p-(a+b)*.5,normalize(b-a));}
float crackLine(){
 if(uAny<.5)return 0.;
 float d1=1e9,d2=1e9,st1=0.,st2=0.,pb=0.;vec3 a=vec3(0.),b=vec3(1.);
 for(int k=0;k<8;k++){vec3 q=vRest-uSB[k];float d=dot(q,q);
  if(d<d1){d2=d1;b=a;st2=st1;d1=d;a=uSB[k];st1=uStage[k];pb=float(k);}else if(d<d2){d2=d;b=uSB[k];st2=uStage[k];}}
 float eB=abs(edgeDist(vRest,a,b)),aaB=fwidth(eB),wB=max(.0016,aaB*.6);
 float on=step(.5,max(st1,st2));
 float big=(1.-smoothstep(wB,wB+aaB*1.2,eB))*on;
 float halo=(1.-smoothstep(wB,wB*5.+aaB,eB))*.35*on;
 float sm=0.;
 if(uAny>1.5){float e1=1e9,e2=1e9;vec3 c=vec3(0.),e=vec3(1.);
  for(int k=0;k<56;k++){if(abs(uPS[k]-pb)>.5)continue;vec3 q=vRest-uSS[k];float d=dot(q,q);if(d<e1){e2=e1;e=c;e1=d;c=uSS[k];}else if(d<e2){e2=d;e=uSS[k];}}
  float eS=abs(edgeDist(vRest,c,e)),aaS=fwidth(eS),wS=max(.0011,aaS*.45),on2=step(1.5,st1)*step(e2,1e8);
  sm=(1.-smoothstep(wS,wS+aaS*1.2,eS))*.8*on2;halo=max(halo,(1.-smoothstep(wS,wS*4.+aaS,eS))*.22*on2);}
 float w=smoothstep(.05,.3,vWax);
 float line=max(big,sm)*w;
 diffuseColorHalo=halo*(1.-line)*w;
 return line;
}
`;

export { CRACK_GLSL };
