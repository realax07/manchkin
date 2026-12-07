import test from 'node:test';
import assert from 'node:assert/strict';
import {CARDS,makeGame,equip,equipPlan,unequip,startCombat,upgradeSave,monsterPower,runAway,gearLayout} from '../public/engine.js';
import {itemBonus,itemUsable,monsterIdentity,badStuff,badStuffInteractive,sellItem} from '../public/card-effects.js';
import {handCapacity,has} from '../public/traits.js';
import {playSpecialCard,specialOptions} from '../public/special-cards.js';
import {useCombatPotion} from '../public/combat.js';
import {playLevelCard} from '../public/level-cards.js';
import {discard} from '../public/decks.js';
import {combatStrength} from '../public/abilities.js';
import {chooseBotAction,BOT_PROFILES} from '../public/ai.js';
let serial=22000000;
const card=(en,set)=>{const c=CARDS.find(c=>c.en===en&&(!set||c.set===set));assert.ok(c,en);return {...structuredClone(c),uid:serial++}};
function game(){const g=makeGame(['A','B','C'],['base','axe','cleric'],'hotseat');delete g.pendingDivine;g.players.forEach(p=>{p.hand=[];p.equipment=[];p.level=5});g.discards={doors:[],treasures:[]};return g}
function wear(p,en){const c=card(en);p.hand.push(c);assert.ok(equip(p,c).ok,en);return p.equipment.find(x=>x.uid===c.uid)}
test('Two-Handed Sword fits a full loadout, supplies a visible hand, and removing it preserves every card once',()=>{
 const g=game(),p=g.players[0];wear(p,'Sneaky Bastard Sword');wear(p,'Buckler of Swashing');const sword=wear(p,'Two-Handed Sword');assert.equal(p.equipment.filter(c=>c.slot==='hand').length,3);assert.equal(handCapacity(p),3);assert.equal(gearLayout(p).filter(s=>s.slot==='hand').length,3);assert.equal(itemBonus(p,sword),2);
 unequip(p,sword.uid);assert.equal(handCapacity(p),2);assert.equal(p.equipment.filter(c=>c.slot==='hand').length,2);assert.equal(p.hand.filter(c=>c.uid===sword.uid).length,1);
 const h=game(),q=h.players[0],s=wear(q,'Two-Handed Sword');wear(q,'Swiss Army Polearm');const before=[...q.hand,...q.equipment].map(c=>c.uid).sort();unequip(q,s.uid);assert.deepEqual([...q.hand,...q.equipment].map(c=>c.uid).sort(),before);assert.equal(q.equipment.filter(c=>c.slot==='hand').length,1);
});
test('extra-handed item loss returns overflow weapons only once, including the existing Coat of Arms',()=>{
 const g=game(),p=g.players[0],coat=wear(p,'Coat of Arms');wear(p,'Swiss Army Polearm');wear(p,'Sneaky Bastard Sword');wear(p,'Buckler of Swashing');const before=[...p.hand,...p.equipment].map(c=>c.uid).sort();unequip(p,coat.uid);assert.deepEqual([...p.hand,...p.equipment].map(c=>c.uid).sort(),before);assert.equal(new Set(p.hand.map(c=>c.uid)).size,p.hand.length);
});
test('Fake Ears grants Elf item access and monster disguise, but no Elf race abilities; cursed ears grant neither',()=>{
 const g=game(),p=g.players[0];wear(p,'Orc');const ears=wear(p,'Fake Ears');assert.ok(monsterIdentity(p,'Elf'));assert.equal(monsterIdentity(p,'Orc'),false);assert.equal(has(p,'Elf'),false);assert.ok(itemUsable(p,card('Bow with Ribbons')));wear(p,'Fake Beard');assert.ok(monsterIdentity(p,'Dwarf'));assert.ok(monsterIdentity(p,'Elf'));ears.cursedThingy=true;assert.equal(monsterIdentity(p,'Elf'),false);assert.equal(itemUsable(p,card('Bow with Ribbons')),false);
});
test('Joy Buzzer, Big Fat Lyre and Ghoul Lash respect their real identity restrictions',()=>{
 const g=game(),p=g.players[0];for(const en of ['Joy Buzzer','Big Fat Lyre']){const c=card(en);p.hand.push(c);assert.equal(equipPlan(p,c).ok,false)}wear(p,'Gnome');wear(p,'Joy Buzzer');wear(p,'Bard');wear(p,'Big Fat Lyre');const lash=card('Ghoul Lash');assert.equal(itemUsable(p,lash),false);assert.equal(p.equipment.find(c=>c.en==='Big Fat Lyre').big,true);
});
test('Ghoul Lash and Vorpal Blade combat bonuses react to the group once and disappear outside combat',()=>{
 const g=game(),p=g.players[0],lash=wear(p,'Ghoul Lash'),blade=wear(p,'Vorpal Blade');assert.equal(itemBonus(p,lash),3);assert.equal(itemBonus(p,blade),3);startCombat(g,card('Jabberwock'));assert.equal(itemBonus(p,blade,g),13);assert.equal(itemBonus(p,lash,g),3);g.monsters.push(card('Wight Brothers'));assert.equal(itemBonus(p,lash,g),6);g.monsters.push(card('Jabberwock'),card('Wight Brothers'));assert.equal(itemBonus(p,blade,g),13);assert.equal(itemBonus(p,lash,g),6);blade.cursedThingy=true;assert.equal(itemBonus(p,blade,g),0);
});
test('Blessed and Poisoned attach to a real bonus item, stack and follow it into the discard',()=>{
 const g=game(),p=g.players[0],weapon=wear(p,'Sneaky Bastard Sword');for(const en of ['Blessed','Poisoned']){const c=card(en);p.hand.push(c);assert.ok(playSpecialCard(g,0,c.uid,{targetUid:weapon.uid}).ok)}assert.equal(itemBonus(p,weapon),6);assert.equal(weapon.itemEnhancers.length,2);discard(g,weapon);p.equipment=[];assert.equal(g.discards.treasures.filter(c=>['Blessed','Poisoned','Sneaky Bastard Sword'].includes(c.en)).length,3);
 const h=game(),q=h.players[0];wear(q,'Fake Ears');const blessed=card('Blessed');q.hand.push(blessed);assert.equal(specialOptions(h,0,blessed),null);
});
test('Foot-Mounted Mace leaves boots and hands free but changes actual escape rolls',()=>{
 const g=game(),p=g.players[0],mace=wear(p,'Foot-Mounted Mace');wear(p,'Boots of Butt-Kicking');wear(p,'Swiss Army Polearm');assert.equal(mace.slot,'none');startCombat(g,card('Net Troll'));const r=runAway(g,()=>6);assert.equal(r[0].bonus,-2);assert.equal(r[0].escaped,false);
});
test('item enhancers may improve an already equipped item during combat, including a helper’s own item',()=>{
 const g=game(),p=g.players[0],weapon=wear(p,'Sneaky Bastard Sword');startCombat(g,card('Net Troll'));const c=card('Blessed');p.hand.push(c);assert.ok(playSpecialCard(g,0,c.uid,{targetUid:weapon.uid}).ok);assert.equal(itemBonus(p,weapon,g),4);
 const helper=g.players[1],mace=wear(helper,'Foot-Mounted Mace');g.helper=1;const poison=card('Poisoned');helper.hand=[poison];assert.ok(playSpecialCard(g,1,poison.uid,{targetUid:mace.uid}).ok);assert.equal(itemBonus(helper,mace,g),6);
});
test('new one-shot Items can help or hinder and sell at printed prices; Oil of Boiling uses fire interactions',()=>{
 for(const [en,bonus,gold]of [['Monster Chow',5,300],['Oil of Boiling',3,200],['Royal Oil',3,100],['Liquid Wench',3,400]]){const g=game(),c=card(en);startCombat(g,card('Potted Plant'));g.players[0].hand=[c];assert.ok(useCombatPotion(g,0,c.uid).ok);assert.equal(g.boost,bonus);const h=game(),sale=card(en);h.players[0].hand=[sale];assert.equal(sellItem(h,0,sale.uid).gold,gold)}
 const g=game();startCombat(g,card('Frost Giant'));const oil=card('Oil of Boiling');g.players[0].hand=[oil];assert.ok(useCombatPotion(g,0,oil.uid).ok);assert.equal(combatStrength(g),11);
});
test('five printed GUALs give a normal level and refuse the winning level without consuming the card',()=>{
 for(const en of ['Illustrate Your Character (GUAL)',"Remember the GM's Birthday (GUAL)",'Rewrite That Dirty Old Character Sheet (GUAL)','Shiny Dice . . . Spinning . . . Spinning . . . (GUAL)','Threaten to Switch Systems (GUAL)']){const g=game(),p=g.players[0],c=card(en);p.hand=[c];p.level=8;assert.ok(playLevelCard(g,0,c.uid).ok);assert.equal(p.level,9);const next=card(en);p.hand=[next];assert.equal(playLevelCard(g,0,next.uid).ok,false);assert.equal(p.hand.length,1)}
});
test('Goldfish always permits escape; Resident Weevil targets any classless fighter and victim chooses its Bad Stuff card',async()=>{
 const g=game(),p=g.players[0];startCombat(g,card('Goldfish'));assert.ok(runAway(g,()=>{throw Error('Goldfish must not roll')})[0].escaped);assert.equal(p.level,5);assert.ok(badStuff(g,p,card('Goldfish')).includes('смеются'));
 wear(p,'Warrior');startCombat(g,card('Resident Weevil'));assert.equal(monsterPower(g),2);g.helper=1;assert.equal(monsterPower(g),5);wear(g.players[1],'Cleric');assert.equal(monsterPower(g),2);const keep=card('Wishing Ring'),drop=card('Royal Oil');p.hand=[keep,drop];await badStuffInteractive(g,p,card('Resident Weevil'),{choose:async()=>[drop.uid]});assert.deepEqual(p.hand.map(c=>c.uid),[keep.uid]);
});
test('save migration refreshes the added combat modifiers without changing old deck membership or UIDs',()=>{
 const g=game(),p=g.players[0],blade=wear(p,'Vorpal Blade');delete blade.monsterInitialBonus;const count=g.doors.length,uid=blade.uid;const s=upgradeSave(JSON.parse(JSON.stringify(g)));assert.equal(s.doors.length,count);assert.equal(s.players[0].equipment[0].uid,uid);assert.deepEqual(s.players[0].equipment[0].monsterInitialBonus,{letter:'J',bonus:10});
});
test('every bot profile plays Blessed and Poisoned on its strongest usable item before opening the door',()=>{
 for(const profile of BOT_PROFILES)for(const en of ['Blessed','Poisoned']){const g=game(),p=g.players[0];p.bot=true;p.aiProfile=profile.id;wear(p,'Sneaky Bastard Sword');const target=wear(p,'Foot-Mounted Mace'),enhancer=card(en);p.hand=[enhancer];const a=chooseBotAction(g,0,'prepare',()=>.5);assert.equal(a.type,'special',profile.id);assert.equal(a.uid,enhancer.uid);assert.equal(a.targetUid,target.uid);assert.ok(playSpecialCard(g,0,a.uid,{targetUid:a.targetUid}).ok);assert.equal(itemBonus(p,target),6)}
});
