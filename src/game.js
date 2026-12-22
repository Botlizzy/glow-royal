import * as THREE from 'three';
import { createMobileRendering, createWeaponPBR, createOperatorPBR, createArmorPBR, createFoliagePBR, createGlowWallMaterial, tuneSceneForMobile } from './rendering/mobile-renderer.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { supabase } from './supabase.js';
import { createFriendsSystem } from './systems/friends.js';
import { createInventory, ITEM_DEFS } from './systems/inventory.js';
import { chooseBotTactic } from './systems/squad-ai.js';
import { createCombatFeedback } from './systems/combat-feedback.js';
const $=id=>document.getElementById(id);
const MAP_HALF_SIZE=140;
const inventory=createInventory();
const combatFeedback=createCombatFeedback();
const artAssets={
 operator:{female:new URL('../assets/art/operator-female.png',import.meta.url).href,male:new URL('../assets/art/operator-male.png',import.meta.url).href},
 weapon:{pulse:new URL('../assets/art/weapon-pulse.svg',import.meta.url).href,viper:new URL('../assets/art/weapon-viper.svg',import.meta.url).href,longshot:new URL('../assets/art/weapon-longshot.svg',import.meta.url).href,titan:new URL('../assets/art/weapon-titan.svg',import.meta.url).href},
 skin:{havoc:new URL('../assets/art/skin-havoc-x-rifle.png',import.meta.url).href,arctic:new URL('../assets/art/skin-arctic-pulse-smg.png',import.meta.url).href,solar:new URL('../assets/art/skin-solar-flare-dmr.png',import.meta.url).href},
 wall:new URL('../assets/art/defense-wall.png',import.meta.url).href
};
function customWeaponArt(kind,accent='#55e8df',label='GLOW ROYALE'){
 const shapes={
  pistol:{stock:'M84 105h70l18 12h-6l-8 56h-38l-13-54H84z',body:'M145 88h102l20 17-10 30H151l-18-17z',barrel:'M239 91h102l12 13-8 13H251z',mag:'M169 131h35l-5 58h-28z',optic:'',grip:'M137 128l35 0-10 52h-30z'},
  carbine:{stock:'M43 91h72v34H43l-20-12V101z',body:'M105 87h143l30 17-9 38H111l-20-20z',barrel:'M251 96h115l17 10-5 13H253z',mag:'M155 135h48l-5 61h-37z',optic:'M139 68h78v18h-78z',grip:'M119 130h36l-4 48h-26z'},
  shotgun:{stock:'M35 93h82v42H35l-18-14V107z',body:'M108 89h158l22 19-14 35H112l-20-23z',barrel:'M260 96h113l20 12-5 14H260z',mag:'M175 136h44l-4 56h-36z',optic:'M145 73h54v15h-54z',grip:'M119 132h39l-5 49h-30z'},
  sniper:{stock:'M30 94h89v38H30l-15-12v-15z',body:'M110 89h151l25 19-13 34H115l-18-23z',barrel:'M255 99h126l18 10-4 11H257z',mag:'M164 137h40l-3 53h-34z',optic:'M145 53h91v20h-91z',grip:'M117 131h35l-4 48h-28z'},
  lmg:{stock:'M25 92h90v43H25l-16-13v-17z',body:'M108 87h164l28 19-13 38H112l-20-23z',barrel:'M268 98h107l20 12-5 13H270z',mag:'M157 136h58l-2 60h-50z',optic:'M143 67h75v18h-75z',grip:'M116 132h37l-4 48h-29z'}
 };
 const s=shapes[kind]||shapes.carbine;
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 220">
 <defs>
  <linearGradient id="bg" x2="0.9" y2="1"><stop stop-color="#14283b"/><stop offset=".55" stop-color="#081421"/><stop offset="1" stop-color="#050b14"/></linearGradient>
  <linearGradient id="steel" x2="0" y2="1"><stop stop-color="#9aabb8"/><stop offset=".18" stop-color="#536574"/><stop offset=".48" stop-color="#1d2a36"/><stop offset=".78" stop-color="#101923"/><stop offset="1" stop-color="#687887"/></linearGradient>
  <linearGradient id="poly" x2="0.1" y2="1"><stop stop-color="#465563"/><stop offset=".35" stop-color="#202d39"/><stop offset="1" stop-color="#0b121b"/></linearGradient>
  <linearGradient id="accent" x2="0" y2="1"><stop stop-color="${accent}"/><stop offset="1" stop-color="#263847"/></linearGradient>
  <filter id="shadow" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="6"/></filter>
  <pattern id="grip" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M0 0l7 7" stroke="#a8bac6" stroke-opacity=".22" stroke-width="1.5"/></pattern>
 </defs>
 <rect width="420" height="220" rx="17" fill="url(#bg)"/>
 <ellipse cx="211" cy="169" rx="170" ry="18" fill="#000" opacity=".7" filter="url(#shadow)"/>
 <ellipse cx="210" cy="115" rx="165" ry="70" fill="${accent}" opacity=".055"/>
 <g stroke="#080e15" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
  <path d="${s.stock}" fill="url(#poly)"/>
  <path d="${s.body}" fill="url(#steel)"/>
  <path d="${s.barrel}" fill="url(#steel)"/>
  <path d="${s.mag}" fill="url(#poly)"/>
  <path d="${s.grip}" fill="url(#poly)"/>
 </g>
 <path d="M${kind==='pistol'?'90 111h60':'34 101h75'}" stroke="#aab9c4" stroke-opacity=".35" stroke-width="3"/>
 <path d="M${kind==='pistol'?'151 94h93':'112 94h142'}" stroke="#d7e2e9" stroke-opacity=".55" stroke-width="2"/>
 <path d="${kind==='pistol'?'247 97h91':'256 101h110'}" stroke="#d7e2e9" stroke-opacity=".48" stroke-width="2"/>
 <path d="${s.mag}" fill="url(#grip)" stroke="none" opacity=".85"/>
 <path d="M${kind==='pistol'?'181 131h19':'163 136h40'}" stroke="#080d13" stroke-width="3"/>
 <path d="M${kind==='pistol'?'185 135q-12 12 0 20':'178 139q-15 14 0 23'}" fill="none" stroke="#aebbc4" stroke-width="2"/>
 <g fill="#101923" stroke="#8c9aa5" stroke-width="1.5"><circle cx="129" cy="105" r="3"/><circle cx="238" cy="108" r="3"/><circle cx="151" cy="125" r="2.5"/><circle cx="221" cy="125" r="2.5"/></g>
 <path d="M${kind==='pistol'?'251 91h88':'253 96h122'}" stroke="#070c12" stroke-width="5"/>
 <path d="M${kind==='pistol'?'342 96v25':'376 102v18'}" stroke="#080e15" stroke-width="5"/>
 <path d="${s.optic||'M0 0'}" fill="url(#poly)" stroke="#080e15" stroke-width="4"/>
 <path d="${s.optic||'M0 0'}" fill="none" stroke="${accent}" stroke-width="2" opacity=".8"/>
 <g stroke="#dce8ef" stroke-opacity=".45" stroke-width="1.5"><path d="M115 83h122"/><path d="M120 145h120"/><path d="M${kind==='pistol'?'180 177h18':'168 184h28'}"/></g>
 <path d="M32 202h356" stroke="${accent}" stroke-opacity=".55" stroke-width="2"/>
 <text x="34" y="191" fill="#e6f3fa" font-family="Arial,sans-serif" font-size="10" font-weight="700" letter-spacing="2.2">${label}</text>
 <text x="386" y="191" text-anchor="end" fill="${accent}" font-family="Arial,sans-serif" font-size="8" letter-spacing="1.5">GR / ARMORY</text>
 </svg>`;
 return 'data:image/svg+xml;charset=UTF-8,'+encodeURIComponent(svg);
}
const adminSessionStorageKey='glowRoyaleAdminSessionV1';
let adminSession=localStorage.getItem(adminSessionStorageKey)||'';
const loadingStarted=performance.now();
const ui={loading:$('loading'),hud:$('hud'),overlay:$('overlay'),end:$('end-screen'),pause:$('pause-screen'),start:$('start-btn'),again:$('again-btn'),pauseBtn:$('pause-btn'),resume:$('resume-btn'),quit:$('quit-btn'),hp:$('hp-bar'),hpText:$('hp-text'),shield:$('shield-bar'),shieldText:$('shield-text'),alive:$('alive'),zone:$('zone-label'),ammo:$('ammo'),toast:$('toast'),warning:$('zone-warning'),shoot:$('shoot-btn'),reload:$('reload-btn'),skill:$('skill-btn'),joystick:$('joystick'),stick:$('stick')};
let scene,camera,renderer,clock,mobileRenderConfig,lobbyRenderProfile,player,zoneRing,zoneWall,bots=[],pickups=[],bullets=[],grenades=[],grenadeEffects=[],solidWalls=[],deployedWalls=[],lootDrops=[];let wallCooldown=0;let lowPowerMode=false,mobileMode=false,foliageWindClock=0,foliageWindUpdateTimer=0,botUpdateAccumulator=0,cameraCollisionTimer=0,cameraHitFraction=1;const foliageWindMaterials=[],foliageWindGroups=[],cameraBlockers=[],cameraCollisionRaycaster=new THREE.Raycaster();let crouched=false,prone=false,sprintHeld=false,aiming=false,jumpVelocity=0,weaponSlot=0;let reloadRemaining=0,reloadDuration=1.8,reloading=false;let nearbyLoot=null;let activeEmotes=[];
const sensitivityDefaults={general:100,'red-dot':90,'2x':80,'4x':70,sniper:50,'free-look':100};
let savedSettings={};try{savedSettings=JSON.parse(localStorage.getItem('glowRoyaleSettingsV1')||'{}')}catch{}
const settings={scope:'general',graphicsQuality:savedSettings.graphicsQuality||(matchMedia('(pointer: coarse)').matches?'low':'balanced'),sensitivities:{...sensitivityDefaults,...(savedSettings.sensitivities||{})}};
let touchLookId=null,touchLookX=0,touchLookY=0;let cameraYaw=0,cameraPitch=.18,touchTargetYaw=0,touchTargetPitch=.18;
let running=false,paused=false,ended=false,fireHeld=false,firePointerId=null,lastShot=0,toastAt=0,hp=200,shield=0,ammo=30,reserve=999999,kills=0,damageDealt=0,elapsed=0,zoneRadius=48,zoneCenterX=0,zoneCenterZ=0,zonePhase=0,zonePhaseStarted=false,zoneTargetX=0,zoneTargetZ=0,zoneTargetRadius=48,zoneStartX=0,zoneStartZ=0,zoneStartRadius=48,dashReady=true,medkitCooldown=0,airdropSpawned=false,airdropVisual=null;
let matchPlaylist='royale',matchRanked=false,lastRankResult=null;
const lan={socket:null,id:null,code:'',hostId:null,status:'waiting',active:false,sequence:0,lastPoseAt:0,remotePlayers:new Map()};
let friendsSystem=null,onlineDuelChannel=null,onlineDuelUserId=null,onlinePartyMatch=false,duelSpawnSide='host';
const duelRound={player:0,opponent:0,number:1,transition:false,lastResolved:0,finished:false};
let accountCombatAccess=false,aimLockEnabled=false,aimKillEnabled=false,noReloadEnabled=false,espEnabled=false,espCanvas=null,espContext=null,espLastRenderAt=0,aimLockTarget=null,aimAssistTarget=null,aimAcquireFrame=0;let lobbyOperatorModel=null,lobbyScene=null,lobbyCamera=null,lobbyRenderer=null,lobbyRenderSize={width:0,height:0};const operatorTemplates={standing:null,running:null,standingAnimations:[],runningAnimations:[]};
const keys={},raycaster=new THREE.Raycaster(),aimPoint=new THREE.Vector3(),input={x:0,z:0,pointerX:0,pointerY:0,pointerActive:false,joyId:null,joyOrigin:null};
function material(c,e=0){return new THREE.MeshStandardMaterial({color:c,emissive:e,emissiveIntensity:e?1.1:0,roughness:.68,metalness:.04,flatShading:false});}
const foliageMaterialCache=new Map();
function foliageMaterial(color,amplitude=.12){
 const key=color+':'+amplitude;if(foliageMaterialCache.has(key))return foliageMaterialCache.get(key);
 const mat=new THREE.MeshStandardMaterial({color,roughness:.94,metalness:0,side:THREE.DoubleSide});
 mat.onBeforeCompile=shader=>{
  shader.uniforms.uFoliageTime={value:0};
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nuniform float uFoliageTime;');
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.x += sin((modelMatrix[3].x + modelMatrix[3].z + position.x * 2.0) * 0.11 + uFoliageTime * 1.35) * '+amplitude.toFixed(3)+' * max(position.y * 2.0, 0.0);');
  mat.userData.windUniform=shader.uniforms.uFoliageTime;
 };
 foliageWindMaterials.push(mat);foliageMaterialCache.set(key,mat);return mat;
}
function makeMicroNormalTexture(){
 const size=128,canvas=document.createElement('canvas');canvas.width=canvas.height=size;const ctx=canvas.getContext('2d'),image=ctx.createImageData(size,size),height=new Float32Array(size*size);
 for(let i=0;i<height.length;i++)height[i]=Math.random();
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const at=y*size+x,left=height[y*size+(x+size-1)%size],right=height[y*size+(x+1)%size],up=height[((y+size-1)%size)*size+x],down=height[((y+1)%size)*size+x],p=at*4;
  image.data[p]=128+(left-right)*34;image.data[p+1]=128+(up-down)*34;image.data[p+2]=250;image.data[p+3]=255;
 }
 ctx.putImageData(image,0,0);const texture=new THREE.CanvasTexture(canvas);texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(18,18);texture.colorSpace=THREE.NoColorSpace;texture.anisotropy=4;return texture;
}
function addBox(w,h,d,m,x,y,z,parent=scene){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);if(parent===scene&&h>1.2&&y>1)solidWalls.push({x,z,hw:w/2+.48,hd:d/2+.48});return o;}
function addCylinder(rt,rb,h,m,x,y,z,parent=scene){const o=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,12),m);o.position.set(x,y,z);o.castShadow=true;parent.add(o);return o;}
function makeWeaponVisual(){
 const group=new THREE.Group(),dark=material(0x172333),metal=material(0x52677b),accent=material(0x54f4ef,0x167b83);
 const receiver=new THREE.Mesh(new THREE.BoxGeometry(.19,.17,.72),dark);receiver.position.set(0,0,0);group.add(receiver);
 const upper=new THREE.Mesh(new THREE.BoxGeometry(.15,.075,.62),metal);upper.position.set(0,.105,-.025);group.add(upper);
 const barrel=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,.52,8),metal);barrel.rotation.x=Math.PI/2;barrel.position.set(0,.015,-.57);group.add(barrel);
 const muzzle=new THREE.Mesh(new THREE.CylinderGeometry(.075,.06,.12,8),accent);muzzle.rotation.x=Math.PI/2;muzzle.position.set(0,.015,-.88);group.add(muzzle);
 const stock=new THREE.Mesh(new THREE.BoxGeometry(.15,.13,.3),dark);stock.position.set(0,-.005,.47);group.add(stock);
 const magazine=new THREE.Mesh(new THREE.BoxGeometry(.13,.28,.2),dark);magazine.position.set(0,-.2,-.05);magazine.rotation.x=-.12;group.add(magazine);
 const grip=new THREE.Mesh(new THREE.BoxGeometry(.12,.25,.13),dark);grip.position.set(0,-.19,.19);grip.rotation.x=-.18;group.add(grip);
 const sight=new THREE.Mesh(new THREE.BoxGeometry(.1,.09,.13),accent);sight.position.set(0,.18,-.06);group.add(sight);
 const rail=new THREE.Mesh(new THREE.BoxGeometry(.055,.035,.38),accent);rail.position.set(0,.15,-.32);group.add(rail);const coil=new THREE.Mesh(new THREE.TorusGeometry(.09,.018,8,16),accent);coil.rotation.x=Math.PI/2;coil.position.set(0,.015,-.43);group.add(coil);const muzzleFlash=new THREE.Mesh(new THREE.ConeGeometry(.13,.28,8),new THREE.MeshBasicMaterial({color:0xffd36b,transparent:true,opacity:.95}));muzzleFlash.rotation.x=-Math.PI/2;muzzleFlash.position.set(0,.015,-.99);muzzleFlash.visible=false;group.add(muzzleFlash);group.userData.muzzleFlash=muzzleFlash;
 group.position.set(0,-.1,-.43);group.rotation.x=-.025;group.scale.setScalar(.92);group.userData.weaponId='pulse';
 return group;
}
function setCharacterWeapon(model,id){
 const weapon=model?.userData?.rig?.weapon;if(!weapon)return;
 if(weapon.userData.weaponId!==id){weapon.userData.weaponId=id;const barrel=weapon.children[2],muzzle=weapon.children[3],mag=weapon.children[5];barrel.scale.y=1;muzzle.position.z=-.88;mag.scale.y=1;weapon.scale.setScalar(.92);
 if(['longshot','ranger','heartshot'].includes(id)){barrel.scale.y=1.72;muzzle.position.z=-1.06;weapon.scale.set(1.12,1.02,1.12);}
 else if(['titan','bloom'].includes(id)){barrel.scale.y=.82;muzzle.position.z=-.75;weapon.scale.set(1.12,1.04,1.02);}
 else if(['viper','sidekick'].includes(id)){barrel.scale.y=.7;muzzle.position.z=-.68;mag.scale.y=.72;weapon.scale.set(.88,.9,.88);}
 else if(id==='guardian'){barrel.scale.y=1.25;mag.scale.y=1.55;weapon.scale.set(1.15,1.08,1.08);}
 else if(id==='carbine'){barrel.scale.y=1.2;weapon.scale.set(1.02,1,1);}}
 const skin=weaponSkinData?.find(s=>s.id===playerProfile.equippedWeaponSkin)||{color:0x54f4ef};for(const o of weapon.children){if(o.isMesh&&o.material?.color){o.material.color.setHex(skin.color);if(o.material.emissive)o.material.emissive.setHex(skin.color);}}
}
let operatorTextureMaps=null,worldSurfaceTextures=null;
function makeOperatorTextureMaps(){
 if(operatorTextureMaps)return operatorTextureMaps;
 const make=(base,colors)=>{const canvas=document.createElement('canvas');canvas.width=canvas.height=512;const ctx=canvas.getContext('2d');ctx.fillStyle=base;ctx.fillRect(0,0,512,512);
  for(let i=0;i<6200;i++){const x=Math.random()*512,y=Math.random()*512,r=1+Math.random()*8;ctx.fillStyle=colors[i%colors.length];ctx.globalAlpha=.12+Math.random()*.22;ctx.beginPath();ctx.ellipse(x,y,r,r*(.35+Math.random()*.8),Math.random()*Math.PI,0,Math.PI*2);ctx.fill();}
  ctx.globalAlpha=1;for(let y=0;y<512;y+=64){ctx.strokeStyle='rgba(220,232,238,.075)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(512,y);ctx.stroke();}
  for(let i=0;i<90;i++){const x=Math.random()*512,y=Math.random()*512;ctx.strokeStyle='rgba(225,235,240,.12)';ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+1+Math.random()*5,y+1+Math.random()*7);ctx.stroke();}
  const tex=new THREE.CanvasTexture(canvas);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(1.6,1.6);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;return tex;};
 operatorTextureMaps={cloth:make('#343d36',['#68735b','#202c28','#8b8667','#475347','#252e35']),armor:make('#18232b',['#40505b','#0a1118','#65727a','#26333d']),rubber:make('#11191d',['#2b3439','#080d11','#495158'])};return operatorTextureMaps;
}
function makeWorldSurfaceTextures(){
 if(worldSurfaceTextures)return worldSurfaceTextures;
 const make=(base,grain,mode)=>{const canvas=document.createElement('canvas');canvas.width=canvas.height=512;const ctx=canvas.getContext('2d');ctx.fillStyle=base;ctx.fillRect(0,0,512,512);
  for(let i=0;i<18000;i++){const x=Math.random()*512,y=Math.random()*512;ctx.fillStyle=grain[i%grain.length];ctx.globalAlpha=.08+Math.random()*.18;ctx.fillRect(x,y,1+Math.random()*4,1+Math.random()*3);}ctx.globalAlpha=1;
  if(mode==='concrete'){for(let y=0;y<512;y+=128){ctx.strokeStyle='rgba(20,27,30,.18)';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(512,y);ctx.stroke();}for(let x=0;x<512;x+=128){ctx.strokeStyle='rgba(230,224,202,.08)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,512);ctx.stroke();}}
  if(mode==='roof'){for(let y=0;y<512;y+=38){ctx.strokeStyle='rgba(5,10,15,.38)';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(512,y);ctx.stroke();ctx.strokeStyle='rgba(205,216,219,.12)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(0,y+5);ctx.lineTo(512,y+5);ctx.stroke();}}
  const tex=new THREE.CanvasTexture(canvas);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(2,2);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;return tex;};
 worldSurfaceTextures={concrete:make('#9b988b',['#e2dcc8','#686a63','#bbb5a5'],'concrete'),roof:make('#303d45',['#6e777a','#101b22','#4c575d'],'roof')};return worldSurfaceTextures;
}
function character(color,accent,gender='male',suitStyle=false){
 const g=new THREE.Group(),female=gender==='female';
 const maps=makeOperatorTextureMaps(),skin=new THREE.MeshStandardMaterial({color:female?0xdba98f:0xc98d6e,roughness:.78}),suit=new THREE.MeshStandardMaterial({color:suitStyle?0x11151b:color,map:maps.cloth,roughness:.94,metalness:0}),dark=new THREE.MeshStandardMaterial({color:suitStyle?0x171a20:0x202a32,map:maps.armor,roughness:.62,metalness:.18}),fabric=new THREE.MeshStandardMaterial({color:suitStyle?0xf2f2ed:0xffffff,map:maps.cloth,roughness:.96,metalness:0}),trim=new THREE.MeshStandardMaterial({color:suitStyle?0xe5e8ec:accent,metalness:suitStyle?0:.42,roughness:.38,emissive:suitStyle?0x000000:accent,emissiveIntensity:suitStyle?0:.12}),hair=material(female?0x211820:0x28231f),metal=new THREE.MeshStandardMaterial({color:0x56616a,metalness:.78,roughness:.3}),rubber=new THREE.MeshStandardMaterial({color:0xffffff,map:maps.rubber,roughness:.88,metalness:0});
 const mesh=(geo,mat,parent,pos=[0,0,0],scale=[1,1,1])=>{const o=new THREE.Mesh(geo,mat);o.position.set(...pos);o.scale.set(...scale);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;};
 const capsule=(r,len,mat,parent,pos)=>mesh(new THREE.CapsuleGeometry(r,len,5,12),mat,parent,pos);
 const torso=new THREE.Group();torso.position.y=1.02;g.add(torso);
 capsule(female?.265:.29,.58,suit,torso,[0,0,0]);
 mesh(new THREE.SphereGeometry(.29,18,14),suit,torso,[0,.23,-.015],[1,.62,.78]);
 mesh(new THREE.BoxGeometry(.57,.62,.24),dark,torso,[0,.02,-.13],[1,.95,.82]);
 mesh(new THREE.BoxGeometry(.48,.42,.055),suit,torso,[0,.05,-.27],[1,1,.7]);
 for(const x of [-.19,.19]){mesh(new THREE.BoxGeometry(.075,.56,.07),trim,torso,[x,.02,-.29]);mesh(new THREE.BoxGeometry(.16,.18,.09),fabric,torso,[x*.92,-.22,-.29]);}
 mesh(new THREE.BoxGeometry(.52,.09,.31),dark,torso,[0,-.39,0]);
 for(const x of [-.2,.2])mesh(new THREE.BoxGeometry(.13,.14,.12),metal,torso,[x,-.39,-.18]);
 const legs=[],arms=[];
 for(const x of [-1,1]){
  const leg=new THREE.Group();leg.position.set(x*.17,.48,0);g.add(leg);
  capsule(.115,.43,fabric,leg,[0,-.22,0]);mesh(new THREE.SphereGeometry(.13,12,10),fabric,leg,[0,-.43,0],[1,.8,1]);
  mesh(new THREE.BoxGeometry(.22,.18,.08),dark,leg,[0,-.39,-.105]);capsule(.105,.28,dark,leg,[0,-.58,-.015]);
  mesh(new THREE.BoxGeometry(.24,.15,.37),dark,leg,[0,-.78,-.055]);mesh(new THREE.BoxGeometry(.245,.055,.36),trim,leg,[0,-.84,-.055]);legs.push(leg);
  const arm=new THREE.Group();arm.position.set(x*.34,1.25,-.015);torso.add(arm);
  capsule(.105,.34,suit,arm,[0,-.19,0]);mesh(new THREE.SphereGeometry(.115,12,10),suit,arm,[0,-.36,-.015]);
  capsule(.085,.29,fabric,arm,[0,-.51,-.035]);mesh(new THREE.BoxGeometry(.2,.17,.19),dark,arm,[0,-.68,-.055]);
  const glove=material(suitStyle?0xf2f2ed:0x27333a),palm=mesh(new THREE.BoxGeometry(.15,.13,.12),glove,arm,[0,-.76,-.09]);palm.rotation.x=-.12;for(let finger=0;finger<4;finger++){const fx=(finger-1.5)*.035;mesh(new THREE.BoxGeometry(.027,.09,.035),glove,arm,[fx,-.84,-.12]);}mesh(new THREE.BoxGeometry(.035,.085,.035),glove,arm,[.095,-.77,-.12]).rotation.z=-.55;
  mesh(new THREE.BoxGeometry(.22,.12,.19),trim,arm,[0,-.11,-.01]);arms.push(arm);
 }
 mesh(new THREE.CylinderGeometry(.105,.12,.18,16),skin,g,[0,1.49,0]);
 const head=new THREE.Group();head.position.set(0,1.72,-.015);g.add(head);
 mesh(new THREE.SphereGeometry(.235,24,20),skin,head,[0,0,0],[.91,1.14,.88]);
 for(const x of [-.22,.22])mesh(new THREE.SphereGeometry(.07,12,10),skin,head,[x,-.015,0],[.55,.9,.6]);
 mesh(new THREE.ConeGeometry(.052,.13,10),skin,head,[0,-.04,-.205],[.8,1,.8]).rotation.x=-.32;
 for(const x of [-.09,.09]){mesh(new THREE.SphereGeometry(.026,10,8),material(0x201a19),head,[x,.025,-.205],[1,.8,.7]);mesh(new THREE.BoxGeometry(.075,.025,.025),hair,head,[x,.085,-.205]);}
 mesh(new THREE.SphereGeometry(.24,18,12),hair,head,[0,.14,.015],[1,.52,.94]);
 const helmetMat=new THREE.MeshPhysicalMaterial({color:0x34434a,metalness:.48,roughness:.28,clearcoat:.72,clearcoatRoughness:.2,transparent:suitStyle,opacity:suitStyle?0:1}),helmetTrim=new THREE.MeshStandardMaterial({color:0x71858a,metalness:.82,roughness:.24,transparent:suitStyle,opacity:suitStyle?0:1}),visorMat=new THREE.MeshPhysicalMaterial({color:0x172a32,metalness:.72,roughness:.12,clearcoat:1,clearcoatRoughness:.08,transparent:suitStyle,opacity:suitStyle?0:1});
 mesh(new THREE.SphereGeometry(.258,24,16,0,Math.PI*2,0,Math.PI*.59),helmetMat,head,[0,.145,.012],[1.02,1,.98]);
 mesh(new THREE.BoxGeometry(.53,.055,.38),helmetMat,head,[0,.065,-.005]);
 mesh(new THREE.BoxGeometry(.22,.035,.025),helmetTrim,head,[0,.255,-.215]);
 for(const hx of [-.245,.245]){mesh(new THREE.BoxGeometry(.045,.16,.19),helmetTrim,head,[hx,.12,.005]);mesh(new THREE.BoxGeometry(.055,.09,.1),helmetMat,head,[hx*.92,-.025,.015]);}
 mesh(new THREE.BoxGeometry(.39,.16,.075),visorMat,head,[0,-.105,-.19]);
 for(const px of [-.19,0,.19]){mesh(new THREE.BoxGeometry(.13,.17,.075),fabric,torso,[px,-.19,-.335]);mesh(new THREE.BoxGeometry(.13,.025,.08),trim,torso,[px,-.11,-.38]);}
 // Layered plate carrier, harness webbing and utility details.
 for(const sx of [-1,1]){
  const strap=mesh(new THREE.BoxGeometry(.075,.52,.045),dark,torso,[sx*.205,.035,-.36]);strap.rotation.z=-sx*.18;
  mesh(new THREE.BoxGeometry(.16,.13,.075),metal,torso,[sx*.22,.23,-.355]);
  mesh(new THREE.BoxGeometry(.17,.16,.085),fabric,torso,[sx*.22,-.31,-.355]);
  mesh(new THREE.BoxGeometry(.18,.045,.09),trim,torso,[sx*.22,-.235,-.405]);
  const pad=mesh(new THREE.SphereGeometry(.16,14,10),dark,torso,[sx*.31,.19,-.015],[1,.65,1.12]);pad.rotation.z=sx*.18;
  mesh(new THREE.BoxGeometry(.2,.12,.23),dark,g,[sx*.18,.48,-.01]);
  mesh(new THREE.BoxGeometry(.22,.075,.27),metal,g,[sx*.18,.39,-.04]);
  mesh(new THREE.BoxGeometry(.27,.12,.13),dark,g,[sx*.18,.12,.29]);
 }
 mesh(new THREE.BoxGeometry(.48,.035,.045),metal,torso,[0,-.02,-.405]);
 mesh(new THREE.BoxGeometry(.13,.12,.06),material(0x9b8655),torso,[0,-.02,-.445]);
 // Backpack frame, side utility pouches and rolled field kit.
 mesh(new THREE.BoxGeometry(.42,.58,.2),material(0x202d31),g,[0,1.02,.31]);
 mesh(new THREE.BoxGeometry(.34,.16,.22),fabric,g,[0,1.34,.32]);
 const bedroll=mesh(new THREE.CylinderGeometry(.095,.095,.42,12),material(0x59675a),g,[0,1.43,.32]);bedroll.rotation.z=Math.PI/2;
 for(const sx of [-1,1]){mesh(new THREE.BoxGeometry(.12,.28,.16),fabric,g,[sx*.25,1.02,.31]);mesh(new THREE.BoxGeometry(.08,.34,.035),metal,g,[sx*.22,1.02,.22]);}
 // Reinforced knee guards, boot soles and ankle straps.
 for(const leg of legs){mesh(new THREE.SphereGeometry(.13,12,9),material(0x46545b),leg,[0,-.37,-.11],[1,.72,.38]);mesh(new THREE.BoxGeometry(.25,.045,.36),material(0x090f13),leg,[0,-.87,-.055]);mesh(new THREE.BoxGeometry(.23,.045,.05),metal,leg,[0,-.65,-.12]);}
 if(female){mesh(new THREE.SphereGeometry(.24,16,12),hair,head,[0,-.12,.1],[1,.8,1.1]);for(const x of [-.2,.2])capsule(.055,.32,hair,head,[x,-.16,.08]);}else{for(let i=0;i<4;i++)mesh(new THREE.ConeGeometry(.065,.17,7),hair,head,[(i-1.5)*.1,.24,.01]);}
 const headset=material(0x18242b);for(const x of [-1,1]){mesh(new THREE.SphereGeometry(.075,12,10),headset,head,[x*.225,0,.005]);mesh(new THREE.BoxGeometry(.06,.035,.12),metal,head,[x*.24,-.02,-.02]);}
 mesh(new THREE.BoxGeometry(.38,.52,.2),dark,g,[0,1.02,.27]);mesh(new THREE.BoxGeometry(.28,.1,.22),trim,g,[0,1.2,.28]);
 const weapon=makeWeaponVisual();torso.add(weapon);weapon.position.set(0,-.08,-.42);weapon.rotation.x=-.04;
 arms[0].rotation.x=1.02;arms[1].rotation.x=1.14;arms[0].rotation.z=.12;arms[1].rotation.z=-.12;weapon.position.set(.015,-.12,-.53);
 g.userData.rig={torso,head,arms,legs,weapon,phase:Math.random()*6.28,gender};applyOperatorModels(g);return g;
}
function animateCharacter(model,dt,moving,firing=false){
 const rig=model?.userData?.rig;if(!rig||model.userData.emoteTimer>0)return;
 const isPlayer=model===player,low=isPlayer?(prone?1:crouched?.22:0):0;
 const airborne=isPlayer&&(player.position.y>.025||jumpVelocity>0);
 rig.phase+=dt*(moving?9.2:1.8);
 const swing=moving?Math.sin(rig.phase)*.78:Math.sin(rig.phase)*.012,legBend=isPlayer?(prone?-.72:crouched?-.8:0):0;
 rig.legs[0].rotation.x=airborne?-.48+Math.sin(rig.phase)*.16:swing+legBend;
 rig.legs[1].rotation.x=airborne?-.62-Math.sin(rig.phase)*.16:-swing+legBend;
 const armSway=moving?Math.sin(rig.phase)*.13:0;
 rig.arms[0].rotation.x=airborne?-1.65:1.02+armSway-low*.35;
 rig.arms[1].rotation.x=airborne?-1.82:1.12-armSway-low*.28;
 rig.arms[0].rotation.z=airborne?.28:.12;rig.arms[1].rotation.z=airborne?-.28:-.12;
 rig.weapon.position.y=.02+(firing?-.025:0);rig.weapon.rotation.x=firing?-.07:-.025;
 rig.torso.position.y=(1.02-low*.45)+(airborne?.035:moving?Math.abs(Math.sin(rig.phase*2))*.052:Math.sin(rig.phase)*.008);
 rig.torso.rotation.x=airborne?(jumpVelocity>0?-.13:.1):isPlayer?(prone?-.58:crouched?-.28:moving?-.07:0):moving?-.07:0;
 rig.torso.rotation.z=moving?Math.sin(rig.phase)*.035:0;rig.head.rotation.y=Math.sin(rig.phase*.45)*.025;
}
function buildOperatorVisual(template,height,animations=[],mode='idle'){
 const model=cloneSkinned(template);model.userData.motionBones=[];model.traverse(object=>{if(object.isBone){object.userData.motionBase=object.rotation.clone();model.userData.motionBones.push(object);}});
 model.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());if(!size.y)return model;
 const scale=height/size.y;model.scale.setScalar(scale);model.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale);model.rotation.y=Math.PI;
 model.traverse(object=>{if(object.isMesh){object.castShadow=false;object.receiveShadow=false;}});
 if(animations?.length){const clip=animations.find(c=>mode==='run'?/run|walk|move/i.test(c.name):/idle|stand/i.test(c.name))||animations[0],mixer=new THREE.AnimationMixer(model),action=mixer.clipAction(clip);action.play();action.timeScale=mode==='run'?1:.08;model.userData.motionMixer=mixer;model.userData.motionAction=action;}
 return model;
}
function animateOperatorVisual(visual,dt,moving,kind='',t=0){
 if(!visual)return;const mixer=visual.userData.motionMixer,action=visual.userData.motionAction,hasClip=!!(mixer&&action);
 if(hasClip){action.timeScale=kind?0:(moving?1:.08);mixer.update(dt);}
 if(!visual.userData.motionBones?.length){if(!hasClip){visual.userData.proceduralPhase=(visual.userData.proceduralPhase||0)+dt*(moving?10:2);visual.position.y=Math.sin(visual.userData.proceduralPhase*2)*(moving?.035:.012);visual.rotation.z=moving?Math.sin(visual.userData.proceduralPhase)*.025:0;}return;}
 const phase=(visual.userData.proceduralPhase||0)+dt*(moving?10:2);visual.userData.proceduralPhase=phase;
 for(const bone of visual.userData.motionBones){const name=bone.name.toLowerCase(),base=bone.userData.motionBase;if(!base)continue;let x=base.x,y=base.y,z=base.z;
  const side=/left|_l\b|\.l\b/.test(name)?1:/right|_r\b|\.r\b/.test(name)?-1:1;
  if(!hasClip&&/thigh|upleg|upper.?leg|calf|shin|foot|leg/.test(name))x+=moving?Math.sin(phase)*.62*side:Math.sin(phase)*.025;
  if(!hasClip&&/arm|shoulder|forearm|hand|wrist/.test(name))x+=moving?Math.sin(phase)*.13*side:Math.sin(phase)*.018;
  if(kind==='dance'&&/thigh|upleg|upper.?leg|calf|shin|foot|leg/.test(name))x+=Math.sin(t*8)*.62*side;
  if(kind==='wave'&&/arm|shoulder|forearm|hand|wrist/.test(name)&&side<0){x-=1.1;z-=.5+Math.sin(t*10)*.25;}
  if(kind==='dance'&&/arm|shoulder|forearm|hand|wrist/.test(name)){x-=1.2;z+=Math.sin(t*8)*.7*side;}
  if((kind==='flip'||kind==='jump'||kind==='pose')&&/arm|shoulder|forearm|hand|wrist/.test(name))x-=1.5;
  if(kind==='flip'&&/thigh|upleg|upper.?leg|calf|shin|foot|leg/.test(name))x+=Math.sin(t*5)*.9*side;
  if(kind==='laugh'&&/spine|chest|torso/.test(name))x+=.25+Math.sin(t*8)*.08;
  bone.rotation.set(x,y,z);
 }
}
function applyOperatorModels(actor){
 if(!actor)return;
 const existing=actor.userData.operatorPresentation;
 if(!existing)return;
 // Imported operator meshes can be static or have incompatible clips.
 // Keep the visible, procedurally animated character rig instead of gliding.
 existing.standing.visible=false;
 existing.running.visible=false;
 if(existing.fallback)existing.fallback.visible=true;
 actor.userData.operatorPresentation=null;
}
function refreshOperatorModels(){applyOperatorModels(player);bots.forEach(bot=>applyOperatorModels(bot.group));for(const remote of lan.remotePlayers.values())applyOperatorModels(remote.group);}
function buildLobbyMilitaryBase(){
 const mats=makeWorldSurfaceTextures(),concrete=new THREE.MeshStandardMaterial({color:0xb8b9ad,map:mats.concrete,roughness:.92}),darkMetal=new THREE.MeshStandardMaterial({color:0x263640,metalness:.72,roughness:.38}),containerMat=new THREE.MeshStandardMaterial({color:0x263d49,metalness:.42,roughness:.62}),glass=new THREE.MeshPhysicalMaterial({color:0x263f4b,metalness:.45,roughness:.18,clearcoat:.7});
 const add=(geo,mat,x,y,z,rx=0,ry=0,rz=0)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.castShadow=true;m.receiveShadow=true;lobbyScene.add(m);return m;};
 lobbyScene.background=new THREE.Color(0x7896a8);lobbyScene.fog=new THREE.Fog(0x7896a8,17,42);
 const ground=add(new THREE.PlaneGeometry(34,28),new THREE.MeshStandardMaterial({color:0x5b6658,roughness:1}),0,-.2,-5,-Math.PI/2);ground.receiveShadow=true;
 // Large hangar wall and illuminated windows behind the operator.
 add(new THREE.BoxGeometry(15,4.8,.65),concrete,0,2.15,-10);
 add(new THREE.BoxGeometry(15.5,.22,.9),darkMetal,0,4.62,-10);
 for(let x=-5.7;x<=5.8;x+=2.85){add(new THREE.BoxGeometry(.11,4.1,.08),darkMetal,x,2.1,-9.62);add(new THREE.BoxGeometry(1.75,1.05,.08),glass,x,2.85,-9.58);add(new THREE.BoxGeometry(1.9,.09,.16),darkMetal,x,2.27,-9.53);}
 add(new THREE.BoxGeometry(3.4,2.1,.12),darkMetal,-4.8,1.35,-9.48);
 // Hangar roof beams, warning stripes and facade lights.
 for(let x=-6.5;x<=6.5;x+=3.25){add(new THREE.BoxGeometry(.12,.18,.95),darkMetal,x,4.48,-9.55);}
 for(let x=-5.8;x<=5.8;x+=2.9){const lamp=add(new THREE.BoxGeometry(.58,.08,.1),new THREE.MeshBasicMaterial({color:0xffd58b}),x,4.05,-9.48);const glow=new THREE.PointLight(0xffc875,.55,5);glow.position.set(x,3.9,-8.7);lobbyScene.add(glow);}
 // Military shipping containers with corrugated sides.
 for(const side of [-1,1]){const x=side*5.1;add(new THREE.BoxGeometry(3.2,1.65,2.2),containerMat,x,.68,-5.2);for(let k=-7;k<=7;k++){add(new THREE.BoxGeometry(.045,1.5,.055),darkMetal,x+k*.2,.68,-4.08);}add(new THREE.BoxGeometry(3.25,.08,2.25),darkMetal,x,1.53,-5.2);add(new THREE.BoxGeometry(.16,1.45,.12),darkMetal,x-1.25,.68,-4.02);add(new THREE.BoxGeometry(.16,1.45,.12),darkMetal,x+1.25,.68,-4.02);}
 // Guard tower, antenna and searchlight to the far left.
 add(new THREE.BoxGeometry(1.75,2.8,1.6),darkMetal,-8.2,2.2,-8.1);add(new THREE.BoxGeometry(2.25,.18,2.05),darkMetal,-8.2,3.65,-8.1);add(new THREE.BoxGeometry(1.9,1.1,1.8),glass,-8.2,4.25,-8.1);add(new THREE.CylinderGeometry(.035,.05,1.5,8),darkMetal,-8.2,5.55,-8.1);add(new THREE.SphereGeometry(.12,10,8),new THREE.MeshBasicMaterial({color:0x55e8ef}),-8.2,6.32,-8.1);
 // Stacked supply crates around the perimeter, leaving the operator unobstructed.
 for(const [x,z] of [[-3.6,-3.8],[3.8,-3.7],[-7,-3.3],[7,-3.5]]){add(new THREE.BoxGeometry(1.15,.95,1),darkMetal,x,.48,z);for(let y=.12;y<.9;y+=.25)add(new THREE.BoxGeometry(1.18,.035,1.03),containerMat,x,y,z);add(new THREE.BoxGeometry(1.2,.08,1.05),darkMetal,x,.97,z);}
 // Perimeter floodlights and a parked transport aircraft silhouette.
 for(const x of [-9,9]){add(new THREE.CylinderGeometry(.055,.075,5.6,8),darkMetal,x,2.6,-5.8);const light=new THREE.SpotLight(0x8bdff1,1.6,18,.42,.5,1.2);light.position.set(x,5.25,-5.8);light.target.position.set(0,0,-1);lobbyScene.add(light,light.target);}
 const aircraft=new THREE.Group(),body=new THREE.Mesh(new THREE.CapsuleGeometry(.22,3.2,4,10),darkMetal);body.rotation.z=Math.PI/2;aircraft.add(body);const wings=new THREE.Mesh(new THREE.BoxGeometry(.5,.07,4.8),darkMetal);aircraft.add(wings);const tail=new THREE.Mesh(new THREE.BoxGeometry(.4,.06,1.6),darkMetal);tail.position.x=-1.65;aircraft.add(tail);aircraft.position.set(7,5.5,-13);aircraft.rotation.y=-.3;lobbyScene.add(aircraft);
}
function loadLobbyOperator(){
 // Use the same articulated operator builder as the actual match player.
 // The previous imported GLB was an unrigged static mesh, so it could only bob in the lobby.
 lobbyScene=new THREE.Scene();
 lobbyScene.add(new THREE.HemisphereLight(0xeaf5ff,0x263746,2.35));
 const key=new THREE.DirectionalLight(0xffe7c0,3.1);key.position.set(-3.5,7,4.5);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.near=.5;key.shadow.camera.far=18;lobbyScene.add(key);
 const rim=new THREE.DirectionalLight(0x55d9e8,2.1);rim.position.set(4,4,-4);lobbyScene.add(rim);
 const fill=new THREE.DirectionalLight(0xff4fa3,.72);fill.position.set(3,2,5);lobbyScene.add(fill);
 const stage=new THREE.Mesh(new THREE.CylinderGeometry(1.55,1.72,.16,64),new THREE.MeshStandardMaterial({color:0x102c3a,metalness:.72,roughness:.3,emissive:0x063b49,emissiveIntensity:.55}));stage.position.y=-.08;stage.receiveShadow=true;lobbyScene.add(stage);
 const stageRing=new THREE.Mesh(new THREE.TorusGeometry(1.58,.025,8,80),new THREE.MeshBasicMaterial({color:0x54f4ef}));stageRing.rotation.x=Math.PI/2;stageRing.position.y=.015;lobbyScene.add(stageRing);
 const stageRing2=new THREE.Mesh(new THREE.TorusGeometry(1.38,.012,8,80),new THREE.MeshBasicMaterial({color:0xff4fa3}));stageRing2.rotation.x=Math.PI/2;stageRing2.position.y=.02;lobbyScene.add(stageRing2);
 const floor=new THREE.Mesh(new THREE.CircleGeometry(3.8,64),new THREE.MeshStandardMaterial({color:0x071321,metalness:.28,roughness:.82}));floor.rotation.x=-Math.PI/2;floor.position.y=-.18;floor.receiveShadow=true;lobbyScene.add(floor);
  buildLobbyMilitaryBase();
 lobbyOperatorModel=makePlayerCharacter();lobbyOperatorModel.rotation.y=Math.PI;
 lobbyOperatorModel.traverse(o=>{if(o.isMesh){o.castShadow=!mobileMode;o.receiveShadow=!mobileMode;}});
 lobbyScene.add(lobbyOperatorModel);lobbyOperatorModel.visible=!running;
 const mount=$('lobby-avatar');if(mount&&!lobbyRenderer){lobbyRenderer=new THREE.WebGLRenderer({alpha:true,antialias:!mobileMode,powerPreference:'high-performance'});lobbyRenderer.setPixelRatio(Math.min(devicePixelRatio,mobileMode?1:1.35));lobbyRenderProfile=createMobileRendering(lobbyRenderer,{mobile:mobileMode,quality:settings.graphicsQuality});lobbyRenderer.toneMappingExposure=1.12;lobbyRenderer.setClearColor(0x000000,0);lobbyRenderer.domElement.className='lobby-avatar-canvas';mount.append(lobbyRenderer.domElement);$('lobby-operator')?.classList.add('hidden');}
 lobbyCamera=new THREE.PerspectiveCamera(30,1,.1,50);lobbyCamera.position.set(.05,1.55,6.25);lobbyCamera.lookAt(0,1.12,0);
 player.visible=running;
}

function makeGrassTexture(){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=512;const ctx=canvas.getContext('2d');
 ctx.fillStyle='#536b3e';ctx.fillRect(0,0,512,512);
 for(let i=0;i<15000;i++){const x=Math.random()*512,y=Math.random()*512,r=.5+Math.random()*2.4;ctx.fillStyle=['rgba(28,57,31,.18)','rgba(156,151,91,.14)','rgba(194,181,119,.09)','rgba(20,45,26,.13)'][i%4];ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}
 for(let i=0;i<75;i++){const x=Math.random()*512,y=Math.random()*512;const g=ctx.createRadialGradient(x,y,2,x,y,18+Math.random()*28);g.addColorStop(0,'rgba(129,137,75,.22)');g.addColorStop(1,'rgba(129,137,75,0)');ctx.fillStyle=g;ctx.fillRect(x-50,y-50,100,100);}
 const tex=new THREE.CanvasTexture(canvas);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(5,5);tex.colorSpace=THREE.SRGBColorSpace;return tex;
}
function addTree(x,z,scale=1,type=Math.floor(Math.random()*3)){
 const g=new THREE.Group(),trunk=new THREE.Mesh(new THREE.CylinderGeometry(.16*scale,.27*scale,(type===2?1.65:2.7)*scale,8),material(0x57402c));trunk.position.y=(type===2?.82:1.35)*scale;trunk.castShadow=true;trunk.receiveShadow=true;g.add(trunk);
 const greens=[0x345c32,0x416b38,0x55783d,0x294d2c].map(c=>foliageMaterial(c,type===2?.045:.085));
 if(type===1){for(let i=0;i<3;i++){const crown=new THREE.Mesh(new THREE.ConeGeometry((1.15-i*.19)*scale,(2.05-i*.22)*scale,8),greens[i]);crown.position.y=(1.8+i*.52)*scale;crown.castShadow=true;g.add(crown);}}
 else if(type===2){for(let i=0;i<3;i++){const crown=new THREE.Mesh(new THREE.IcosahedronGeometry((.48+Math.random()*.12)*scale,1),greens[i]);crown.position.set((Math.random()-.5)*.35*scale,(1.45+i*.2)*scale,(Math.random()-.5)*.3*scale);crown.scale.set(1,.9,1);crown.castShadow=true;g.add(crown);}}
 else{for(let i=0;i<4;i++){const crown=new THREE.Mesh(new THREE.IcosahedronGeometry((1.15+Math.random()*.28)*scale,1),greens[i]);crown.position.set((Math.random()-.5)*.65*scale,(2.25+i*.42)*scale,(Math.random()-.5)*.55*scale);crown.scale.set(1.05,.9,1);crown.castShadow=true;g.add(crown);}}
 g.position.set(x,0,z);g.rotation.y=Math.random()*6.28;g.userData.cameraCollider=true;scene.add(g);foliageWindGroups.push({group:g,phase:Math.random()*6.28,amount:type===2?.012:.006});
}
function addBush(x,z,scale=1){
 const g=new THREE.Group(),greens=[0x355b30,0x416d36,0x507a3c,0x294e2d];
 for(let i=0;i<7;i++){const leaf=new THREE.Mesh(new THREE.IcosahedronGeometry((.34+Math.random()*.25)*scale,1),foliageMaterial(greens[i%4],.055));leaf.position.set((Math.random()-.5)*1.05*scale,(.25+Math.random()*.48)*scale,(Math.random()-.5)*.85*scale);leaf.scale.y=.72;leaf.castShadow=true;g.add(leaf);}
 g.position.set(x,0,z);scene.add(g);foliageWindGroups.push({group:g,phase:Math.random()*6.28,amount:.012});
}
function addFern(x,z,scale=1){
 const g=new THREE.Group(),stemMat=material(0x49683b),leafMat=foliageMaterial(0x547b43,.075);
 for(let i=0;i<6;i++){const a=i/6*Math.PI*2,leaf=new THREE.Mesh(new THREE.ConeGeometry(.075*scale,.9*scale,5),leafMat);leaf.position.set(Math.cos(a)*.28*scale,.36*scale,Math.sin(a)*.28*scale);leaf.rotation.z=-Math.cos(a)*.72;leaf.rotation.x=Math.sin(a)*.72;leaf.rotation.y=a;g.add(leaf);}
 const stem=new THREE.Mesh(new THREE.CylinderGeometry(.018*scale,.03*scale,.5*scale,5),stemMat);stem.position.y=.25*scale;g.add(stem);g.position.set(x,0,z);scene.add(g);
}
function addRock(x,z,scale=1){
 const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(scale,1),new THREE.MeshStandardMaterial({color:0x77796d,roughness:.96,metalness:0}));rock.position.set(x,scale*.42,z);rock.scale.set(1.35,.72,1);rock.rotation.set(Math.random()*.25,Math.random()*3,Math.random()*.2);rock.castShadow=true;rock.receiveShadow=true;rock.userData.cameraCollider=true;scene.add(rock);
 const moss=new THREE.Mesh(new THREE.SphereGeometry(scale*.68,10,7,0,Math.PI*2,0,Math.PI*.43),foliageMaterial(0x405c37,.025));moss.position.set(x,scale*.77,z);moss.scale.set(1.3,.34,1);moss.rotation.y=rock.rotation.y;scene.add(moss);
}
const buildingRoofs=[];
function addBattleBuilding(x,z,w=9,d=8,h=4.2){
 const worldMaps=makeWorldSurfaceTextures(),g=new THREE.Group(),shadow=material(0x665e4d),wall=new THREE.MeshStandardMaterial({color:0xffffff,map:worldMaps.concrete,roughness:.94,metalness:0}),roof=new THREE.MeshStandardMaterial({color:0xffffff,map:worldMaps.roof,roughness:.78,metalness:.22}),glass=new THREE.MeshPhysicalMaterial({color:0x243d49,roughness:.12,metalness:.32,transmission:.12,transparent:true,opacity:.92});
 const floor=new THREE.Mesh(new THREE.BoxGeometry(w,.25,d),shadow);floor.position.y=.12;g.add(floor);
 const doorWidth=1.55,sideWidth=(w-doorWidth)/2;for(const side of [-1,1]){const frontPart=new THREE.Mesh(new THREE.BoxGeometry(sideWidth,h,.32),wall);frontPart.position.set(side*(doorWidth/2+sideWidth/2),h/2,d/2);g.add(frontPart);}const lintel=new THREE.Mesh(new THREE.BoxGeometry(doorWidth,.55,.32),wall);lintel.position.set(0,h-.275,d/2);g.add(lintel);
 const back=new THREE.Mesh(new THREE.BoxGeometry(w,h,.32),wall);back.position.set(0,h/2,-d/2);g.add(back);
 for(const side of [-1,1]){const mesh=new THREE.Mesh(new THREE.BoxGeometry(.32,h,d),wall);mesh.position.set(side*w/2,h/2,0);g.add(mesh);}
 const top=new THREE.Mesh(new THREE.BoxGeometry(w+.5,.32,d+.5),roof);top.position.y=h+.12;g.add(top);buildingRoofs.push({mesh:top,group:g,floor,x,z,hw:w/2,hd:d/2});
 const door=new THREE.Mesh(new THREE.BoxGeometry(1.15,2.45,.08),shadow);door.position.set(-w*.22,1.23,d/2+.19);g.add(door);
 for(const wx of [-w*.22,w*.22]){const frame=new THREE.Mesh(new THREE.BoxGeometry(1.32,1.22,.13),shadow);frame.position.set(wx,2.65,d/2+.17);g.add(frame);const win=new THREE.Mesh(new THREE.BoxGeometry(1.12,1.02,.075),glass);win.position.set(wx,2.65,d/2+.25);g.add(win);for(const dx of [-.54,.54]){const mullion=new THREE.Mesh(new THREE.BoxGeometry(.045,1.08,.09),roof);mullion.position.set(wx+dx,2.65,d/2+.3);g.add(mullion);}const cross=new THREE.Mesh(new THREE.BoxGeometry(1.12,.045,.09),roof);cross.position.set(wx,2.65,d/2+.3);g.add(cross);const sill=new THREE.Mesh(new THREE.BoxGeometry(1.5,.14,.25),shadow);sill.position.set(wx,2.08,d/2+.22);g.add(sill);}
 g.position.set(x,0,z);g.rotation.y=Math.random()*.12;g.userData.cameraCollider=true;g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});scene.add(g);
 solidWalls.push({x,z:z-d/2,hw:w/2,hd:.28},{x:x-w/2,z,hw:.28,hd:d/2},{x:x+w/2,z,hw:.28,hd:d/2},{x:x-w/2+sideWidth/2-doorWidth/4,z:z+d/2,hw:sideWidth/2,hd:.28},{x:x+w/2-sideWidth/2+doorWidth/4,z:z+d/2,hw:sideWidth/2,hd:.28});
}
function makeGrassClumpGeometry(){
 const positions=[],indices=[];
 for(let blade=0;blade<3;blade++){
  const a=blade*Math.PI/3,dx=Math.cos(a),dz=Math.sin(a),width=.055;
  const base=positions.length/3;
  const points=[
   [-dx*width,0,-dz*width],[dx*width,0,dz*width],
   [dx*.035,.31,dz*.035],[dx*.018,.66,dz*.018]
  ];
  for(const p of points)positions.push(...p);
  indices.push(base,base+1,base+2,base+1,base+3,base+2);
 }
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 geometry.setIndex(indices);geometry.computeVertexNormals();return geometry;
}
function addIndustrialYardSetDressing(lowPower){
 const c=material(0xaaa99f),lt=material(0xc2c0b5),brick=material(0x9b5540),tan=material(0xb7a78a),glass=material(0xf2d77a),metal=material(0x343e43),rib=material(0x536067),yellow=material(0xf2c52e),black=material(0x171c1f),blue=material(0x1769bb),asphalt=material(0x3d454a);
 const road=new THREE.Mesh(new THREE.PlaneGeometry(12,76),asphalt);road.rotation.x=-Math.PI/2;road.position.set(-1,-.025,-18);scene.add(road);
 for(const x of [-7.2,5.2]){const q=new THREE.Mesh(new THREE.BoxGeometry(.42,.16,76),lt);q.position.set(x,.04,-18);scene.add(q);}
 for(let z=-53;z<18;z+=8){const q=new THREE.Mesh(new THREE.BoxGeometry(.16,.025,3.2),lt);q.position.set(-1,.012,z);scene.add(q);}
 const wall=new THREE.Mesh(new THREE.BoxGeometry(34,3.6,.7),c);wall.position.set(15,1.8,-12);scene.add(wall);solidWalls.push({x:15,z:-12,hw:17,hd:.5});
 for(let x=-1.5;x<32;x+=3){const q=new THREE.Mesh(new THREE.BoxGeometry(1.45,.22,.76),x%6<3?yellow:black);q.position.set(x,.18,-11.6);scene.add(q);}
 const box=new THREE.Mesh(new THREE.BoxGeometry(7,3.2,3.4),metal);box.position.set(7,1.6,-5.8);scene.add(box);solidWalls.push({x:7,z:-5.8,hw:3.8,hd:2});
 for(let i=0;i<(lowPower?12:24);i++){const x=3.75+i*(6.5/(lowPower?11:23)),q=new THREE.Mesh(new THREE.BoxGeometry(.07,3.05,.08),rib);q.position.set(x,1.6,-4.03);scene.add(q);}
 const building=(x,z,w,h,d,m)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);b.position.set(x,h/2,z);scene.add(b);solidWalls.push({x,z,hw:w/2+.2,hd:d/2+.2});for(let y=1;y<h-.3;y+=1.45)for(let xx=x-w/2+1;xx<x+w/2-.5;xx+=1.7){const win=new THREE.Mesh(new THREE.BoxGeometry(.9,.72,.055),glass);win.position.set(xx,y,z+d/2+.04);scene.add(win);}};building(-13,-20,9,8,7,brick);building(23,-25,10,7,8,tan);
 const lamp=(x,z)=>{const p=new THREE.Mesh(new THREE.CylinderGeometry(.07,.1,3.8,7),black);p.position.set(x,1.9,z);scene.add(p);const arm=new THREE.Mesh(new THREE.CylinderGeometry(.055,.07,1.2,7),black);arm.rotation.z=.85;arm.position.set(x+.45,3.65,z);scene.add(arm);const h=new THREE.Mesh(new THREE.BoxGeometry(.75,.16,.32),lt);h.position.set(x+.86,3.83,z);scene.add(h);};lamp(-8,-2);lamp(-8,-27);lamp(12,-31);
 for(const [x,z,m] of [[-5,-6,blue],[-4,-6,blue],[11,-8,lt],[12,-8,blue]]){const b=new THREE.Mesh(new THREE.CylinderGeometry(.38,.38,.9,8),m);b.position.set(x,.45,z);scene.add(b);}
 for(const [x,z] of [[-19,-8],[-21,-29],[29,-7],[28,-36]]){const t=new THREE.Mesh(new THREE.CylinderGeometry(.18,.24,1.8,6),material(0x70513a));t.position.set(x,.9,z);scene.add(t);const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(1.35,1),material(0x4d8d4a));crown.position.set(x,2.55,z);scene.add(crown);}
}
function buildNaturalBattlefield(lowPower){
 scene.background=new THREE.Color(0x9dc9ec);scene.fog=new THREE.FogExp2(0x9dc9ec,.0019);
 const groundMat=new THREE.MeshStandardMaterial({map:makeGrassTexture(),normalMap:lowPower?null:makeMicroNormalTexture(),normalScale:new THREE.Vector2(.32,.32),color:0xffffff,roughness:.98,metalness:0});
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(280,280,lowPower?16:96,lowPower?16:96),groundMat);ground.rotation.x=-Math.PI/2;ground.position.y=-.08;ground.receiveShadow=true;scene.add(ground);
 const dirt=material(0x887c58),road=new THREE.Mesh(new THREE.PlaneGeometry(10,280),dirt);road.rotation.x=-Math.PI/2;road.position.set(4,-.045,0);road.receiveShadow=true;scene.add(road);
 const path=new THREE.Mesh(new THREE.PlaneGeometry(280,4),material(0x8e835f));path.rotation.x=-Math.PI/2;path.position.set(0,-.04,-13);scene.add(path);
 addIndustrialYardSetDressing(lowPower);
 [[-22,-19,10,8,4.4],[22,-24,9,8,4.1],[-29,15,8,7,3.8],[28,18,10,8,4.5],[0,-39,12,9,4.6],[-72,-76,11,9,4.2],[68,-82,10,9,4.4],[-98,-20,9,8,4.1],[96,28,12,9,4.6],[-66,82,10,8,4.2],[72,88,11,9,4.5],[8,103,12,9,4.4],[-112,68,9,8,4.1],[112,-78,10,8,4.3]].forEach(v=>addBattleBuilding(...v));
 const treeCount=lowPower?18:105,bushCount=lowPower?14:125,rockCount=lowPower?6:38;
 for(let i=0;i<treeCount;i++){const a=Math.random()*Math.PI*2,r=24+Math.random()*105,x=Math.cos(a)*r,z=Math.sin(a)*r;if(Math.abs(x)<12&&Math.abs(z)<13)continue;addTree(x,z,.72+Math.random()*.62,i%3);}
 for(let i=0;i<bushCount;i++){const x=(Math.random()-.5)*260,z=(Math.random()-.5)*260;if(Math.abs(x)<7&&Math.abs(z)<8)continue;addBush(x,z,.7+Math.random()*.9);}
 for(let i=0;i<rockCount;i++){const x=(Math.random()-.5)*250,z=(Math.random()-.5)*250;addRock(x,z,.55+Math.random()*.9);}
 const fernCount=lowPower?0:48;for(let i=0;i<fernCount;i++){const x=(Math.random()-.5)*240,z=(Math.random()-.5)*240;if(Math.abs(x)<8&&Math.abs(z)<9)continue;addFern(x,z,.65+Math.random()*.65);}
 const bladeGeo=new THREE.ConeGeometry(.045,.48,3),bladeMat=foliageMaterial(0x6d8b48,.065),count=lowPower?96:1700,grass=new THREE.InstancedMesh(bladeGeo,bladeMat,count),dummy=new THREE.Object3D();
 for(let i=0;i<count;i++){dummy.position.set((Math.random()-.5)*270,.18,(Math.random()-.5)*270);dummy.rotation.set((Math.random()-.5)*.18,Math.random()*6.28,(Math.random()-.5)*.18);dummy.scale.setScalar(.35+Math.random()*.8);dummy.updateMatrix();grass.setMatrixAt(i,dummy.matrix);}
 grass.instanceMatrix.needsUpdate=true;scene.add(grass);
 const clumpCount=lowPower?100:780,clumps=new THREE.InstancedMesh(makeGrassClumpGeometry(),foliageMaterial(0x668b45,.085),clumpCount),bladeDummy=new THREE.Object3D();
 const grassTints=[new THREE.Color(0x78964c),new THREE.Color(0x526f37),new THREE.Color(0x91a85b),new THREE.Color(0x405d32)];
 for(let i=0;i<clumpCount;i++){
  bladeDummy.position.set((Math.random()-.5)*270,.015,(Math.random()-.5)*270);
  bladeDummy.rotation.set(0,Math.random()*Math.PI*2,0);
  const scale=.62+Math.random()*.78;bladeDummy.scale.setScalar(scale);bladeDummy.updateMatrix();
  clumps.setMatrixAt(i,bladeDummy.matrix);clumps.setColorAt(i,grassTints[i%grassTints.length]);
 }
 clumps.instanceMatrix.needsUpdate=true;if(clumps.instanceColor)clumps.instanceColor.needsUpdate=true;
 scene.add(clumps);
}
let combatAccessFlags={sh:false,dp:false,royal420:false,nr:false,ak:false};
const remoteAimKillAccessCache=new Map();
function hasRemoteAimKillAccess(uid){const playerUid=String(uid||'').trim();if(!/^\d{1,20}$/.test(playerUid))return false;const cached=remoteAimKillAccessCache.get(playerUid);if(cached?.expiresAt>Date.now())return cached.allowed===true;if(cached?.promise)return false;const record={allowed:false,expiresAt:0,promise:null};record.promise=supabase.functions.invoke('admin-grant',{body:{action:'check-access',playerUid}}).then(({data,error})=>{record.allowed=!error&&data?.ok===true&&data.access?.ak===true;record.expiresAt=Date.now()+3000;record.promise=null;}).catch(()=>{record.allowed=false;record.expiresAt=Date.now()+3000;record.promise=null;});remoteAimKillAccessCache.set(playerUid,record);return false;}
const royal420RemoteAccessCache=new Map();
function hasRemoteRoyal420Access(uid){const playerUid=String(uid||'').trim();if(!/^\d{1,20}$/.test(playerUid))return false;if(playerUid===ROYAL_WEAPON_UID)return true;const cached=royal420RemoteAccessCache.get(playerUid);if(cached?.expiresAt>Date.now())return cached.allowed===true;if(cached?.promise)return false;const record={allowed:false,expiresAt:0,promise:null};record.promise=supabase.functions.invoke('admin-grant',{body:{action:'check-access',playerUid}}).then(({data,error})=>{record.allowed=!error&&data?.ok===true&&data.access?.royal420===true;record.expiresAt=Date.now()+3000;record.promise=null;}).catch(()=>{record.allowed=false;record.expiresAt=Date.now()+3000;record.promise=null;});royal420RemoteAccessCache.set(playerUid,record);return false;}
let accountRestrictionCheckBusy=false;
async function enforceAccountRestriction(){
 if(accountRestrictionCheckBusy||!playerProfile.uid||!navigator.onLine)return false;
 accountRestrictionCheckBusy=true;
 try{
  const {data:{session},error:sessionError}=await supabase.auth.getSession();
  if(sessionError||!session?.access_token)return false;
  const {data,error}=await supabase.functions.invoke('admin-grant',{body:{action:'check-account-status',playerUid:String(playerProfile.uid)}});
  if(error)throw error;
  if(!data?.ok)throw new Error(data?.error||'Account status check failed.');
  const restricted=data.status==='banned'||data.status==='suspended';
  $('account-restriction').classList.toggle('hidden',!restricted);
  if(restricted){
   // Immediately terminate any live match or online room before showing the restriction screen.
   if(running||lan.active||lan.socket||onlineDuelChannel){
    if(lan.socket||onlineDuelChannel||lan.active)leaveLan();
    running=false;paused=false;ended=true;fireHeld=false;sprintHeld=false;
    ui.hud.classList.add('hidden');ui.pause.classList.add('hidden');ui.end.classList.add('hidden');
    ui.overlay.classList.add('hidden');$('identity-screen').classList.add('hidden');
   }
   $('account-restriction-title').textContent=data.status==='banned'?'ACCOUNT BANNED':'ACCOUNT SUSPENDED';
   let restrictionMessage=data.status==='banned'?'There are abnormal activities in your account and it is banned.':'Your account has been suspended by Glow Royale administration.';
   if(data.status==='banned'){
    if(data.expiresAt){
     const remaining=Math.max(0,new Date(data.expiresAt).getTime()-Date.now()),days=Math.floor(remaining/86400000),hours=Math.floor((remaining%86400000)/3600000);
     const timeLeft=days>0?days+' day'+(days===1?'':'s')+(hours?' and '+hours+' hour'+(hours===1?'':'s'):''):hours>0?hours+' hour'+(hours===1?'':'s'):'less than 1 hour';
     restrictionMessage='Temporary ban: '+timeLeft+' remaining. Expires '+new Date(data.expiresAt).toLocaleString()+'.';
    }else restrictionMessage='Permanent account ban. No automatic expiry is set.';
   }
   $('account-restriction-message').textContent=restrictionMessage;
   $('account-restriction-reason').textContent=data.reason?'Reason: '+data.reason:'Contact Glow Royale support if you believe this is a mistake.';
   $('account-restriction-uid').textContent=String(playerProfile.uid);
   return true;
  }
  return false;
 }catch(error){console.warn('Account restriction check failed:',error);return false;}
 finally{accountRestrictionCheckBusy=false;}
}
$('account-restriction-recheck').addEventListener('click',async()=>{
 const button=$('account-restriction-recheck');button.disabled=true;button.textContent='CHECKING…';
 const restricted=await enforceAccountRestriction();
 button.disabled=false;button.textContent='RECHECK ACCOUNT STATUS';
 if(!restricted)toast('ACCOUNT STATUS CLEAR');
});

async function verifyAccountCombatAccess(){try{const uid=String(playerProfile.uid||'').trim();if(!/^\d{1,20}$/.test(uid))return {sh:false,dp:false,royal420:false,nr:false,ak:false};const {data,error}=await supabase.functions.invoke('admin-grant',{body:{action:'check-access',playerUid:uid}});if(error){console.warn('Player permission lookup failed:',error);return {lookupFailed:true};}if(!data?.ok){console.warn('Player permission lookup rejected:',data?.error||'unknown response');return {lookupFailed:true};}return {sh:data.access?.sh===true,dp:data.access?.dp===true,royal420:data.access?.royal420===true,nr:data.access?.nr===true,ak:data.access?.ak===true};}catch(error){console.warn('Player permission lookup error:',error);return {lookupFailed:true};}}
function applyAccountCombatAccess(access){if(!access||access.lookupFailed)return;const next={sh:access.sh===true,dp:access.dp===true,royal420:access.royal420===true,nr:access.nr===true,ak:access.ak===true},changed=Object.keys(next).some(key=>next[key]!==combatAccessFlags[key]);combatAccessFlags=next;accountCombatAccess=next.sh||next.dp||next.nr||next.ak||next.royal420;if(!next.sh)aimLockEnabled=false;if(!next.dp)espEnabled=false;if(!next.nr)noReloadEnabled=false;if(!next.ak)aimKillEnabled=false;if(!next.royal420&&!isRoyalWeaponOwner()){playerProfile.weapons=playerProfile.weapons.filter(id=>id!=='royal420');if(playerProfile.equippedWeapon==='royal420'){playerProfile.equippedWeapon='pulse';saveProfile();}}if(changed){$('account-combat-tools')?.remove();$('account-esp-canvas')?.remove();espCanvas=null;espContext=null;if(accountCombatAccess)setupAccountCombatTools();if($('weapons-modal')&&!$('weapons-modal').classList.contains('hidden'))renderWeapons();toast(next.royal420?'ROYAL 420 ACCESS ACTIVE':accountCombatAccess?'SH / DP ACCESS UPDATED':'PLAYER ACCESS REVOKED');}}
function setupAccountCombatTools(){if(!accountCombatAccess||!ui.hud||$('account-combat-tools'))return;const panel=document.createElement('div');panel.id='account-combat-tools';panel.innerHTML='<b>ELITE TOOLS</b>'+(combatAccessFlags.sh?'<button type="button" id="aim-lock-toggle">SH: OFF</button>':'')+(combatAccessFlags.dp?'<button type="button" id="esp-toggle">DP: OFF</button>':'')+(combatAccessFlags.nr?'<button type="button" id="no-reload-toggle">NR: OFF</button>':'')+(combatAccessFlags.ak?'<button type="button" id="aim-kill-toggle">AK: OFF</button>':'');ui.hud.append(panel);const panelToggle=document.createElement('button');panelToggle.type='button';panelToggle.id='account-tools-toggle';panelToggle.textContent='H';panelToggle.title='Hide or show Elite Tools (H)';panelToggle.setAttribute('aria-label','Hide or show Elite Tools');ui.hud.append(panelToggle);const togglePanel=()=>{panel.hidden=!panel.hidden;panelToggle.setAttribute('aria-expanded',String(!panel.hidden));};panelToggle.onclick=togglePanel;if(combatAccessFlags.sh)$('aim-lock-toggle').onclick=()=>{aimLockEnabled=!aimLockEnabled;$('aim-lock-toggle').textContent='SH: '+(aimLockEnabled?'ON':'OFF');toast(aimLockEnabled?'SH ENABLED':'SH DISABLED');};if(combatAccessFlags.dp)$('esp-toggle').onclick=()=>{espEnabled=!espEnabled;$('esp-toggle').textContent='DP: '+(espEnabled?'ON':'OFF');toast(espEnabled?'DP ENABLED':'DP DISABLED');};if(combatAccessFlags.nr)$('no-reload-toggle').onclick=()=>{noReloadEnabled=!noReloadEnabled;$('no-reload-toggle').textContent='NR: '+(noReloadEnabled?'ON':'OFF');if(noReloadEnabled){ammo=30;reserve=999999;reloading=false;reloadRemaining=0;updateReloadIndicator();hud();}toast(noReloadEnabled?'NO RELOAD ENABLED':'NO RELOAD DISABLED');};if(combatAccessFlags.ak)$('aim-kill-toggle').onclick=()=>{aimKillEnabled=!aimKillEnabled;$('aim-kill-toggle').textContent='AK: '+(aimKillEnabled?'ON':'OFF');toast(aimKillEnabled?'AIM KILL ENABLED • HEAD LOCK':'AIM KILL DISABLED');};if(combatAccessFlags.dp){espCanvas=document.createElement('canvas');espCanvas.id='account-esp-canvas';espCanvas.width=innerWidth;espCanvas.height=innerHeight;ui.hud.append(espCanvas);espContext=espCanvas.getContext('2d');}}
let espWasVisible=false;
const espBounds=new THREE.Box3(),espCorner=new THREE.Vector3(),espProjected=new THREE.Vector3();
function renderAccountESP(){
 if(!accountCombatAccess||!combatAccessFlags.dp||!espEnabled||!espContext||!espCanvas||!running){
  if(espWasVisible&&espContext&&espCanvas)espContext.clearRect(0,0,espCanvas.width,espCanvas.height);
  espWasVisible=false;espLastRenderAt=0;return;
 }
 espWasVisible=true;const now=performance.now(),interval=lowPowerMode?420:120;
 if(now-espLastRenderAt<interval)return;espLastRenderAt=now;
 if(espCanvas.width!==innerWidth||espCanvas.height!==innerHeight){espCanvas.width=innerWidth;espCanvas.height=innerHeight;}
 const ctx=espContext,wCanvas=espCanvas.width,hCanvas=espCanvas.height;ctx.clearRect(0,0,wCanvas,hCanvas);
 ctx.font='bold 11px Arial';ctx.textAlign='center';ctx.lineJoin='round';
 const draw=(group,label,hp,maxHp)=>{
  if(!group?.visible||group.position.distanceToSquared(player.position)>10000)return;
  espBounds.setFromObject(group);if(espBounds.isEmpty())return;
  let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity,visibleCorners=0;
  for(let mask=0;mask<8;mask++){
   espCorner.set(mask&1?espBounds.max.x:espBounds.min.x,mask&2?espBounds.max.y:espBounds.min.y,mask&4?espBounds.max.z:espBounds.min.z);
   espProjected.copy(espCorner).project(camera);if(espProjected.z< -1||espProjected.z>1)continue;
   const sx=(espProjected.x*.5+.5)*wCanvas,sy=(-espProjected.y*.5+.5)*hCanvas;
   minX=Math.min(minX,sx);maxX=Math.max(maxX,sx);minY=Math.min(minY,sy);maxY=Math.max(maxY,sy);visibleCorners++;
  }
  if(!visibleCorners||maxX<0||minX>wCanvas||maxY<0||minY>hCanvas)return;
  const left=THREE.MathUtils.clamp(minX,0,wCanvas),right=THREE.MathUtils.clamp(maxX,0,wCanvas),top=THREE.MathUtils.clamp(minY,0,hCanvas),bottom=THREE.MathUtils.clamp(maxY,0,hCanvas);
  const bw=Math.max(10,right-left),bh=Math.max(18,bottom-top),ratio=THREE.MathUtils.clamp((Number(hp)||0)/Math.max(1,Number(maxHp)||100),0,1),x=(left+right)*.5;
  ctx.strokeStyle=label==='BOT'?'#ff536f':'#54e8ff';
  // DP tracer: draw from the lower-center HUD edge to the visible target's feet.
  // Keep the line clipped to the viewport and use the same target colour as its ESP box.
  const tracerX=THREE.MathUtils.clamp(x,0,wCanvas),tracerY=THREE.MathUtils.clamp(bottom,0,hCanvas);
  ctx.save();ctx.globalAlpha=.78;ctx.lineWidth=1.35;ctx.beginPath();ctx.moveTo(wCanvas*.5,hCanvas-2);ctx.lineTo(tracerX,tracerY);ctx.stroke();ctx.restore();
  ctx.lineWidth=1.6;ctx.strokeRect(left,top,bw,bh);
  ctx.fillStyle='rgba(4,10,18,.82)';ctx.fillRect(left,Math.max(0,top-18),Math.max(bw,82),16);
  ctx.fillStyle=ctx.strokeStyle;ctx.fillText(label+' '+Math.ceil(Math.max(0,hp))+' HP',x,Math.max(12,top-6));
  ctx.fillStyle='rgba(0,0,0,.72)';ctx.fillRect(left,Math.max(0,top-3),bw,3);
  ctx.fillStyle=ctx.strokeStyle;ctx.fillRect(left,Math.max(0,top-3),bw*ratio,3);
 };
 for(const bot of bots)if(bot.alive&&bot.dropState!=='plane')draw(bot.group,'BOT',bot.hp,bot.maxHp);
 for(const remote of lan.remotePlayers.values())if(remote.alive)draw(remote.group,'PLAYER',remote.health||100,100);
}
function init(){
 scene=new THREE.Scene();scene.background=new THREE.Color(0x9aafba);scene.fog=new THREE.FogExp2(0x9aafba,.0042);
 camera=new THREE.PerspectiveCamera(70,innerWidth/innerHeight,.1,180);
 mobileMode=matchMedia('(pointer: coarse)').matches;const memory=navigator.deviceMemory||4,cores=navigator.hardwareConcurrency||4;lowPowerMode=mobileMode||memory<=2||cores<=4;
 const lowPower=lowPowerMode;renderer=new THREE.WebGLRenderer({antialias:!mobileMode,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,lowPower?(mobileMode?.62:1):1.25));renderer.setSize(innerWidth,innerHeight);mobileRenderConfig=createMobileRendering(renderer,{mobile:mobileMode,quality:settings.graphicsQuality});renderer.toneMappingExposure=1.08;window.GlowRendering={setQuality:name=>{const result=mobileRenderConfig.apply(name);lobbyRenderProfile?.apply(name);settings.graphicsQuality=result.quality;persistSettings();$('graphics-quality').value=result.quality;toast('GRAPHICS: '+result.quality.toUpperCase());return result;},get quality(){return mobileRenderConfig.quality;},presets:['low','balanced','medium','high','ultra']};$('game').prepend(renderer.domElement);
 scene.add(new THREE.HemisphereLight(0xe6f1ff,0x283b2c,1.6));const sun=new THREE.DirectionalLight(0xfff0d8,2.5);sun.position.set(-25,45,20);sun.castShadow=!mobileMode;{sun.shadow.mapSize.set(mobileMode?256:1024,mobileMode?256:1024);sun.shadow.camera.left=-48;sun.shadow.camera.right=48;sun.shadow.camera.top=48;sun.shadow.camera.bottom=-48;sun.shadow.bias=-.00018;sun.shadow.normalBias=.025;}scene.add(sun);
 buildNaturalBattlefield(lowPower);cameraBlockers.push(...scene.children.filter(o=>o.userData.cameraCollider));
 const points=Array.from({length:129},(_,i)=>new THREE.Vector3(Math.cos(i/128*Math.PI*2)*zoneRadius,.12,Math.sin(i/128*Math.PI*2)*zoneRadius));zoneRing=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color:0x54f4ef,transparent:true,opacity:.9}));scene.add(zoneRing);zoneWall=new THREE.Mesh(new THREE.CylinderGeometry(zoneRadius,zoneRadius,8,96,1,true),new THREE.MeshBasicMaterial({color:0x28dce5,transparent:true,opacity:.045,side:THREE.DoubleSide}));zoneWall.position.y=4;scene.add(zoneWall);
 for(let i=0;i<30;i++){const a=Math.random()*6.28,r=12+Math.random()*122,p=new THREE.Group();p.position.set(Math.cos(a)*r,0,Math.sin(a)*r);const c=addBox(.65,.5,.65,material(i%3===0?0xffd36b:0x54f4ef,i%3===0?0x7b5011:0x126b78),0,.35,0,p);c.rotation.y=.3;scene.add(p);pickups.push({group:p,type:i%4===0?'grenade':i%3===0?'shield':'ammo',taken:false});}
 player=makePlayerCharacter();scene.add(player);loadLobbyOperator();camera.position.set(0,5,9);clock=new THREE.Clock();events();verifyAccountCombatAccess().then(applyAccountCombatAccess);setInterval(()=>{if(playerProfile.uid&&navigator.onLine)verifyAccountCombatAccess().then(applyAccountCombatAccess);},2500);animate();const loaderDelay=Math.max(0,1900-(performance.now()-loadingStarted));setTimeout(()=>{ui.loading.classList.add('loaded');setTimeout(()=>{ui.loading.classList.add('hidden');if(!playerProfile.uid)openIdentity();},560);},loaderDelay);updateOrientation();
}
let liteBotAssets=null;
function makeLiteBattleBot(){
 if(!liteBotAssets){
  const mat=(color,roughness=1,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
  liteBotAssets={
   torso:new THREE.CapsuleGeometry(.285,.56,3,8),limb:new THREE.CapsuleGeometry(.105,.34,3,7),forearm:new THREE.CapsuleGeometry(.085,.29,3,7),
   head:new THREE.SphereGeometry(.205,10,8),helmet:new THREE.SphereGeometry(.235,10,7,0,Math.PI*2,0,Math.PI*.58),
   boot:new THREE.BoxGeometry(.22,.14,.34),vest:new THREE.BoxGeometry(.51,.55,.22),plate:new THREE.BoxGeometry(.37,.31,.045),
   pack:new THREE.BoxGeometry(.4,.52,.2),pouch:new THREE.BoxGeometry(.13,.17,.1),gun:new THREE.BoxGeometry(.11,.1,.58),gunBarrel:new THREE.CylinderGeometry(.025,.025,.28,6),
   suitMat:mat(0x35483b),armorMat:mat(0x1b2931,.72,.16),trimMat:mat(0x4ccbd0,.48,.28),skinMat:mat(0xb98265,.9),helmetMat:mat(0x263b43,.48,.35),rubberMat:mat(0x11191e),gunMat:mat(0x101a23,.55,.35)
  };
 }
 const a=liteBotAssets,g=new THREE.Group(),torso=new THREE.Group();torso.position.y=1.02;g.add(torso);
 const add=(geo,material,parent,pos)=>{const m=new THREE.Mesh(geo,material);m.position.set(...pos);m.castShadow=false;m.receiveShadow=false;parent.add(m);return m;};
 add(a.torso,a.suitMat,torso,[0,0,0]);add(a.vest,a.armorMat,torso,[0,.02,-.13]);add(a.plate,a.trimMat,torso,[0,.04,-.255]);
 for(const x of [-.19,.19])add(a.pouch,a.armorMat,torso,[x,-.22,-.19]);
 const legs=[],arms=[];
 for(const side of [-1,1]){
  const leg=new THREE.Group();leg.position.set(side*.17,.48,0);g.add(leg);
  add(a.limb,a.suitMat,leg,[0,-.2,0]);add(a.boot,a.rubberMat,leg,[0,-.43,-.08]);legs.push(leg);
  const arm=new THREE.Group();arm.position.set(side*.32,1.24,-.02);torso.add(arm);
  add(a.limb,a.suitMat,arm,[0,-.18,0]);add(a.forearm,a.armorMat,arm,[0,-.49,-.035]);add(a.pouch,a.rubberMat,arm,[0,-.66,-.06]);arms.push(arm);
 }
 const head=new THREE.Group();head.position.set(0,1.72,-.015);g.add(head);
 add(a.head,a.skinMat,head,[0,0,0]);add(a.helmet,a.helmetMat,head,[0,.09,.005]);add(new THREE.BoxGeometry(.36,.09,.055),a.trimMat,head,[0,-.09,-.18]);
 add(a.pack,a.armorMat,g,[0,1.02,.27]);
 const weapon=new THREE.Group();add(a.gun,a.gunMat,weapon,[0,0,-.12]);const barrel=add(a.gunBarrel,a.gunMat,weapon,[0,0,-.48]);barrel.rotation.x=Math.PI/2;weapon.position.set(.015,-.12,-.48);torso.add(weapon);
 arms[0].rotation.x=1.02;arms[1].rotation.x=1.14;arms[0].rotation.z=.12;arms[1].rotation.z=-.12;
 g.userData.rig={torso,head,arms,legs,weapon,phase:Math.random()*6.28,gender:'male'};return g;
}
function makeBattleBot(){
 // Mobile bots use a shared-geometry articulated operator to keep draw calls low without reducing them to sticks.
 if(lowPowerMode)return makeLiteBattleBot();
 const g=makePlayerCharacter();setCharacterWeapon(g,'pulse');return g;
}
function spawnBots(){const points=Number(playerProfile.rankings[matchPlaylist]||0),tierIndex=Math.max(0,rankTiers.findIndex(t=>points>=t.min)),total=matchPlaylist==='duel'?10:29;for(let i=0;i<total;i++){const a=i/total*Math.PI*2,r=72+Math.random()*52,g=makeBattleBot();g.position.set(Math.cos(a)*r,0,Math.sin(a)*r);g.visible=false;scene.add(g);const maxHp=230+tierIndex*28;bots.push({group:g,hp:maxHp,maxHp,damage:16+tierIndex*2.5,reaction:Math.max(.42,.72-tierIndex*.035),alive:true,hasWeapon:true,weaponId:'pulse',shootAt:Math.random()*.6,seed:Math.random()*10,speed:(3.05+Math.random()*.7)*(1+tierIndex*.09),target:null,think:0,wallCooldown:Math.max(3,7+Math.random()*7-tierIndex*.25),coverUntil:0,dropState:'plane',dropAt:3+Math.random()*37,parachute:null});}}
function spawnBuildingLoot(){const spots=[[-22,-19],[22,-24],[-29,15],[28,18],[0,-39],[-72,-76],[68,-82],[-98,-20],[96,28],[-66,82],[72,88],[8,103],[-112,68],[112,-78]];for(const [x,z] of spots){const lootWeapons=weaponData.filter(w=>w.id!=='royal420'||hasRoyal420Access()),weapon=lootWeapons[Math.floor(Math.random()*lootWeapons.length)],mesh=new THREE.Group(),box=new THREE.Mesh(new THREE.BoxGeometry(.8,.48,.65),material(0x28394b)),lid=new THREE.Mesh(new THREE.BoxGeometry(.84,.08,.69),material(0x54f4ef,0x176b73));box.position.y=.27;lid.position.y=.55;mesh.add(box,lid);mesh.position.set(x,.02,z);scene.add(mesh);lootDrops.push({mesh,weapon:weapon.id,used:false});}}
let dropPhase='ground',dropPlane=null,parachute=null,dropVelocity=0,flightElapsed=0,dropPlaneActive=false,planeElapsed=0;
function clearDropVisuals(){dropPlaneActive=false;if(dropPlane){scene.remove(dropPlane);dropPlane=null;}if(parachute){scene.remove(parachute);parachute=null;}for(const b of bots){if(b.parachute){scene.remove(b.parachute);b.parachute=null;}}hideDropCountdown();dropPhase='ground';}
function makeDropPlane(){const g=new THREE.Group(),body=new THREE.MeshStandardMaterial({color:0x334552,transparent:true,opacity:.18,depthWrite:false,roughness:.62}),wing=material(0x637783),glass=new THREE.MeshStandardMaterial({color:0x142c39,metalness:.35,roughness:.2,transparent:true,opacity:.78}),inside=material(0x253b4a);const fuselage=new THREE.Mesh(new THREE.BoxGeometry(13,3.5,5.2),body);g.add(fuselage);const floor=new THREE.Mesh(new THREE.BoxGeometry(12.5,.22,4.9),inside);floor.position.y=-1.35;g.add(floor);for(const z of [-2.45,2.45]){const side=new THREE.Mesh(new THREE.BoxGeometry(12.5,1.9,.18),inside);side.position.set(0,-.25,z);g.add(side);for(let x=-4.5;x<=4.6;x+=3){const win=new THREE.Mesh(new THREE.BoxGeometry(1.25,.75,.08),glass);win.position.set(x,.15,z*1.01);g.add(win);}}const ceiling=new THREE.Mesh(new THREE.BoxGeometry(12.5,.18,4.9),inside);ceiling.position.y=1.55;g.add(ceiling);for(let x=-4.5;x<=4.5;x+=3){const seat=new THREE.Mesh(new THREE.BoxGeometry(1.1,.8,.72),material(0x182b3b));seat.position.set(x,-.8,0);g.add(seat);}const wings=new THREE.Mesh(new THREE.BoxGeometry(2.3,.18,18),wing);g.add(wings);const tail=new THREE.Mesh(new THREE.BoxGeometry(1.4,.15,4.2),wing);tail.position.set(-6.2,.35,0);g.add(tail);const cockpit=new THREE.Mesh(new THREE.SphereGeometry(.58,12,8),glass);cockpit.position.x=6.1;cockpit.scale.set(1.25,.65,.85);g.add(cockpit);g.position.set(-130,47,0);scene.add(g);return g;}
function makeParachute(){const g=new THREE.Group(),canopy=new THREE.Mesh(new THREE.SphereGeometry(3.1,18,10,0,Math.PI*2,0,Math.PI/2),new THREE.MeshStandardMaterial({color:0xff8b45,roughness:.7,side:THREE.DoubleSide}));canopy.position.y=3.4;canopy.scale.set(1,.65,.8);g.add(canopy);for(let i=0;i<7;i++){const a=(i/6-.5)*Math.PI*.82,pts=[new THREE.Vector3(Math.sin(a)*2.7,3.3,Math.cos(a)*1.9),new THREE.Vector3(0,1.55,0)];g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0xe9e7d7})));}const harness=new THREE.Mesh(new THREE.BoxGeometry(.42,.62,.3),material(0x273844));harness.position.y=1.2;g.add(harness);return g;}
function beginPlaneDrop(){clearDropVisuals();dropPhase='countdown';dropVelocity=0;flightElapsed=0;planeElapsed=0;dropPlaneActive=true;dropCountdown=15;dropPlane=makeDropPlane();player.position.set(dropPlane.position.x+1,45.5,0);player.rotation.y=0;bots.forEach(b=>{b.dropState='plane';b.dropAt=1+Math.random()*13;b.group.visible=false;b.group.position.set(dropPlane.position.x,45.5,0);});$('eject-btn').classList.remove('hidden');showDropCountdown(15);toast('AIRCRAFT INBOUND — EJECT WHEN YOU CHOOSE');}
function showDropCountdown(seconds){let el=$('drop-countdown');if(!el){el=document.createElement('div');el.id='drop-countdown';el.className='drop-countdown';$('game').append(el);}el.innerHTML='<small>GLOW ROYALE • AIRBORNE</small><b>'+seconds+'</b><span>'+(seconds>5?'DROP IN':'JUMP! JUMP! JUMP!')+'</span>';el.classList.remove('hidden');}
function hideDropCountdown(){const el=$('drop-countdown');if(el)el.classList.add('hidden');}
let dropCountdown=15;
function ejectBot(b,i){if(!b||b.dropState!=='plane')return;b.dropState='freefall';b.group.visible=true;b.group.position.set(THREE.MathUtils.clamp((dropPlane?.position.x||0)+(Math.random()-.5)*12,-MAP_HALF_SIZE+5,MAP_HALF_SIZE-5),43,(Math.random()-.5)*230);b.group.rotation.y=Math.random()*Math.PI*2;}
function ejectFromPlane(){if(dropPhase!=='countdown'&&dropPhase!=='flight')return;dropPhase='freefall';dropVelocity=0;hideDropCountdown();$('eject-btn').classList.add('hidden');player.position.y=43;toast('YOU EJECTED — CHOOSE YOUR OWN LANDING');}
function updateBotDrops(dt){for(const b of bots){if(!b.alive||b.dropState==='landed'||b.dropState==='plane')continue;if(b.dropState==='freefall'){b.group.position.y=Math.max(17,b.group.position.y-19*dt);if(b.group.position.y<=17){b.dropState='parachute';b.parachute=makeParachute();scene.add(b.parachute);}}else if(b.dropState==='parachute'){b.group.position.y=Math.max(0,b.group.position.y-5.4*dt);if(b.parachute)b.parachute.position.set(b.group.position.x,b.group.position.y,b.group.position.z);if(b.group.position.y<=0){b.group.position.y=0;if(b.parachute)scene.remove(b.parachute);b.parachute=null;b.dropState='landed';}}}}
function updatePlaneDrop(dt){if(dropPlaneActive&&dropPlane){planeElapsed+=dt;const oldPlaneX=dropPlane.position.x;dropPlane.position.x=Math.min(130,dropPlane.position.x+6.2*dt);const dx=dropPlane.position.x-oldPlaneX;if(dropPhase==='countdown'||dropPhase==='flight'){player.position.x+=dx;player.position.y=45.5;player.position.x=THREE.MathUtils.clamp(player.position.x,dropPlane.position.x-5.35,dropPlane.position.x+5.35);player.position.z=THREE.MathUtils.clamp(player.position.z,-1.85,1.85);dropCountdown-=dt;showDropCountdown(Math.max(0,Math.ceil(dropCountdown)));}bots.forEach((b,i)=>{if(b.dropState==='plane'&&planeElapsed>=b.dropAt)ejectBot(b,i);});if(planeElapsed>=15||dropPlane.position.x>=130){if(dropPhase==='countdown'||dropPhase==='flight')ejectFromPlane();bots.forEach((b,i)=>ejectBot(b,i));dropPlaneActive=false;scene.remove(dropPlane);dropPlane=null;}}if(dropPhase==='freefall'){dropVelocity=Math.min(19,dropVelocity+12*dt);player.position.y=Math.max(17,player.position.y-dropVelocity*dt);if(player.position.y<=17){dropPhase='parachute';parachute=makeParachute();scene.add(parachute);toast('PARACHUTE OPEN — STEER TO YOUR LANDING SPOT');}}else if(dropPhase==='parachute'){player.position.y=Math.max(0,player.position.y-5.4*dt);if(parachute){parachute.position.set(player.position.x,player.position.y,player.position.z);parachute.rotation.y=player.rotation.y;}if(player.position.y<=0){player.position.y=0;if(parachute){scene.remove(parachute);parachute=null;}dropPhase='ground';toast('LANDED — FIND LOOT AND SURVIVE');}}updateBotDrops(dt);}

function lanStatus(message){const el=$('lan-status');if(el)el.textContent=message;}
function sendLan(payload){if(onlineDuelChannel&&friendsSystem){friendsSystem.sendGame(payload);return;}if(lan.socket?.readyState===WebSocket.OPEN)lan.socket.send(JSON.stringify(payload));}
function renderLanRoom(room){if(room.code)lan.code=room.code;if(room.hostId)lan.hostId=room.hostId;const code=$('lan-room-code');if(code)code.textContent=lan.code||'------';$('lan-room-view')?.classList.remove('hidden');const list=$('lan-player-list');if(list){list.replaceChildren();for(const p of room.players||[]){const row=document.createElement('div');row.className='lan-player-row';row.textContent=`${p.name||'Runner'}${p.id===lan.hostId?' · HOST':''}${p.id===lan.id?' · YOU':''}`;list.append(row);}}const start=$('lan-start-btn');if(start){const isHost=lan.id===lan.hostId;start.classList.toggle('hidden',!isHost);start.disabled=(room.players||[]).length<2||room.status!=='waiting';}if(room.status==='playing')lanStatus('Match in progress');else lanStatus(`Waiting for players · ${(room.players||[]).length}/8`);}
function createRemotePlayer(data){if(!data?.id||data.id===lan.id)return;let remote=lan.remotePlayers.get(data.id);if(!remote){const group=character(0x6c77a8,0x93a5ff,data.gender||'female');group.position.set(data.x||0,data.y||0,data.z||0);scene.add(group);remote={group,target:new THREE.Vector3(data.x||0,data.y||0,data.z||0),yaw:Number(data.yaw)||0,targetYaw:Number(data.yaw)||0,health:data.health??100,alive:data.alive!==false};lan.remotePlayers.set(data.id,remote);applyOperatorModels(group);}remote.target.set(data.x||0,data.y||0,data.z||0);remote.targetYaw=Number(data.yaw)||0;remote.health=data.health??remote.health;remote.alive=data.alive!==false;remote.group.visible=remote.alive;}
function syncLanPlayers(players=[]){const present=new Set();for(const p of players){if(p.id===lan.id)continue;present.add(p.id);createRemotePlayer(p);}for(const [id,remote] of lan.remotePlayers){if(!present.has(id)){scene.remove(remote.group);lan.remotePlayers.delete(id);}}}
function connectLan(action){if(lan.socket&&lan.socket.readyState<2){lanStatus('Already connected to a room.');return;}lanStatus('Connecting to local Wi-Fi host…');const url=`${location.protocol==='https:'?'wss':'ws'}://${location.host}/ws`;let socket;try{socket=new WebSocket(url);}catch{lanStatus('Could not open LAN connection. Start the game host on this device first.');return;}lan.socket=socket;socket.onopen=()=>{lanStatus('Connected. Joining room…');socket.send(JSON.stringify({type:action,name:playerProfile.name||'Runner',gender:playerProfile.gender||'female',code:$('lan-room-code-input').value.trim()}));};socket.onmessage=event=>{let m;try{m=JSON.parse(event.data);}catch{return;}if(m.type==='error'){lanStatus(m.message||'Room error.');if(!lan.id){if(lan.socket===socket)lan.socket=null;socket.close();}return;}if(m.type==='room_state'){if(m.selfId)lan.id=m.selfId;lan.status=m.status||'waiting';renderLanRoom(m);syncLanPlayers(m.players);return;}if(m.type==='pose'){createRemotePlayer({id:m.id,x:m.x,y:m.y,z:m.z,yaw:m.yaw});return;}if(m.type==='start_match'){lan.active=true;lan.status='playing';renderLanRoom(m);syncLanPlayers(m.players);$('lan-modal').classList.add('hidden');startGame();return;}if(m.type==='player_hit'){if(m.targetId===lan.id){hp=Math.min(200,Number(m.health)||0);shield=0;hud();toast(m.alive?'YOU WERE HIT':'ELIMINATED');if(!m.alive)finish(false);}const remote=lan.remotePlayers.get(m.targetId);if(remote){remote.health=m.health;remote.alive=m.alive;remote.group.visible=m.alive;}if(m.shooterId===lan.id&&m.targetId!==lan.id)kills++;hud();if(lan.active&&lan.remotePlayers.size&&[...lan.remotePlayers.values()].every(p=>!p.alive))finish(true);return;}if(m.type==='left'){lanStatus('Left the room.');return;}};socket.onerror=()=>lanStatus('Cannot reach the host. Check the Wi-Fi and host LAN address.');socket.onclose=()=>{if(lan.socket!==socket)return;const wasPlaying=lan.active;lan.active=false;lan.socket=null;lan.id=null;lan.hostId=null;lan.code='';lan.remotePlayers.forEach(r=>scene.remove(r.group));lan.remotePlayers.clear();const code=$('lan-room-code');if(code)code.textContent='------';const list=$('lan-player-list');if(list)list.replaceChildren();$('lan-room-view')?.classList.add('hidden');if($('lan-modal')&&!$('lan-modal').classList.contains('hidden'))lanStatus('Disconnected. Make sure you are on the host’s Wi-Fi.');if(wasPlaying&&running)toast('LAN CONNECTION LOST — MATCH CONTINUES OFFLINE');};}
function leaveLan(){if(onlineDuelChannel){friendsSystem?.leaveDuel();onlineDuelChannel=null;}sendLan({type:'leave'});const socket=lan.socket;lan.socket=null;if(socket&&socket.readyState<2)socket.close();lan.active=false;lan.id=null;lan.hostId=null;lan.code='';lan.status='waiting';for(const remote of lan.remotePlayers.values())scene.remove(remote.group);lan.remotePlayers.clear();$('lan-room-view')?.classList.add('hidden');if($('lan-modal'))$('lan-modal').classList.add('hidden');}
function updateLan(dt,now){if(lan.active&&running&&(onlineDuelChannel||lan.socket?.readyState===WebSocket.OPEN)&&now-lan.lastPoseAt>80){lan.lastPoseAt=now;sendLan({type:'pose',sequence:++lan.sequence,x:player.position.x,y:player.position.y,z:player.position.z,yaw:player.rotation.y,gender:playerProfile.gender});}for(const remote of lan.remotePlayers.values()){remote.group.position.lerp(remote.target,1-Math.exp(-dt*14));let delta=((remote.targetYaw-remote.group.rotation.y+Math.PI*3)%(Math.PI*2))-Math.PI;remote.group.rotation.y+=delta*(1-Math.exp(-dt*14));}}
function toggleScope(force){aiming=typeof force==='boolean'?force:!aiming;$('scope-btn')?.classList.toggle('active',aiming);$('scope-overlay')?.classList.toggle('active',aiming);if(aiming)settings.scope=['longshot','ranger','heartshot'].includes(currentWeapon().id)?'sniper':'red-dot';}
function events(){
 document.addEventListener('pointerdown',unlockGameAudio,{once:true,passive:true});document.addEventListener('touchstart',unlockGameAudio,{once:true,passive:true});
 addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);updateOrientation();});
 addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(e.key.toLowerCase()==='h'&&accountCombatAccess&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName)){const panel=$('account-combat-tools');const toggle=$('account-tools-toggle');if(panel&&toggle){panel.hidden=!panel.hidden;toggle.setAttribute('aria-expanded',String(!panel.hidden));}}if(e.key==='Shift')sprintHeld=true;if(e.key.toLowerCase()==='q')dash();if(e.key.toLowerCase()==='r')reload();if(e.key==='Escape')togglePause();});addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false;if(e.key==='Shift')sprintHeld=false;});
 addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){input.pointerX=e.clientX;input.pointerY=e.clientY;input.pointerActive=true;}});
 renderer.domElement.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&running&&!paused)fireHeld=true;});
 renderer.domElement.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&running&&!paused&&e.clientX>=innerWidth*.42){touchLookId=e.pointerId;touchLookX=e.clientX;touchLookY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId);}});
 renderer.domElement.addEventListener('pointermove',e=>{if(e.pointerType==='touch'&&e.pointerId===touchLookId){const dx=e.clientX-touchLookX,dy=e.clientY-touchLookY;touchLookX=e.clientX;touchLookY=e.clientY;const activeScope=aiming?(['longshot','ranger','heartshot'].includes(currentWeapon().id)?'sniper':'red-dot'):settings.scope,rawSensitivity=settings.sensitivities[activeScope],lookSensitivity=(rawSensitivity==null?100:Number(rawSensitivity))/100;touchTargetYaw-=dx*.006*lookSensitivity;touchTargetPitch=THREE.MathUtils.clamp(touchTargetPitch+dy*.004*lookSensitivity,-.35,.55);}});
 renderer.domElement.addEventListener('pointerup',e=>{if(e.pointerId===touchLookId)touchLookId=null;});renderer.domElement.addEventListener('pointercancel',e=>{if(e.pointerId===touchLookId)touchLookId=null;});addEventListener('pointerup',e=>{if(e.pointerType==='mouse')fireHeld=false;});
 $('lan-open').onclick=()=>{ $('lan-host-url').textContent=location.origin;fetch('/api/lan-info').then(r=>r.ok?r.json():null).then(info=>{if(info?.addresses?.length)$('lan-host-url').textContent=info.addresses.map(a=>`http://${a}:${info.port}`).join('  •  ');}).catch(()=>{});openModal('lan-modal');};$('lan-create-btn').onclick=()=>connectLan('create');$('lan-join-btn').onclick=()=>connectLan('join');$('lan-room-code-input').addEventListener('input',e=>e.target.value=e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6));$('lan-start-btn').onclick=()=>sendLan({type:'start'});$('lan-leave-btn').onclick=leaveLan;ui.start.onclick=openModeSelect;ui.again.onclick=()=>{if(lan.active){leaveLan();running=false;ended=false;ui.end.classList.add('hidden');ui.overlay.classList.remove('hidden');ui.hud.classList.add('hidden');if(lobbyOperatorModel)lobbyOperatorModel.visible=true;if(player)player.visible=false;return;}if(matchPlaylist)startGame();else openModeSelect();};$('result-lobby-btn').onclick=()=>{if(lan.socket||onlineDuelChannel)leaveLan();running=false;paused=false;ended=false;if(lobbyOperatorModel)lobbyOperatorModel.visible=true;if(player)player.visible=false;ui.end.classList.add('hidden');ui.overlay.classList.remove('hidden');renderProfile();renderRankStrip();};ui.pauseBtn.onclick=togglePause;ui.resume.onclick=togglePause;$('scope-btn').onclick=()=>{if(running&&!paused)toggleScope();};$('eject-btn').onclick=ejectFromPlane;$('battle-settings-btn').onclick=openBattleSettings;ui.quit.onclick=()=>{if(lan.socket||onlineDuelChannel)leaveLan();running=false;paused=false;ended=false;if(lobbyOperatorModel)lobbyOperatorModel.visible=true;if(player)player.visible=false;fireHeld=false;ui.pause.classList.add('hidden');ui.end.classList.add('hidden');ui.overlay.classList.remove('hidden');ui.hud.classList.add('hidden');renderProfile();renderRankStrip();};
 $('sprint-btn').addEventListener('pointerdown',e=>{e.preventDefault();sprintHeld=true;$('sprint-btn').classList.add('active');});
