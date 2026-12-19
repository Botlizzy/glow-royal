export const ITEM_DEFS = {
  ammo: { name: 'Rifle Ammo', category: 'ammo', weight: 0.08, stack: 180 },
  medkit: { name: 'Medkit', category: 'healing', weight: 1.2, stack: 5 },
  shield: { name: 'Shield Cell', category: 'healing', weight: 0.7, stack: 6 },
  grenade: { name: 'Frag Grenade', category: 'throwable', weight: 1.1, stack: 3 },
  smoke: { name: 'Smoke Grenade', category: 'throwable', weight: 0.8, stack: 3 },
  'muzzle-brake': { name: 'Muzzle Brake', category: 'attachment', slot: 'muzzle', weight: 0.5 },
  'red-dot': { name: 'Red Dot Sight', category: 'attachment', slot: 'optic', weight: 0.4 },
  'extended-mag': { name: 'Extended Magazine', category: 'attachment', slot: 'magazine', weight: 0.6 },
  'vertical-grip': { name: 'Vertical Grip', category: 'attachment', slot: 'underbarrel', weight: 0.5 },
  'stock-pad': { name: 'Stability Stock', category: 'attachment', slot: 'stock', weight: 0.7 }
};
export const BACKPACK_LEVELS = { 1: { slots: 12, capacity: 24 }, 2: { slots: 20, capacity: 36 }, 3: { slots: 28, capacity: 50 } };
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
export function createInventory(storage=globalThis.localStorage,key='glowRoyaleInventoryV1') {
  let state={version:1,backpack:1,items:[{id:'medkit',qty:1},{id:'ammo',qty:60}],attachments:{},armor:0,helmet:0};
  try { const saved=storage?.getItem(key); if(saved){const parsed=JSON.parse(saved);if(parsed?.version===1&&Array.isArray(parsed.items))state={...state,...parsed};} } catch {}
  const save=()=>{try{storage?.setItem(key,JSON.stringify(state));}catch{}};
  const weight=()=>state.items.reduce((sum,item)=>sum+(ITEM_DEFS[item.id]?.weight||0)*item.qty,0);
  const slots=()=>state.items.length;
  function addItem(id,qty=1){
    const def=ITEM_DEFS[id];if(!def||!Number.isFinite(qty)||qty<=0)return {ok:false,reason:'invalid'};
    let remaining=Math.floor(qty),limit=BACKPACK_LEVELS[state.backpack];
    if(slots()>=limit.slots&&!state.items.some(x=>x.id===id&&x.qty<def.stack))return {ok:false,reason:'slots'};
    const maxByWeight=Math.floor((limit.capacity-weight())/def.weight);remaining=Math.min(remaining,maxByWeight);
    if(remaining<=0)return {ok:false,reason:'weight'};
    let left=remaining;
    for(const item of state.items.filter(x=>x.id===id)){const room=(def.stack||1)-item.qty,take=Math.min(room,left);item.qty+=take;left-=take;if(!left)break;}
    while(left>0&&slots()<limit.slots){const take=Math.min(def.stack||1,left);state.items.push({id,qty:take});left-=take;}
    save();return {ok:true,added:remaining-left,remainder:qty-(remaining-left)};
  }
  function removeItem(id,qty=1){let left=Math.max(0,Math.floor(qty));for(let i=state.items.length-1;i>=0&&left>0;i--){const item=state.items[i];if(item.id!==id)continue;const take=Math.min(item.qty,left);item.qty-=take;left-=take;if(item.qty===0)state.items.splice(i,1);}save();return left===0;}
  function equipAttachment(id,weaponId='pulse'){const def=ITEM_DEFS[id];if(def?.category!=='attachment'||!state.items.some(x=>x.id===id))return false;const previous=state.attachments[weaponId]?.[def.slot];if(previous) addItem(previous,1);removeItem(id,1);state.attachments[weaponId]={...(state.attachments[weaponId]||{}),[def.slot]:id};save();return true;}
  function setBackpack(level){if(!BACKPACK_LEVELS[level])return false;if(weight()>BACKPACK_LEVELS[level].capacity||slots()>BACKPACK_LEVELS[level].slots)return false;state.backpack=level;save();return true;}
  function useItem(id){if(!removeItem(id,1))return false;return true;}
  return {addItem,removeItem,equipAttachment,setBackpack,useItem,weight,slots,capacity:()=>BACKPACK_LEVELS[state.backpack].capacity,slotLimit:()=>BACKPACK_LEVELS[state.backpack].slots,items:()=>state.items.map(x=>({...x})),attachments:()=>JSON.parse(JSON.stringify(state.attachments)),snapshot:()=>JSON.parse(JSON.stringify(state)),save};
}
