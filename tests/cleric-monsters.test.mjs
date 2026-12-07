import test from 'node:test';
import assert from 'node:assert/strict';
import {CARDS,makeGame,startCombat,monsterPower,win,runAway,equip,upgradeSave,interfereWithEnhancer} from '../public/engine.js';
import {addMate} from '../public/combat.js';
import {combatStrength} from '../public/abilities.js';
import {badStuff,badStuffInteractive,itemUsable,treasureActions} from '../public/card-effects.js';
import {chooseBotAction} from '../public/ai.js';
import {playSpecialCard} from '../public/special-cards.js';
import {startCurse,cursePrompt,respondToCurse} from '../public/curses.js';
let serial=25000000;
const card=(en,set)=>{const c=CARDS.find(c=>c.en===en&&(!set||c.set===set));assert.ok(c,en);return {...structuredClone(c),uid:serial++}};
function game(){const g=makeGame(['A','B','C'],['base','axe','cleric'],'hotseat');delete g.pendingDivine;g.players.forEach(p=>{p.hand=[];p.equipment=[];p.level=6});g.discards={doors:[],treasures:[]};g.treasures=Array.from({length:30},()=>card('Scary False Teeth'));return g}
function wear(p,en){const c=card(en);p.hand.push(c);assert.ok(equip(p,c).ok,en);return p.equipment.find(x=>x.uid===c.uid)}
function special(g,en,target,actor=0){const c=card(en);g.players[actor].hand.push(c);assert.ok(playSpecialCard(g,actor,c.uid,{targetUid:target}).ok);return c}
function enhance(g,en,target=g.monster.uid,actor=1){const c=card(en);g.players[actor].hand.push(c);assert.ok(interfereWithEnhancer(g,actor,c.uid,target).ok);return c}
function curse(g){const c=card('Curse! Exploding Kneecaps');assert.ok(startCurse(g,c,0).ok);for(let n=0;n<10;n++){const p=cursePrompt(g);if(!p||p.done)break;assert.ok(respondToCurse(g,{pass:true}).ok)}}
test('Barrel of Monkeys reacts to a halfling helper and lets the victim choose a small Item from play',async()=>{
 const g=game(),p=g.players[0];wear(g.players[1],'Halfling');startCombat(g,card('Barrel of Monkeys'));g.helper=1;assert.equal(monsterPower(g),8);const keep=wear(p,'Horny Helmet'),drop=wear(p,'Scary False Teeth'),big=wear(p,'Huge Rock');await badStuffInteractive(g,p,card('Barrel of Monkeys'),{choose:async q=>{assert.ok(!q.cards.some(c=>c.uid===big.uid));return [drop.uid]}});assert.equal(p.level,5);assert.ok(p.equipment.some(c=>c.uid===keep.uid));assert.ok(!p.equipment.some(c=>c.uid===drop.uid));
});
test('Gothyanki counts actual multiclass and multirace cards, then resolves lost levels once across the table',()=>{
 const g=game(),p=g.players[0];wear(p,'Wizard');wear(p,'Super Munchkin');wear(p,'Elf');wear(p,'Half-Breed');startCombat(g,card('Gothyanki'));assert.equal(monsterPower(g),14);g.players[1].level=1;g.players[2].level=4;badStuff(g,p,card('Gothyanki'));assert.deepEqual(g.players.map(p=>p.level),[4,2,5]);
});
test('Lord Yahoo and Over Bear apply an OR bonus once, including mixed parties',()=>{
 const g=game(),p=g.players[0];wear(p,'Elf');wear(p,'Bard');startCombat(g,card('Lord Yahoo'));assert.equal(monsterPower(g),10);wear(g.players[1],'Halfling');g.helper=1;assert.equal(monsterPower(g),10);const h=game();wear(h.players[0],'Dwarf');wear(h.players[1],'Halfling');startCombat(h,card('Over Bear'));h.helper=1;assert.equal(monsterPower(h),19);wear(h.players[0],'Chainmail Bikini');badStuff(h,h.players[0],card('Over Bear'));assert.equal(h.players[0].level,6);badStuff(h,h.players[2],card('Over Bear'));assert.equal(h.players[2].level,5);
});
test('Filthy Geats permanently blocks Footgear, without blocking the slotless Foot-Mounted Mace',()=>{
 const g=game(),p=g.players[0];wear(p,'Bard');wear(p,'Boots of Butt-Kicking');startCombat(g,card('Filthy Geats'));assert.equal(monsterPower(g),8);badStuff(g,p,card('Filthy Geats'));assert.ok(p.noFootgear);assert.equal(p.equipment.some(c=>c.slot==='feet'),false);assert.equal(itemUsable(p,card('Boots of Butt-Kicking')),false);assert.equal(itemUsable(p,card('Foot-Mounted Mace')),true);assert.ok(upgradeSave(JSON.parse(JSON.stringify(g))).players[0].noFootgear);
});
test('Dryad loses Items by actual enhanced combat bonus',()=>{
 const g=game(),p=g.players[0];const low=wear(p,'Scary False Teeth'),high=wear(p,'Foot-Mounted Mace'),upgraded=wear(p,'Sneaky Bastard Sword');special(g,'Blessed',upgraded.uid);startCombat(g,card('Dryad'));assert.equal(combatStrength(g),15);badStuff(g,p,card('Dryad'));assert.deepEqual(p.equipment.map(c=>c.uid),[low.uid]);assert.ok(g.discards.treasures.some(c=>c.uid===high.uid));assert.ok(g.discards.treasures.some(c=>c.en==='Blessed'));
});
test('Fowl Fiend stacks Cleric and Wizard reactions and loses a Headgear instead of levels',()=>{
 const g=game(),p=g.players[0];wear(p,'Cleric');wear(p,'Super Munchkin');wear(p,'Wizard');startCombat(g,card('Fowl Fiend'));assert.equal(monsterPower(g),24);wear(p,'Horny Helmet');badStuff(g,p,card('Fowl Fiend'));assert.equal(p.level,6);assert.equal(p.equipment.some(c=>c.slot==='head'),false);badStuff(g,p,card('Fowl Fiend'));assert.equal(p.level,4);
});
test('Tree trauma modifies current and future plant fights, including helper strength, once per fighter',()=>{
 const g=game(),p=g.players[0];wear(p,'Orc');wear(p,'Wizard');startCombat(g,card('Redneck Tree'));assert.equal(monsterPower(g),23);badStuff(g,p,card('Redneck Tree'));assert.equal(p.level,4);assert.equal(p.plantPenalty,10);startCombat(g,card('Potted Plant'));assert.equal(combatStrength(g),-6);g.monsters.push(card('Fungus'));assert.equal(combatStrength(g),-6);startCombat(g,card('Net Troll'));assert.equal(combatStrength(g),4);const saved=upgradeSave(JSON.parse(JSON.stringify(g)));assert.equal(saved.players[0].plantPenalty,10);
});
test('Poison Ivy has two levels, an Elf weakness and destroys Headgear and Armor together',()=>{
 const g=game(),p=g.players[0];wear(p,'Elf');wear(p,'Horny Helmet');wear(p,'Chainmail Bikini');startCombat(g,card('Poison Ivy Kudzu Flytrap'));assert.equal(monsterPower(g),11);badStuff(g,p,card('Poison Ivy Kudzu Flytrap'));assert.equal(p.equipment.some(c=>['body','head'].includes(c.slot)),false);assert.equal(card('Poison Ivy Kudzu Flytrap').levels,2);
});
test('Male Chauvinist Pig rewards a female helper, and sex-specific Bad Stuff is mutually exclusive',()=>{
 const g=game(),p=g.players[0];p.equipment=[{bonus:50}];startCombat(g,card('Male Chauvinist Pig'));g.helper=1;assert.equal(monsterPower(g),13);assert.equal(win(g),3);assert.equal(g.players[1].hand.length,1);assert.equal(p.hand.length,2);const h=game();wear(h.players[1],'Chainmail Bikini');badStuff(h,h.players[1],card('Male Chauvinist Pig'));assert.equal(h.players[1].level,6);assert.equal(h.players[1].equipment.length,0);badStuff(h,h.players[0],card('Male Chauvinist Pig'));assert.equal(h.players[0].level,4);
});
test('Dead Sea Trolls grants real escape +1 and a chosen bad-stuff die loses that many levels',()=>{
 const g=game();startCombat(g,card('The Dead Sea Trolls'));const r=runAway(g,()=>4);assert.equal(r[0].bonus,1);assert.ok(r[0].escaped);badStuff(g,g.players[0],card('The Dead Sea Trolls'),{rollDie:()=>3});assert.equal(g.players[0].level,3);
});
test('Seven Year Lich spares levels one and two, while death additionally loses exactly one level',()=>{
 const g=game(),p=g.players[0];p.level=2;startCombat(g,card('Seven Year Lich'));assert.ok(runAway(g,()=>{throw Error('No pursuit')})[0].escaped);p.level=6;badStuff(g,p,card('Seven Year Lich'));assert.equal(p.level,5);assert.ok(p.dead);assert.equal(card('Medusa').badStuff[0].noLoot,true);const h=game();const text=badStuff(h,h.players[0],card('Stick Figure'));assert.ok(text.includes('плоским'));assert.equal(h.players[0].level,6);
});
test('four new monster enhancers preserve printed reward changes; From Hell reacts dynamically to Cleric',()=>{
 const g=game();startCombat(g,card('Goldfish'));enhance(g,'Underdressed');assert.equal(g.monster.reward,1);assert.equal(g.monster.power,6);enhance(g,'Big Honking Sword of Character Whupping');assert.equal(g.monster.reward,3);enhance(g,'Very Depressed');assert.equal(g.monster.power,11);assert.equal(g.monster.reward,2);enhance(g,'. . . From Hell');assert.equal(monsterPower(g),16);wear(g.players[0],'Cleric');assert.equal(monsterPower(g),21);const hell=g.combatCards.find(e=>e.card.en==='. . . From Hell').card;special(g,'Annihilation',hell.uid);assert.equal(monsterPower(g),11);
 const h=game();startCombat(h,card('Goldfish'));enhance(h,'Very Depressed');assert.equal(monsterPower(h),-4);
});
test('Typographical Error changes base strength only and follows Mate; removing it restores the base',()=>{
 const g=game();startCombat(g,card('Redneck Tree'));enhance(g,'Ancient');const typo=special(g,'Typographical Error',g.monster.uid);assert.equal(monsterPower(g),11);assert.equal(g.monster.reward,5);const mate=card('Mate');g.players[1].hand.push(mate);assert.ok(addMate(g,1,mate.uid,g.monster.uid).ok);assert.equal(monsterPower(g),22);const saved=upgradeSave(JSON.parse(JSON.stringify(g)));assert.equal(monsterPower(saved),22);special(g,'Annihilation',typo.uid);assert.equal(monsterPower(g),46);
});
test('Exploding Kneecaps loses one level normally, two with worn knee Items; rings cancel it',()=>{
 const g=game();curse(g);assert.equal(g.players[0].level,5);const h=game();wear(h.players[0],'Spiky Knees');wear(h.players[0],'Kneepads of Allure');curse(h);assert.equal(h.players[0].level,4);assert.equal(h.players[0].equipment.length,0);const q=game(),ring=card('Wishing Ring');q.players[0].hand=[ring];startCurse(q,card('Curse! Exploding Kneecaps'),0);assert.equal(cursePrompt(q).kind,'protection');assert.ok(respondToCurse(q,{uid:ring.uid}).ok);assert.equal(q.players[0].level,6);
});
test('one-race Half-Breed and one-class Super Munchkin keep their advantageous monster weaknesses',()=>{
 const g=game(),p=g.players[0];wear(p,'Elf');wear(p,'Half-Breed');startCombat(g,card('Poison Ivy Kudzu Flytrap'));assert.equal(monsterPower(g),11);wear(p,'Bard');wear(p,'Super Munchkin');startCombat(g,card('Filthy Geats'));assert.equal(monsterPower(g),8);
});
test('Typographical Error changes base-level eligibility for Rat on a Stick and Mommy',()=>{
 const g=game(),p=g.players[0];wear(p,'Rat on a Stick');startCombat(g,card('Redneck Tree'));enhance(g,'Ancient');special(g,'Typographical Error',g.monster.uid);assert.ok(treasureActions(g,0,{escaping:true}).some(a=>a.key==='ratEscape'));special(g,'Mommy',g.monster.uid);assert.equal(monsterPower(g),32);
});
test('AI uses Typographical Error when reducing a strong monster makes the combat winnable',()=>{
 const g=game(),p=g.players[0];p.bot=true;p.aiProfile='tactician';const typo=card('Typographical Error');p.hand=[typo];startCombat(g,card('Medusa'));const a=chooseBotAction(g,0,'combat',()=>.5);assert.equal(a.type,'special');assert.equal(a.uid,typo.uid);assert.ok(playSpecialCard(g,0,a.uid,{targetUid:a.targetUid}).ok);assert.equal(monsterPower(g),1);
});