['pointerup','pointercancel','pointerleave'].forEach(ev=>$('sprint-btn').addEventListener(ev,()=>{sprintHeld=false;$('sprint-btn').classList.remove('active');}));
ui.shoot.addEventListener('pointerdown',e=>{if(hudEditMode)return;e.preventDefault();e.stopPropagation();if(!reloading&&running&&!paused&&!ended){fireHeld=true;firePointerId=e.pointerId;try{ui.shoot.setPointerCapture(e.pointerId);}catch{}}});
['pointerup','pointercancel','lostpointercapture'].forEach(ev=>ui.shoot.addEventListener(ev,e=>{if(firePointerId===null||e.pointerId===firePointerId){fireHeld=false;firePointerId=null;}}));
$('scope-btn').addEventListener('pointerdown',e=>{if(hudEditMode)return;e.preventDefault();e.stopPropagation();if(running&&!paused&&!ended)toggleScope();});
addEventListener('pointerup',e=>{if(e.pointerType==='mouse'&&firePointerId===null)fireHeld=false;});ui.reload.onclick=reload;ui.skill.onclick=dash;$('defense-wall-btn').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();deployDefenseWall();});$('medkit-btn').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();useMedkit();});$('grenade-btn').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();throwGrenade();});$('crouch-btn').onclick=()=>{crouched=!crouched;if(crouched)prone=false;applyStance();};$('prone-btn').onclick=()=>{prone=!prone;if(prone)crouched=false;applyStance();};$('jump-btn').setAttribute('aria-label','Jump while moving');$('jump-btn').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();jump();});$('jump-btn').addEventListener('click',e=>{e.preventDefault();if(jumpVelocity<=0&&player.position.y<=.04)jump();});$('weapon-prev').onclick=()=>cycleWeapon(-1);$('weapon-next').onclick=()=>cycleWeapon(1);$('loot-btn').onclick=collectLoot;
 const joy=ui.joystick;joy.addEventListener('pointerdown',e=>{e.preventDefault();input.joyId=e.pointerId;joy.setPointerCapture(e.pointerId);input.joyOrigin={x:e.clientX,y:e.clientY};moveStick(e);});joy.addEventListener('pointermove',e=>{if(e.pointerId===input.joyId)moveStick(e);});const end=e=>{if(e.pointerId===input.joyId){input.joyId=null;input.x=0;input.z=0;ui.stick.style.transform='translate(0,0)';}};joy.addEventListener('pointerup',end);joy.addEventListener('pointercancel',end);
}
function moveStick(e){const dx=e.clientX-input.joyOrigin.x,dy=e.clientY-input.joyOrigin.y,len=Math.hypot(dx,dy),max=34,k=len>max?max/len:1;input.x=dx*k/max;input.z=dy*k/max;ui.stick.style.transform=`translate(${dx*k}px,${dy*k}px)`;}
function startGame(){toggleScope(false);fireHeld=false;firePointerId=null;duelRound.player=0;duelRound.opponent=0;duelRound.number=1;duelRound.transition=false;duelRound.lastResolved=0;duelRound.finished=false;$('grenade-count').textContent='∞';$('grenade-btn').classList.remove('hidden');$('grenade-btn').disabled=false;airdropSpawned=false;if(airdropVisual){scene.remove(airdropVisual.mesh);airdropVisual=null;}if(lobbyOperatorModel)lobbyOperatorModel.visible=false;if(player)player.visible=true;reloading=false;$('eject-btn').classList.add('hidden');$('wall-count').textContent='0';reloadRemaining=0;updateReloadIndicator();sprintHeld=false;toggleScope(false);deployedWalls.forEach(w=>scene.remove(w.mesh));deployedWalls=[];lootDrops.forEach(d=>scene.remove(d.mesh));lootDrops=[];nearbyLoot=null;crouched=false;prone=false;jumpVelocity=0;applyStance();wallCooldown=0;if(!playerProfile.uid){openIdentity();return;}ui.overlay.classList.add('hidden');ui.end.classList.add('hidden');ui.pause.classList.add('hidden');ui.hud.classList.remove('hidden');bots.forEach(b=>scene.remove(b.group));bots=[];pickups.forEach(p=>{p.taken=false;p.group.visible=true;});bullets.forEach(b=>scene.remove(b.mesh));bullets=[];grenades.forEach(g=>scene.remove(g.mesh));grenades=[];grenadeEffects.forEach(f=>scene.remove(f.mesh));grenadeEffects=[];player.position.set(matchPlaylist==='duel'?(duelSpawnSide==='host'?-7:7):0,0,0);const duelYaw=duelSpawnSide==='host'?-Math.PI/2:Math.PI/2;player.rotation.set(0,matchPlaylist==='duel'?duelYaw:0,0);player.scale.y=1;cameraYaw=matchPlaylist==='duel'?duelYaw:0;cameraPitch=.18;touchTargetYaw=cameraYaw;touchTargetPitch=.18;hp=200;zoneCenterX=0;zoneCenterZ=0;zonePhase=0;zonePhaseStarted=false;zoneTargetX=0;zoneTargetZ=0;zoneTargetRadius=200;zoneStartX=0;zoneStartZ=0;zoneStartRadius=200;shield=(playerProfile.passiveSkills||[]).includes('armor')?25:0;ammo=attachmentMagazine(currentWeapon().id,currentWeapon().mag);reserve=999999;kills=0;damageDealt=0;elapsed=0;zoneRadius=200;dashReady=true;running=true;paused=false;ended=false;fireHeld=false;zoneWall.geometry.dispose();zoneWall.geometry=new THREE.CylinderGeometry(zoneRadius,zoneRadius,8,96,1,true);updateRing();if(!lan.active||onlinePartyMatch)spawnBots();else bots=[];spawnBuildingLoot();if(matchPlaylist==='duel'){dropPhase='ground';player.position.y=0;}else beginPlaneDrop();toast(matchPlaylist==='duel'?'1V1 DUEL — ELIMINATE YOUR RIVAL':'GOOD LUCK, RUNNER');hud();if(screen.orientation?.lock)screen.orientation.lock('landscape').catch(()=>{});clock.getDelta();}
function updateRing(){zoneRing.geometry.dispose();zoneRing.geometry=new THREE.BufferGeometry().setFromPoints(Array.from({length:129},(_,i)=>new THREE.Vector3(Math.cos(i/128*Math.PI*2)*zoneRadius,.12,Math.sin(i/128*Math.PI*2)*zoneRadius)));zoneRing.position.set(zoneCenterX,0,zoneCenterZ);zoneWall.position.set(zoneCenterX,4,zoneCenterZ);}
function makeDefenseWallVisual(color,skinId='standard'){

 const group=new THREE.Group();
 const frameMat=new THREE.MeshStandardMaterial({color:0x142b42,metalness:.55,roughness:.32});
 const shieldMat=new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.55,transparent:true,opacity:.86,roughness:.25,metalness:.28});
 const panel=new THREE.Mesh(new THREE.BoxGeometry(4.25,2.55,.24),shieldMat);panel.castShadow=true;panel.receiveShadow=true;group.add(panel);
 for(const x of [-2.08,2.08]){const brace=new THREE.Mesh(new THREE.BoxGeometry(.18,2.78,.38),frameMat);brace.position.set(x,0,0);group.add(brace);const light=new THREE.Mesh(new THREE.BoxGeometry(.055,2.35,.04),new THREE.MeshBasicMaterial({color:0xb8fbff}));light.position.set(x*.94,0,-.145);group.add(light);}
 const top=new THREE.Mesh(new THREE.BoxGeometry(4.35,.13,.34),frameMat);top.position.y=1.31;group.add(top);
 const foot=new THREE.Mesh(new THREE.BoxGeometry(4.55,.18,.7),frameMat);foot.position.y=-1.31;group.add(foot);
 const accent=new THREE.MeshBasicMaterial({color,transparent:true,opacity:.96});
 const glow=new THREE.MeshBasicMaterial({color,transparent:true,opacity:.28});
 const addBar=(x,y,w,h,rot=0)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),accent);m.position.set(x,y,-.137);m.rotation.z=rot;group.add(m);};
 if(skinId==='havoc-x'){for(let i=0;i<5;i++)addBar(-1.55+i*.76,0,.18,2.05,-.42);const core=new THREE.Mesh(new THREE.OctahedronGeometry(.42,0),accent);core.position.set(0,0,-.16);group.add(core);}
 else if(skinId==='frost'){for(let i=-1;i<=1;i++){const spike=new THREE.Mesh(new THREE.ConeGeometry(.22,.92,3),accent);spike.position.set(i*.8,.55,-.16);group.add(spike);const shard=new THREE.Mesh(new THREE.OctahedronGeometry(.22,0),glow);shard.position.set(i*.8,-.35,-.16);group.add(shard);}}
 else if(skinId==='emerald'){for(let i=0;i<3;i++){const leaf=new THREE.Mesh(new THREE.OctahedronGeometry(.32,0),accent);leaf.scale.set(.65,1.8,.3);leaf.position.set((i-1)*.58,0,-.16);leaf.rotation.z=(i-1)*-.42;group.add(leaf);}addBar(0,0,2.2,.07);}
 else{addBar(0,0,2.45,.1);addBar(0,0,.1,1.65);const core=new THREE.Mesh(new THREE.OctahedronGeometry(.36,0),accent);core.position.set(0,0,-.16);group.add(core);}
 const impact=new THREE.Mesh(new THREE.TorusGeometry(1.7,.055,8,36),new THREE.MeshBasicMaterial({color}));impact.rotation.x=-Math.PI/2;impact.position.y=-1.2;impact.scale.set(1.25,.35,1);group.add(impact);
 return group;
}
let lastWallTapAt=0;
function deployDefenseWall(){
 if(!running||paused)return;
 const now=performance.now(),interval=lastWallTapAt?now-lastWallTapAt:900;lastWallTapAt=now;
 const wallDropSpeed=24+Math.min(1,Math.max(0,(900-Math.max(90,interval))/810))*54;
 wallCooldown=0;
 const direction=new THREE.Vector3(-Math.sin(player.rotation.y),0,-Math.cos(player.rotation.y));
 const pos=player.position.clone().add(direction.multiplyScalar(4.1));
 if(deployedWalls.some(w=>wallContains(w,pos.x,pos.z,1.4))){toast('NOT ENOUGH SPACE TO DEPLOY');return;}
 while(deployedWalls.length>=4){const oldest=deployedWalls.shift();scene.remove(oldest.mesh);if(lan.active&&!oldest.remote)sendLan({type:'wall_remove',wallId:oldest.id});toast('OLDEST GLOW WALL RECYCLED');}
 const color=wallSkinData.find(s=>s.id===playerProfile.equippedWallSkin)?.color||0x39c8e8;
 const skinId=playerProfile.equippedWallSkin||'standard';const group=makeDefenseWallVisual(color,skinId);group.position.set(pos.x,8.8,pos.z);group.rotation.y=player.rotation.y;scene.add(group);
 const wallId=crypto.randomUUID();deployedWalls.push({id:wallId,ownerId:onlineDuelUserId||lan.id,mesh:group,x:pos.x,z:pos.z,hw:2.28,hd:.55,life:34,landed:false,dropSpeed:wallDropSpeed,rotation:player.rotation.y});
 if(lan.active)sendLan({type:'wall_drop',wallId,x:pos.x,z:pos.z,rotation:player.rotation.y,color,skinId,dropSpeed:wallDropSpeed});$('wall-count').textContent=deployedWalls.length;
 wallCooldown=0;toast('DEFENSE WALL INCOMING!');
}
function togglePause(){if(!running||ended)return;paused=!paused;ui.pause.classList.toggle('hidden',!paused);clock.getDelta();}
function toast(s){ui.toast.textContent=s;toastAt=performance.now();}
function reload(){if(!running||paused)return;if(noReloadEnabled){ammo=30;reserve=999999;reloading=false;reloadRemaining=0;updateReloadIndicator();hud();return;}if(reloading||ammo>=30)return;reserve=999999;reloading=true;reloadRemaining=reloadDuration;fireHeld=false;updateReloadIndicator();toast('RELOADING…');}
function updateReloadIndicator(){const ring=$('reload-progress'),label=$('reload-progress-text');if(!ring)return;const progress=reloading?Math.max(0,1-reloadRemaining/reloadDuration):0;ring.style.setProperty('--reload-progress',(progress*100)+'%');ring.classList.toggle('active',reloading);if(label)label.textContent=reloading?Math.ceil(reloadRemaining*10)/10+'s':'';}
function completeReload(){const amount=Math.max(0,30-ammo);ammo+=amount;reserve=999999;reloading=false;reloadRemaining=0;updateReloadIndicator();hud();toast('RELOAD COMPLETE');}
function moveVector(){const forwardInput=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0)-input.z;const sideInput=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0)+input.x;const forward=new THREE.Vector3(-Math.sin(cameraYaw),0,-Math.cos(cameraYaw));const right=new THREE.Vector3(Math.cos(cameraYaw),0,-Math.sin(cameraYaw));return forward.multiplyScalar(forwardInput).add(right.multiplyScalar(sideInput)).clampLength(0,1);}
function wallContains(w,x,z,margin=0){
 const dx=x-w.x,dz=z-w.z,a=w.rotation||0;
 const lx=dx*Math.cos(a)-dz*Math.sin(a),lz=dx*Math.sin(a)+dz*Math.cos(a);
 return Math.abs(lx)<w.hw+margin&&Math.abs(lz)<w.hd+margin;
}
function canOccupy(x,z){return !solidWalls.some(w=>Math.abs(x-w.x)<w.hw&&Math.abs(z-w.z)<w.hd)&&!deployedWalls.some(w=>w.landed&&wallContains(w,x,z));}
function movePlayerBy(dx,dz){const nx=player.position.x+dx,nz=player.position.z+dz;if(canOccupy(nx,player.position.z))player.position.x=nx;if(canOccupy(player.position.x,nz))player.position.z=nz;}
const activeSkillData=[{id:'phase',name:'Phase Dash',desc:'Burst forward to reposition.',type:'ACTIVE'},{id:'medic',name:'Healing Pulse',desc:'Restore 35 HP instantly.',type:'ACTIVE'},{id:'reload',name:'Quick Hands',desc:'Instantly refill the current magazine.',type:'ACTIVE'}];
const passiveSkillData=[{id:'swift',name:'Swift Runner',desc:'Move 12% faster.',type:'PASSIVE'},{id:'armor',name:'Reinforced',desc:'Start each match with 25 shield.',type:'PASSIVE'},{id:'marksman',name:'Marksman',desc:'Deal 12% more weapon damage.',type:'PASSIVE'},{id:'scavenger',name:'Scavenger',desc:'Collect extra ammo from loot.',type:'PASSIVE'},{id:'steady',name:'Steady Aim',desc:'Reduced camera sway while aiming.',type:'PASSIVE'}];
function useActiveSkill(){if(!running||paused)return;const id=playerProfile.activeSkill||'phase';if(id==='phase'){dash();return;}if(id==='medic'){if(hp>=200){toast('HP ALREADY FULL');return;}hp=Math.min(200,hp+35);hud();toast('HEALING PULSE +35 HP');}else if(id==='reload'){ammo=attachmentMagazine(currentWeapon().id,currentWeapon().mag)+weaponLevel(currentWeapon().id).mag*3;hud();toast('QUICK HANDS — MAGAZINE FULL');}}
function renderSkills(){const el=$('skill-loadout');el.innerHTML='';const active=document.createElement('div');active.className='skill-section';active.innerHTML='<h3>ONE ACTIVE SKILL</h3>';for(const skill of activeSkillData){const b=document.createElement('button');b.className='skill-choice'+(playerProfile.activeSkill===skill.id?' selected':'');b.innerHTML='<b>'+skill.name+'</b><small>'+skill.desc+'</small>';b.onclick=()=>{playerProfile.activeSkill=skill.id;saveProfile();renderSkills();$('skill-btn').textContent=skill.name.toUpperCase();};active.append(b);}el.append(active);const passive=document.createElement('div');passive.className='skill-section';passive.innerHTML='<h3>THREE PASSIVE SKILLS</h3><p class="hint">Select up to three. Tap an equipped skill to remove it.</p>';for(const skill of passiveSkillData){const equipped=playerProfile.passiveSkills.includes(skill.id),b=document.createElement('button');b.className='skill-choice'+(equipped?' selected':'');b.innerHTML='<b>'+skill.name+(equipped?' ✓':'')+'</b><small>'+skill.desc+'</small>';b.onclick=()=>{if(equipped)playerProfile.passiveSkills=playerProfile.passiveSkills.filter(x=>x!==skill.id);else if(playerProfile.passiveSkills.length<3)playerProfile.passiveSkills.push(skill.id);else{toast('ONLY THREE PASSIVE SKILLS');return;}saveProfile();renderSkills();};passive.append(b);}el.append(passive);}
function dash(){if(!running||paused||!dashReady)return;dashReady=false;let d=moveVector();if(d.lengthSq()<.01)d.set(0,0,-1).applyAxisAngle(new THREE.Vector3(0,1,0),player.rotation.y);movePlayerBy(d.x*7,d.z*7);toast('PHASE DASH');ui.skill.disabled=true;setTimeout(()=>{dashReady=true;ui.skill.disabled=false;},4500);}
function aim(){
 aimLockTarget=null;
 const reticle=$('crosshair'),reticleRect=reticle?.getBoundingClientRect();
 const reticleX=reticleRect?reticleRect.left+reticleRect.width/2:innerWidth/2,reticleY=reticleRect?reticleRect.top+reticleRect.height/2:innerHeight/2;
 const ndc=matchMedia('(pointer:fine)').matches&&input.pointerActive?new THREE.Vector2(input.pointerX/innerWidth*2-1,-input.pointerY/innerHeight*2+1):new THREE.Vector2(reticleX/innerWidth*2-1,-reticleY/innerHeight*2+1);
 raycaster.setFromCamera(ndc,camera);const ray=raycaster.ray,plane=new THREE.Plane(new THREE.Vector3(0,1,0),-1.05),hit=ray.intersectPlane(plane,aimPoint);
 if(!hit)aimPoint.copy(camera.position).add(ray.direction.clone().multiplyScalar(70));
 // Fair scope aim assist is available to every player (no SH/DP permission needed).
 // Standard scoped body assist is available to every ordinary account.
 // The authorised SH lock below remains the only head-lock path.
 aimAssistTarget=null;
 const premiumHeadLock=aiming&&accountCombatAccess&&combatAccessFlags.sh&&aimLockEnabled;
 if(aiming&&running&&!premiumHeadLock){
  let bestScore=Infinity,bestPoint=null;
  const assistCone=Math.cos(THREE.MathUtils.degToRad(12));
  const candidates=[
   ...bots.filter(bot=>bot.alive&&bot.dropState==='landed').map(bot=>bot.group),
   ...[...lan.remotePlayers.values()].filter(remote=>remote.alive&&remote.group?.visible).map(remote=>remote.group)
  ];
  for(const group of candidates){
   if(!group?.visible||group===player)continue;
   group.updateWorldMatrix(true,false);
   const target=group.position.clone().add(new THREE.Vector3(0,.95,0));
   const offset=target.clone().sub(camera.position),distance=offset.length();
   if(distance<2||distance>65)continue;
   const alignment=offset.normalize().dot(ray.direction);
   if(alignment<assistCone)continue;
   const wallBlocked=deployedWalls.some(w=>w.landed&&segmentHitsWall(w,camera.position,target));
   if(wallBlocked)continue;
   cameraCollisionRaycaster.set(camera.position,target.clone().sub(camera.position).normalize());
   cameraCollisionRaycaster.far=distance;
   const blockers=cameraCollisionRaycaster.intersectObjects(cameraBlockers,false);
   if(blockers.length&&blockers[0].distance<distance-.35)continue;
   const score=(1-alignment)*100+distance*.012;
   if(score<bestScore){bestScore=score;bestPoint=target;}
  }
  if(bestPoint){
   aimAssistTarget=bestPoint.clone();
   // Direct body-point shot destination; target is reacquired each frame so dodging remains possible.
   aimPoint.copy(bestPoint);
  }
 }
 if(!running||!accountCombatAccess||!((combatAccessFlags.sh&&aimLockEnabled)||(combatAccessFlags.ak&&aimKillEnabled))){aimLockTarget=null;}else if((++aimAcquireFrame&1)===0){
  aimLockTarget=null;let locked=null,bestScore=Infinity;const scoped=aiming===true,lockAngle=scoped?24:42,lockLimit=Math.cos(THREE.MathUtils.degToRad(lockAngle));
  for(const bot of bots){const group=bot.group;if(!bot.alive||bot.dropState!=='landed'||!group?.visible)continue;group.updateWorldMatrix(true,false);const target=group.position.clone().add(new THREE.Vector3(0,1.52,0)),offset=target.clone().sub(camera.position),distance=offset.length();if(distance>105||distance<.1)continue;const alignment=offset.clone().normalize().dot(ray.direction);if(alignment<lockLimit)continue;if(deployedWalls.some(w=>w.landed&&segmentHitsWall(w,camera.position,target)))continue;cameraCollisionRaycaster.set(camera.position,offset.normalize());cameraCollisionRaycaster.far=distance;const blockers=cameraCollisionRaycaster.intersectObjects(cameraBlockers,false);if(blockers.length&&blockers[0].distance<distance-.35)continue;const score=(1-alignment)*(scoped?165:125)+distance*.009;if(score<bestScore){bestScore=score;locked=target;}}
  for(const remote of lan.remotePlayers.values()){const group=remote.group;if(!remote.alive||!group?.visible)continue;group.updateWorldMatrix(true,false);const target=group.position.clone().add(new THREE.Vector3(0,1.52,0)),offset=target.clone().sub(camera.position),distance=offset.length();if(distance>105||distance<.1)continue;const alignment=offset.clone().normalize().dot(ray.direction);if(alignment<lockLimit)continue;if(deployedWalls.some(w=>w.landed&&segmentHitsWall(w,camera.position,target)))continue;cameraCollisionRaycaster.set(camera.position,offset.normalize());cameraCollisionRaycaster.far=distance;const blockers=cameraCollisionRaycaster.intersectObjects(cameraBlockers,false);if(blockers.length&&blockers[0].distance<distance-.35)continue;const score=(1-alignment)*(scoped?165:125)+distance*.009;if(score<bestScore){bestScore=score;locked=target;}}
  if(locked){aimLockTarget=locked.clone();aimPoint.copy(locked);}
 }
 if(matchMedia('(pointer:fine)').matches&&input.pointerActive){const horizontal=ray.direction.clone();horizontal.y=0;if(horizontal.lengthSq()>.001)player.rotation.y=Math.atan2(-horizontal.x,-horizontal.z);}
}
let gameAudioContext=null,gunNoiseBuffer=null;
function unlockGameAudio(){
 try{const AudioCtx=window.AudioContext||window.webkitAudioContext;if(!AudioCtx)return;if(!gameAudioContext)gameAudioContext=new AudioCtx();if(gameAudioContext.state==='suspended')gameAudioContext.resume().catch(()=>{});}catch(error){console.debug('Audio unlock unavailable:',error);}
}
function playGunshotSound(weaponId='pulse'){
 try{
  const AudioCtx=window.AudioContext||window.webkitAudioContext;if(!AudioCtx)return;
  if(!gameAudioContext){gameAudioContext=new AudioCtx();}
  const ctx=gameAudioContext;if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  if(!gunNoiseBuffer){const length=Math.floor(ctx.sampleRate*.16);gunNoiseBuffer=ctx.createBuffer(1,length,ctx.sampleRate);const data=gunNoiseBuffer.getChannelData(0);for(let i=0;i<length;i++)data[i]=(Math.random()*2-1)*(1-i/length);}
  const now=ctx.currentTime,sniper=['longshot','ranger','heartshot'].includes(weaponId);
  const noise=ctx.createBufferSource();noise.buffer=gunNoiseBuffer;const filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.setValueAtTime(sniper?1900:3200,now);filter.frequency.exponentialRampToValueAtTime(sniper?300:520,now+.16);const gain=ctx.createGain();gain.gain.setValueAtTime(sniper?.48:.44,now);gain.gain.exponentialRampToValueAtTime(.001,now+.17);noise.connect(filter);filter.connect(gain);gain.connect(ctx.destination);noise.start(now);noise.stop(now+.18);
  const boom=ctx.createOscillator(),boomGain=ctx.createGain();boom.type='sine';boom.frequency.setValueAtTime(sniper?82:112,now);boom.frequency.exponentialRampToValueAtTime(38,now+.12);boomGain.gain.setValueAtTime(sniper?.34:.3,now);boomGain.gain.exponentialRampToValueAtTime(.001,now+.14);boom.connect(boomGain);boomGain.connect(ctx.destination);boom.start(now);boom.stop(now+.15);
  const crack=ctx.createOscillator(),crackGain=ctx.createGain();crack.type='triangle';crack.frequency.setValueAtTime(sniper?780:1450,now);crack.frequency.exponentialRampToValueAtTime(260,now+.045);crackGain.gain.setValueAtTime(.11,now);crackGain.gain.exponentialRampToValueAtTime(.001,now+.05);crack.connect(crackGain);crackGain.connect(ctx.destination);crack.start(now);crack.stop(now+.055);
 }catch(error){console.debug('Gun audio unavailable:',error);}
}
function useMedkit(){if(!running||paused||ended)return;if(medkitCooldown>0){toast('MEDKIT READY IN '+medkitCooldown.toFixed(1)+'s');return;}if(hp>=200){toast('HEALTH IS ALREADY FULL');return;}const restored=Math.min(40,200-hp);hp+=restored;medkitCooldown=2.5;toast('MEDKIT USED +'+Math.round(restored)+' HP • UNLIMITED SUPPLY');hud();}
const playerBulletGeometry=new THREE.CylinderGeometry(.035,.07,.72,8),playerBulletMaterials={normal:new THREE.MeshBasicMaterial({color:0x9cffff,transparent:true,opacity:.92}),pink:new THREE.MeshBasicMaterial({color:0xff8bd1,transparent:true,opacity:.92})},botBulletGeometry=new THREE.SphereGeometry(.075,7,7),botBulletMaterial=new THREE.MeshBasicMaterial({color:0xff5d9e});
function shoot(){const w=currentWeapon();if(reloading&&!noReloadEnabled)return;if(noReloadEnabled&&ammo<=0)reload();if(ammo<=0){reload();if(ammo<=0){fireHeld=false;return;}}const now=performance.now(),rate=180/Math.max(.5,w.rate+weaponLevel(w.id).rate*.08);if(now-lastShot<rate)return;lastShot=now;playGunshotSound(w.id);ammo--;if(noReloadEnabled&&ammo<=0){ammo=30;reserve=999999;}hud();const flash=player?.userData?.rig?.weapon?.userData?.muzzleFlash;if(flash){flash.visible=true;flash.userData.until=now+70;}if(ammo===0){if(noReloadEnabled){ammo=30;reserve=999999;}else{fireHeld=false;reload();}}player.updateMatrixWorld(true);const origin=player.localToWorld(new THREE.Vector3(.08,prone?.58:crouched?1.02:1.34,-.68)),base=aimPoint.clone().sub(origin).normalize(),right=new THREE.Vector3().crossVectors(base,new THREE.Vector3(0,1,0)).normalize(),up=new THREE.Vector3().crossVectors(right,base).normalize(),pellets=w.pellets||1,total=accountCombatAccess&&combatAccessFlags.ak&&aimKillEnabled&&aimLockTarget?9999:(w.damage+weaponLevel(w.id).damage*3)*((playerProfile.passiveSkills||[]).includes('marksman')?1.12:1)*attachmentDamageMultiplier(w.id);for(let i=0;i<pellets;i++){const dir=base.clone();if(pellets>1){dir.addScaledVector(right,(Math.random()-.5)*2*(w.spread||.07));dir.addScaledVector(up,(Math.random()-.5)*2*(w.spread||.07));dir.normalize();}const damage=total/pellets;if(lan.active)sendLan({type:'shot',origin:{x:origin.x,y:origin.y,z:origin.z},direction:{x:dir.x,y:dir.y,z:dir.z},damage,weaponId:w.id,playerUid:String(playerProfile.uid||'')});const mesh=new THREE.Mesh(playerBulletGeometry,w.type==='PINK MARKSMAN'?playerBulletMaterials.pink:playerBulletMaterials.normal);mesh.position.copy(origin);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir);scene.add(mesh);bullets.push({mesh,dir,previous:new THREE.Vector3(),life:1.1,player:true,damage});}}
function makeGrenadeVisual(origin){
 const mesh=new THREE.Group();
 const body=new THREE.Mesh(new THREE.SphereGeometry(.19,12,10),new THREE.MeshStandardMaterial({color:0x526b43,metalness:.35,roughness:.48}));
 const band=new THREE.Mesh(new THREE.TorusGeometry(.145,.035,6,14),new THREE.MeshStandardMaterial({color:0xd7b65b,metalness:.55,roughness:.35}));
 band.rotation.x=Math.PI/2;mesh.add(body,band);mesh.position.copy(origin);scene.add(mesh);return mesh;
}
function throwGrenade(){
 if(!running||paused||ended)return;
  // Grenades are unlimited in every playlist, including online 1v1 duels.
  $('grenade-count').textContent='∞';
 player.updateMatrixWorld(true);
 const origin=player.localToWorld(new THREE.Vector3(.12,prone?.58:crouched?1.0:1.28,-.55));
 const direction=aimPoint.clone().sub(origin).normalize();
 const velocity=direction.multiplyScalar(13).add(new THREE.Vector3(0,4.2,0));
 const mesh=makeGrenadeVisual(origin);
 grenades.push({mesh,velocity:velocity.clone(),fuse:2.65,remote:false,ownerId:onlineDuelUserId});
 if(matchPlaylist==='duel'&&friendsSystem)friendsSystem.sendGame({type:'grenade_throw',origin:{x:origin.x,y:origin.y,z:origin.z},velocity:{x:velocity.x,y:velocity.y,z:velocity.z}});
 hud();toast('UNLIMITED FRAG GRENADE THROWN');
}
function explodeGrenade(g){
 const center=g.mesh.position.clone(),radius=7;
 const flash=new THREE.Mesh(new THREE.SphereGeometry(1,14,10),new THREE.MeshBasicMaterial({color:0xffb45c,transparent:true,opacity:.7,depthWrite:false}));
 flash.position.copy(center);scene.add(flash);grenadeEffects.push({mesh:flash,life:.38,maxLife:.38});
 const targets=g.remote?[{actor:{isPlayer:true,position:player.position},position:player.position}]:bots.filter(bot=>bot.alive).map(bot=>({actor:bot,position:bot.group.position}));
 if(!g.remote)targets.push({actor:{isPlayer:true,position:player.position},position:player.position});
 for(const target of targets){const distance=target.position.distanceTo(center);if(distance>=radius)continue;const damage=Math.round(105*(1-distance/radius));if(damage>0)damageActor(target.actor,damage,false,center);}
 scene.remove(g.mesh);
}
function updateGrenades(dt){
 for(let i=grenades.length-1;i>=0;i--){const g=grenades[i];g.fuse-=dt;g.velocity.y-=12*dt;g.mesh.position.addScaledVector(g.velocity,dt);
  if(g.mesh.position.y<.2){g.mesh.position.y=.2;g.velocity.y=Math.abs(g.velocity.y)*.42;g.velocity.x*=.72;g.velocity.z*=.72;if(Math.abs(g.velocity.y)<1.1)g.velocity.y=0;}
  g.mesh.rotation.x+=dt*5;g.mesh.rotation.z+=dt*4;if(g.fuse<=0){explodeGrenade(g);grenades.splice(i,1);}
 }
 for(let i=grenadeEffects.length-1;i>=0;i--){const fx=grenadeEffects[i];fx.life-=dt;const t=1-fx.life/fx.maxLife;fx.mesh.scale.setScalar(1+t*7);fx.mesh.material.opacity=Math.max(0,1-t);if(fx.life<=0){scene.remove(fx.mesh);fx.mesh.geometry.dispose();fx.mesh.material.dispose();grenadeEffects.splice(i,1);}}
}
function botShoot(b,target){if(!target)return;const origin=b.group.position.clone().add(new THREE.Vector3(0,1.25,0)),aim=(target.isPlayer?player.position:target.group.position).clone().add(new THREE.Vector3(0,1.05,0)),dir=aim.sub(origin).normalize(),mesh=new THREE.Mesh(botBulletGeometry,botBulletMaterial);mesh.position.copy(origin);scene.add(mesh);bullets.push({mesh,dir,previous:new THREE.Vector3(),life:1.6,player:false,owner:b,target,damage:b.damage||8});}
function pointSegmentDistance(x,y,z,start,end){const dx=end.x-start.x,dy=end.y-start.y,dz=end.z-start.z,lengthSq=dx*dx+dy*dy+dz*dz;if(!lengthSq)return Math.hypot(x-start.x,y-start.y,z-start.z);const t=THREE.MathUtils.clamp(((x-start.x)*dx+(y-start.y)*dy+(z-start.z)*dz)/lengthSq,0,1);return Math.hypot(x-(start.x+dx*t),y-(start.y+dy*t),z-(start.z+dz*t));}
function hitTestActor(actor,point,previous){const base=actor.isPlayer?player.position:actor.group.position,headY=actor.isPlayer?(prone?1.07:crouched?1.55:1.72):1.72,bodyY=actor.isPlayer?(prone?.62:crouched?.86:.95):.95;if(pointSegmentDistance(base.x,base.y+headY,base.z,previous,point)<.42)return 'head';if(pointSegmentDistance(base.x,base.y+bodyY,base.z,previous,point)<.7)return 'body';return null;}
function damageActor(actor,damage,headshot,sourcePosition=null){if(actor.isPlayer){let left=damage;if(shield){const used=Math.min(shield,left);shield-=used;left-=used;}hp-=left;if(sourcePosition)combatFeedback.damage(sourcePosition,player.position);hud();if(hp<=0)finish(false);}else{if(lastHitBot===actor)damageDealt+=damage;actor.hp-=damage;if(actor.hp<=0&&actor.alive){actor.alive=false;scene.remove(actor.group);spawnLoot(actor.group.position.clone());if(lastHitBot===actor){kills++;combatFeedback.kill('YOU  ✦  ELIMINATED '+(actor.name||'RIVAL'));toast('ELIMINATED — LOOT AVAILABLE');}hud();}}if(headshot)toast('HEADSHOT!');}
let lastHitBot=null;
function segmentHitsWall(w,start,end){const a=w.rotation||0,c=Math.cos(a),s=Math.sin(a),toLocal=p=>({x:(p.x-w.x)*c-(p.z-w.z)*s,z:(p.x-w.x)*s+(p.z-w.z)*c,y:p.y});const p=toLocal(start),q=toLocal(end),dx=q.x-p.x,dz=q.z-p.z,dy=q.y-p.y;let lo=0,hi=1;const clip=(origin,delta,min,max)=>{if(Math.abs(delta)<1e-8)return origin>=min&&origin<=max;let t1=(min-origin)/delta,t2=(max-origin)/delta;if(t1>t2)[t1,t2]=[t2,t1];lo=Math.max(lo,t1);hi=Math.min(hi,t2);return lo<=hi;};return clip(p.x,dx,-w.hw,w.hw)&&clip(p.z,dz,-w.hd,w.hd)&&clip(p.y,dy,.04,2.8)&&hi>=0&&lo<=1;}
function updateBullets(dt){for(let i=bullets.length-1;i>=0;i--){const b=bullets[i],previous=b.previous||new THREE.Vector3();previous.copy(b.mesh.position);b.mesh.position.addScaledVector(b.dir,b.player?48*dt:30*dt);b.life-=dt;let hit=false;for(let j=0;j<deployedWalls.length;j++){const wall=deployedWalls[j];if(wall.landed&&segmentHitsWall(wall,previous,b.mesh.position)){hit=true;break;}}if(!hit&&b.player){for(const target of bots){if(!target.alive)continue;const zone=hitTestActor(target,b.mesh.position,previous);if(!zone)continue;const damage=zone==='head'?b.damage*2:b.damage;lastHitBot=target;damageActor(target,damage,zone==='head',null);hit=true;break;}}else if(!hit&&!b.player){const target=b.target;if(target&&(target.isPlayer?hp>0:target.alive)){const zone=hitTestActor(target,b.mesh.position,previous);if(zone){const damage=zone==='head'?b.damage*2:b.damage;lastHitBot=null;damageActor(target,damage,zone==='head',b.owner?.group?.position||null);hit=true;}}}if(hit||b.life<=0||Math.abs(b.mesh.position.x)>150||Math.abs(b.mesh.position.z)>150){scene.remove(b.mesh);bullets.splice(i,1);}}}
function spawnLoot(position){const options=weaponData.filter(w=>w.id!=='pulse'&&w.id!=='royal420');const drop=options[Math.floor(Math.random()*options.length)];const mesh=new THREE.Group();const crate=new THREE.Mesh(new THREE.BoxGeometry(.9,.55,.7),new THREE.MeshStandardMaterial({color:0x253b55,metalness:.55,roughness:.35}));crate.position.y=.35;mesh.add(crate);const glow=new THREE.Mesh(new THREE.BoxGeometry(.94,.08,.74),new THREE.MeshBasicMaterial({color:0x54f4ef}));glow.position.y=.64;mesh.add(glow);mesh.position.copy(position);scene.add(mesh);lootDrops.push({mesh,weapon:drop.id,used:false,type:'weapon'});}
function spawnAirdrop(){if(airdropSpawned||!scene)return;airdropSpawned=true;const angle=Math.random()*Math.PI*2,radius=10+Math.random()*17,x=Math.cos(angle)*radius,z=Math.sin(angle)*radius;const mesh=new THREE.Group(),crateMat=new THREE.MeshStandardMaterial({color:0x9c3e35,metalness:.42,roughness:.48}),trimMat=new THREE.MeshStandardMaterial({color:0xe7c46c,metalness:.55,roughness:.35});const crate=new THREE.Mesh(new THREE.BoxGeometry(1.25,.82,1.05),crateMat);crate.position.y=.42;crate.castShadow=true;mesh.add(crate);for(const side of [-1,1]){const stripe=new THREE.Mesh(new THREE.BoxGeometry(.08,.86,1.08),trimMat);stripe.position.set(side*.43,.42,0);mesh.add(stripe);}const beacon=new THREE.Mesh(new THREE.CylinderGeometry(.13,.13,3.8,10),new THREE.MeshBasicMaterial({color:0xff554f,transparent:true,opacity:.24}));beacon.position.y=2.7;mesh.add(beacon);const canopy=new THREE.Mesh(new THREE.SphereGeometry(1,16,10,0,Math.PI*2,0,Math.PI/2),new THREE.MeshStandardMaterial({color:0xdde8f0,side:THREE.DoubleSide,roughness:.85}));canopy.scale.set(1.15,.48,1.15);canopy.position.y=4.8;mesh.add(canopy);for(let i=0;i<4;i++){const rope=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,1.25,5),trimMat);rope.position.set((i<2?-1:1)*.42,3.95,(i%2?-1:1)*.38);rope.rotation.z=(i<2?-.28:.28);mesh.add(rope);}mesh.position.set(x,24,z);scene.add(mesh);airdropVisual={mesh,x,z,landed:false};toast('SUPPLY PLANE INBOUND • WATCH THE SKY');}
function updateAirdrop(dt){if(!running||airdropSpawned||elapsed<58)return;spawnAirdrop();}
function landAirdrop(){if(!airdropVisual||airdropVisual.landed)return;airdropVisual.landed=true;airdropVisual.mesh.position.y=0;airdropVisual.mesh.children.slice(3).forEach(o=>{o.visible=false;});lootDrops.push({mesh:airdropVisual.mesh,weapon:'',used:false,type:'airdrop'});toast('SUPPLY DROP LANDED • RARE LOOT');airdropVisual=null;}
function updateLoot(){nearbyLoot=lootDrops.find(d=>!d.used&&d.mesh.position.distanceTo(player.position)<3.2)||null;$('loot-btn').classList.toggle('hidden',!nearbyLoot);}
function collectLoot(){if(!nearbyLoot)return;if(nearbyLoot.type==='airdrop'){const rare=weaponData.filter(w=>w.id!=='pulse'&&(w.id!=='royal420'||isRoyalWeaponOwner())).slice(-1)[0]||weaponData[0];if(!playerProfile.weapons.includes(rare.id))playerProfile.weapons.push(rare.id);playerProfile.equippedWeapon=rare.id;weaponSlot=playerProfile.weapons.indexOf(rare.id);ammo=rare.mag;reserve+=90;inventory.addItem('ammo',90);inventory.addItem('extended-mag',1);inventory.addItem('red-dot',1);inventory.addItem('medkit',2);inventory.addItem('grenade',1);inventory.addItem('smoke',1);shield=Math.min(100,shield+50);playerProfile.coins+=100;saveProfile();toast('RARE SUPPLY • '+rare.name.toUpperCase()+' • ATTACHMENTS +50 SHIELD');}else{const id=nearbyLoot.weapon,w=weaponData.find(x=>x.id===id);if(!w){toast('SUPPLY CONTENTS UNAVAILABLE');return;}if(!playerProfile.weapons.includes(id)){playerProfile.weapons.push(id);toast(w.name.toUpperCase()+' LOOTED');}else{const bonus=Math.max(18,w.mag*2)*((playerProfile.passiveSkills||[]).includes('scavenger')?1.5:1);reserve+=bonus;inventory.addItem('ammo',bonus);toast('AMMO COLLECTED');}playerProfile.equippedWeapon=id;weaponSlot=playerProfile.weapons.indexOf(id);ammo=attachmentMagazine(w.id,w.mag);inventory.addItem('ammo',w.mag*2);saveProfile();}nearbyLoot.used=true;scene.remove(nearbyLoot.mesh);lootDrops=lootDrops.filter(d=>!d.used);nearbyLoot=null;hud();updateWeaponButtons();renderBackpack();}
function currentWeapon(){const selected=weaponData.find(w=>w.id===playerProfile.equippedWeapon);if(selected?.id==='royal420'&&!hasRoyal420Access()){playerProfile.weapons=playerProfile.weapons.filter(id=>id!=='royal420');playerProfile.equippedWeapon='pulse';saveProfile();return weaponData[0];}return selected||weaponData[0];}
function attachmentDamageMultiplier(weaponId){const equipped=inventory.attachments()[weaponId]||{};return (equipped.muzzle?1.04:1)*(equipped.optic?1.06:1);}
function attachmentMagazine(weaponId,base){const equipped=inventory.attachments()[weaponId]||{};return Math.round(base*(equipped.magazine?1.3:1));}
function updateWeaponButtons(){const w=currentWeapon();$('weapon-name').textContent=w.name.toUpperCase();$('weapon-slot-label').textContent=(weaponSlot+1)+' / '+playerProfile.weapons.length;$('weapon-prev').disabled=playerProfile.weapons.length<2;$('weapon-next').disabled=playerProfile.weapons.length<2;if(player)setCharacterWeapon(player,w.id);}
function cycleWeapon(step){const owned=playerProfile.weapons;if(owned.length<2){toast('LOOT OR BUY MORE WEAPONS');return;}weaponSlot=(owned.indexOf(playerProfile.equippedWeapon)+step+owned.length)%owned.length;playerProfile.equippedWeapon=owned[weaponSlot];ammo=attachmentMagazine(currentWeapon().id,currentWeapon().mag)+weaponLevel(currentWeapon().id).mag*3;saveProfile();hud();updateWeaponButtons();toast(currentWeapon().name.toUpperCase()+' EQUIPPED');}
function applyStance(){if(!player)return;const rig=player.userData.rig;player.scale.y=prone?.62:crouched?.9:1;if(rig){rig.torso.position.y=prone?.72:crouched?.88:1.02;rig.torso.rotation.x=prone?-.58:crouched?-.28:0;rig.legs[0].rotation.x=prone?-.72:crouched?-.8:0;rig.legs[1].rotation.x=prone?-.72:crouched?-.8:0;rig.arms[0].rotation.x=prone?.5:crouched?.78:.98;rig.arms[1].rotation.x=prone?.58:crouched?.86:1.1;} $('crouch-btn').classList.toggle('active',crouched);$('prone-btn').classList.toggle('active',prone);}
function jump(){
 if(!running||paused||ended||!player||prone||jumpVelocity>0||player.position.y>.04||player.userData.emoteTimer>0)return;
 jumpVelocity=7.2;sprintHeld=sprintHeld||input.x!==0||input.z!==0;toast('JUMP');
}
function deployBotDefenseWall(bot,target){
 if(!bot||bot.wallCooldown>0||deployedWalls.length>=9)return false;const delta=target.clone().sub(bot.group.position);delta.y=0;if(delta.lengthSq()<.01)return false;delta.normalize();
 const pos=bot.group.position.clone().addScaledVector(delta,2.1);if(!canOccupy(pos.x,pos.z))return false;const yaw=Math.atan2(-delta.x,-delta.z),group=new THREE.Group(),color=0x238cff;
 const frame=new THREE.MeshStandardMaterial({color:0x142b42,metalness:.45,roughness:.38}),shieldMat=new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.8,transparent:true,opacity:.8,roughness:.3});
 group.add(new THREE.Mesh(new THREE.BoxGeometry(3.8,2.35,.22),shieldMat));
 for(const x of [-1.88,1.88]){const post=new THREE.Mesh(new THREE.BoxGeometry(.16,2.55,.34),frame);post.position.set(x,0,0);group.add(post);}
 const top=new THREE.Mesh(new THREE.BoxGeometry(3.95,.12,.3),frame);top.position.y=1.2;group.add(top);
 group.position.set(pos.x,1.35,pos.z);group.rotation.y=yaw;scene.add(group);deployedWalls.push({mesh:group,x:pos.x,z:pos.z,hw:2.02,hd:.52,life:13,landed:true,rotation:yaw,owner:bot});
 bot.wallCooldown=14+Math.random()*8;bot.coverUntil=elapsed+3.8;return true;
}
function updateBots(dt){
 for(const b of bots){
  if(b.alive){if(b.group.parent!==scene)scene.add(b.group);b.group.visible=b.dropState!=='plane';if(!Number.isFinite(b.group.position.x)||!Number.isFinite(b.group.position.y)||!Number.isFinite(b.group.position.z)){b.group.position.set((Math.random()-.5)*54,0,(Math.random()-.5)*54);b.dropState='landed';}}
  if(!b.alive||b.dropState!=='landed')continue;b.think-=dt;b.wallCooldown=Math.max(0,(b.wallCooldown||0)-dt);
  b.lootSearchTimer=(b.lootSearchTimer||0)-dt;if(b.lootSearchTimer<=0){b.lootSearchTimer=.9;let closest=null,bestLootDistance=Infinity;for(const drop of lootDrops){if(drop.used)continue;const distance=b.group.position.distanceToSquared(drop.mesh.position);if(distance<bestLootDistance){bestLootDistance=distance;closest=drop;}}b.cachedLoot=closest;}const nearestLoot=b.hasWeapon?null:(b.cachedLoot&&!b.cachedLoot.used?b.cachedLoot:null);
  if(!b.hasWeapon&&nearestLoot){const lootDelta=nearestLoot.mesh.position.clone().sub(b.group.position),lootDist=lootDelta.length();
   if(lootDist>1.8){lootDelta.y=0;lootDelta.normalize();moveBot(b,lootDelta.x*b.speed*dt,lootDelta.z*b.speed*dt);b.group.rotation.y=Math.atan2(-lootDelta.x,-lootDelta.z);animateCharacter(b.group,dt,true,false);continue;}
   b.hasWeapon=true;b.weaponId=nearestLoot.weapon;setCharacterWeapon(b.group,nearestLoot.weapon);if(b.group.userData.rig?.weapon)b.group.userData.rig.weapon.visible=true;nearestLoot.used=true;scene.remove(nearestLoot.mesh);lootDrops=lootDrops.filter(d=>!d.used);
  }
  if(!b.hasWeapon){if(b.think<=0){b.wanderAngle=Math.random()*Math.PI*2;b.think=1.5+Math.random()*2.5;}moveBot(b,Math.cos(b.wanderAngle)*b.speed*.55*dt,Math.sin(b.wanderAngle)*b.speed*.55*dt);animateCharacter(b.group,dt,true,false);continue;}
  if(b.think<=0||!b.target?.alive){let target=null,best=1e9;for(const other of bots){if(other===b||!other.alive)continue;const d=b.group.position.distanceToSquared(other.group.position),score=d*(other.hp<90?.62:1);if(score<best){target=other;best=score;}}const pd=b.group.position.distanceToSquared(player.position);if(pd<best*1.25){target={isPlayer:true,alive:true};best=pd;}b.target=target;b.think=.75+Math.random()*.35;}
  const target=b.target;if(!target)continue;const targetPos=target.isPlayer?player.position:target.group.position,delta=targetPos.clone().sub(b.group.position),dist=delta.length();b.shootAt-=dt;
  const tactic=chooseBotTactic({distance:dist,hp:b.hp,hasWeapon:b.hasWeapon,hasLoot:!!nearestLoot,wallReady:b.wallCooldown<=0,allyNearby:false,seed:b.seed||0});if(b.hp<28&&dist<10&&b.wallCooldown<=0&&Math.random()<.08)deployBotDefenseWall(b,targetPos);
  const forward=delta.clone();forward.y=0;if(forward.lengthSq()>.001)forward.normalize();const moveDir=new THREE.Vector3();
  if(dist>7)moveDir.add(forward);
  else if(dist<3.2)moveDir.addScaledVector(forward,-.2);
  else if(tactic==='flank')moveDir.add(new THREE.Vector3(-forward.z,0,forward.x).multiplyScalar((b.seed||1)>5?1:-1));
  else if(tactic==='strafe-left')moveDir.add(new THREE.Vector3(-forward.z,0,forward.x));
  else if(tactic==='strafe-right')moveDir.add(new THREE.Vector3(forward.z,0,-forward.x));
  if(b.coverUntil>elapsed&&dist<8)moveDir.addScaledVector(forward,-.15);
  const moving=moveDir.lengthSq()>.08;if(moving){moveDir.normalize();moveBot(b,moveDir.x*b.speed*dt,moveDir.z*b.speed*dt);}
  b.group.rotation.y=Math.atan2(-delta.x,-delta.z);animateCharacter(b.group,dt,moving,dist<48&&b.shootAt<=0);
  if(dist<58&&b.shootAt<=0){botShoot(b,target);b.shootAt=((dist<12?.5:.72)+Math.random()*.24)*(b.reaction||1);}
 }
}
function moveBot(b,dx,dz){const nx=THREE.MathUtils.clamp(b.group.position.x+dx,-MAP_HALF_SIZE,MAP_HALF_SIZE),nz=THREE.MathUtils.clamp(b.group.position.z+dz,-MAP_HALF_SIZE,MAP_HALF_SIZE);if(canOccupy(nx,b.group.position.z))b.group.position.x=nx;if(canOccupy(b.group.position.x,nz))b.group.position.z=nz;}
function updatePickups(){for(const p of pickups){if(p.taken)continue;p.group.rotation.y+=.018;p.group.position.y=.1+Math.sin(elapsed*2+p.group.position.x)*.12;if(p.group.position.distanceTo(player.position)<1.7){p.taken=true;p.group.visible=false;if(p.type==='shield'){shield=Math.min(100,shield+35);toast('SHIELD CELL +35');}else if(p.type==='grenade'){const added=inventory.addItem('grenade',1);toast(added.ok?'FRAG GRENADE +1':'BACKPACK FULL');}else{reserve+=30;inventory.addItem('ammo',30);toast('AMMO +30');}hud();}}}
function updateZone(dt){
 const phases=[
  {wait:90,shrink:60,radius:145,damage:2},
  {wait:70,shrink:50,radius:96,damage:4},
  {wait:50,shrink:35,radius:60,damage:8},
  {wait:30,shrink:25,radius:25,damage:16},
  {wait:20,shrink:18,radius:6,damage:45}
 ];
 let phaseStart=0,phase=phases[phases.length-1],phaseIndex=phases.length-1;
 for(let i=0;i<phases.length;i++){const duration=phases[i].wait+phases[i].shrink;if(elapsed<phaseStart+duration){phase=phases[i];phaseIndex=i;break;}phaseStart+=duration;}
 const waitEnd=phaseStart+phase.wait,shrinkEnd=waitEnd+phase.shrink;
 if(phaseIndex<phases.length&&!zonePhaseStarted&&elapsed>=waitEnd){
  zonePhaseStarted=true;zoneStartX=zoneCenterX;zoneStartZ=zoneCenterZ;zoneStartRadius=zoneRadius;
  const spread=Math.max(0,zoneRadius-phase.radius)*.42;
  const angle=Math.random()*Math.PI*2,offset=Math.random()*spread;
  zoneTargetX=THREE.MathUtils.clamp(zoneCenterX+Math.cos(angle)*offset,-MAP_HALF_SIZE+phase.radius,MAP_HALF_SIZE-phase.radius);
  zoneTargetZ=THREE.MathUtils.clamp(zoneCenterZ+Math.sin(angle)*offset,-MAP_HALF_SIZE+phase.radius,MAP_HALF_SIZE-phase.radius);
  zoneTargetRadius=phase.radius;
 }
 if(elapsed>=shrinkEnd&&phaseIndex<phases.length-1){zonePhase=phaseIndex+1;zonePhaseStarted=false;}
 const shrinking=elapsed>=waitEnd&&elapsed<shrinkEnd;
 if(shrinking){
  const t=THREE.MathUtils.clamp((elapsed-waitEnd)/phase.shrink,0,1);
  zoneRadius=THREE.MathUtils.lerp(zoneStartRadius,phase.radius,t);
  // Smoothly move the safe circle toward its next randomized center.
  zoneCenterX=THREE.MathUtils.lerp(zoneStartX,zoneTargetX,t);
  zoneCenterZ=THREE.MathUtils.lerp(zoneStartZ,zoneTargetZ,t);
 }else if(phaseIndex<phases.length){zoneRadius=Math.max(phase.radius,zoneRadius);}
 if(Math.abs(zoneRadius-(zoneWall.geometry.parameters?.radiusTop||zoneRadius))>.22){
  zoneWall.geometry.dispose();zoneWall.geometry=new THREE.CylinderGeometry(zoneRadius,zoneRadius,8,96,1,true);
  updateRing();
 }else{zoneRing.position.set(zoneCenterX,0,zoneCenterZ);zoneWall.position.set(zoneCenterX,4,zoneCenterZ);}
 const remaining=shrinking?Math.max(0,Math.ceil(shrinkEnd-elapsed)):Math.max(0,Math.ceil(waitEnd-elapsed));
 const clockText=String(Math.floor(remaining/60)).padStart(2,'0')+':'+String(remaining%60).padStart(2,'0');
 ui.zone.textContent=phaseIndex>=phases.length-1&&elapsed>=shrinkEnd?'FINAL ZONE':`ZONE ${String(phaseIndex+1).padStart(2,'0')} • ${shrinking?'SHRINKING':clockText}`;
 const outside=Math.hypot(player.position.x-zoneCenterX,player.position.z-zoneCenterZ)>zoneRadius;
 ui.warning.classList.toggle('hidden',!outside);
 let botZoneDeaths=0;for(const bot of bots){if(!bot.alive||bot.dropState==='plane')continue;if(Math.hypot(bot.group.position.x-zoneCenterX,bot.group.position.z-zoneCenterZ)>zoneRadius){bot.hp-=dt*phase.damage;if(bot.hp<=0){bot.alive=false;bot.group.visible=false;scene.remove(bot.group);spawnLoot(bot.group.position.clone());botZoneDeaths++;}}}
 if(outside){hp=Math.max(0,hp-dt*phase.damage);if(hp<=0)finish(false);hud();}else if(botZoneDeaths)hud();
}
let minimapClock=0;
function drawCombatMinimap(dt=0){
 minimapClock-=dt;if(minimapClock>0)return;minimapClock=.22;
 const canvas=$('battle-minimap');if(!canvas||!player||!running)return;
 const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height,cx=w/2,cy=h/2,r= Math.min(w,h)*.46,scale=r/MAP_HALF_SIZE;const killHud=$('hud-kill-count');if(killHud)killHud.textContent=String(kills).padStart(2,'0');
 ctx.clearRect(0,0,w,h);
 ctx.save();ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.clip();
 const bg=ctx.createLinearGradient(0,0,w,h);bg.addColorStop(0,'#526f47');bg.addColorStop(1,'#243e31');ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
 ctx.strokeStyle='rgba(224,235,204,.18)';ctx.lineWidth=1;for(let i=-2;i<=2;i++){ctx.beginPath();ctx.moveTo(cx+i*r/2,cy-r);ctx.lineTo(cx+i*r/2,cy+r);ctx.moveTo(cx-r,cy+i*r/2);ctx.lineTo(cx+r,cy+i*r/2);ctx.stroke();}
 ctx.fillStyle='rgba(177,165,126,.7)';for(const b of buildingRoofs){const x=cx+(b.x-player.position.x)*scale,y=cy+(b.z-player.position.z)*scale;ctx.fillRect(x-b.hw*scale,y-b.hd*scale,Math.max(2,b.hw*2*scale),Math.max(2,b.hd*2*scale));}
 ctx.strokeStyle='#63e8f0';ctx.lineWidth=1.8;ctx.beginPath();ctx.arc(cx+(zoneCenterX-player.position.x)*scale,cy+(zoneCenterZ-player.position.z)*scale,Math.max(2,zoneRadius*scale),0,Math.PI*2);ctx.stroke();
 for(const b of bots){if(!b.alive||b.dropState!=='landed')continue;const x=cx+(b.group.position.x-player.position.x)*scale,y=cy+(b.group.position.z-player.position.z)*scale;if(Math.hypot(x-cx,y-cy)<r){ctx.fillStyle='#ff5b62';ctx.beginPath();ctx.arc(x,y,2.6,0,Math.PI*2);ctx.fill();}}
 ctx.translate(cx,cy);ctx.rotate(-player.rotation.y);ctx.fillStyle='#fff';ctx.strokeStyle='#10212b';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,-8);ctx.lineTo(5,6);ctx.lineTo(0,3);ctx.lineTo(-5,6);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
}
function hud(){updateWeaponButtons();$('grenade-count').textContent='∞';$('wall-count').textContent=deployedWalls.length;ui.hp.style.width=`${Math.max(0,Math.min(100,hp/2))}%`;ui.hpText.textContent=Math.max(0,Math.ceil(hp));ui.shield.style.width=`${shield}%`;ui.shieldText.textContent=Math.ceil(shield);ui.ammo.textContent=ammo;const networkAlive=lan.active?[...lan.remotePlayers.values()].filter(p=>p.alive).length:0;ui.alive.textContent=`ALIVE ${String((hp>0?1:0)+bots.filter(b=>b.alive).length+networkAlive).padStart(2,'0')}`;const killHud=$('hud-kill-count');if(killHud)killHud.textContent=String(kills).padStart(2,'0');$('hud-tokens').textContent=Number(playerProfile?.tokens||0).toLocaleString();}
function finish(win){if(ended)return;if(matchPlaylist==='duel'&&!duelRound.finished){if(!win)handleDuelLocalDeath();return;}if(lan.active&&!win)friendsSystem?.sendGame({type:'health',health:0,alive:false});clearDropVisuals();if(!playerProfile.claimed.includes('match')){}if(kills>=3&&!playerProfile.claimed.includes('elims')){}updateRankedResult(win);ended=true;running=false;ui.hud.classList.add('hidden');ui.end.classList.remove('hidden');$('end-title').textContent=matchPlaylist==='duel'?(win?'BOOYAH!':'DEFEAT'):(win?'VICTORY':'ELIMINATED');$('end-copy').textContent=matchPlaylist==='duel'?(win?`First to 7 rounds! Final score ${duelRound.player}-${duelRound.opponent}. You won the 1v1!`:`First to 7 rounds! Final score ${duelRound.player}-${duelRound.opponent}. Your opponent got BOOYAH.`):(win?`Arena secured. Eliminations: ${kills} • Survival: ${Math.floor(elapsed/60)}m ${Math.floor(elapsed%60)}s.`:`You scored ${kills} eliminations • Survival: ${Math.floor(elapsed/60)}m ${Math.floor(elapsed%60)}s. Try another drop.`);const rankBox=$('match-rank-result');if(rankBox){rankBox.classList.toggle('hidden',!lastRankResult);if(lastRankResult){const r=lastRankResult;rankBox.innerHTML='<div class="rank-result-kicker">'+r.playlist+' • RANKED RESULT</div><div class="rank-result-main"><b>'+r.after.tier+'</b><strong>'+(r.delta>=0?'+':'')+r.delta+' RP</strong></div><div class="rank-result-points">'+r.after.points+' RANK POINTS</div><div class="rank-progress"><i style="width:'+r.after.progress+'%"></i></div><small>'+(r.after.next===null?'TOP TIER REACHED':(r.after.next-r.after.points)+' RP TO '+rankTiers.find(t=>t.min===r.after.next).name)+'</small>';} } $('again-btn').textContent=matchPlaylist==='duel'?'REMATCH 1V1':'PLAY AGAIN • '+(matchRanked?'RANKED':'CASUAL');}
let buildingVisibilityTimer=0,activeBuilding=null;
function cameraFollow(dt){
 buildingVisibilityTimer-=dt;if(buildingVisibilityTimer<=0){buildingVisibilityTimer=mobileMode?.28:.12;let nextBuilding=null;for(const b of buildingRoofs){if(Math.abs(player.position.x-b.x)<b.hw-.55&&Math.abs(player.position.z-b.z)<b.hd-.55){nextBuilding=b;break;}}if(nextBuilding!==activeBuilding){if(activeBuilding){activeBuilding.mesh.visible=true;activeBuilding.group.children.forEach(child=>{child.visible=true;});}if(nextBuilding){nextBuilding.mesh.visible=false;nextBuilding.group.children.forEach(child=>{if(child!==nextBuilding.floor)child.visible=false;});}activeBuilding=nextBuilding;}}const insideBuilding=activeBuilding;
 const scopedFov=aiming?(['longshot','ranger','heartshot'].includes(currentWeapon().id)?24:40):65;const targetFov=aiming?scopedFov:(sprintHeld&&!crouched&&!prone?68:65);camera.fov=THREE.MathUtils.lerp(camera.fov,targetFov,1-Math.exp(-dt*5));camera.updateProjectionMatrix();
 const lockView=aiming&&accountCombatAccess&&combatAccessFlags.sh&&aimLockEnabled,anchor=player.position.clone().add(new THREE.Vector3(0,1.42,0)),baseOffset=dropPhase==='countdown'?new THREE.Vector3(.2,.8,2.0):lockView?new THREE.Vector3(0,1.48,.12):insideBuilding?new THREE.Vector3(.2,1.05,2.35):new THREE.Vector3(.42,1.72+cameraPitch*.58,3.35),offset=baseOffset.applyAxisAngle(new THREE.Vector3(0,1,0),cameraYaw),desired=anchor.clone().add(offset),ray=desired.clone().sub(anchor),distance=ray.length();
 cameraCollisionTimer-=dt;if(cameraCollisionTimer<=0){cameraCollisionRaycaster.set(anchor,ray.clone().normalize());cameraCollisionRaycaster.far=distance;const blockers=cameraBlockers.filter(o=>o!==insideBuilding?.group&&o.position.distanceToSquared(anchor)<625);const hits=cameraCollisionRaycaster.intersectObjects(blockers,false);cameraHitFraction=hits.length?THREE.MathUtils.clamp((hits[0].distance-.32)/distance,.12,1):1;cameraCollisionTimer=mobileMode?.24:0;}if(cameraHitFraction<1)desired.copy(anchor).addScaledVector(ray,cameraHitFraction);
 camera.position.lerp(desired,1-Math.exp(-dt*(lockView?24:insideBuilding?12:8)));if(lockView)player.visible=false;else if(running)player.visible=true;const defaultLook=player.position.clone().add(new THREE.Vector3(0,1.34-cameraPitch*1.5,0));if(!lockView&&aiming&&aimAssistTarget)defaultLook.lerp(aimAssistTarget,.88);camera.lookAt(lockView&&aimLockTarget?aimLockTarget:defaultLook);
}
let lastRenderAt=0,lastMinimapRenderAt=0,adaptiveTargetFps=60,renderCostAverage=0,frameCostAverage=0,adaptiveSlowSince=0,adaptiveFastSince=0,adaptiveResolutionScale=mobileMode?.88:1,adaptiveSkippedFrames=0;const adaptiveBasePixelRatio=Math.min(devicePixelRatio,mobileMode?(mobileRenderConfig.profile.pixelRatio*.92):1.25);window.GlowPerformance={get targetFps(){return adaptiveTargetFps;},get skippedFrames(){return adaptiveSkippedFrames;},get resolutionScale(){return adaptiveResolutionScale;}};let lastLobbyRenderAt=0;function animate(now=0){requestAnimationFrame(animate);const frameStarted=performance.now();const mobileFrameInterval=1000/adaptiveTargetFps;if(now-lastRenderAt<mobileFrameInterval){if(mobileMode)adaptiveSkippedFrames++;return;}lastRenderAt=now;const dt=Math.min(clock.getDelta(),.05);if(player?.userData?.duelFalling){const t=Math.min(1,(performance.now()-(player.userData.duelFallAt||performance.now()))/650);player.rotation.z=(duelSpawnSide==='host'?1:-1)*t*1.42;player.position.y=-.12*t;}if(!lowPowerMode){foliageWindUpdateTimer+=dt;if(foliageWindUpdateTimer>=.35){foliageWindUpdateTimer=0;foliageWindClock+=dt;for(const mat of foliageWindMaterials)if(mat.userData.windUniform)mat.userData.windUniform.value=foliageWindClock;for(const item of foliageWindGroups)item.group.rotation.x=Math.sin(foliageWindClock*.72+item.phase)*item.amount;}}const flash=player?.userData?.rig?.weapon?.userData?.muzzleFlash;if(flash&&performance.now()>=(flash.userData.until||0))flash.visible=false;if(running&&!paused&&!ended&&!duelRound.transition){elapsed+=dt;medkitCooldown=Math.max(0,medkitCooldown-dt);wallCooldown=0;if(reloading){reloadRemaining=Math.max(0,reloadRemaining-dt);updateReloadIndicator();if(reloadRemaining<=0)completeReload();}for(let i=deployedWalls.length-1;i>=0;i--){
 const wall=deployedWalls[i];
 if(!wall.landed){wall.mesh.position.y=Math.max(1.35,wall.mesh.position.y-(wall.dropSpeed||24)*dt);if(wall.mesh.position.y<=1.35){wall.landed=true;wall.mesh.position.y=1.35;toast('DEFENSE WALL DEPLOYED');}}
 else{wall.life-=dt;if(wall.life<=0){scene.remove(wall.mesh);deployedWalls.splice(i,1);if(lan.active&&!wall.remote)sendLan({type:'wall_remove',wallId:wall.id});}}
 }if(touchLookId!==null){const aimEase=1-Math.exp(-dt*16),yawDelta=THREE.MathUtils.euclideanModulo(touchTargetYaw-cameraYaw+Math.PI,Math.PI*2)-Math.PI;cameraYaw+=yawDelta*aimEase;cameraPitch=THREE.MathUtils.lerp(cameraPitch,touchTargetPitch,aimEase);}else{touchTargetYaw=cameraYaw;touchTargetPitch=cameraPitch;}const move=moveVector();if(move.lengthSq()>.001){const speed=8.4*((playerProfile.passiveSkills||[]).includes('swift')?1.12:1)*(prone?.35:crouched?.68:1)*(sprintHeld&&!crouched&&!prone?1.55:1);movePlayerBy(move.x*speed*dt,move.z*speed*dt);}player.rotation.y=cameraYaw;animateCharacter(player,dt,move.lengthSq()>.001,fireHeld);if(dropPhase!=='countdown'&&dropPhase!=='flight'){player.position.x=THREE.MathUtils.clamp(player.position.x,-MAP_HALF_SIZE,MAP_HALF_SIZE);player.position.z=THREE.MathUtils.clamp(player.position.z,-MAP_HALF_SIZE,MAP_HALF_SIZE);}aim();cameraFollow(dt);if(fireHeld)shoot();updatePlaneDrop(dt);updateAirdrop(dt);if(airdropVisual&&!airdropVisual.landed){airdropVisual.mesh.position.y=Math.max(0,airdropVisual.mesh.position.y-3.2*dt);airdropVisual.mesh.rotation.y+=dt*.18;if(airdropVisual.mesh.position.y<=0)landAirdrop();}botUpdateAccumulator+=dt;if(botUpdateAccumulator>=(lowPowerMode?.28:.12)){const botDt=botUpdateAccumulator;botUpdateAccumulator=0;updateBots(botDt);}updateEmotes();if(dropPhase==='ground'&&(jumpVelocity!==0||player.position.y>0)){jumpVelocity-=18*dt;player.position.y=Math.max(0,player.position.y+jumpVelocity*dt);if(player.position.y===0)jumpVelocity=0;}updateLoot();updateBullets(dt);updateGrenades(dt);updatePickups();updateZone(dt);updateLan(dt,now);if(!lan.active&&bots.every(b=>!b.alive))finish(true);if(performance.now()-toastAt>1500)ui.toast.textContent='';}else if(player){if(lobbyOperatorModel){animateCharacter(lobbyOperatorModel,dt,false,false);lobbyOperatorModel.rotation.y=Math.PI+Math.sin(performance.now()*.00032)*.055;}else cameraFollow(dt);}const renderStarted=performance.now();renderer.render(scene,camera);const renderCost=performance.now()-renderStarted;renderCostAverage=renderCostAverage?renderCostAverage*.88+renderCost*.12:renderCost;const frameCost=performance.now()-frameStarted;frameCostAverage=frameCostAverage?frameCostAverage*.88+frameCost*.12:frameCost;if(mobileMode){const overloaded=renderCostAverage>10||frameCostAverage>13,moderate=renderCostAverage>8||frameCostAverage>10;if(overloaded){adaptiveSlowSince=adaptiveSlowSince||now;adaptiveFastSince=0;const overloadDuration=now-adaptiveSlowSince;const nextFps=overloadDuration>4200?30:overloadDuration>3200?36:overloadDuration>2300?48:overloadDuration>1450?60:90;if(adaptiveTargetFps>nextFps){adaptiveTargetFps=nextFps;adaptiveResolutionScale=Math.max(.34,adaptiveResolutionScale-(nextFps<=30?.09:.06));renderer.setPixelRatio(Math.min(devicePixelRatio,adaptiveBasePixelRatio*adaptiveResolutionScale));adaptiveSlowSince=now;}}else if(moderate){adaptiveSlowSince=adaptiveSlowSince||now;adaptiveFastSince=0;if(now-adaptiveSlowSince>1400&&adaptiveTargetFps>60){adaptiveTargetFps=60;adaptiveResolutionScale=Math.max(.5,adaptiveResolutionScale-.035);renderer.setPixelRatio(Math.min(devicePixelRatio,adaptiveBasePixelRatio*adaptiveResolutionScale));adaptiveSlowSince=now;}}else if(renderCostAverage<7.5&&frameCostAverage<9){adaptiveFastSince=adaptiveFastSince||now;adaptiveSlowSince=0;if(now-adaptiveFastSince>2500){adaptiveTargetFps=60;if(adaptiveResolutionScale<1){adaptiveResolutionScale=Math.min(1,adaptiveResolutionScale+.05);renderer.setPixelRatio(Math.min(devicePixelRatio,adaptiveBasePixelRatio*adaptiveResolutionScale));}adaptiveFastSince=now;}}else{adaptiveSlowSince=0;adaptiveFastSince=0;}}if(running&&now-lastMinimapRenderAt>=(mobileMode?100:66)){lastMinimapRenderAt=now;drawCombatMinimap(dt);}renderAccountESP();if(lobbyRenderer&&lobbyScene&&lobbyCamera&&!running&&!ended&&now-lastLobbyRenderAt>=1000/(mobileMode?12:30)){lastLobbyRenderAt=now;const rect=$('lobby-avatar').getBoundingClientRect(),width=Math.round(rect.width),height=Math.round(rect.height);if(width>0&&height>0){if(width!==lobbyRenderSize.width||height!==lobbyRenderSize.height){lobbyRenderer.setSize(width,height,false);lobbyRenderSize={width,height};lobbyCamera.aspect=width/height;lobbyCamera.updateProjectionMatrix();}lobbyRenderer.render(lobbyScene,lobbyCamera);}}}

