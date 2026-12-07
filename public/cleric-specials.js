import {playSpecialCard} from './special-cards.js';
import {helperAllowed} from './axe-mechanics.js';
import {immediateCard} from './immediate-cards.js';
import {diePenalty,cleanIdentities} from './curses.js';
import {has,normalizeHands,effectiveSex} from './traits.js';
import {discard,draw,receiveCard,receiveTreasure,discardOverlays,takeTreasure} from './decks.js';
import {ownedItems,detach,exceptionalItem} from './item-links.js';
import {itemBonus,itemUsable,badStuff} from './card-effects.js';
import {combatMonsters,startCombat,monsterPower,combatRewards} from './combat.js';
import {combatStrength} from './abilities.js';
import {retainCombatCard,finishCombatCards} from './combat-cards.js';
import {finishWithoutKill,removeCombatMonster,returnAfterCombat} from './combat-outcomes.js';
import {CHOICE_BAD_STUFF,badStuffChoices} from './bad-stuff-choices.js';
import {endTurn} from './engine.js';
const option=(uid,name,card=null)=>({uid,name,...(card?{card}:{})});
const items=p=>[...p.equipment,...(p.carried||[])].filter(c=>(c.type==='item'||c.isItem)&&!c.cursedThingy);
const others=(g,a)=>g.players.flatMap((p,i)=>i!==a&&!p.dead?[option(i,p.name)]:[]);
const setPrompt=(g,kind,actor,extra={})=>g.pendingAxe={kind:'cc'+kind,actor,...extra};
const remove=(g,p,c)=>{detach(p,c.uid);discardOverlays(g,p,[c.uid]);discard(g,c);normalizeHands(p)};
function consume(g,p,c){detach(p,c.uid);discard(g,c)}
export function clericOptions(g,actor,c){
 const p=g.players[actor],combat=g.phase==='combat'&&!g.fleeingDeclared,own=actor===g.turn;
 if(!p||g.pendingAxe||g.pendingCurse||g.pendingEncounter)return null;
 const targets=[],give=text=>['handles','dwarfToss','restraining','takeMe','semiFinal','kindness'].includes(c.effect)&&!targets.length?null:({targets,text});
 if(c.effect==='handles'){targets.push(...g.players.flatMap(x=>items(x).filter(i=>i.big).map(i=>option(i.uid,`${x.name}: ${i.name}`))));return give('Уменьшить большую шмотку')}
 if(['deus','busy'].includes(c.effect)&&combat)return give('Закончить бой без наград');
 if(c.effect==='dwarfToss'&&combat&&g.players.some((x,i)=>![g.turn,g.helper].includes(i)&&has(x,'Dwarf'))){targets.push(option('fighters','+6 бойцам'),option('monsters','+6 монстрам'));return give('Подбросить дварфа')}
 if(c.effect==='apathy'&&combat&&g.helper!=null)return give('Прогнать помощника');
 if(c.effect==='restraining'&&(combat||g.lastCombat)){targets.push(...others(g,actor));return give('Запретить вмешательство')}
 if(c.effect==='takeMe'&&combat&&!own&&helperAllowed(g,actor)&&g.helper===null&&!g.helpUsed&&!combatMonsters(g).some(m=>m.noHelp)&&!g.players[actor].dead){targets.push(option(g.turn,g.players[g.turn].name));return give('Навязать помощь')}
 if(c.effect==='semiFinal'&&combat&&[g.turn,g.helper].includes(actor)){targets.push(...p.equipment.filter(i=>i.type==='item'&&!i.cursedThingy&&itemBonus(p,i,g)>0).map(i=>option(i.uid,i.name)));return give('Утроить бонус вещи')}
 if(c.effect==='kindness'){targets.push(...g.players.flatMap((x,i)=>!x.dead&&x.level<9?[option(i,i===actor?'Получить уровень':`Дать уровень ${x.name}, забрать лучшую шмотку`)]:[]));return give('Бессмысленная доброта')}
 if(c.effect==='duck'&&own&&p.hand.length+p.equipment.length+(p.carried||[]).length>=3)return give('Выполнить Раздаютку');
 if(c.effect==='casino'&&!combat&&own&&items(p).concat(p.hand.filter(i=>i.type==='item'||i.isItem)).reduce((n,i)=>n+(i.gold||0),0)>=500)return give('Заплатить 500 и бросить кубик');
 if(c.effect==='oneSize'&&!combat&&own&&(g.discards?.treasures||[]).some(i=>i.type==='item'&&['head','body','feet','hand','none'].includes(i.slot)))return give('Найти носимую вещь в сбросе');
 return null;
}
export function playCleric(g,actor,c,o={}){
 const offer=clericOptions(g,actor,c);if(!offer||offer.targets.length&&!offer.targets.some(t=>String(t.uid)===String(o.targetUid)))return{ok:false};const p=g.players[actor];
 if(c.effect==='handles'){const owner=g.players.find(p=>items(p).some(i=>i.uid===o.targetUid)),item=items(owner).find(i=>i.uid===o.targetUid);detach(p,c.uid);item.itemEnhancers??=[];item.itemEnhancers.push(c);item.big=false;item.handlesOriginalBig=true}
 else if(c.effect==='semiFinal'){detach(p,c.uid);retainCombatCard(g,c,null,{actor,itemUid:o.targetUid,itemMultiplier:3})}
 else if(c.effect==='deus'){consume(g,p,c);discard(g,combatMonsters(g));g.monsters=[];g.monster=null;g.charmedLoot=0;g.rewardClaims=[];finishWithoutKill(g,{loot:0})}
 else if(c.effect==='busy'){consume(g,p,c);discard(g,combatMonsters(g));g.monsters=[];g.monster=null;g.charmedLoot=0;g.rewardClaims=[];finishWithoutKill(g,{loot:0});const after=g.pendingAxe;setPrompt(g,'Busy',0,{after,order:g.players.map((_,i)=>(g.turn+i)%g.players.length),index:0});g.pendingAxe.actor=g.pendingAxe.order[0]}
 else if(c.effect==='dwarfToss'){consume(g,p,c);retainCombatCard(g,c,null,{actor});g.bonusEntries??=[];const amount=o.targetUid==='monsters'?-6:6;g.boost=(g.boost||0)+amount;g.bonusEntries.push({actor,target:g.turn,amount,kind:o.targetUid==='monsters'?'monster':'ability',cardUid:c.uid})}
 else if(c.effect==='apathy'){consume(g,p,c);const helper=g.helper;g.helper=null;g.forcedHelper=false;g.apatheticActors??=[];g.apatheticActors.push(helper)}
 else if(c.effect==='restraining'){
  consume(g,p,c);const who=+o.targetUid,entries=(g.combatCards||[]).filter(e=>e.actor===who);g.restrainedPairs??=[];g.restrainedPairs.push({protector:actor,blocked:who});
  for(const e of entries){g.combatCards=g.combatCards.filter(x=>x!==e);const bonuses=(g.bonusEntries||[]).filter(b=>b.cardUid===e.card.uid);g.boost-=bonuses.reduce((n,b)=>n+b.amount,0);g.bonusEntries=(g.bonusEntries||[]).filter(b=>b.cardUid!==e.card.uid);g.dopplegangers=(g.dopplegangers||[]).filter(d=>d.uid!==e.card.uid);
   if(e.pairUid){const m=combatMonsters(g).find(m=>m.uid===e.pairUid);if(m){g.monsters=g.monsters.filter(x=>x.uid!==m.uid);g.monster=g.monsters[0]||null;g.players[who].hand.push(m.discardAs||m)}}
   else for(const m of combatMonsters(g).filter(m=>e.targets?.includes(m.uid))){m.power-=e.powerDeltas?.[m.uid]??(e.card.delta||0);m.reward=Math.max(1,(m.printedReward??m.reward)+(g.combatCards||[]).filter(x=>x.targets?.includes(m.uid)).reduce((n,x)=>n+(x.card.treasureDelta??(x.card.delta>0?1:0)),0));if(e.card.makeUndead)m.undead=!!m.originalUndead}
   g.players[who].hand.push(e.card);
  }
 }
 else if(c.effect==='takeMe'){consume(g,p,c);g.helper=actor;g.forcedHelper=true;g.helpUsed=true;}
 else if(c.effect==='kindness'){consume(g,p,c);const target=+o.targetUid;if(target===actor)p.level++;else{g.players[target].level++;const candidates=items(g.players[target]);const max=Math.max(0,...candidates.map(i=>itemBonus(g.players[target],i,g))),best=candidates.filter(i=>itemBonus(g.players[target],i,g)===max);if(best.length)setPrompt(g,'Kindness',target,{recipient:actor,cards:best})}}
 else if(c.effect==='duck'){consume(g,p,c);setPrompt(g,'Duck',actor,{stage:0})}
 else if(c.effect==='casino'){consume(g,p,c);setPrompt(g,'Casino',actor,{stage:'pay',paid:0})}
 else if(c.effect==='oneSize'){consume(g,p,c);const pile=g.discards.treasures,found=pile.findLast(i=>i.type==='item'&&['head','body','feet','hand','none'].includes(i.slot));g.discards.treasures=pile.filter(i=>i.uid!==found.uid);found.universalFit=true;receiveCard(g,p,found)}
 else return{ok:false};
 g.combatRevision=(g.combatRevision||0)+1;return{ok:true,text:`${p.name}: ${c.name}.`};
}
function allCards(p){return[...p.hand,...p.equipment,...(p.carried||[])]}
function cardsChoice(cards){return cards.map(c=>option(c.uid,c.name,c))}
export function clericPrompt(g){const e=g.pendingAxe;if(!e?.kind?.startsWith('cc'))return null;const p=g.players[e.actor];let title='',choices=[],dice=0;
 if(e.kind==='ccRestrainWindow'){title=`${g.players[e.cardActor].name} играет ${e.cardName}. Применить запретительное постановление?`;choices=[option('pass','Пропустить'),option('block','Вернуть его карты и запретить вмешательство')]}
 if(e.kind==='ccTrip'){title='Роковая запинка: взять открытое сокровище?';choices=[option('no','Отказаться'),option('yes','Взять сокровище')]}
 if(e.kind==='ccSugar'){title=`${g.players[e.helper].name} обязан предложить бесплатную помощь`;choices=[option('no','Отказаться'),option('yes','Принять помощь')]}
 if(e.kind==='ccSex'){title='Опорки: каким полом считаться?';choices=[option('male','Мужчина'),option('female','Женщина')]}
 if(e.kind==='ccCouch'){title='Использовать заклинательное ложе в этом бою?';choices=[option('no','Остаться прежнего класса'),option('yes','Также волшебник, −1 к смывке')]}
 if(e.kind==='ccBunny'){title='Проверить обычность кролика';choices=[option('roll','Бросить кубик · на 6 уровень 15')];dice=1}
 if(e.kind==='ccPack'){title='Запасюк: выбрать подарок или бой';choices=[option('fight','Сражаться'),option('gift','Выбрать одно из двух сокровищ')]}
 if(e.kind==='ccPackGift'){title='Запасюк: выбери одно сокровище';choices=cardsChoice(e.cards)}
 if(e.kind==='ccBusy'){title='Занятые монстры: обменять повышение уровня на 2 сокровища?';choices=[option('done','Закончить'),...cardsChoice(p.hand.filter(c=>c.type==='level'))]}
 if(e.kind==='ccKindness'){title='Добрый жест: отдай одну из лучших шмоток';choices=cardsChoice(e.cards)}
 if(e.kind==='ccRich'){title='Богатая добыча: заменить сокровища по одному разу?';choices=[option('done','Забрать добычу'),...cardsChoice(e.cards.filter(c=>e.eligible.includes(c.uid)))]}
 if(e.kind==='ccCasino'){title=e.stage==='pay'?`Казино: внесено ${e.paid}/500 золотых`:e.stage==='roll'?'Казино: бросок судьбы':'Казино: удали одну свою карту из партии';choices=e.stage==='pay'?cardsChoice(allCards(p).filter(i=>(i.type==='item'||i.isItem)&&!i.cursedThingy&&(i.gold||0)>0)):e.stage==='roll'?[option('roll','Бросить кубик')]:cardsChoice(allCards(p));dice=e.stage==='roll'?1:0}
 if(e.kind==='ccSemi'){title='Недобивающий удар: сохранить вещь?';choices=[option('roll','Бросить кубик · только 6 сохраняет вещь')];dice=1}
 if(e.kind==='ccBackpack'){title=e.stage==='roll'?'Голодный рюкзак: брось кубик':`Голодный рюкзак: сбрось ещё ${e.left} карт`;choices=e.stage==='roll'?[option('roll','Бросить кубик · 6 снимает проклятие')]:cardsChoice(p.hand);dice=e.stage==='roll'?1:0}
 if(e.kind==='ccDuck'){const left=(e.actor+1)%g.players.length,right=(e.actor-1+g.players.length)%g.players.length;title=['Раздаютка: отдай карту игроку слева','Раздаютка: забери карту у игрока справа','Раздаютка: возьми верхнюю карту сброса','Раздаютка: сбрось две карты'][e.stage];choices=e.stage===0?cardsChoice(allCards(p)):e.stage===1?[...cardsChoice([...g.players[right].equipment,...(g.players[right].carried||[])]),...(g.players[right].hand.length?[option('hidden','Взять закрытую случайную карту из руки')]:[])]:e.stage===2?['doors','treasures'].filter(k=>g.discards[k].length).map(k=>option(k,k==='doors'?'Сброс дверей':'Сброс сокровищ')):cardsChoice(allCards(p));if(!choices.length)choices=[option('skip','Нечего выбирать')]}
 if(e.kind==='ccBadStuff')return replayBadStuff(g,e).prompt;
 return{actor:e.actor,title,choices,dice,purpose:e.kind==='ccBunny'?'badStuff':'card'};
}
function awardSelected(g,e){const cards=[...e.cards];delete g.pendingAxe;if(e.bard&&cards.length){g.pendingAxe={...e,kind:'bardLoot'};return}if(e.helper!=null&&!e.forced&&cards.length){const c=cards.shift();if(!e.blocked?.includes(e.helper))receiveTreasure(g,g.players[e.helper],c);else discard(g,c)}for(const c of cards)receiveTreasure(g,g.players[e.actor],c);returnAfterCombat(g)}
export function startRichLoot(g,total,owner,helper,forced,blocked,bard){const count=g.richRewardCount||0;if(!count)return false;delete g.richRewardCount;const cards=[];for(let i=0;i<total+(bard?1:0);i++){const c=draw(g,'treasures');if(c&&!immediateCard(g,g.players[owner],c))cards.push(c)}setPrompt(g,'Rich',owner,{cards,eligible:cards.slice(0,count).map(c=>c.uid),helper,forced,blocked,bard});return true}
export function resolveCleric(g,actor,value,{rollDie=()=>1+Math.floor(Math.random()*6)}={}){
 let rolled;const dice=()=>rolled=Math.max(1,rollDie()+diePenalty(g.players[actor]));const e=g.pendingAxe,prompt=clericPrompt(g);if(!prompt||prompt.actor!==actor||!prompt.choices.some(c=>String(c.uid)===String(value)))return{ok:false};const p=g.players[actor],selected=prompt.choices.find(c=>String(c.uid)===String(value));
 if(e.kind==='ccRestrainWindow'){delete g.pendingAxe;if(value==='pass'){const r=playSpecialCard(g,e.cardActor,e.cardUid,{...e.options,restrainPassed:true});if(!r.ok)return r}else{const c=p.hand.find(c=>c.effect==='restraining');if(c)playCleric(g,actor,c,{targetUid:e.cardActor})}}
 if(e.kind==='ccTrip'){if(value==='yes')takeTreasure(g,p,1);if(++e.index>=e.order.length)delete g.pendingAxe;else e.actor=e.order[e.index]}
 if(e.kind==='ccSugar'){if(value==='yes'){g.helper=e.helper;g.forcedHelper=true;g.helpUsed=true;}delete g.pendingAxe}
 if(e.kind==='ccSex'){p.slipperSex=value;delete g.pendingAxe}
 if(e.kind==='ccCouch'){p.couchActive=value==='yes';p.couchSerial=g.combatSerial;delete g.pendingAxe}
 if(e.kind==='ccBunny'){const roll=dice();for(const m of combatMonsters(g).filter(m=>m.uid===e.uid)){m.bunnyRolled=true;if(roll===6){m.bunnyBig=true}}delete g.pendingAxe;g.log?.unshift({text:`Кролик: кубик ${roll}${roll===6?', это тот самый кролик!':''}.`,kind:'bad'})}
 if(e.kind==='ccPack'){if(value==='fight'){g.packRatDecisions??=[];g.packRatDecisions.push(e.uid);delete g.pendingAxe}else{const cards=[draw(g,'treasures'),draw(g,'treasures')].filter(Boolean);setPrompt(g,'PackGift',actor,{cards,uid:e.uid});if(!cards.length){delete g.pendingAxe;removeCombatMonster(g,e.uid)}}}
 if(e.kind==='ccPackGift'){const selected=e.cards.find(c=>String(c.uid)===String(value));for(const c of e.cards)if(c!==selected)discard(g,c);receiveTreasure(g,p,selected);delete g.pendingAxe;removeCombatMonster(g,e.uid)}
 if(e.kind==='ccBusy'){if(value==='done'){e.index++;if(e.index>=e.order.length){delete g.pendingAxe;if(e.after)g.pendingAxe=e.after;returnAfterCombat(g)}else e.actor=e.order[e.index]}else{consume(g,p,p.hand.find(c=>String(c.uid)===String(value)));takeTreasure(g,p,2)}}
 if(e.kind==='ccKindness'){const c=items(p).find(c=>String(c.uid)===String(value));detach(p,c.uid);discardOverlays(g,p,[c.uid]);receiveCard(g,g.players[e.recipient],c);normalizeHands(p);delete g.pendingAxe}
 if(e.kind==='ccRich'){if(value==='done')awardSelected(g,e);else{const c=e.cards.find(c=>String(c.uid)===String(value));e.eligible=e.eligible.filter(uid=>uid!==c.uid);e.cards=e.cards.filter(x=>x.uid!==c.uid);const replacement=draw(g,'treasures');discard(g,c);if(replacement&&!immediateCard(g,p,replacement))e.cards.push(replacement)}}
 if(e.kind==='ccCasino'){if(e.stage==='pay'){const c=allCards(p).find(c=>String(c.uid)===String(value));e.paid+=c.gold||0;remove(g,p,c);if(e.paid>=500)e.stage='roll'}else if(e.stage==='roll'){const roll=dice();if(roll===1){p.level=Math.max(1,p.level-1);delete g.pendingAxe}else if(roll===2){e.stage='remove';if(!allCards(p).length)delete g.pendingAxe}else{takeTreasure(g,p,roll===6?3:roll===5?2:1);delete g.pendingAxe}}else{const c=allCards(p).find(c=>String(c.uid)===String(value));detach(p,c.uid);discardOverlays(g,p,[c.uid]);g.removedCards??=[];g.removedCards.push(c);delete g.pendingAxe}}
 if(e.kind==='ccDuck'){
  if(value!=='skip'){if(e.stage===0){const c=allCards(p).find(c=>String(c.uid)===String(value));detach(p,c.uid);discardOverlays(g,p,[c.uid]);receiveCard(g,g.players[(actor+1)%g.players.length],c)}if(e.stage===1){const other=g.players[(actor-1+g.players.length)%g.players.length],c=value==='hidden'?other.hand[Math.floor(Math.random()*other.hand.length)]:allCards(other).find(c=>String(c.uid)===String(value));detach(other,c.uid);discardOverlays(g,other,[c.uid]);normalizeHands(other);receiveCard(g,p,c)}if(e.stage===2)receiveCard(g,p,g.discards[value].pop());if(e.stage===3){const c=allCards(p).find(c=>String(c.uid)===String(value));remove(g,p,c)}}
  if(e.stage===3){if(--e.left<=0||!allCards(p).length)delete g.pendingAxe}else{e.stage++;if(e.stage===3){p.level=Math.min(9,p.level+1);e.left=2}}normalizeHands(p);
 }
 if(e.kind==='ccSemi'){if(dice()!==6){const c=items(p).find(c=>c.uid===e.itemUid);if(c)remove(g,p,c)}delete g.pendingAxe;if(!openClericAfter(g,e.reward))returnAfterCombat(g)}
 if(e.kind==='ccBackpack'){if(e.stage==='roll'){const roll=dice();if(roll===6){const c=(p.curses||[]).find(c=>c.uid===e.uid);p.curses=p.curses.filter(c=>c!==c);discard(g,c);delete g.pendingAxe}else{e.left=Math.min(roll,p.hand.length);e.stage='discard';if(!e.left)delete g.pendingAxe}}else{consume(g,p,p.hand.find(c=>String(c.uid)===String(value)));if(!--e.left)delete g.pendingAxe}if(!g.pendingAxe)endTurn(g)}
 if(e.kind==='ccBadStuff'){const state=replayBadStuff(g,e);if(state.die)e.answers.push(dice());else if(value==='skip')e.answers.push([]);else if(state.cards){e.selection??=[];e.selection.push(state.cards.find(c=>String(c.uid)===String(value)).uid);if(state.minValue?(state.allCards||state.cards).filter(c=>e.selection.includes(c.uid)).reduce((n,c)=>n+(c.gold||0),0)>=state.minValue:e.selection.length>=state.count){e.answers.push(e.selection);delete e.selection}}else e.answers.push({choice:value});const next=replayBadStuff(g,e);if(next.done){finishDying(g,next.game)}}
 for(const owner of g.players){normalizeHands(owner);cleanIdentities(g,owner)}g.combatRevision=(g.combatRevision||0)+1;return{ok:true,text:`${p.name}: ${prompt.title.replace(/[?.]$/,'')} — ${selected.label||selected.name||value}${rolled===undefined?'':` · кубик ${rolled}`}.`};
}
export function ensureClericDecisions(g){if(g.phase!=='combat'||g.pendingAxe||g.pendingEncounter)return;if(g.helper!=null&&g.players[g.helper].sugarRush)g.forcedHelper=true;g.sugarAsked??=[];if(g.helper==null&&!g.helpUsed&&!combatMonsters(g).some(m=>m.noHelp)&&!(g.dopplegangers||[]).length){const helper=g.players.findIndex((p,i)=>i!==g.turn&&helperAllowed(g,i)&&!p.dead&&p.sugarRush&&!g.sugarAsked.includes(i));if(helper>=0){g.sugarAsked.push(helper);setPrompt(g,'Sugar',g.turn,{helper});return}}for(const m of combatMonsters(g))if(m.packRat&&!items(g.players[g.turn]).length&&!(g.packRatDecisions||[]).includes(m.uid)){setPrompt(g,'Pack',g.turn,{uid:m.uid});return;}for(const actor of [g.turn,...(g.helper==null?[]:[g.helper])]){const p=g.players[actor];if(p.equipment.some(c=>c.couch&&!c.cursedThingy)&&p.couchSerial!==g.combatSerial){setPrompt(g,'Couch',actor);return}}}
export function queueClericCleanup(g){for(const e of g.combatCards||[])if(e.itemMultiplier){g.clericAfter??=[];g.clericAfter.push({actor:e.actor,itemUid:e.itemUid})}for(const p of g.players)p.couchActive=false}
export function openClericAfter(g,reward=null){if(g.clericAfter?.length){const e=g.clericAfter.shift();setPrompt(g,'Semi',e.actor,{...e,reward});return true}if(reward){g.clericDeferredReward=reward}return false}
export function beginBackpack(g){const p=g.players[g.turn],c=(p.curses||[]).find(c=>c.curseKey==='backpack'),stamp=`${g.round}:${g.turn}`;if(c&&g.backpackStamp!==stamp){g.backpackStamp=stamp;setPrompt(g,'Backpack',g.turn,{uid:c.uid,stage:'roll'});return true}return false}
export function beginDying(g,actor,monster){const base=structuredClone(g);delete base.pendingCurse;delete base.pendingAxe;setPrompt(g,'BadStuff',actor,{base,monster:structuredClone(monster),answers:[]});const state=replayBadStuff(g,g.pendingAxe);if(state.done)finishDying(g,state.game)}
function* badSequence(g,actor,m){for(const effect of m.badStuff||[]){const p=g.players[actor];if(CHOICE_BAD_STUFF.has(effect.type))yield*badStuffChoices(g,p,m,effect);else if(effect.die){const roll=yield{kind:'die',actor};badStuff(g,p,{...m,badStuff:[effect]},{rollDie:()=>roll})}else if(effect.type==='discardHand'&&effect.count&&p.hand.length){const count=Math.min(effect.count,p.hand.length),answer=yield{kind:'cards',actor,cards:p.hand,count};badStuff(g,p,{...m,badStuff:[effect]},{chooseCards:()=>answer})}else badStuff(g,p,{...m,badStuff:[effect]});if(p.dead)break}}
function finishDying(g,game){Object.assign(g,game);delete g.pendingAxe;if(g.phase==='combat'&&g.players[g.turn].dead){discard(g,combatMonsters(g));g.monsters=[];g.monster=null;g.charmedLoot=0;g.rewardClaims=[];finishWithoutKill(g,{loot:0})}else if(g.helper!=null&&g.players[g.helper].dead)g.helper=null;returnAfterCombat(g)}
function replayBadStuff(g,e){const sim=structuredClone(e.base),iter=badSequence(sim,e.actor,e.monster);let step=iter.next();for(const a of e.answers){if(step.done)break;step=iter.next(a)}if(step.done)return{done:true,game:sim};const q=step.value,chosen=e.selection||[];const cards=(q.cards||[]).filter(c=>!chosen.includes(c.uid)),count=q.count||1;return{minValue:q.minValue,allCards:q.cards,die:q.kind==='die',cards:['cards','value'].includes(q.kind)?cards:null,count,prompt:{actor:q.actor??e.actor,purpose:'badStuff',title:q.reason||`Непотребство: ${e.monster.name}`,dice:q.kind==='die'?1:0,choices:q.kind==='die'?[option('roll','Бросить кубик')]:q.kind==='alternative'?q.choices.map(c=>option(c.id,c.name)):[...(q.optional?[option('skip','Отказаться')]:[]),...cardsChoice(cards)]}}}

export function offerRestraintWindow(g,actor,c,options){if(options.restrainPassed||actor===g.turn||g.phase!=='combat'||!['deus','busy','outToLunch','friendship','magicLamp','pollymorph','deadMonster','disbelief','cowardice'].includes(c.effect)||!g.players[g.turn].hand.some(c=>c.effect==='restraining'))return false;setPrompt(g,'RestrainWindow',g.turn,{cardActor:actor,cardUid:c.uid,cardName:c.name,options});return true}
