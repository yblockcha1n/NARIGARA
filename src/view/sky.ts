import * as THREE from 'three';
import { NOISE, uniforms } from './materials.ts';
export type Mood = { name: string; sun: [number, number, number]; sunC: number; sunI: number; zen: number; hor: number; glow: number; fog: number; fogD: number; amb: number; cloud: number; exposure: number; stars: number };
export const MOODS: Record<string, Mood> = {
  dusk: { name: '黄昏', sun: [-.62, .30, .72], sunC: 0xffcf9c, sunI: 4.4, zen: 0x3f74b0, hor: 0xf0d3b0, glow: 0xffd49a, fog: 0xc8b9ae, fogD: .0050, amb: .8, cloud: .36, exposure: 1.3, stars: 0 },
  mist: { name: '朝霧', sun: [.55, .42, .6], sunC: 0xfff0da, sunI: 3.2, zen: 0x6f8fae, hor: 0xcfd6d4, glow: 0xfff2dc, fog: 0xb4c0c2, fogD: .0135, amb: .85, cloud: .6, exposure: 1.1, stars: 0 },
  night: { name: '月夜', sun: [.5, .62, -.55], sunC: 0xa8c4ff, sunI: 2.3, zen: 0x0b1530, hor: 0x2c4262, glow: 0x9db8e8, fog: 0x24384f, fogD: .0085, amb: 1.5, cloud: .35, exposure: 1.7, stars: 1 },
};
export class Sky {
  mesh: THREE.Mesh; u: Record<string, THREE.IUniform>;
  constructor() {
    this.u = { sun: { value: new THREE.Vector3() }, zen: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, cl: { value: .5 }, stars: { value: 0 }, uTime: uniforms.uTime };
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.u,
      vertexShader: `varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 d;uniform vec3 sun,zen,hor,glow;uniform float cl,stars,uTime;${NOISE}
      void main(){vec3 v=normalize(d);float y=max(v.y,0.),s=max(dot(v,sun),0.);vec3 c=mix(hor,zen,pow(y,.48));c+=glow*(pow(s,7.)*.32+pow(s,64.)*.5)*(1.-y*.5);c+=glow*smoothstep(.9994,.99975,s)*mix(9.,3.,stars);
      c+=stars*step(.9975,h31(floor(v*260.)))*h31(floor(v*260.)+3.)*smoothstep(.05,.4,y)*.9;
      if(v.y>.015){vec2 q=v.xz/(v.y+.14)*1.25+uTime*.006;float n=fbm(vec3(q*vec2(1.,2.1),uTime*.008)),n2=fbm(vec3(q*vec2(1.,2.1)+sun.xz*.16,uTime*.008));float a=smoothstep(1.-cl-.12,1.-cl+.26,n);float lit=clamp((n-n2)*3.2+.5,0.,1.);
       vec3 cc=mix(mix(zen,hor,.55)*.8,glow*1.02,lit*.75+pow(s,4.)*.25);c=mix(c,cc,a*smoothstep(.015,.2,v.y)*.85);}
      gl_FragColor=vec4(c,1.);}` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = -10;
  }
  set(m: Mood) { this.u.sun.value.set(...m.sun).normalize(); this.u.zen.value.set(m.zen); this.u.hor.value.set(m.hor); this.u.glow.value.set(m.glow); this.u.cl.value = m.cloud; this.u.stars.value = m.stars; }
}