// Local prototype profile and meta-game menus. Live multi-device accounts need a backend.
const profileKey='glowRoyaleProfileV1';
function profile(){let p;try{p=JSON.parse(localStorage.getItem(profileKey)||'null')}catch{}if(!p||typeof p!=='object')p={coins:250,diamonds:25,tokens:0,owned:['starter'],equipped:'starter',claimed:[]};p.name=typeof p.name==='string'?p.name:'';p.uid=typeof p.uid==='string'?p.uid:'';p.pendingSync=p.pendingSync===true||p.uid.startsWith('OFFLINE-');if(p.uid.startsWith('OFFLINE-'))p.uid='';p.coins=Number.isFinite(p.coins)?p.coins:250;p.diamonds=Number.isFinite(p.diamonds)?p.diamonds:25;p.tokens=Number.isFinite(p.tokens)?p.tokens:0;p.owned=Array.isArray(p.owned)?p.owned:['starter'];p.weapons=Array.isArray(p.weapons)?p.weapons:['pulse'];p.equippedWeapon=p.equippedWeapon||'pulse';p.weaponLevels=p.weaponLevels&&typeof p.weaponLevels==='object'?p.weaponLevels:{};p.presets=p.presets&&typeof p.presets==='object'?p.presets:{};p.weaponSkins=Array.isArray(p.weaponSkins)?p.weaponSkins:['standard'];p.wallSkins=Array.isArray(p.wallSkins)?p.wallSkins:['standard'];p.equippedWeaponSkin=p.equippedWeaponSkin||'standard';p.equippedWallSkin=p.equippedWallSkin||'standard';p.operatorSkins=Array.isArray(p.operatorSkins)?p.operatorSkins:['starter'];p.equippedOperatorSkin=p.equippedOperatorSkin||'starter';if(!p.operatorSkins.includes('starter'))p.operatorSkins.unshift('starter');p.gender=p.operatorGenderSelected===true&&p.gender==='female'?'female':'male';p.ownedEmotes=Array.isArray(p.ownedEmotes)?p.ownedEmotes:['wave'];p.equippedEmotes=Array.isArray(p.equippedEmotes)?p.equippedEmotes.slice(0,6):['wave'];p.activeSkill=p.activeSkill||'phase';p.passiveSkills=Array.isArray(p.passiveSkills)?p.passiveSkills.slice(0,3):['swift','armor','scavenger'];p.claimed=Array.isArray(p.claimed)?p.claimed:[];p.rankings=p.rankings&&typeof p.rankings==='object'?p.rankings:{lone:0,clash:0,royale:0};for(const key of ['lone','clash','royale'])p.rankings[key]=Math.max(0,Number(p.rankings[key])||0);localStorage.setItem(profileKey,JSON.stringify(p));return p;}
let playerProfile=profile();
if(!inventory.items().some(item=>item.id==='grenade'))inventory.addItem('grenade',2);
async function initializeFriends(){
 if(friendsSystem||!playerProfile.uid||!navigator.onLine)return;
 try{
  const {data:{session},error}=await supabase.auth.getSession();if(error)throw error;if(!session?.user?.id)return;
  onlineDuelUserId=session.user.id;
  // Keep the signed-in player's rank strip in sync with admin changes while
  // the game is open. Realtime is immediate; polling is the reconnect fallback.
  let rankSyncBusy=false;
  const syncLiveRankings=async()=>{
   if(rankSyncBusy||!navigator.onLine)return;
   rankSyncBusy=true;
   try{
    const {data,error}=await supabase.from('glow_profiles').select('rankings').eq('id',session.user.id).maybeSingle();
    if(error)throw error;
    if(data?.rankings&&typeof data.rankings==='object'){
     const next={...playerProfile.rankings};
     for(const key of ['lone','clash','royale'])if(data.rankings[key]!==undefined)next[key]=Math.max(0,Number(data.rankings[key])||0);
     if(['lone','clash','royale'].some(key=>next[key]!==Number(playerProfile.rankings[key]||0))){
      playerProfile.rankings=next;saveProfile();renderRankStrip();
      if(running)toast('YOUR RANK HAS BEEN UPDATED');
     }
    }
   }catch(error){console.warn('Live rank refresh deferred:',error);}
   finally{rankSyncBusy=false;}
  };
  await syncLiveRankings();
  supabase.channel('glow-rank-updates:'+session.user.id)
   .on('postgres_changes',{event:'UPDATE',schema:'public',table:'glow_profiles',filter:'id=eq.'+session.user.id},()=>syncLiveRankings())
   .subscribe();
  setInterval(syncLiveRankings,4000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncLiveRankings();});
  addEventListener('online',syncLiveRankings);
  friendsSystem=createFriendsSystem({supabase,userId:session.user.id,playerUid:playerProfile.uid,playerName:playerProfile.name,
   onDuelReady:({channel})=>{onlineDuelChannel=channel;lan.id=session.user.id;lan.sequence=0;lan.lastPoseAt=0;},
   onDuelLeft:()=>{onlineDuelChannel=null;onlinePartyMatch=false;lan.active=false;lan.id=null;for(const remote of lan.remotePlayers.values())scene.remove(remote.group);lan.remotePlayers.clear();},
   onStartMatch:({host,payload})=>{duelSpawnSide=host?'host':'guest';matchPlaylist=payload?.mode||'duel';matchRanked=!!payload?.ranked;onlinePartyMatch=!!payload?.party;lan.active=true;$('mode-modal')?.classList.add('hidden');$('friends-modal')?.classList.add('hidden');document.querySelectorAll('[data-online-queue]').forEach(button=>button.disabled=false);startGame();updateDuelScoreboard();toast('ONLINE MATCH — OPPONENT FOUND!');},
   onGameMessage:handleOnlineDuelMessage,
   isInMatch:()=>running,
   onLeaveMatch:async()=>{running=false;paused=false;fireHeld=false;clearDropVisuals();ui.hud.classList.add('hidden');ui.end.classList.add('hidden');ui.pause.classList.add('hidden');ui.overlay.classList.remove('hidden');toast('Leaving current match to join your friend…');}
  });
 }catch(error){console.warn('Friends system unavailable:',error);const el=$('friends-status');if(el)el.textContent=error.message||'Could not connect to friends service.';}
}
function updateDuelScoreboard(){
 const board=$('duel-scoreboard');if(!board)return;
 board.classList.toggle('hidden',matchPlaylist!=='duel'||!running);
 $('duel-score-you').textContent=String(duelRound.player);$('duel-score-opponent').textContent=String(duelRound.opponent);
 $('duel-score-round').textContent='ROUND '+duelRound.number;
 $('duel-score-you-label').textContent=duelRound.player>duelRound.opponent?'YOU • WINNING':'YOU';
 $('duel-score-opponent-label').textContent=duelRound.opponent>duelRound.player?'OPPONENT • WINNING':'OPPONENT';
 board.classList.toggle('you-winning',duelRound.player>duelRound.opponent);board.classList.toggle('opponent-winning',duelRound.opponent>duelRound.player);
}
function handleDuelLocalDeath(){
 if(duelRound.transition||ended)return;
 duelRound.transition=true;
 if(player){player.userData.duelFalling=true;player.userData.duelFallAt=performance.now();}
 friendsSystem?.sendGame({type:'health',health:0,alive:false});
 toast('ROUND LOST — WAITING FOR ROUND RESULT');
}
function completeDuelRound(winnerId){
 if(matchPlaylist!=='duel'||duelRound.transition||ended||!winnerId)return;
 duelRound.transition=true;
 const result={type:'duel_round_result',round:duelRound.number,winnerId};
 applyDuelRoundResult(result);
 friendsSystem?.sendGame(result);
}
function applyDuelRoundResult(message){
 const round=Number(message.round);
 if(matchPlaylist!=='duel'||!Number.isInteger(round)||round!==duelRound.number||round<=duelRound.lastResolved||!message.winnerId)return;
 duelRound.transition=true;duelRound.lastResolved=round;
 if(message.winnerId===onlineDuelUserId)duelRound.player++;else duelRound.opponent++;
 updateDuelScoreboard();
 toast('ROUND '+round+' • '+duelRound.player+' - '+duelRound.opponent);
 if(duelRound.player>=7||duelRound.opponent>=7){
  duelRound.finished=true;duelRound.transition=false;
  finish(duelRound.player>=7);
  return;
 }
 setTimeout(()=>{
  if(ended||matchPlaylist!=='duel')return;
  duelRound.number++;
  bullets.forEach(b=>scene.remove(b.mesh));bullets=[];
  grenades.forEach(g=>scene.remove(g.mesh));grenades=[];
  grenadeEffects.forEach(f=>scene.remove(f.mesh));grenadeEffects=[];
  deployedWalls.forEach(w=>scene.remove(w.mesh));deployedWalls=[];
  lootDrops.forEach(d=>scene.remove(d.mesh));lootDrops=[];
  hp=200;shield=(playerProfile.passiveSkills||[]).includes('armor')?25:0;
  ammo=attachmentMagazine(currentWeapon().id,currentWeapon().mag);reserve=999999;
  reloading=false;reloadRemaining=0;fireHeld=false;updateReloadIndicator();
  player.userData.duelFalling=false;player.rotation.z=0;player.position.set(duelSpawnSide==='host'?-7:7,0,0);
  const yaw=duelSpawnSide==='host'?-Math.PI/2:Math.PI/2;
  player.rotation.set(0,yaw,0);cameraYaw=yaw;cameraPitch=.18;touchTargetYaw=yaw;touchTargetPitch=.18;
  for(const remote of lan.remotePlayers.values()){remote.health=200;remote.alive=true;remote.group.visible=true;remote.group.rotation.z=0;}
  $('wall-count').textContent='0';duelRound.transition=false;updateDuelScoreboard();hud();
  toast('ROUND '+duelRound.number+' — FIRST TO 7 • YOU '+duelRound.player+' : '+duelRound.opponent+' OPPONENT');
 },1800);
}
function handleOnlineDuelMessage(message){
 if(!message||!player||!scene)return;
 if(message.type==='duel_round_result'){applyDuelRoundResult(message);return;}
 if(message.type==='pose'){createRemotePlayer({id:message.id,x:message.x,y:message.y,z:message.z,yaw:message.yaw,name:message.name,gender:message.gender});return;}
 if(message.type==='wall_drop'){
  if(!message.wallId||!Number.isFinite(message.x)||!Number.isFinite(message.z))return;
  if(deployedWalls.some(w=>w.id===message.wallId))return;
  const color=Number.isFinite(message.color)?message.color:0x39c8e8,mesh=makeDefenseWallVisual(color,message.skinId||'standard');mesh.position.set(message.x,8.8,message.z);mesh.rotation.y=Number(message.rotation)||0;scene.add(mesh);
  deployedWalls.push({id:message.wallId,ownerId:message.id,remote:true,mesh,x:message.x,z:message.z,hw:2.28,hd:.55,life:34,landed:false,dropSpeed:Math.min(78,Math.max(24,Number(message.dropSpeed)||24)),rotation:mesh.rotation.y});$('wall-count').textContent=deployedWalls.length;return;
 }
 if(message.type==='wall_remove'){const index=deployedWalls.findIndex(w=>w.id===message.wallId&&w.remote);if(index>=0){scene.remove(deployedWalls[index].mesh);deployedWalls.splice(index,1);$('wall-count').textContent=deployedWalls.length;}return;}
 if(message.type==='grenade_throw'){
  if(!running||ended||!Number.isFinite(message.origin?.x)||!Number.isFinite(message.velocity?.x))return;
  const origin=new THREE.Vector3(message.origin.x,message.origin.y,message.origin.z),velocity=new THREE.Vector3(message.velocity.x,message.velocity.y,message.velocity.z);
  const mesh=makeGrenadeVisual(origin);grenades.push({mesh,velocity,fuse:2.65,remote:true,ownerId:message.id});return;
 }
 if(message.type==='shot'){
  if(onlinePartyMatch)return; // Do not apply teammate shots as enemy damage in a friend party.
  if(!running||ended||!Number.isFinite(message.origin?.x)||!Number.isFinite(message.direction?.x))return;
  const origin=new THREE.Vector3(message.origin.x,message.origin.y,message.origin.z),direction=new THREE.Vector3(message.direction.x,message.direction.y,message.direction.z).normalize();
  const target=player.position.clone().add(new THREE.Vector3(0,prone?.62:crouched?.86:.95,0)),offset=target.clone().sub(origin),along=offset.dot(direction),distance=offset.addScaledVector(direction,-along).length();
  const blocked=deployedWalls.some(w=>w.landed&&segmentHitsWall(w,origin,target));
  if(!blocked&&along>0&&along<58&&distance<.95){const royalHit=message.weaponId==='royal420'&&hasRemoteRoyal420Access(message.playerUid),aimKillHit=Number(message.damage)>1000&&hasRemoteAimKillAccess(message.playerUid);let left=Math.max(8,Math.min(aimKillHit?9999:royalHit?420:70,Number(message.damage)||22));damageDealt+=left;if(shield){const used=Math.min(shield,left);shield-=used;left-=used;}hp=Math.max(0,hp-left);hud();friendsSystem?.sendGame({type:'health',health:hp,alive:hp>0});if(hp<=0)finish(false);}
  return;
 }
 if(message.type==='health'){
  const remote=lan.remotePlayers.get(message.id);if(remote){remote.health=Number(message.health)||0;remote.alive=message.alive!==false;remote.group.visible=remote.alive;}
  if(message.id!==onlineDuelUserId&&message.alive===false&&running&&matchPlaylist==='duel'){if(remote?.group)remote.group.rotation.z=duelSpawnSide==='host'?-1.42:1.42;completeDuelRound(onlineDuelUserId);}
 }
}
function saveProfile(){localStorage.setItem(profileKey,JSON.stringify(playerProfile));renderProfile();}
function showIdentityMode(mode){const login=mode==='login';$('identity-register-panel').classList.toggle('hidden',login);$('identity-login-panel').classList.toggle('hidden',!login);$('identity-create-tab').classList.toggle('active',!login);$('identity-login-tab').classList.toggle('active',login);}
function openIdentity(){ui.overlay.classList.add('hidden');ui.hud.classList.add('hidden');$('identity-screen').classList.remove('hidden');$('identity-name').value=playerProfile.name||'';showIdentityMode(playerProfile.uid?'login':'register');updateOrientation();}
$('identity-create-tab').addEventListener('click',()=>{showIdentityMode('register');setIdentityStatus('Create a new player account with a unique name.');});
$('identity-login-tab').addEventListener('click',()=>{showIdentityMode('login');setIdentityStatus('Enter the UID and password you created in Settings.');});
function updateOrientation(){const prompt=$('rotate-screen');if(!prompt)return;const portrait=matchMedia('(orientation: portrait) and (pointer: coarse)').matches;prompt.classList.toggle('hidden',!portrait);}
async function withTimeout(promise,ms=12000){return Promise.race([promise,new Promise((_,reject)=>setTimeout(()=>reject(new Error('Connection timed out. You can continue as an offline guest.')),ms))]);}
function setIdentityStatus(message,isError=false){const el=$('identity-status');if(el){el.textContent=message;el.classList.toggle('error',isError);}}
function keepPendingPlayer(name){playerProfile.name=name;playerProfile.uid='';playerProfile.pendingSync=true;saveProfile();$('identity-screen').classList.remove('hidden');ui.overlay.classList.add('hidden');setIdentityStatus('Your name is saved on this device, but no player ID has been created yet. Connect to the internet and tap CREATE PLAYER ID to register it.',true);}
async function syncPendingPlayer(){
 if(!navigator.onLine||!playerProfile.pendingSync||!playerProfile.name)return;
 try{
  let {data:{session},error}=await withTimeout(supabase.auth.getSession());if(error)throw error;
  if(!session){const result=await withTimeout(supabase.auth.signInAnonymously());if(result.error)throw result.error;session=result.data.session;}
  const {data:row,error:profileError}=await withTimeout(supabase.from('glow_profiles').update({player_name:playerProfile.name}).eq('id',session.user.id).select('player_uid,player_name,rankings').single());
  if(profileError)throw profileError;
  playerProfile.uid=row.player_uid;playerProfile.name=row.player_name;if(row.rankings&&typeof row.rankings==='object')playerProfile.rankings={lone:Number(row.rankings.lone)||0,clash:Number(row.rankings.clash)||0,royale:Number(row.rankings.royale)||0};playerProfile.pendingSync=false;
  const {data:wallet,error:walletError}=await withTimeout(supabase.from('glow_wallets').select('coins,diamonds,tokens').eq('user_id',session.user.id).single());
  if(walletError)throw walletError;
  playerProfile.coins=Number(wallet.coins);playerProfile.diamonds=Number(wallet.diamonds);playerProfile.tokens=Number(wallet.tokens);
  saveProfile();initializeFriends();if(await enforceAccountRestriction())return;$('identity-screen').classList.add('hidden');ui.overlay.classList.remove('hidden');toast('GLOW ROYALE ACCOUNT SYNCED');
 }catch(error){console.warn('Player sync pending:',error);setIdentityStatus('Still waiting for a connection. Your guest profile is safe on this device.',true);}
}
async function bootstrapPlayer(){
 try{
  const {data:{session},error}=await withTimeout(supabase.auth.getSession(),5000);if(error)throw error;
  if(!session){if(playerProfile.pendingSync){openIdentity();showIdentityMode('register');setIdentityStatus('Your saved player name is ready. Connect to register it and receive a permanent database ID.',true);if(navigator.onLine)syncPendingPlayer();return;}if(playerProfile.uid&&navigator.onLine){openIdentity();showIdentityMode('login');$('identity-login-uid').value=playerProfile.uid;setIdentityStatus('Log in with your UID and password to restore this account on this device.');}else if(!playerProfile.uid)openIdentity();else{ui.overlay.classList.remove('hidden');}return;}
  const {data:row,error:profileError}=await withTimeout(supabase.from('glow_profiles').select('player_uid,player_name,rankings').eq('id',session.user.id).single(),8000);
  if(profileError)throw profileError;
  playerProfile.uid=row.player_uid;playerProfile.name=row.player_name;if(row.rankings&&typeof row.rankings==='object')playerProfile.rankings={lone:Number(row.rankings.lone)||0,clash:Number(row.rankings.clash)||0,royale:Number(row.rankings.royale)||0};playerProfile.pendingSync=false;
  const {data:wallet}=await withTimeout(supabase.from('glow_wallets').select('coins,diamonds,tokens').eq('user_id',session.user.id).single(),8000);
  if(wallet){playerProfile.coins=Number(wallet.coins);playerProfile.diamonds=Number(wallet.diamonds);playerProfile.tokens=Number(wallet.tokens);}
  saveProfile();initializeFriends();if(await enforceAccountRestriction())return;$('identity-screen').classList.add('hidden');ui.overlay.classList.remove('hidden');
 }catch(error){console.warn('Account restore deferred:',error);if(playerProfile.pendingSync||!playerProfile.uid){openIdentity();setIdentityStatus('Could not verify your player account yet. Check your connection and try again.',true);}else if(playerProfile.name){ui.overlay.classList.remove('hidden');toast('OFFLINE MODE — ACCOUNT WILL SYNC WHEN ONLINE');}else openIdentity();}
}
$('identity-form').addEventListener('submit',async e=>{
 e.preventDefault();const field=$('identity-name'),name=field.value.trim();if(name.length<3||name.length>16){field.focus();return;}
 const submit=$('identity-submit');submit.disabled=true;submit.textContent='CONNECTING…';setIdentityStatus('Creating your player account…');
 if(!navigator.onLine){keepPendingPlayer(name);submit.disabled=false;submit.textContent='CREATE PLAYER ID →';return;}
 try{
  let {data:{session},error:authError}=await withTimeout(supabase.auth.getSession());if(authError)throw authError;
  if(!session){const result=await withTimeout(supabase.auth.signInAnonymously());if(result.error)throw result.error;session=result.data.session;}
  const {data:row,error:profileError}=await withTimeout(supabase.from('glow_profiles').update({player_name:name}).eq('id',session.user.id).select('player_uid,player_name,rankings').single());
  if(profileError){if(profileError.code==='23505'||/duplicate key|already exists/i.test(profileError.message||'')){showIdentityMode('login');setIdentityStatus('That player name is already registered. Enter the UID and password for that account to log in.',true);return;}throw profileError;}
  playerProfile.name=row.player_name;playerProfile.uid=row.player_uid;if(row.rankings&&typeof row.rankings==='object')playerProfile.rankings={lone:Number(row.rankings.lone)||0,clash:Number(row.rankings.clash)||0,royale:Number(row.rankings.royale)||0};playerProfile.pendingSync=false;
  const {data:wallet,error:walletError}=await withTimeout(supabase.from('glow_wallets').select('coins,diamonds,tokens').eq('user_id',session.user.id).single());
  if(walletError)throw walletError;
  playerProfile.coins=Number(wallet.coins);playerProfile.diamonds=Number(wallet.diamonds);playerProfile.tokens=Number(wallet.tokens);
  saveProfile();initializeFriends();$('identity-screen').classList.add('hidden');ui.overlay.classList.remove('hidden');toast('PLAYER REGISTERED • UID '+playerProfile.uid);
 }catch(error){console.error('Player registration failed:',error);keepPendingPlayer(name);setIdentityStatus('Registration failed. '+(error?.message||'Check your connection and try again.'),true);}
 finally{submit.disabled=false;submit.textContent='CREATE PLAYER ID →';}
});
$('identity-login-form').addEventListener('submit',async e=>{
 e.preventDefault();const playerUid=$('identity-login-uid').value.trim(),password=$('identity-login-password').value;
 if(!/^[0-9]{1,20}$/.test(playerUid)||!password){setIdentityStatus('Enter a valid player UID and password.',true);return;}
 const button=$('identity-login-submit');button.disabled=true;button.textContent='VERIFYING…';setIdentityStatus('Verifying your player account securely…');
 try{
  const {data,error}=await withTimeout(supabase.functions.invoke('player-account',{body:{action:'login',playerUid,password}}));
  if(error)throw new Error(error.message||'Login service could not be reached.');
  if(!data?.ok||!data.session?.access_token||!data.session?.refresh_token)throw new Error(data?.error||'UID or password is incorrect.');
  const {error:sessionError}=await withTimeout(supabase.auth.setSession({access_token:data.session.access_token,refresh_token:data.session.refresh_token}));
  if(sessionError)throw sessionError;
  $('identity-login-password').value='';setIdentityStatus('Login successful. Loading your player profile…');
  await bootstrapPlayer();
 }catch(error){setIdentityStatus(error?.message||'UID or password is incorrect.',true);}
 finally{button.disabled=false;button.textContent='LOGIN TO ACCOUNT →';}
});
$('account-password-form').addEventListener('submit',async e=>{
 e.preventDefault();const password=$('account-new-password').value,confirm=$('account-confirm-password').value,button=$('account-password-submit'),status=$('account-password-status');
 if(password.length<10||password.length>128){status.textContent='Use a password between 10 and 128 characters.';status.classList.add('error');return;}
 if(password!==confirm){status.textContent='The passwords do not match.';status.classList.add('error');return;}
 button.disabled=true;button.textContent='SAVING PASSWORD…';status.textContent='Saving your account password securely…';status.classList.remove('error');
 try{
  const {data,error}=await withTimeout(supabase.functions.invoke('player-account',{body:{action:'set-password',password}}));
  if(error)throw new Error(error.message||'Password service could not be reached.');
  if(!data?.ok)throw new Error(data?.error||'Password could not be saved.');
  $('account-new-password').value='';$('account-confirm-password').value='';
  status.textContent='PASSWORD CREATED • UID '+data.playerUid+' CAN NOW SIGN IN ON OTHER DEVICES.';
 }catch(error){status.textContent=error?.message||'Could not save password. Try again.';status.classList.add('error');}
 finally{button.disabled=false;button.textContent='CREATE / UPDATE PASSWORD';}
});
async function refreshWallet(){
 if(!navigator.onLine)return;
 try{
  const {data:{session},error}=await withTimeout(supabase.auth.getSession(),5000);
  if(error||!session)return;
  const {data:wallet,error:walletError}=await withTimeout(supabase.from('glow_wallets').select('coins,diamonds,tokens').eq('user_id',session.user.id).single(),7000);
  if(walletError||!wallet)return;
  const next={coins:Number(wallet.coins),diamonds:Number(wallet.diamonds),tokens:Number(wallet.tokens)};
  if(next.coins!==playerProfile.coins||next.diamonds!==playerProfile.diamonds||next.tokens!==playerProfile.tokens){
   Object.assign(playerProfile,next);saveProfile();if(running)hud();
  }
 }catch(error){console.warn('Wallet refresh deferred:',error);}
}
setInterval(refreshWallet,25000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshWallet();});
addEventListener('online',()=>{syncPendingPlayer();refreshWallet();});

