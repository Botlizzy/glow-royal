import * as THREE from 'three';

const PRESETS={
 low:{pixelRatio:.75,shadows:false,shadowMap:512,foliage:0.35,post:false,far:95,anisotropy:2},
 medium:{pixelRatio:.9,shadows:true,shadowMap:768,foliage:.6,post:false,far:130,anisotropy:4},
 high:{pixelRatio:1,shadows:true,shadowMap:1024,foliage:1,post:false,far:180,anisotropy:8},
 ultra:{pixelRatio:1.25,shadows:true,shadowMap:1536,foliage:1.35,post:false,far:220,anisotropy:12}
};
function detectDefaultQuality(){
 const coarse=matchMedia('(pointer: coarse)').matches,memory=navigator.deviceMemory||4,cores=navigator.hardwareConcurrency||4;
 if(coarse&&(memory<=3||cores<=4))return 'low';
 if(coarse&&(memory<=4||cores<=6))return 'medium';
 return 'high';
}
export function createMobileRendering(renderer,{mobile=false,quality=null}={}){
 let active=PRESETS[quality]||PRESETS[detectDefaultQuality()],activeName=quality||detectDefaultQuality();
 renderer.outputColorSpace=THREE.SRGBColorSpace;
 renderer.toneMapping=THREE.ACESFilmicToneMapping;
 renderer.toneMappingExposure=1.08;
 renderer.shadowMap.enabled=active.shadows;
 renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 renderer.setPixelRatio(Math.min(devicePixelRatio,active.pixelRatio*(mobile?.92:1.15)));
 renderer.info.autoReset=true;
 const apply=name=>{
  const p=PRESETS[name]||PRESETS.medium;active=p;activeName=PRESETS[name]?name:'medium';
  renderer.shadowMap.enabled=p.shadows;
  renderer.setPixelRatio(Math.min(devicePixelRatio,p.pixelRatio*(mobile?.92:1.15)));
  return {quality:activeName,...p};
 };
 return {apply,get quality(){return activeName;},get profile(){return active;}};
}
export function createWeaponPBR({base=0x343b42,metalness=.78,roughness=.32,wear=0x778087}={}){
 return new THREE.MeshStandardMaterial({color:base,metalness,roughness,envMapIntensity:1.15});
}
export function createOperatorPBR({color=0x39443b,texture=null}={}){
 return new THREE.MeshStandardMaterial({color,map:texture||null,roughness:.88,metalness:.02});
}
export function createArmorPBR({color=0x222d35,texture=null}={}){
 return new THREE.MeshStandardMaterial({color,map:texture||null,roughness:.58,metalness:.22});
}
export function createFoliagePBR({color=0x526b3b,texture=null}={}){
 return new THREE.MeshStandardMaterial({color,map:texture||null,roughness:.94,metalness:0,side:THREE.DoubleSide});
}
export function createGlowWallMaterial(color=0x54f4ef){
 const material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uTime:{value:0},uColor:{value:new THREE.Color(color)}},vertexShader:`
 varying vec3 vNormal; varying vec3 vView;
 void main(){vec4 mv=modelViewMatrix*vec4(position,1.0);vNormal=normalize(normalMatrix*normal);vView=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}`,
 fragmentShader:`
 uniform float uTime;uniform vec3 uColor;varying vec3 vNormal;varying vec3 vView;
 void main(){float fres=pow(1.0-max(dot(normalize(vNormal),normalize(vView)),0.0),2.2);float scan=.88+.12*sin(gl_FragCoord.y*.12-uTime*3.0);float pulse=.88+.12*sin(uTime*2.1);float alpha=clamp(.12+fres*.58,0.0,.78);gl_FragColor=vec4(uColor*(.7+fres*1.8)*scan*pulse,alpha);}`});
 material.userData.update=t=>{material.uniforms.uTime.value=t;};return material;
}
export function tuneSceneForMobile(scene,{fogColor=0x829b91,fogDensity=.0045}={}){
 scene.fog=new THREE.FogExp2(fogColor,fogDensity);
 scene.traverse(o=>{if(o.isMesh){o.castShadow=o.castShadow&&o.geometry?.attributes?.position?.count<50000;o.receiveShadow=o.receiveShadow&&o.geometry?.attributes?.position?.count<100000;}});
 return scene;
}
export const MOBILE_RENDER_PRESETS=Object.freeze(Object.keys(PRESETS));
