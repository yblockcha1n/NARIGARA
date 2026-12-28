import * as THREE from 'three';
export const uniforms = { uTime: { value: 0 }, uWind: { value: new THREE.Vector2(1, .4) } };
export const NOISE = /* glsl */`
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
  mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}
vec2 cell(vec3 p){vec3 i=floor(p),f=fract(p);float a=9.,b=9.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(x,y,z);vec3 o=vec3(h31(i+g),h31(i+g+17.),h31(i+g+43.));float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return vec2(a,b);}
`;
// Each recipe writes alb / rough / metal / hgt / emi from rest-pose position P, normal N and baked aux (ao, fur, glow, cavity)
const RECIPES: Record<string, string> = {
  hide: `vec2 c=cell(P*vec3(9.,9.,9.)); float cr=smoothstep(.02,.16,c.y-c.x); float n=fbm(P*2.2); float f=fbm(P*14.);
    alb=mix(vec3(.050,.047,.056),vec3(.135,.112,.098),n*n*1.5); alb=mix(alb,vec3(.24,.19,.15),smoothstep(.45,-.7,N.y)*.45); alb*=mix(.5,1.08,cr);
    alb=mix(alb,vec3(.13,.17,.11),smoothstep(.5,.72,fbm(P*3.1+4.))*smoothstep(.2,.9,N.y)*.7);
    rough=mix(.92,.62,cr)-f*.08; hgt=cr*.010+f*.012;`,
  bronze: `float n=fbm(P*uS*1.7); float f=fbm(P*uS*9.); float edge=1.-smoothstep(.42,.9,A.w);
    float pat=smoothstep(.36,.62,n+(1.-A.x)*.7-edge*.45-.03+N.y*.05); vec3 metalC=mix(vec3(.36,.20,.085),vec3(.72,.47,.22),smoothstep(.35,.75,f+edge*.35));
    vec3 ver=mix(vec3(.045,.125,.105),vec3(.15,.30,.245),f); ver=mix(ver,vec3(.085,.062,.045),smoothstep(.55,.75,fbm(P*uS*4.+9.))*.8);
    alb=mix(metalC,ver,pat); metal=mix(1.,.08,pat); rough=mix(.30+f*.25,.86,pat); alb*=mix(.35,1.,smoothstep(.25,.95,A.x)); float gr=sin((length(P.xz)+P.y*.6+n*.25)*uS*62.); hgt=(f*.014+pat*.008+vn(P*uS*42.)*.004+gr*.0016)/uS;`,
  horn: `float g=fbm(vec3(P.x*5.,P.y*5.,P.z*5.)); float r=sin((P.y+P.z*1.3+g*.12)*70.)*.5+.5; alb=mix(vec3(.15,.115,.085),vec3(.50,.42,.31),g+r*.12); rough=.45+g*.25; hgt=r*.004+g*.008;`,
  stone: `float n=fbm(P*uS*.9),f=fbm(P*uS*6.); vec2 c=cell(P*uS*vec3(1.1,1.9,1.1)); float cr=smoothstep(.0,.07,c.y-c.x);
    alb=mix(vec3(.13,.125,.125),vec3(.36,.335,.30),n*.8+f*.35); alb*=mix(.62,1.,cr); float mo=smoothstep(.42,.62,n*.55+N.y*.33+f*.18); alb=mix(alb,mix(vec3(.10,.125,.045),vec3(.23,.235,.09),f),mo);
    alb=mix(alb,vec3(.50,.47,.36),smoothstep(.66,.72,fbm(P*uS*3.7+21.))*.5); rough=.93; hgt=(cr*.03+f*.05+mo*.02)/uS;`,
  cloth: `float n=fbm(P*9.),f=fbm(P*40.); alb=mix(vec3(.028,.052,.088),vec3(.075,.125,.17),n);
    float hem=step(P.y,1.0)*smoothstep(.62,.50,P.y); alb=mix(alb,vec3(.36,.30,.21),smoothstep(1.425,1.43,P.y)*step(P.y,1.56)); alb=mix(alb,vec3(.17,.135,.10),hem*.7*f*1.6); rough=.94; hgt=f*.002+n*.004;`,
  leather: `vec2 c=cell(P*95.); float n=fbm(P*14.); alb=mix(vec3(.085,.047,.027),vec3(.25,.145,.075),n); alb*=.75+.35*smoothstep(0.,.25,c.y-c.x); rough=.58+n*.2; hgt=smoothstep(0.,.3,c.y-c.x)*.0005;`,
  steel: `float n=fbm(vec3(P.x*60.,P.y*5.,P.z*60.)); float ha=smoothstep(.13,.165,P.z+sin(P.y*19.)*.006+fbm(P*22.)*.02); alb=mix(vec3(.17,.19,.215),vec3(.74,.76,.77),ha*.8+n*.12); metal=1.; rough=mix(.44,.16,ha)+n*.12; hgt=n*.0008;`,
  leaf: `float n=fbm(P*12.); alb=mix(vec3(.09,.20,.10),vec3(.34,.52,.30),n); rough=.7; emi=vec3(.05,.14,.09)*n; hgt=n*.004;`,
  glow: `alb=vec3(.02); rough=.3; emi=uGlowC*uGlow*(.55+.6*fbm(P*uS*7.+uTime*.6));`,
};
export type Mat = THREE.MeshStandardMaterial & { userData: { u: Record<string, THREE.IUniform> } };
export function organic(kind: string, scale = 1): Mat {
  const m = new THREE.MeshStandardMaterial({ side: kind === 'leaf' ? THREE.DoubleSide : THREE.FrontSide }) as Mat;
  const u: Record<string, THREE.IUniform> = { uS: { value: scale }, uGlow: { value: 1 }, uGlowC: { value: new THREE.Color(1, .52, .16) }, uFlash: { value: 0 }, uHeat: { value: 0 }, uFade: { value: 0 }, uTime: uniforms.uTime };
  m.userData = { u };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 aux; varying vec4 vAux; varying vec3 vRest; varying vec3 vRestN;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvAux=aux; vRest=position; vRestN=normal;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vAux; varying vec3 vRest; varying vec3 vRestN; uniform float uS,uGlow,uTime,uFlash,uHeat,uFade; uniform vec3 uGlowC;\n${NOISE}
      vec3 bumpN(vec3 vp,vec3 n,float h,float fd){vec3 sx=dFdx(vp),sy=dFdy(vp);vec3 r1=cross(sy,n),r2=cross(n,sx);float det=dot(sx,r1)*fd;vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);vec3 q=abs(det)*n-g;return dot(q,q)>1e-20?normalize(q):n;}`)
      .replace('#include <color_fragment>', `vec4 A=clamp(vAux,0.,1.); vec3 P=vRest,N=normalize(vRestN+1e-5),alb=vec3(.5),emi=vec3(0.); float rough=.8,metal=0.,hgt=0.;\n${RECIPES[kind]}
        if(uFade>0. && fbm(P*3.)<uFade*1.02-.1) discard; float ao=A.x; diffuseColor.rgb=alb*mix(.45,1.,ao);`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=clamp(rough,.05,1.);`).replace('#include <metalnessmap_fragment>', `float metalnessFactor=metal;`)
      .replace('#include <normal_fragment_maps>', `float dz=length(vViewPosition); normal=bumpN(-vViewPosition,normal,hgt*smoothstep(60.,8.,dz),gl_FrontFacing?1.:-1.);`)
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance+=emi+uGlowC*uHeat*pow(1.-ao,1.5)*1.6+vec3(1.,.86,.62)*uFlash*.5;`)
      .replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse*=ao; reflectedLight.indirectSpecular*=ao*ao;`);
  };
  m.customProgramCacheKey = () => 'org-' + kind;
  return m;
}
/** shell fur, thinned by the baked fur mask */
export function furMaterial(layer: number, layers: number, len: number): Mat {
  const m = new THREE.MeshStandardMaterial({ roughness: 1 }) as Mat, h = (layer + 1) / layers;
  const u = { uH: { value: h }, uLen: { value: len }, uTime: uniforms.uTime, uFade: { value: 0 } }; m.userData = { u };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 aux; varying vec4 vAux; varying vec3 vRest; varying vec3 vRestN; uniform float uH,uLen,uTime;`)
      .replace('#include <begin_vertex>', `vAux=aux; vRest=position; vRestN=normal; vec3 lay=normalize(vec3(sin(position.z*3.)*.15,-.55,-.75)+normal*.75); float wv=sin(uTime*2.2+position.z*3.+position.y*2.)*.12;
        vec3 transformed=position+mix(normal,lay+vec3(wv,0.,0.),uH*.85)*uLen*uH*smoothstep(.15,.75,aux.y);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vAux; varying vec3 vRest; varying vec3 vRestN; uniform float uH,uFade;\n${NOISE}`)
      .replace('#include <color_fragment>', `float mask=smoothstep(.12,.7,vAux.y); if(mask<.03||uFade>.3) discard; vec3 q=vRest*vec3(46.,30.,30.); float cl=vn(vRest*7.); vec2 c=cell(q); float str=1.-c.x*1.35;
        if(str<uH*.82+(1.-mask)*.6-.12+cl*.12) discard; vec3 root=vec3(.022,.018,.018), tip=mix(vec3(.16,.115,.075),vec3(.36,.31,.20),cl); tip=mix(tip,vec3(.20,.25,.13),smoothstep(.5,.75,fbm(vRest*2.7+3.))*.7);
        diffuseColor.rgb=mix(root,tip,uH*uH*.9+.05)*(.75+.5*h31(floor(q)));`);
  };
  m.customProgramCacheKey = () => 'fur'; return m;
}