$('copy-player-uid').addEventListener('click',async()=>{if(!playerProfile.uid){toast('REGISTER ONLINE TO GET YOUR PLAYER ID');return;}let copied=false;try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(playerProfile.uid);copied=true;}}catch{}if(!copied){const field=document.createElement('textarea');field.value=playerProfile.uid;field.setAttribute('readonly','');field.style.position='fixed';field.style.opacity='0';document.body.append(field);field.select();try{copied=document.execCommand('copy');}catch{}field.remove();}toast(copied?'PLAYER ID COPIED':'COPY FAILED — SELECT ID '+playerProfile.uid);});
function setGender(gender){playerProfile.gender=gender;playerProfile.operatorGenderSelected=true;saveProfile();$('gender-female').classList.toggle('active',gender==='female');$('gender-male').classList.toggle('active',gender==='male');const avatar=$('lobby-avatar');if(avatar)avatar.style.backgroundImage=`url("${artAssets.operator[gender]||artAssets.operator.female}")`;if(player&&scene){scene.remove(player);player=makePlayerCharacter();scene.add(player);player.position.set(0,0,0);}toast(gender.toUpperCase()+' RUNNER SELECTED');}
const playlistNames={lone:'LONE OPERATIVE',clash:'TEAM CLASH',royale:'FRONTIER ROYALE'};
const rankTiers=[{name:'BRONZE',min:0},{name:'SILVER',min:100},{name:'GOLD',min:250},{name:'PLATINUM',min:450},{name:'DIAMOND',min:700},{name:'ELITE',min:1000},{name:'MASTER',min:1400},{name:'HEROIC',min:1800},{name:'GRANDMASTER',min:2400},{name:'GRANDMASTER 1 STAR',min:2800},{name:'GRANDMASTER 2 STAR',min:3200},{name:'GRANDMASTER 3 STAR',min:3600},{name:'GRANDMASTER 4 STAR',min:4000},{name:'GRANDMASTER 5 STAR',min:4400}];
function rankInfo(points){let tier=rankTiers[0];for(const item of rankTiers)if(points>=item.min)tier=item;const next=rankTiers.find(item=>item.min>points);return {tier:tier.name,points,next:next?next.min:null,progress:next?Math.round((points-tier.min)/(next.min-tier.min)*100):100};}
function updateRankedResult(win){
 if(!matchRanked){lastRankResult=null;return;}
 const key=matchPlaylist,old=Number(playerProfile.rankings[key]||0);
 // Reward match performance instead of giving every strong result the same capped 40 RP.
 const killBonus=Math.min(40,Math.max(0,kills)*4);
 const damageBonus=Math.min(30,Math.floor(Math.max(0,damageDealt)/100)*2);
 const survivalBonus=Math.min(20,Math.floor(Math.max(0,elapsed)/60)*2);
 const participationBonus=5,winBonus=win?20:0;
 const performance=killBonus+damageBonus+survivalBonus+participationBonus+winBonus;
 // Higher-ranked lobbies carry a modest extra reward because opponents are tougher.
 const tierIndex=Math.max(0,rankTiers.findIndex(t=>old>=t.min));
 const lobbyMultiplier=1+Math.min(.25,tierIndex*.04);
 const earned=Math.round(performance*lobbyMultiplier);
 const delta=win?Math.max(15,earned):Math.max(-15,earned-25);
 const next=Math.max(0,old+delta);
 playerProfile.rankings[key]=next;saveProfile();lastRankResult={playlist:playlistNames[key],delta,before:rankInfo(old),after:rankInfo(next),win,kills,damageDealt:Math.round(damageDealt)};
 // Update only this playlist's rank atomically on the server so stale clients cannot overwrite other saved ranks.
 supabase.rpc('glow_add_rank_points',{p_mode:key,p_delta:delta}).then(({data,error})=>{if(error){console.warn('Rank sync failed:',error.message);toast('RANK SAVED ON THIS DEVICE — SERVER SYNC WILL RETRY');return;}if(data&&typeof data==='object'){playerProfile.rankings={...playerProfile.rankings,...Object.fromEntries(['lone','clash','royale'].map(mode=>[mode,Number(data[mode])||0]))};saveProfile();renderRankStrip();}}).catch(error=>console.warn('Rank sync unavailable:',error));
}
function renderRankStrip(){for(const key of ['lone','clash','royale']){const info=rankInfo(Number(playerProfile.rankings[key]||0)),label=$('rank-'+key);if(label)label.textContent=info.tier+' • '+info.points+' RP';}const el=$('lobby-rank-strip');if(!el)return;el.innerHTML='';for(const key of ['lone','clash','royale']){const info=rankInfo(Number(playerProfile.rankings[key]||0)),card=document.createElement('div');card.className='rank-mini';card.innerHTML='<span>'+playlistNames[key]+'</span><b>'+info.tier+'</b><small>'+info.points+' RP</small>';el.append(card);}}
function openModeSelect(){ $('room-code').classList.add('hidden');renderRankStrip();openModal('mode-modal');}
function choosePlaylist(key,ranked){
 matchPlaylist=key;matchRanked=ranked;$('mode-modal').classList.add('hidden');startGame();
}

