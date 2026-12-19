export const BOT_ROLES = ['assault','flanker','support','scavenger'];
export function chooseBotTactic({distance=30,hp=100,hasWeapon=true,hasLoot=false,wallReady=true,allyNearby=false,seed=0}={}) {
  if(!hasWeapon) return hasLoot?'loot':'scout';
  if(hp<38&&wallReady) return 'defend';
  if(hp<24) return 'retreat';
  if(distance>26) return 'advance';
  if(distance<6) return 'reposition';
  if(allyNearby&&distance<20) return 'flank';
  return Math.sin(seed+distance*.07)>0?'strafe-left':'strafe-right';
}
export function squadStatus(members=[]) {
  return members.map((member,index)=>({id:member.id??index,name:member.name??'SQUAD MATE',state:member.alive===false?'ELIMINATED':member.knocked?'KNOCKED':member.hp<35?'CRITICAL':'READY',hp:Math.max(0,Math.min(100,Number(member.hp)||0))}));
}
