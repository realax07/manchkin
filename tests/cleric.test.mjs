import test from 'node:test';
import assert from 'node:assert/strict';
import {CARDS,makeGame,startCombat,win,endTurn,upgradeSave,equip,addWanderingMonster,interfereWithEnhancer} from '../public/engine.js';
import {CLERIC_SHARED_NAMES} from '../public/cleric-cards.js';
import {physicalCards} from '../public/immediate-cards.js';
import {axePrompt,resolveAxe} from '../public/axe-specials.js';
import {buildClericAudit} from '../scripts/cleric-audit.mjs';
let serial=19000000;
const card=(en,set)=>{const c=CARDS.find(c=>c.en===en&&(!set||c.set===set));assert.ok(c,en);return {...structuredClone(c),uid:serial++}};
function game(){const g=makeGame(['Бард','Помощник','Злодей'],['base','cleric'],'hotseat');delete g.pendingDivine;g.players.forEach(p=>{p.hand=[];p.equipment=[];p.level=3});g.discards={doors:[],treasures:[]};g.treasures=Array.from({length:12},()=>card('Chainmail Bikini','cleric'));return g}
function bard(g,actor=0){g.players[actor].equipment=[card('Bard','cleric'),{bonus:40}];}
test('Clerical Errors membership audit records missing rules and preserves every printed repeat and deck',async()=>{
 const a=await buildClericAudit();assert.equal(a.expectedUnique,103);assert.equal(a.expectedCopies,112);assert.equal(a.implementedDefinitions,103);assert.equal(a.implementedCopies,112);assert.equal(a.missing.length,0);
 for(const n of [1,3,5]){const g=makeGame(Array.from({length:n},(_,i)=>'P'+i),['cleric'],'bots'),cards=physicalCards(g).filter(c=>c.set==='cleric');for(const r of a.rows.filter(r=>r.present)){assert.equal(cards.filter(c=>c.id===r.id).length,r.printedCopies,r.en);assert.ok(cards.filter(c=>c.id===r.id).every(c=>c.deck===r.deck))}assert.equal(new Set(cards.map(c=>c.uid)).size,112)}
});
test('shared Clerical Errors cards reuse independent deep copies of working rules',()=>{
 for(const en of CLERIC_SHARED_NAMES){const c=card(en,'cleric'),original=CARDS.find(x=>x.id===c.sharedRuleFrom);assert.ok(original,en);assert.notEqual(c.id,original.id);for(const key of ['type','deck','effect','action','delta','slot','limit','bonus','makeUndead'])assert.deepEqual(c[key],original[key],en+'/'+key)}
 const g=game(),p=g.players[0];for(const en of ['Elf','Half-Breed','Dwarf','Bard','Super Munchkin','Warrior']){const c=card(en,'cleric');p.hand.push(c);assert.ok(equip(p,c).ok,en)}assert.equal(p.equipment.filter(c=>c.type==='race').length,2);assert.equal(p.equipment.filter(c=>c.type==='class').length,2);
});
test('Clerical Errors Undead and Wandering Monster actually join combats and retain their effects',()=>{
 const g=game();startCombat(g,card('Potted Plant'));const undead=card('Undead','cleric');g.players[1].hand=[undead];assert.ok(interfereWithEnhancer(g,1,undead.uid,g.monster.uid).ok);assert.equal(g.monster.undead,true);
 const m=card('Bad Ass','cleric');g.players[1].hand=[m,card('Wandering Monster','cleric')];assert.ok(addWanderingMonster(g,1,m.uid).ok);assert.equal(g.monsters.length,2);
});
test('Bard chooses only among new treasures; choice persists, guards turn end and conserves physical cards',()=>{
 const g=game();bard(g);const old=card('Wishing Ring','cleric');g.players[0].hand=[old];startCombat(g,card('Potted Plant'));win(g);assert.equal(g.pendingAxe.kind,'bardLoot');assert.equal(axePrompt(g).choices.length,2);assert.equal(resolveAxe(g,1,g.pendingAxe.cards[0].uid).ok,false);assert.equal(resolveAxe(g,0,old.uid).ok,false);endTurn(g);assert.equal(g.turn,0);
 const before=physicalCards(g).map(c=>c.uid).sort(),saved=upgradeSave(JSON.parse(JSON.stringify(g))),drop=saved.pendingAxe.cards[0].uid;assert.ok(resolveAxe(saved,0,drop).ok);assert.equal(saved.players[0].hand.length,2);assert.ok(saved.players[0].hand.some(c=>c.uid===old.uid));assert.ok(saved.discards.treasures.some(c=>c.uid===drop));assert.deepEqual(physicalCards(saved).map(c=>c.uid).sort(),before);assert.equal(saved.pendingAxe,undefined);
});
test('Bard luck belongs to the active winner, then existing helper reward is distributed',()=>{
 const g=game();bard(g);startCombat(g,card('Bad Ass','cleric'));g.helper=1;win(g);assert.equal(g.players[1].hand.length,0);assert.equal(g.pendingAxe.cards.length,3);assert.ok(resolveAxe(g,0,g.pendingAxe.cards[0].uid).ok);assert.equal(g.players[0].hand.length,1);assert.equal(g.players[1].hand.length,1);
 const h=game();bard(h,1);h.players[0].equipment=[{bonus:40}];startCombat(h,card('Potted Plant'));h.helper=1;win(h);assert.equal(h.pendingAxe,undefined);assert.equal(h.players[1].hand.length,1);
});
test('Trojan Horse cancels Bard luck before drawing, while passing opens the luck choice',()=>{
 for(const cancel of [false,true]){const g=game();bard(g);const horse=card('Trojan Horse');g.players[2].hand=[horse];startCombat(g,card('Potted Plant'));win(g);assert.equal(g.pendingAxe.kind,'trojanWindow');const before=g.treasures.length;assert.ok(resolveAxe(g,2,cancel?`${horse.uid}:none`:'pass').ok);assert.equal(g.treasures.length,before-(cancel?0:2));assert.equal(g.pendingAxe?.kind,cancel?undefined:'bardLoot')}
});
test('Bard cannot discard immediate Divine Intervention, and transferred combat returns after the choice',()=>{
 const g=game();bard(g);g.players[1].equipment=[card('Cleric','cleric')];g.returnTurn=2;g.treasures=[card('Chainmail Bikini','cleric'),card('Divine Intervention')];startCombat(g,card('Potted Plant'));g.returnTurn=2;win(g);assert.equal(g.players[1].level,4);assert.ok([...g.discards.doors,...g.discards.treasures].some(c=>c.en==='Divine Intervention'));assert.equal(g.pendingAxe.cards.length,1);assert.ok(resolveAxe(g,0,g.pendingAxe.cards[0].uid).ok);assert.equal(g.turn,2);assert.equal(g.phase,'loot');assert.equal(g.players[0].hand.length,0);
});
test('Bard luck handles an exhausted treasure deck without an empty pending decision',()=>{
 const g=game();bard(g);g.treasures=[];startCombat(g,card('Potted Plant'));win(g);assert.equal(g.pendingAxe,undefined);
});