function renderProfile(){$('player-name').textContent=playerProfile.name||'NEW RUNNER';$('lobby-player-name').textContent=playerProfile.name||'NEW RUNNER';const lobbyWeapon=weaponData.find(w=>w.id===playerProfile.equippedWeapon)||weaponData[0];$('lobby-weapon-name').textContent=lobbyWeapon.name+' • EQUIPPED';const operator=$('lobby-operator');if(operator)operator.src=artAssets.operator[playerProfile.gender||'female']||artAssets.operator.female;const lobbyArt=$('lobby-weapon-art');if(lobbyArt){lobbyArt.src=lobbyWeapon.art;lobbyArt.alt=lobbyWeapon.name+' equipped weapon preview';}$('player-uid').textContent='ID '+(playerProfile.uid||'PENDING');$('hud-player-id').textContent=playerProfile.uid?'ID '+playerProfile.uid:'PLAYER ID —';$('coins-value').textContent=playerProfile.coins;$('diamonds-value').textContent=playerProfile.diamonds;$('tokens-value').textContent=playerProfile.tokens;if($('hud-tokens'))$('hud-tokens').textContent=Number(playerProfile.tokens||0).toLocaleString();}
const presetData=[{id:'balanced',name:'Balanced Assault',desc:'Pulse rifle • steady aim • Defense Wall'},{id:'rusher',name:'Close-Range Rusher',desc:'Viper SMG • fast movement • Defense Wall'},{id:'ranger',name:'Long-Range Ranger',desc:'Longshot DMR • precision zoom • Defense Wall'}];
const weaponSkinData=[{id:'standard',name:'Standard',price:0,color:0x54f4ef},{id:'havoc-x',name:'Havoc X',price:500,color:0xff315f},{id:'arctic',name:'Arctic Pulse',price:350,color:0x9cecff},{id:'solar',name:'Solar Flare',price:700,color:0xffa52f},{id:'sweetheart',name:'Sweetheart Pop',price:600,color:0xff72c6}];
const operatorSkinData=[
 {id:'starter',name:'Shadow Operative',price:0,body:0x343a40,accent:0x45d8c9,rarity:'DEFAULT'},
 {id:'crimson',name:'Crimson Strike',price:650,body:0x641f2c,accent:0xff4964,rarity:'RARE'},
 {id:'arctic',name:'Arctic Phantom',price:850,body:0x9aafbf,accent:0x75dcff,rarity:'EPIC'},
 {id:'gold',name:'Royal Gold',price:1200,body:0x79602d,accent:0xffd36b,rarity:'LEGENDARY'},
 {id:'emerald',name:'Emerald Guard',price:950,body:0x205744,accent:0x5af0ad,rarity:'EPIC'}
];
function activeOperatorSkin(){return operatorSkinData.find(s=>s.id===playerProfile.equippedOperatorSkin)||operatorSkinData[0];}
function makePlayerCharacter(){return character(0x11151b,0xe5e8ec,playerProfile.gender||'male',true);}
function applyLobbyOperatorSkin(model){
 const skin=activeOperatorSkin();
 model.traverse(object=>{if(!object.isMesh)return;const apply=mat=>{const m=mat.clone();if(m.color){const name=(m.name||'').toLowerCase();if(!/skin|face|hair|eye|teeth|mouth/.test(name)){m.color.lerp(new THREE.Color(skin.body),.2);if(/armor|vest|suit|cloth|fabric|body|pants|jacket|boot|glove/.test(name))m.color.lerp(new THREE.Color(skin.body),.22);}}return m;};object.material=Array.isArray(object.material)?object.material.map(apply):apply(object.material);});
}
function refreshLobbyOperatorSkin(){
 if(!lobbyScene)return;
 if(lobbyOperatorModel)lobbyScene.remove(lobbyOperatorModel);
 lobbyOperatorModel=makePlayerCharacter();lobbyOperatorModel.rotation.y=Math.PI;
 lobbyOperatorModel.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
 lobbyScene.add(lobbyOperatorModel);lobbyOperatorModel.visible=!running;
}
const wallSkinData=[{id:'standard',name:'Standard Barrier',price:0,color:0x39c8e8},{id:'havoc-x',name:'Havoc X',price:450,color:0xff315f},{id:'frost',name:'Frost Guard',price:300,color:0x9cecff},{id:'emerald',name:'Emerald Shield',price:550,color:0x43e08a}];
function wallSkinPreview(skin){const c='#'+skin.color.toString(16).padStart(6,'0');let motif='';
 if(skin.id==='havoc-x')motif='<path d="M95 65l-22 110m78-110-22 110m78-110-22 110m78-110-22 110" stroke="'+c+'" stroke-width="9"/><path d="M130 120l40-30 40 30-40 30z" fill="'+c+'"/>';
 else if(skin.id==='frost')motif='<path d="M170 48v145M105 83l130 75M235 83L105 158" stroke="'+c+'" stroke-width="8"/><path d="M170 72l24 48-24 48-24-48z" fill="'+c+'"/>';
 else if(skin.id==='emerald')motif='<path d="M110 120q60-90 120 0-60 90-120 0zm60-62v124m-45-88 90 56m-90 0 90-56" fill="none" stroke="'+c+'" stroke-width="9"/>';
 else motif='<path d="M170 58v124M110 120h120" stroke="'+c+'" stroke-width="10"/><path d="M170 82l35 38-35 38-35-38z" fill="'+c+'"/>';
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 220"><defs><linearGradient id="bg" x2="1" y2="1"><stop stop-color="#071421"/><stop offset="1" stop-color="#142b40"/></linearGradient><linearGradient id="panel" x2="1"><stop stop-color="'+c+'" stop-opacity=".16"/><stop offset="1" stop-color="'+c+'" stop-opacity=".42"/></linearGradient></defs><rect width="340" height="220" rx="18" fill="url(#bg)"/><ellipse cx="170" cy="184" rx="116" ry="13" fill="'+c+'" opacity=".15"/><path d="M73 44h194v133H73z" fill="url(#panel)" stroke="'+c+'" stroke-width="4"/><path d="M63 36h14v151H63zm200 0h14v151h-14z" fill="#243e50" stroke="'+c+'" stroke-width="2"/>'+motif+'<path d="M80 190h180" stroke="'+c+'" stroke-width="5"/><text x="170" y="211" fill="#e8f8ff" font-family="Arial" font-size="10" text-anchor="middle" letter-spacing="2">'+skin.name.toUpperCase()+'</text></svg>';
 return 'data:image/svg+xml;charset=UTF-8,'+encodeURIComponent(svg);
}
function renderPresets(){const el=$('preset-list');el.innerHTML='';for(const p of presetData){const card=document.createElement('article');card.className='weapon-card';card.innerHTML=`<div class="weapon-art">▣</div><div class="weapon-info"><b>${p.name}</b><small>${p.desc}</small></div><button>EQUIP</button>`;card.querySelector('button').onclick=()=>{const map={balanced:'pulse',rusher:'viper',ranger:'longshot'},wid=map[p.id];if(!playerProfile.weapons.includes(wid)){const w=weaponData.find(x=>x.id===wid);if(playerProfile.coins<w.price){toast('BUY '+w.name+' FIRST');return;}playerProfile.coins-=w.price;playerProfile.weapons.push(wid);}playerProfile.equippedWeapon=wid;playerProfile.presets[p.id]=true;saveProfile();renderPresets();toast(p.name.toUpperCase()+' EQUIPPED');};el.append(card);}}
function renderCosmetics(){
 const artBySkin={'standard':artAssets.weapon.pulse,'havoc-x':artAssets.skin.havoc,'arctic':artAssets.skin.arctic,'solar':artAssets.skin.solar,'sweetheart':customWeaponArt('sniper','#ff72c6','SWEETHEART POP'),'frost':artAssets.skin.arctic,'emerald':artAssets.skin.havoc};
 for(const [target,list,ownedKey,equippedKey] of [['weapon-skin-list',weaponSkinData,'weaponSkins','equippedWeaponSkin'],['wall-skin-list',wallSkinData,'wallSkins','equippedWallSkin']]){
  const el=$(target);el.innerHTML='';
  for(const skin of list){
   const owned=playerProfile[ownedKey].includes(skin.id),active=playerProfile[equippedKey]===skin.id;
   const art=target==='wall-skin-list'?wallSkinPreview(skin):(artBySkin[skin.id]||artBySkin.standard);
   const card=document.createElement('article');card.className='weapon-card';
   const preview=document.createElement('div');preview.className='weapon-art skin-art';
   const img=document.createElement('img');img.src=art;img.alt=skin.name+' weapon skin preview';img.loading='eager';img.decoding='async';
   img.addEventListener('error',()=>{img.remove();const fallback=document.createElement('div');fallback.className='weapon-art-fallback';fallback.textContent='PREVIEW UNAVAILABLE';preview.append(fallback);},{once:true});
   preview.append(img);
   const info=document.createElement('div');info.className='weapon-info';info.innerHTML='<b></b><small></small>';info.querySelector('b').textContent=skin.name;info.querySelector('small').textContent=owned?'OWNED':skin.price+' COINS';
   const button=document.createElement('button');button.textContent=active?'EQUIPPED':owned?'EQUIP':'BUY';
   button.addEventListener('click',()=>{if(!owned){if(playerProfile.coins<skin.price){toast('NOT ENOUGH COINS');return;}playerProfile.coins-=skin.price;playerProfile[ownedKey].push(skin.id);}playerProfile[equippedKey]=skin.id;saveProfile();renderCosmetics();if(target==='weapon-skin-list')updateWeaponButtons();toast(skin.name.toUpperCase()+' EQUIPPED');});
   card.append(preview,info,button);el.append(card);
  }
 }
}
const emoteData=[{id:'wave',name:'Friendly Wave',kind:'GREETING',price:0,icon:'👋',duration:2.4,move:'wave'},{id:'highjump',name:'High Jump',kind:'CELEBRATION',price:180,icon:'⬆️',duration:2.1,move:'jump'},{id:'flag',name:'Victory Flag',kind:'FLAG',price:420,icon:'🚩',duration:4.2,move:'flag'},{id:'laugh',name:'Laughing Fit',kind:'REACTION',price:250,icon:'😂',duration:3.4,move:'laugh'},{id:'devil',name:'Devil Dance',kind:'DANCE',price:650,icon:'😈',duration:5.2,move:'dance'},{id:'backflip',name:'Backflip',kind:'ACROBATICS',price:800,icon:'🤸',duration:2.1,move:'flip'},{id:'pushup',name:'Push-up Challenge',kind:'FITNESS',price:500,icon:'💪',duration:5.5,move:'pushup'},{id:'immortal',name:'Immortal Pose',kind:'LEGENDARY',price:1100,icon:'⚡',duration:4.5,move:'pose'}];
function renderEmotes(){const equipped=$('emote-equipped'),store=$('emote-store');if(!equipped||!store)return;equipped.innerHTML='';store.innerHTML='';for(let slot=0;slot<6;slot++){const id=playerProfile.equippedEmotes[slot],em=emoteData.find(x=>x.id===id),card=document.createElement('div');card.className='emote-slot';card.innerHTML=em?'<b>'+em.icon+' '+em.name+'</b><small>SLOT '+(slot+1)+'</small>':'<b>EMPTY SLOT</b><small>SLOT '+(slot+1)+'</small>';if(em){const remove=document.createElement('button');remove.textContent='REMOVE';remove.onclick=()=>{playerProfile.equippedEmotes.splice(slot,1);saveProfile();renderEmotes();};card.append(remove);}equipped.append(card);}
for(const em of emoteData){const owned=playerProfile.ownedEmotes.includes(em.id),active=playerProfile.equippedEmotes.includes(em.id),card=document.createElement('article');card.className='weapon-card emote-card';card.innerHTML='<div class="emote-art">'+em.icon+'</div><div class="weapon-info"><b>'+em.name+'</b><small>'+em.kind+' • '+em.duration.toFixed(1)+' SEC</small><small>'+(owned?'OWNED':em.price+' COINS')+'</small></div><button>'+(active?'EQUIPPED':owned?'EQUIP':'BUY')+'</button>';card.querySelector('button').onclick=()=>{if(!owned){if(playerProfile.coins<em.price){toast('NOT ENOUGH COINS');return;}playerProfile.coins-=em.price;playerProfile.ownedEmotes.push(em.id);}if(!playerProfile.equippedEmotes.includes(em.id)){if(playerProfile.equippedEmotes.length>=6){toast('REMOVE AN EMOTE SLOT FIRST');saveProfile();renderEmotes();return;}playerProfile.equippedEmotes.push(em.id);}saveProfile();renderEmotes();toast(em.name.toUpperCase()+' EQUIPPED');};store.append(card);}}
function captureEmotePose(actor){
 const rig=actor.userData.rig;
 return {position:actor.position.clone(),rotation:actor.rotation.clone(),torsoPosition:rig.torso.position.clone(),torsoRotation:rig.torso.rotation.clone(),headRotation:rig.head.rotation.clone(),arms:rig.arms.map(x=>x.rotation.clone()),legs:rig.legs.map(x=>x.rotation.clone()),weaponPosition:rig.weapon.position.clone(),weaponRotation:rig.weapon.rotation.clone(),children:actor.children.map(object=>({object,position:object.position.clone()}))};
}
function restoreEmotePose(actor,base){
 if(!base)return;const rig=actor.userData.rig;
 actor.position.copy(base.position);actor.rotation.copy(base.rotation);
 for(const item of base.children)item.object.position.copy(item.position);
 rig.torso.position.copy(base.torsoPosition);rig.torso.rotation.copy(base.torsoRotation);rig.head.rotation.copy(base.headRotation);
 rig.arms.forEach((x,i)=>x.rotation.copy(base.arms[i]));rig.legs.forEach((x,i)=>x.rotation.copy(base.legs[i]));
 rig.weapon.position.copy(base.weaponPosition);rig.weapon.rotation.copy(base.weaponRotation);
}
function playEmote(id,actor=player){
 const em=emoteData.find(x=>x.id===id);if(!em||!actor||!actor.userData?.rig||actor.userData.emoteTimer>0)return;
 if(actor===player&&(jumpVelocity!==0||player.position.y>.04)){toast('LAND BEFORE USING AN EMOTE');return;}
 const base=captureEmotePose(actor);
 if(em.move==='flip'){for(const item of base.children)item.object.position.y-=.92;actor.position.y+=.92;}
 actor.userData.emoteBase=base;actor.userData.emote=id;actor.userData.emoteTimer=em.duration;actor.userData.emoteStart=elapsed;
 const label=document.createElement('div');label.className='world-emote';label.textContent=em.icon+' '+em.name;document.body.append(label);
 activeEmotes.push({actor,label,ends:elapsed+em.duration});if(actor===player)toast(em.name.toUpperCase()+'!');
}
function renderBattleEmoteTray(){let tray=$('battle-emote-tray');if(tray){tray.remove();return;}tray=document.createElement('div');tray.id='battle-emote-tray';tray.className='battle-emote-tray';const title=document.createElement('b');title.textContent='YOUR EQUIPPED EMOTES';tray.append(title);playerProfile.equippedEmotes.forEach(id=>{const em=emoteData.find(x=>x.id===id);if(!em)return;const b=document.createElement('button');b.className='battle-emote-choice';b.innerHTML='<span>'+em.icon+'</span><small>'+em.name+'</small>';b.onclick=()=>{playEmote(id,player);tray.remove();};tray.append(b);});const close=document.createElement('button');close.className='battle-emote-close';close.textContent='CLOSE';close.onclick=()=>tray.remove();tray.append(close);$('game').append(tray);}
function updateEmotes(){
 for(let i=activeEmotes.length-1;i>=0;i--){
  const item=activeEmotes[i],actor=item.actor,rig=actor.userData.rig,base=actor.userData.emoteBase;
  if(item.ends<=elapsed||!actor.parent){
   item.label.remove();activeEmotes.splice(i,1);restoreEmotePose(actor,base);
   actor.userData.emoteTimer=0;actor.userData.emote=null;actor.userData.emoteBase=null;continue;
  }
  const pos=actor.position.clone();pos.y+=2.5;pos.project(camera);
  item.label.style.left=((pos.x*.5+.5)*innerWidth)+'px';item.label.style.top=((-pos.y*.5+.5)*innerHeight-24)+'px';
  const duration=item.ends-actor.userData.emoteStart,t=THREE.MathUtils.clamp((elapsed-actor.userData.emoteStart)/Math.max(.01,duration),0,1),phase=(elapsed-actor.userData.emoteStart)*8,kind=actor.userData.emote;
  actor.rotation.copy(base.rotation);actor.position.copy(base.position);
  rig.torso.position.copy(base.torsoPosition);rig.torso.rotation.copy(base.torsoRotation);rig.head.rotation.copy(base.headRotation);
  rig.arms.forEach((x,j)=>x.rotation.copy(base.arms[j]));rig.legs.forEach((x,j)=>x.rotation.copy(base.legs[j]));
  rig.weapon.position.copy(base.weaponPosition);rig.weapon.rotation.copy(base.weaponRotation);
  if(kind==='wave'){
   rig.arms[1].rotation.x=-2.72+Math.sin(phase*1.7)*.08;rig.arms[1].rotation.z=-.72+Math.sin(phase*1.7)*.3;
   rig.torso.rotation.z=Math.sin(phase*.5)*.035;
  }else if(kind==='jump'){
   actor.position.y=base.position.y+Math.sin(Math.PI*t)*1.35;
   rig.arms[0].rotation.x=-2.5;rig.arms[1].rotation.x=-2.5;
   rig.legs[0].rotation.x=-.55;rig.legs[1].rotation.x=-.8;
   rig.torso.rotation.x=-.12;
  }else if(kind==='flag'){
   rig.arms[1].rotation.x=-2.85;rig.arms[0].rotation.x=-1.2;
   rig.arms[1].rotation.z=-.5+Math.sin(phase)*.2;rig.torso.rotation.z=Math.sin(phase*.45)*.035;
  }else if(kind==='laugh'){
   rig.torso.rotation.x=.25+Math.sin(phase)*.08;rig.arms[0].rotation.x=-1.8;rig.arms[1].rotation.x=-1.8;
   rig.head.rotation.x=.2+Math.sin(phase*1.2)*.06;
  }else if(kind==='dance'){
   const beat=Math.sin(phase),alt=Math.sin(phase+Math.PI);
   rig.arms[0].rotation.x=-2.05+Math.sin(phase*2)*.18;rig.arms[1].rotation.x=-2.05+Math.sin(phase*2+Math.PI)*.18;
   rig.arms[0].rotation.z=.35+beat*.55;rig.arms[1].rotation.z=-.35-beat*.55;
   rig.legs[0].rotation.x=beat*.62;rig.legs[1].rotation.x=alt*.62;
   rig.torso.rotation.z=beat*.13;rig.torso.rotation.x=.04+Math.abs(beat)*.08;
   actor.rotation.y=base.rotation.y+Math.sin(phase*.5)*.12;
   actor.position.y=base.position.y+Math.abs(beat)*.075;
  }else if(kind==='flip'){
   const eased=t*t*(3-2*t);
   actor.rotation.x=base.rotation.x+Math.PI*2*eased;
   actor.position.y=base.position.y+.92+Math.sin(Math.PI*t)*.52;rig.torso.position.y=base.torsoPosition.y-.92;
   rig.arms[0].rotation.x=-2.4;rig.arms[1].rotation.x=-2.4;
   const tuck=Math.sin(Math.PI*t);
   rig.legs[0].rotation.x=-.2-tuck*1.15;rig.legs[1].rotation.x=-.25-tuck*1.05;
   rig.torso.rotation.x=-.08-tuck*.12;
  }else if(kind==='pushup'){
   const cycle=(Math.sin(phase)+1)*.5;
   rig.torso.position.y=base.torsoPosition.y-.12+cycle*.17;
   rig.torso.rotation.x=.5;rig.arms[0].rotation.x=-.25+cycle*.42;rig.arms[1].rotation.x=-.25+cycle*.42;
   rig.legs[0].rotation.x=.18;rig.legs[1].rotation.x=.18;
  }else if(kind==='pose'){
   rig.arms[0].rotation.x=-2.2;rig.arms[1].rotation.x=-2.2;
   rig.arms[0].rotation.z=.7;rig.arms[1].rotation.z=-.7;
   actor.position.y=base.position.y+.12+Math.sin(phase)*.1;
   rig.torso.rotation.z=Math.sin(phase*.5)*.035;
  }
  const presentation=actor.userData.operatorPresentation;
  if(presentation){animateOperatorVisual(presentation.standing,0,false,kind,elapsed-actor.userData.emoteStart);animateOperatorVisual(presentation.running,0,false,kind,elapsed-actor.userData.emoteStart);}
 }
}

