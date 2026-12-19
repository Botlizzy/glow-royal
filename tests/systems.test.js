import test from 'node:test';
import assert from 'node:assert/strict';
import { createInventory } from '../src/systems/inventory.js';
import { chooseBotTactic, squadStatus } from '../src/systems/squad-ai.js';

function memoryStorage(){const values=new Map();return {getItem:key=>values.get(key)||null,setItem:(key,value)=>values.set(key,value)};}

test('inventory persists and stacks items within capacity',()=>{
  const storage=memoryStorage(),bag=createInventory(storage);
  const added=bag.addItem('ammo',200);
  assert.equal(added.ok,true);
  assert.equal(bag.items().filter(x=>x.id==='ammo').reduce((n,x)=>n+x.qty,0),260);
  const restored=createInventory(storage);
  assert.equal(restored.items().filter(x=>x.id==='ammo').reduce((n,x)=>n+x.qty,0),260);
});

test('inventory rejects unknown items and upgrades backpack levels',()=>{
  const bag=createInventory(memoryStorage());
  assert.equal(bag.addItem('unknown-item',1).ok,false);
  assert.equal(bag.setBackpack(2),true);
  assert.equal(bag.capacity(),36);
  assert.equal(bag.slotLimit(),20);
});

test('attachments equip to a weapon slot and replace previous attachment',()=>{
  const bag=createInventory(memoryStorage());
  bag.addItem('red-dot',1);
  bag.addItem('muzzle-brake',1);
  assert.equal(bag.equipAttachment('red-dot','pulse'),true);
  assert.equal(bag.equipAttachment('muzzle-brake','pulse'),true);
  assert.equal(bag.attachments().pulse.muzzle,'muzzle-brake');
  assert.equal(bag.attachments().pulse.optic,'red-dot');
});

test('bot tactical selector chooses survival and combat actions',()=>{
  assert.equal(chooseBotTactic({hasWeapon:false,hasLoot:true}),'loot');
  assert.equal(chooseBotTactic({hp:18,distance:10}),'retreat');
  assert.equal(chooseBotTactic({hp:25,distance:10,wallReady:true}),'defend');
  assert.ok(['strafe-left','strafe-right'].includes(chooseBotTactic({hp:90,distance:12,seed:1})));
});

test('squad status reports knocked and eliminated members',()=>{
  const status=squadStatus([{name:'A',hp:80},{name:'B',hp:10},{name:'C',hp:0,alive:false},{name:'D',hp:20,knocked:true}]);
  assert.equal(status[1].state,'CRITICAL');
  assert.equal(status[2].state,'ELIMINATED');
  assert.equal(status[3].state,'KNOCKED');
});