const ROYAL_WEAPON_UID='3932473785';
const isRoyalWeaponOwner=()=>String(playerProfile.uid||'').trim()===ROYAL_WEAPON_UID;
const hasRoyal420Access=()=>isRoyalWeaponOwner()||combatAccessFlags.royal420===true;
const weaponData=[{id:'royal420',name:'ROYAL 420',type:'UID-EXCLUSIVE MYTHIC',price:0,damage:420,rate:.38,mag:8,art:customWeaponArt('sniper','#ffd36b','ROYAL 420')},{id:'pulse',name:'Pulse Rifle',type:'ASSAULT',price:0,damage:18,rate:1,mag:30,art:artAssets.weapon.pulse},{id:'viper',name:'Viper SMG',type:'SMG',price:350,damage:12,rate:1.25,mag:36,art:artAssets.weapon.viper},{id:'longshot',name:'Longshot DMR',type:'MARKSMAN',price:650,damage:38,rate:.72,mag:12,art:artAssets.weapon.longshot},{id:'titan',name:'Titan Shotgun',type:'SHOTGUN',price:900,damage:48,rate:.55,mag:8,art:artAssets.weapon.titan,pellets:6,spread:.075},{id:'sidekick',name:'Pixie Sidearm',type:'PISTOL',price:180,damage:22,rate:.78,mag:15,art:customWeaponArt('pistol','#ff75c8','PIXIE SIDEARM')},{id:'carbine',name:'Comet Carbine',type:'TACTICAL RIFLE',price:520,damage:21,rate:.92,mag:28,art:customWeaponArt('carbine','#73dfff','COMET CARBINE')},{id:'heartshot',name:'Sweetheart SR',type:'PINK MARKSMAN',price:780,damage:34,rate:.68,mag:10,art:customWeaponArt('sniper','#ff72c6','SWEETHEART')},{id:'ranger',name:'Starfall Sniper',type:'SNIPER',price:1100,damage:62,rate:.42,mag:5,art:customWeaponArt('sniper','#b6a0ff','STARFALL SNIPER')},{id:'bloom',name:'Bloom Blaster',type:'SHOTGUN',price:980,damage:42,rate:.6,mag:7,art:customWeaponArt('shotgun','#ff8bd1','BLOOM BLASTER'),pellets:7,spread:.095},{id:'guardian',name:'Guardian LMG',type:'SUPPORT',price:1250,damage:15,rate:1.12,mag:60,art:customWeaponArt('lmg','#ffd36b','GUARDIAN LMG')}];
function weaponLevel(id){return playerProfile.weaponLevels[id]||{damage:0,rate:0,mag:0};}
function renderWeapons(){const el=$('weapon-list');el.innerHTML='';for(const w of weaponData){if(w.id==='royal420'&&!hasRoyal420Access())continue;const owned=playerProfile.weapons.includes(w.id)||w.id==='royal420',active=playerProfile.equippedWeapon===w.id,card=document.createElement('article');card.className='weapon-card';card.dataset.weapon=w.id;card.innerHTML=`<div class="weapon-art"><img src="${w.art}" alt="${w.name} weapon artwork" loading="eager"></div><div class="weapon-info"><b>${w.name}</b><small>${w.type} • DAMAGE ${w.damage}</small><small>${owned?'OWNED':w.price+' COINS'}</small></div><button type="button" class="weapon-equip-btn" aria-label="Equip ${w.name}">${active?'EQUIPPED':'EQUIP'}</button>`;const button=card.querySelector('.weapon-equip-btn');button.disabled=active;button.addEventListener('click',(event)=>{event.preventDefault();event.stopPropagation();if(w.id==='royal420'&&!hasRoyal420Access()){toast('ROYAL 420 ACCESS REQUIRED');return;}if(!playerProfile.weapons.includes(w.id)&&w.id!=='royal420'){if(playerProfile.coins<w.price){toast('NOT ENOUGH COINS');return;}playerProfile.coins-=w.price;playerProfile.weapons.push(w.id);}if(w.id==='royal420'&&!playerProfile.weapons.includes(w.id))playerProfile.weapons.push(w.id);playerProfile.equippedWeapon=w.id;weaponSlot=Math.max(0,playerProfile.weapons.indexOf(w.id));ammo=attachmentMagazine(w.id,w.mag)+weaponLevel(w.id).mag*3;saveProfile();hud();updateWeaponButtons();renderWeapons();toast(w.name.toUpperCase()+' EQUIPPED');});const image=card.querySelector('img');image.addEventListener('error',()=>{image.remove();const fallback=document.createElement('div');fallback.className='weapon-art-fallback';fallback.textContent='PREVIEW UNAVAILABLE';card.querySelector('.weapon-art').append(fallback);},{once:true});el.append(card);}}
function renderOwnedWeapons(){const el=$('owned-weapon-list');if(!el)return;el.innerHTML='';const ownedWeapons=weaponData.filter(w=>(playerProfile.weapons.includes(w.id)||w.id==='royal420'&&hasRoyal420Access())&&(w.id!=='royal420'||hasRoyal420Access()));for(const w of ownedWeapons){const active=playerProfile.equippedWeapon===w.id,card=document.createElement('article');card.className='weapon-card';card.dataset.weapon=w.id;card.innerHTML=`<div class="weapon-art"><img src="${w.art}" alt="${w.name} weapon artwork" loading="eager"></div><div class="weapon-info"><b>${w.name}</b><small>${w.type} • DAMAGE ${w.damage}</small><small>OWNED</small></div><button type="button" class="weapon-equip-btn" aria-label="Equip ${w.name}" ${active?'disabled':''}>${active?'EQUIPPED':'EQUIP'}</button>`;const button=card.querySelector('.weapon-equip-btn');button.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();if(w.id==='royal420'&&!hasRoyal420Access()){toast('ROYAL 420 ACCESS REQUIRED');renderOwnedWeapons();return;}if(!playerProfile.weapons.includes(w.id)&&w.id!=='royal420'){toast('WEAPON NO LONGER OWNED');renderOwnedWeapons();return;}playerProfile.equippedWeapon=w.id;weaponSlot=Math.max(0,playerProfile.weapons.indexOf(w.id));ammo=attachmentMagazine(w.id,w.mag)+weaponLevel(w.id).mag*3;saveProfile();hud();updateWeaponButtons();renderOwnedWeapons();toast(w.name.toUpperCase()+' EQUIPPED');});const image=card.querySelector('img');image.addEventListener('error',()=>{image.remove();const fallback=document.createElement('div');fallback.className='weapon-art-fallback';fallback.textContent='PREVIEW UNAVAILABLE';card.querySelector('.weapon-art').append(fallback);},{once:true});el.append(card);}if(!ownedWeapons.length){const empty=document.createElement('p');empty.className='hint owned-weapons-empty';empty.textContent='You do not own any weapons yet. Visit the Weapon Store to get your first weapon.';el.append(empty);}} 
function renderUpgrades(){const el=$('upgrade-list');el.innerHTML='';const w=weaponData.find(x=>x.id===playerProfile.equippedWeapon)||weaponData[0],levels=weaponLevel(w.id);for(const stat of [{id:'damage',label:'DAMAGE',max:5},{id:'rate',label:'FIRE RATE',max:5},{id:'mag',label:'MAGAZINE',max:5}]){const level=levels[stat.id]||0,cost=150+level*125,card=document.createElement('article');card.className='weapon-card upgrade-card';card.innerHTML=`<div class="weapon-info"><b>${w.name} — ${stat.label}</b><small>LEVEL ${level}/${stat.max}</small><div class="upgrade-meter"><i style="width:${level/stat.max*100}%"></i></div></div><button ${level>=stat.max?'disabled':''}>${level>=stat.max?'MAX LEVEL':cost+' COINS'}</button>`;card.querySelector('button').onclick=()=>{if(level>=stat.max)return;if(playerProfile.coins<cost){toast('NOT ENOUGH COINS');return;}playerProfile.coins-=cost;levels[stat.id]=level+1;playerProfile.weaponLevels[w.id]=levels;saveProfile();renderUpgrades();toast(stat.label+' UPGRADED');};el.append(card);}}
const outfitData=[{id:'starter',name:'Neon Cadet',price:0,currency:'coins',color:'#54f4ef'},{id:'pink',name:'Cyber Bloom',price:120,currency:'coins',color:'#ff4fa3'},{id:'gold',name:'Solar Vanguard',price:10,currency:'diamonds',color:'#ffd36b'},{id:'void',name:'Void Phantom',price:8,currency:'tokens',color:'#b58aff'}];
function openModal(id){$(id).classList.remove('hidden');}
function upgradeBackpack(){const current=inventory.snapshot().backpack;if(current>=3){toast('BACKPACK ALREADY MAX LEVEL');return;}if(inventory.setBackpack(current+1)){renderBackpack();toast('BACKPACK LEVEL '+(current+1)+' UNLOCKED');}else toast('BACKPACK CAPACITY LIMIT — DROP ITEMS FIRST');}
function renderBackpack(){const root=$('inventory-items');if(!root)return;root.innerHTML='';$('inventory-capacity').textContent=inventory.weight().toFixed(1)+' / '+inventory.capacity()+' KG • '+inventory.slots()+' / '+inventory.slotLimit()+' SLOTS';const packLevel=inventory.snapshot().backpack;$('inventory-upgrade-btn').textContent=packLevel>=3?'BACKPACK MAX LEVEL':'UPGRADE BACKPACK • LEVEL '+(packLevel+1);$('inventory-upgrade-btn').disabled=packLevel>=3;for(const item of inventory.items()){const def=ITEM_DEFS[item.id]||{name:item.id,category:'misc'};const row=document.createElement('div');row.className='inventory-row';const info=document.createElement('div');info.className='inventory-item-info';const name=document.createElement('b');name.textContent=def.name;const meta=document.createElement('small');meta.textContent=def.category.toUpperCase()+' • '+item.qty;info.append(name,meta);row.append(info);if(def.category==='attachment'){const equip=document.createElement('button');equip.textContent='EQUIP';equip.onclick=()=>{if(inventory.equipAttachment(item.id,currentWeapon().id)){renderBackpack();toast(def.name.toUpperCase()+' EQUIPPED');}};row.append(equip);}root.append(row);}if(!root.children.length){const empty=document.createElement('p');empty.className='hint';empty.textContent='Your backpack is empty. Search the arena for supplies.';root.append(empty);}const equipped=inventory.attachments()[currentWeapon().id]||{};$('inventory-equipped').textContent=Object.entries(equipped).map(([slot,id])=>slot.toUpperCase()+': '+(ITEM_DEFS[id]?.name||id)).join(' • ')||'NO ATTACHMENTS EQUIPPED';}
let battleSettingsReturn=false;function openBattleSettings(){if(!running||ended)return;battleSettingsReturn=true;paused=true;clock.getDelta();renderAimSettings();setHudEditMode(false);$('pause-screen').classList.add('hidden');openModal('settings-modal');}
function closeBattleSettings(){if(!battleSettingsReturn)return;battleSettingsReturn=false;paused=false;clock.getDelta();}
document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>{const target=$(b.dataset.close);target.classList.add('hidden');if(target.id==='settings-modal')closeBattleSettings();}));
$('backpack-btn').onclick=()=>{renderBackpack();openModal('inventory-modal')};
$('inventory-upgrade-btn').onclick=upgradeBackpack;
$('vault-open').onclick=()=>{renderVault();openModal('vault-modal')};
$('weapons-open').onclick=()=>{renderWeapons();openModal('weapons-modal')};$('owned-weapons-open').onclick=()=>{renderOwnedWeapons();openModal('owned-weapons-modal')};
$('upgrades-open').onclick=()=>{renderUpgrades();openModal('upgrades-modal')};$('presets-open').onclick=()=>{renderPresets();openModal('presets-modal')};$('cosmetics-open').onclick=()=>{renderCosmetics();openModal('cosmetics-modal')};$('emotes-open').onclick=()=>{renderEmotes();openModal('emotes-modal')};$('emote-battle-btn').onclick=()=>{if(running&&!paused)renderBattleEmoteTray();};
$('tasks-open').onclick=()=>{renderTasks();openModal('tasks-modal')};
$('mode-open').onclick=openModeSelect;
let combatAccessCountdownTimer=null;async function loadCombatAccessList(){const list=$('combat-access-list');if(!adminSession||!list)return;list.textContent='Loading UID permissions…';try{const data=await callAdmin({action:'access-list',adminSession});if(!data?.ok)throw new Error('Could not load access list.');list.innerHTML='';if(combatAccessCountdownTimer){clearInterval(combatAccessCountdownTimer);combatAccessCountdownTimer=null;}if(!data.entries?.length){list.textContent='No extra UIDs have been granted access yet.';return;}for(const entry of data.entries){const row=document.createElement('div');row.className='admin-access-row';const details=document.createElement('div');details.className='admin-access-details';const label=document.createElement('span');label.textContent=entry.player_uid+' • '+(entry.sh_enabled?'SH ':'')+(entry.dp_enabled?'DP ':'')+(entry.royal420_enabled?'ROYAL 420 ':'')+(entry.nr_enabled?'NR ':'')+(entry.ak_enabled?'AK':'');const countdown=document.createElement('strong');countdown.className='admin-access-countdown';if(entry.expires_at){countdown.dataset.expiresAt=entry.expires_at;}else countdown.textContent='PERMANENT';details.append(label,countdown);const revoke=document.createElement('button');revoke.type='button';revoke.className='secondary';revoke.textContent='REVOKE ALL ACCESS';revoke.onclick=async()=>{revoke.disabled=true;try{await callAdmin({action:'access-revoke',adminSession,playerUid:entry.player_uid});row.remove();if(!list.children.length)list.textContent='No extra UIDs have been granted access yet.';$('admin-result').textContent='All granted permissions revoked for UID '+entry.player_uid+'.';}catch(error){$('admin-result').textContent=error.message||'Could not revoke access.';revoke.disabled=false;}};row.append(details,revoke);list.append(row);}const updateCountdowns=()=>{list.querySelectorAll('[data-expires-at]').forEach(el=>{const ms=new Date(el.dataset.expiresAt).getTime()-Date.now();if(ms<=0){el.textContent='EXPIRED';el.classList.add('expired');}else{el.classList.remove('expired');const total=Math.ceil(ms/1000),days=Math.floor(total/86400),hours=Math.floor(total%86400/3600),minutes=Math.floor(total%3600/60),seconds=total%60;el.textContent=(days?days+'d ':'')+(hours?hours+'h ':'')+minutes+'m '+String(seconds).padStart(2,'0')+'s LEFT';}});};updateCountdowns();combatAccessCountdownTimer=setInterval(updateCountdowns,1000);}catch(error){list.textContent=error.message||'Could not load UID permissions.';}}
let registeredUsersCache=[];
function renderRegisteredUsers(){
 const root=$('admin-users-list');if(!root)return;
 const query=String($('admin-users-search')?.value||'').trim().toLowerCase();
 const filtered=registeredUsersCache.filter(user=>String(user.player_name||'').toLowerCase().includes(query)||String(user.player_uid||'').includes(query));
 $('admin-users-count').textContent=registeredUsersCache.length+' REGISTERED • '+filtered.length+' SHOWN';root.innerHTML='';
 if(!filtered.length){root.textContent=registeredUsersCache.length?'No registered players match your search.':'No registered players found.';return;}
 for(const user of filtered){
  const row=document.createElement('article');row.className='admin-user-row';
  const info=document.createElement('div');info.className='admin-user-info';
  const name=document.createElement('b');name.textContent=user.player_name||'Unnamed player';
  const meta=document.createElement('small');meta.textContent='UID '+user.player_uid+' • REGISTERED '+(user.created_at?new Date(user.created_at).toLocaleDateString():'DATE UNKNOWN');
  const status=document.createElement('span');status.className='admin-user-status '+(user.status||'active');status.textContent=(user.status||'active').toUpperCase();
  info.append(name,meta,status);if(user.reason){const reason=document.createElement('small');reason.className='admin-user-reason';reason.textContent='Reason: '+user.reason;info.append(reason);}if(user.status==='banned'){const expiry=document.createElement('small');expiry.className='admin-user-reason';expiry.textContent=user.expires_at?'Ban expires: '+new Date(user.expires_at).toLocaleString():'Ban duration: PERMANENT';info.append(expiry);}
  const actions=document.createElement('div');actions.className='admin-user-actions';
  const addAction=(label,nextStatus)=>{const button=document.createElement('button');button.type='button';button.className=nextStatus==='banned'?'admin-danger':'secondary';button.textContent=label;button.onclick=()=>moderateRegisteredUser(user.player_uid,nextStatus,button);actions.append(button);};
  if(user.status==='banned'){addAction('LIFT BAN','active');addAction('SUSPEND','suspended');}
  else if(user.status==='suspended'){addAction('RESTORE ACCESS','active');addAction('BAN ACCOUNT','banned');}
  else{addAction('BAN ACCOUNT','banned');addAction('SUSPEND','suspended');}
  const resetButton=document.createElement("button");resetButton.type="button";resetButton.className="secondary";resetButton.textContent="RESET PASSWORD";resetButton.onclick=()=>resetRegisteredPlayerPassword(user.player_uid,resetButton,row);actions.append(resetButton);
  row.append(info,actions);root.append(row);
 }
}
async function resetRegisteredPlayerPassword(playerUid,button,row){
 if(!adminSession)return;
 const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%';const bytes=new Uint8Array(20);crypto.getRandomValues(bytes);const temporaryPassword=Array.from(bytes,value=>alphabet[value%alphabet.length]).join('');
 if(!confirm('Reset the password for player UID '+playerUid+'? The player current password will stop working.'))return;
 const previous=button.textContent;button.disabled=true;button.textContent='RESETTING…';
 try{const data=await callAdmin({action:'user-password-reset',adminSession,playerUid,temporaryPassword});if(!data?.ok)throw new Error(data?.error||'Password reset was not confirmed.');
  const root=$('admin-users-list');let panel=$('admin-reset-password-result');if(!panel){panel=document.createElement('section');panel.id='admin-reset-password-result';panel.className='admin-reset-password-result';root.prepend(panel);}
  panel.innerHTML='';const title=document.createElement('b');title.textContent='NEW TEMPORARY PASSWORD — COPY IT NOW';const instructions=document.createElement('p');instructions.textContent='Password reset is confirmed. The old password no longer works. Give the player this UID and password; they can sign in and then change it in Settings.';const uidLine=document.createElement('p');uidLine.className='admin-reset-uid';uidLine.textContent='PLAYER UID: '+playerUid;const passwordLabel=document.createElement('small');passwordLabel.textContent='GENERATED PASSWORD';const passwordLine=document.createElement('p');passwordLine.className='admin-temp-password';passwordLine.textContent=temporaryPassword;panel.append(title,instructions,uidLine,passwordLabel,passwordLine);
  const copy=document.createElement('button');copy.type='button';copy.className='primary';copy.textContent='COPY NEW PASSWORD';copy.onclick=async()=>{try{await navigator.clipboard.writeText(temporaryPassword);copy.textContent='PASSWORD COPIED';}catch{const field=document.createElement('textarea');field.value=temporaryPassword;field.setAttribute('readonly','');field.style.position='fixed';field.style.opacity='0';document.body.append(field);field.select();try{document.execCommand('copy');copy.textContent='PASSWORD COPIED';}catch{copy.textContent='SELECT PASSWORD TO COPY';passwordLine.focus?.();}field.remove();}};panel.append(copy);root.scrollTop=0;panel.scrollIntoView({block:'nearest'});
  $('admin-result').textContent='Password reset for '+(data.player?.name||'UID '+playerUid)+'. The new password is displayed at the top of the registered-player list.';
 }catch(error){$('admin-result').textContent=error.message||'Could not reset player password.';}finally{button.disabled=false;button.textContent=previous;}
}
async function loadRegisteredUsers(){
 const root=$('admin-users-list');if(!adminSession||!root)return;root.textContent='Loading registered player accounts…';
 try{
  const data=await callAdmin({action:'user-list',adminSession});
  if(!data?.ok)throw new Error(data?.error||'Could not load registered users.');
  const rows=data.entries??data.players??data.profiles??data.users??[];
  if(!Array.isArray(rows))throw new Error('The server returned an invalid registered-player list.');
  registeredUsersCache=rows.map(user=>({player_uid:String(user.player_uid??user.uid??''),player_name:user.player_name??user.name??'Unnamed player',created_at:user.created_at??user.createdAt??null,status:user.status??'active',reason:user.reason??'',expires_at:user.expires_at??null})).filter(user=>user.player_uid);
  renderRegisteredUsers();
  $('admin-users-count').textContent=(data.total??registeredUsersCache.length)+' REGISTERED • '+registeredUsersCache.length+' SHOWN';
 }catch(error){registeredUsersCache=[];$('admin-users-count').textContent='LIST ERROR';root.textContent=error.message||'Could not load registered users.';}
}
async function moderateRegisteredUser(playerUid,status,button){
 if(!adminSession)return;const previous=button.textContent;button.disabled=true;button.textContent='SAVING…';
 try{
  const reason=status==='active'?'':String($('admin-user-reason')?.value||'').trim()||(status==='banned'?'Abnormal activity detected.':'Account suspended by administration.');
  const duration=status==='banned'?String($('admin-ban-duration')?.value||'permanent'):'permanent';const data=await callAdmin({action:'user-moderate',adminSession,playerUid,status,reason,duration});
  if(!data?.ok)throw new Error(data?.error||'Account status update failed.');
  const user=registeredUsersCache.find(item=>item.player_uid===playerUid);if(user){user.status=status;user.reason=status==='active'?'':reason;user.expires_at=data.expiresAt||null;}
  renderRegisteredUsers();$('admin-result').textContent=status==='banned'?'UID '+playerUid+' has been banned.':status==='suspended'?'UID '+playerUid+' has been suspended.':'Restrictions lifted for UID '+playerUid+'.';
 }catch(error){$('admin-result').textContent=error.message||'Could not update player account.';button.disabled=false;button.textContent=previous;}
}
$('admin-users-refresh').addEventListener('click',loadRegisteredUsers);
$('admin-rank-grant').addEventListener('click',async()=>{const button=$('admin-rank-grant'),uid=$('admin-rank-uid').value.trim(),mode=$('admin-rank-mode').value,tier=$('admin-rank-tier').value,status=$('admin-rank-status');if(!/^\d{1,20}$/.test(uid)){status.textContent='Enter a valid player UID.';return;}if(!adminSession){status.textContent='Sign in to the admin panel first.';return;}button.disabled=true;button.textContent='SETTING RANK…';status.textContent='';try{const result=await callAdmin({action:'rank-set',adminSession,playerUid:uid,mode,tier});if(!result?.ok)throw new Error(result?.error||'Rank update was not confirmed.');status.textContent='UID '+uid+' • '+result.modeLabel+' set to '+result.tier+' ('+result.total+' RP).';}catch(error){status.textContent=error.message||'Could not update player rank.';}finally{button.disabled=false;button.textContent='SET PLAYER RANK';}});
$('admin-users-search').addEventListener('input',renderRegisteredUsers);

$('combat-access-duration').addEventListener('change',()=>{$('combat-access-custom').classList.toggle('hidden',$('combat-access-duration').value!=='custom');});
$('combat-access-form').addEventListener('submit',async e=>{e.preventDefault();const uid=$('combat-access-uid').value.trim(),sh=$('combat-access-sh').checked,dp=$('combat-access-dp').checked,royal420=$('combat-access-royal420').checked,nr=$('combat-access-nr').checked,ak=$('combat-access-ak').checked,duration=$('combat-access-duration').value,customAmount=Number($('combat-access-amount').value),customUnit=$('combat-access-unit').value,button=$('combat-access-form').querySelector('button[type="submit"]');if(!/^\d{1,20}$/.test(uid)||(!sh&&!dp&&!royal420&&!nr&&!ak)||(duration==='custom'&&(!Number.isInteger(customAmount)||customAmount<1||customAmount>525600))){$('admin-result').textContent='Enter a valid UID, select a tool and choose a valid duration.';return;}button.disabled=true;button.textContent='GRANTING…';try{const data=await callAdmin({action:'access-grant',adminSession,playerUid:uid,shEnabled:sh,dpEnabled:dp,royal420Enabled:royal420,nrEnabled:nr,akEnabled:ak,duration,customAmount,customUnit});if(!data?.ok)throw new Error('Access grant was not confirmed.');$('admin-result').textContent='Permissions granted to UID '+uid+'.'+(royal420?' ROYAL 420 is unlocked.':'')+(nr?' NO RELOAD enabled.':'')+(ak?' AIM KILL enabled.':'')+' The player may need to reload Glow Royale.';$('combat-access-uid').value='';await loadCombatAccessList();}catch(error){$('admin-result').textContent=error.message||'Could not grant tool access.';}finally{button.disabled=false;button.textContent='GRANT TOOL ACCESS';}});
function setAdminPanelView(isSignedIn){
 $('admin-login-panel').classList.toggle('hidden',isSignedIn);
 $('admin-grant-panel').classList.toggle('hidden',!isSignedIn);
 $('admin-session-label').textContent=isSignedIn?'ADMIN SIGNED IN • SESSION SAVED ON THIS DEVICE':'';
}
async function callAdmin(body){
 const {data,error}=await supabase.functions.invoke('admin-grant',{body});
 if(error){
  let message=error.message||'Admin request failed.';
  try{const response=error.context;if(response&&typeof response.json==='function'){const payload=await response.clone().json();if(payload?.error)message=payload.error;}}catch{}
  throw new Error(message);
 }
 if(data?.error)throw new Error(data.error);
 return data;
}
async function checkAdminService(){
 const resultEl=$('admin-result');resultEl.textContent='Checking your saved admin session…';
 if(adminSession){
  try{const data=await callAdmin({action:'verify',adminSession});if(data?.ok){setAdminPanelView(true);resultEl.textContent='Welcome back. Admin session restored on this device.';loadCombatAccessList();loadRegisteredUsers();requestAnimationFrame(()=>$('target-player')?.focus());return;}}
  catch(error){console.warn('Saved admin session rejected:',error);}
  adminSession='';localStorage.removeItem(adminSessionStorageKey);
 }
 setAdminPanelView(false);
 try{const data=await callAdmin({action:'status'});resultEl.textContent=data.configured?'Admin service online. Sign in once to manage player wallets.':'Admin password setup is still required in Supabase Edge Function Secrets.';}
 catch(error){resultEl.textContent=error.message||'Admin service check failed. Reconnect your player account and try again.';}
}
$('admin-open').onclick=()=>{openModal('admin-modal');checkAdminService();};
$('admin-login-form').addEventListener('submit',async e=>{
 e.preventDefault();const button=$('admin-login-form').querySelector('button[type="submit"]'),resultEl=$('admin-result');
 button.disabled=true;button.textContent='SIGNING IN…';resultEl.textContent='Verifying admin credentials…';
 try{const data=await callAdmin({action:'login',username:$('admin-user').value.trim(),password:$('admin-pass').value});
  if(!data?.ok||!data.adminSession)throw new Error('Server did not create an admin session.');
  adminSession=data.adminSession;localStorage.setItem(adminSessionStorageKey,adminSession);$('admin-pass').value='';
  setAdminPanelView(true);resultEl.textContent='Admin signed in. Player balance and SH/DP access managers are ready.';loadCombatAccessList();loadRegisteredUsers();requestAnimationFrame(()=>$('target-player')?.focus());
 }catch(error){resultEl.textContent=error.message||'Admin sign-in failed.';}
 finally{button.disabled=false;button.textContent='SIGN IN TO ADMIN';}
});
$('admin-logout').onclick=()=>{adminSession='';localStorage.removeItem(adminSessionStorageKey);setAdminPanelView(false);$('admin-wallet-result').classList.add('hidden');$('admin-result').textContent='Signed out of the admin console.';};
 document.querySelectorAll('[data-grant-amount]').forEach(button=>button.addEventListener('click',()=>{$('grant-amount').value=button.dataset.grantAmount;$('grant-amount').focus();}));
$('admin-grant-form').addEventListener('submit',async e=>{
 e.preventDefault();const button=$('admin-grant-form').querySelector('button[type="submit"]'),resultEl=$('admin-result');
 const player=$('target-player').value.trim(),currency=$('grant-type').value,amount=Number($('grant-amount').value);
 if(!adminSession){setAdminPanelView(false);resultEl.textContent='Admin session expired. Sign in again.';return;}
 if(!player||!Number.isSafeInteger(amount)||amount<1||amount>100000){resultEl.textContent='Enter a player UID and an amount from 1 to 100000.';return;}
 button.disabled=true;button.textContent='SENDING…';resultEl.textContent='Sending grant and confirming the database transaction…';
 try{const data=await callAdmin({action:'grant',adminSession,player,currency,amount});
  if(!data?.ok||!data.player||data.transactionRecorded!==true)throw new Error('The server did not confirm the wallet transaction.');
  const currentUid=String(data.player.player_uid||'')===String(playerProfile.uid||'');
  if(currentUid){playerProfile.coins=Number(data.player.coins);playerProfile.diamonds=Number(data.player.diamonds);playerProfile.tokens=Number(data.player.tokens);saveProfile();}
  resultEl.textContent='SUCCESS: '+amount+' '+currency+' sent to '+data.player.player_name+' ('+data.player.player_uid+'). The database wallet and transaction record are confirmed.';
  $('admin-wallet-result').textContent='PLAYER: '+data.player.player_name+'\nUID: '+data.player.player_uid+'\nCOINS: '+Number(data.player.coins).toLocaleString()+'  •  DIAMONDS: '+Number(data.player.diamonds).toLocaleString()+'  •  TOKENS: '+Number(data.player.tokens).toLocaleString();$('admin-wallet-result').classList.remove('hidden');
  $('grant-amount').value='';
  if(!currentUid)refreshWallet().catch(()=>{});
 }catch(error){resultEl.textContent=error.message||'Grant failed. No success was reported.';}
 finally{button.disabled=false;button.textContent='CONFIRM & SEND CURRENCY';}
});
$('admin-password-form').addEventListener('submit',async e=>{
 e.preventDefault();const button=$('admin-password-form').querySelector('button[type="submit"]'),resultEl=$('admin-result');
 const currentPassword=$('admin-current-pass').value,newPassword=$('admin-new-pass').value,confirmPassword=$('admin-confirm-pass').value;
 if(newPassword.length<10){resultEl.textContent='New password must be at least 10 characters.';return;}
 if(newPassword!==confirmPassword){resultEl.textContent='New passwords do not match.';return;}
 button.disabled=true;button.textContent='UPDATING…';resultEl.textContent='Updating admin password securely…';
 try{const data=await callAdmin({action:'change-password',adminSession,currentPassword,newPassword,confirmPassword});
  if(!data?.ok||!data.adminSession)throw new Error('Password change was not confirmed by the server.');
  adminSession=data.adminSession;localStorage.setItem(adminSessionStorageKey,adminSession);
  $('admin-current-pass').value='';$('admin-new-pass').value='';$('admin-confirm-pass').value='';
  resultEl.textContent='Admin password changed successfully. Your saved session has been renewed.';
 }catch(error){resultEl.textContent=error.message||'Password change failed.';}
 finally{button.disabled=false;button.textContent='UPDATE ADMIN PASSWORD';}
});

const hudLayout={...(savedSettings.hudLayout||{})};let hudEditMode=false;
function persistSettings(){localStorage.setItem('glowRoyaleSettingsV1',JSON.stringify({sensitivities:settings.sensitivities,graphicsQuality:settings.graphicsQuality,hudLayout}));}
function saveAimSettings(){persistSettings();}
const hudTargets=['joystick','crosshair','backpack-btn','sprint-btn','crouch-btn','jump-btn','prone-btn','weapon-prev','weapon-next','loot-btn','reload-btn','skill-btn','emote-battle-btn','shoot-btn','defense-wall-btn','medkit-btn','grenade-btn'];
function applyHudLayout(){for(const id of hudTargets){const el=$(id),p=hudLayout[id];if(!el)continue;if(p&&p.x!==undefined){el.style.position='fixed';el.style.left=(p.x*100)+'vw';el.style.top=(p.y*100)+'vh';el.style.right='auto';el.style.bottom='auto';el.style.zIndex='35';}if(p?.scale){el.style.transform='scale('+p.scale+')';el.style.transformOrigin='top left';}}}
function setHudEditMode(enabled){hudEditMode=enabled;$('hud-edit-toggle').textContent=enabled?'FINISH HUD EDITING':'MOVE HUD BUTTONS';$('hud-edit-toggle').classList.toggle('active',enabled);$('hud-reset').classList.toggle('hidden',!enabled);$('hud-scale-wrap').classList.toggle('hidden',!enabled);$('hud-editor-toolbar')?.classList.toggle('hidden',!enabled);ui.hud.classList.toggle('hud-edit-mode',enabled);if(enabled)toast('DRAG THE CONTROLS TO REPOSITION THEM');}
function installHudEditor(){
 for(const id of hudTargets){const el=$(id);if(!el)continue;el.addEventListener('pointerdown',e=>{
  if(!hudEditMode)return;e.preventDefault();e.stopImmediatePropagation();const rect=el.getBoundingClientRect(),sx=e.clientX,sy=e.clientY,l=rect.left,t=rect.top;el.setPointerCapture(e.pointerId);
  const move=ev=>{if(ev.pointerId!==e.pointerId)return;const x=Math.max(0,Math.min(innerWidth-35,l+ev.clientX-sx)),y=Math.max(0,Math.min(innerHeight-35,t+ev.clientY-sy));el.style.position='fixed';el.style.left=x+'px';el.style.top=y+'px';el.style.right='auto';el.style.bottom='auto';el.style.transform='scale('+(hudLayout[id]?.scale||1)+')';};
  const end=ev=>{if(ev.pointerId!==e.pointerId)return;el.removeEventListener('pointermove',move);el.removeEventListener('pointerup',end);el.removeEventListener('pointercancel',end);const r=el.getBoundingClientRect(),p=hudLayout[id]||{scale:1};hudLayout[id]={...p,x:Math.max(0,Math.min(1,r.left/innerWidth)),y:Math.max(0,Math.min(1,r.top/innerHeight))};persistSettings();};
  el.addEventListener('pointermove',move);el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);
 },true);}
 $('hud-edit-toggle').onclick=()=>{setHudEditMode(!hudEditMode);if(hudEditMode){$('settings-modal').classList.add('hidden');if(battleSettingsReturn){battleSettingsReturn=false;paused=false;clock.getDelta();}}};
 $('hud-toolbar-size').addEventListener('input',e=>{const scale=Number(e.target.value)/100;$('hud-toolbar-size-value').textContent=scale.toFixed(2)+'×';for(const id of hudTargets){const el=$(id);if(!el)continue;const p=hudLayout[id]||{};p.scale=scale;hudLayout[id]=p;el.style.transform='scale('+scale+')';el.style.transformOrigin='top left';}persistSettings();});
 $('hud-toolbar-save').onclick=()=>{persistSettings();setHudEditMode(false);toast('HUD LAYOUT SAVED');};
 $('hud-toolbar-reset').onclick=()=>{$('hud-reset').click();};
 $('hud-scale').addEventListener('input',e=>{const scale=Number(e.target.value)/100;$('hud-scale-value').textContent=scale.toFixed(2)+'×';for(const id of hudTargets){const el=$(id);if(!el)continue;const p=hudLayout[id]||{};p.scale=scale;hudLayout[id]=p;el.style.transform='scale('+scale+')';el.style.transformOrigin='top left';}persistSettings();});
 $('hud-save').onclick=()=>{persistSettings();setHudEditMode(false);toast('HUD LAYOUT SAVED');};
 $('hud-reset').onclick=()=>{for(const id of hudTargets){const el=$(id);if(el){el.style.position='';el.style.left='';el.style.top='';el.style.right='';el.style.bottom='';el.style.transform='';el.style.zIndex='';}}for(const k of Object.keys(hudLayout))delete hudLayout[k];persistSettings();$('hud-scale').value=100;$('hud-scale-value').textContent='1.00×';toast('HUD LAYOUT RESET');};
 applyHudLayout();
}

function renderAimSettings(){const key=settings.scope,raw=Number(settings.sensitivities[key]),value=Math.max(0,Math.min(200,Number.isFinite(raw)?raw:100));$('sensitivity-range').value=value;$('sensitivity-value').textContent=value+'%';$('sensitivity-scope-label').textContent=(key==='free-look'?'FREE LOOK':key==='sniper'?'SNIPER SCOPE':key.toUpperCase())+' SENSITIVITY';$('graphics-quality').value=settings.graphicsQuality;document.querySelectorAll('[data-scope]').forEach(b=>b.classList.toggle('active',b.dataset.scope===key));}
$('settings-open').onclick=()=>{renderAimSettings();setHudEditMode(false);openModal('settings-modal')};$('settings-pause-open').onclick=()=>{battleSettingsReturn=true;renderAimSettings();setHudEditMode(false);ui.pause.classList.add('hidden');openBattleSettings();};
$('sensitivity-range').addEventListener('input',e=>{settings.sensitivities[settings.scope]=Number(e.target.value);$('sensitivity-value').textContent=e.target.value+'%';saveAimSettings();});
$('graphics-quality').addEventListener('change',e=>{if(window.GlowRendering)window.GlowRendering.setQuality(e.target.value);else{settings.graphicsQuality=e.target.value;persistSettings();}});
installHudEditor();
document.querySelectorAll('[data-scope]').forEach(b=>b.addEventListener('click',()=>{settings.scope=b.dataset.scope;renderAimSettings();saveAimSettings();toast(settings.scope.toUpperCase()+' SENSITIVITY');}));
function renderVault(){renderOperatorSkins();const el=$('vault-items');el.innerHTML='';for(const item of outfitData){const owned=playerProfile.owned.includes(item.id),selected=playerProfile.equipped===item.id,card=document.createElement('div');card.className='vault-item'+(selected?' selected':'');card.innerHTML=`<div style="height:42px;background:linear-gradient(135deg,${item.color},#17233e);border-radius:5px;margin-bottom:9px"></div><b>${item.name}</b><p>${owned?'Owned':`${item.price} ${item.currency}`}</p><button>${selected?'EQUIPPED':owned?'EQUIP':'UNLOCK'}</button>`;card.querySelector('button').onclick=()=>{if(!owned){if(playerProfile[item.currency]<item.price){toast('NOT ENOUGH CURRENCY');return;}playerProfile[item.currency]-=item.price;playerProfile.owned.push(item.id);}playerProfile.equipped=item.id;saveProfile();renderVault();};el.append(card);}}
function renderOperatorSkins(){
 const el=$('operator-skin-list');if(!el)return;el.innerHTML='';
 for(const skin of operatorSkinData){
  const owned=playerProfile.operatorSkins.includes(skin.id),active=playerProfile.equippedOperatorSkin===skin.id;
  const card=document.createElement('article');card.className='weapon-card operator-skin-card';
  const preview=document.createElement('div');preview.className='operator-skin-preview';preview.style.setProperty('--skin-color','#'+skin.body.toString(16).padStart(6,'0'));preview.style.setProperty('--skin-accent','#'+skin.accent.toString(16).padStart(6,'0'));preview.innerHTML='<span>✦</span>';
  const info=document.createElement('div');info.className='weapon-info';info.innerHTML='<b></b><small></small>';info.querySelector('b').textContent=skin.name;info.querySelector('small').textContent=skin.rarity+' • '+(owned?'OWNED':skin.price+' COINS');
  const button=document.createElement('button');button.textContent=active?'EQUIPPED':owned?'EQUIP':'BUY';
  button.onclick=()=>{if(!owned){if(playerProfile.coins<skin.price){toast('NOT ENOUGH COINS');return;}playerProfile.coins-=skin.price;playerProfile.operatorSkins.push(skin.id);}playerProfile.equippedOperatorSkin=skin.id;saveProfile();renderVault();if(player&&scene){scene.remove(player);player=makePlayerCharacter();scene.add(player);player.position.set(0,0,0);}refreshLobbyOperatorSkin();toast(skin.name.toUpperCase()+' OUTFIT EQUIPPED');};
  card.append(preview,info,button);el.append(card);
 }
}

const tasks=[{id:'visit',title:'Welcome, Runner',desc:'Open the arena menu.',reward:40,currency:'coins'},{id:'match',title:'First Drop',desc:'Complete one match.',reward:75,currency:'coins'},{id:'elims',title:'Bot Hunter',desc:'Eliminate 3 bots in a match.',reward:5,currency:'diamonds'}];
function renderTasks(){const el=$('task-list');el.innerHTML='';for(const t of tasks){const done=playerProfile.claimed.includes(t.id),card=document.createElement('div');card.className='task-item';card.innerHTML=`<b>${t.title}</b><p>${t.desc}</p><span>Reward: ${t.reward} ${t.currency}</span><br><button ${done?'disabled':''}>${done?'CLAIMED':'CLAIM REWARD'}</button>`;card.querySelector('button').onclick=()=>{if(playerProfile.claimed.includes(t.id))return;playerProfile.claimed.push(t.id);playerProfile[t.currency]+=t.reward;saveProfile();renderTasks();toast('REWARD CLAIMED');};el.append(card);}}
document.querySelectorAll('[data-queue]').forEach(b=>b.onclick=()=>choosePlaylist(b.dataset.queue,b.dataset.ranked==='true'));
document.querySelectorAll('[data-online-queue]').forEach(b=>b.onclick=async()=>{const mode=b.dataset.onlineQueue,ranked=b.dataset.ranked==='true';if(!friendsSystem){toast('ONLINE MATCHMAKING NEEDS A CONNECTED PLAYER ACCOUNT');return;}b.disabled=true;$('matchmaking-status').textContent='Connecting to online matchmaking…';try{await friendsSystem.findMatch(mode,ranked);}catch(error){$('matchmaking-status').textContent=error.message||'Could not join matchmaking.';b.disabled=false;}});
$('matchmaking-cancel')?.addEventListener('click',async()=>{await friendsSystem?.cancelMatchmaking();$('matchmaking-status').textContent='Matchmaking cancelled.';document.querySelectorAll('[data-online-queue]').forEach(b=>b.disabled=false);});
renderProfile();renderRankStrip();

init();
bootstrapPlayer();
setInterval(()=>{if(playerProfile.uid&&navigator.onLine)enforceAccountRestriction();},2000);
if(playerProfile.pendingSync&&navigator.onLine)syncPendingPlayer();
if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
