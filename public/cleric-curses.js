import {discard,takeTreasure} from './decks.js';
import {startCombat,combatMonsters} from './combat.js';
import {beginDying} from './cleric-specials.js';
import {has} from './traits.js';
export function clericProtection(g,e){
 const p=g.players[e.target];e.hatsVisited??=[];
 if(e.hatRoll){const actor=e.hatRoll.order[e.hatRoll.index];return{kind:'clericDie',actor,target:e.target,card:e.card,cards:[],reason:'Шапка величия: бросок наименьшего результата'}}
 const hat=p.equipment.find(c=>c.curseReflect&&!c.cursedThingy&&!e.hatsVisited.includes(c.uid));
 if(hat){e.hatsVisited.push(hat.uid);const order=g.players.flatMap((p,i)=>i!==e.target&&!p.dead?[i]:[]);if(order.length){e.hatRoll={order,index:0,rolls:[]};return clericProtection(g,e)}}
 const amulet=p.equipment.find(c=>c.curseAmulet&&!c.cursedThingy&&!e.amuletsVisited?.includes(c.uid));
 if(amulet)return{kind:'clericDie',actor:e.target,target:e.target,card:e.card,cards:[],reason:'Надёжность амулета: 1–3 ломается, 4–6 отменяет проклятие',amuletUid:amulet.uid};
 return null;
}
export function respondClericProtection(g,prompt,roll){const e=g.pendingCurse;if(!Number.isInteger(roll)||roll<1||roll>6)return{ok:false,reason:'Нужен результат кубика 1–6.'};
 if(e.hatRoll){const h=e.hatRoll;h.rolls.push({actor:prompt.actor,roll});h.index++;if(h.index>=h.order.length){const min=Math.min(...h.rolls.map(r=>r.roll)),lowest=h.rolls.filter(r=>r.roll===min);if(lowest.length>1){h.order=lowest.map(r=>r.actor);h.index=0;h.rolls=[]}else{e.target=lowest[0].actor;e.order=g.players.map((_,i)=>(e.target+i)%g.players.length);e.index=0;e.orcOffered=false;delete e.hatRoll}}return{ok:true}}
 const p=g.players[e.target],c=p.equipment.find(c=>c.uid===prompt.amuletUid);e.amuletsVisited??=[];e.amuletsVisited.push(prompt.amuletUid);if(roll<=3){p.equipment=p.equipment.filter(x=>x!==c);discard(g,c)}else{e.prevented=true;if(roll===6)p.level=Math.min(9,p.level+1)}return{ok:true};
}
export function applyClericCurse(g,e){const p=g.players[e.target],key=e.card.clericCurse;
 if(!key)return null;
 const monster=(g.discards?.doors||[]).findLast(c=>c.type==='monster');
 if(['ale','dwarvenAle','amnesia','tourist','backpack'].includes(key)){p.curses??=[];p.curses.push({...e.card,curseKey:key==='dwarvenAle'?'ale':key});delete g.pendingCurse;return{done:true,text:`${p.name}: ${e.card.desc}`}}
 discard(g,e.card);delete g.pendingCurse;
 if(key==='clericalError'&&monster){g.discards.doors=g.discards.doors.filter(c=>c.uid!==monster.uid);const m={...monster,undead:true,discardAs:structuredClone(monster)};if(g.phase==='combat'){m.power=Math.max(1,m.power+(g.dungeon?.delta||0));g.monsters=[...combatMonsters(g),m];g.monster=g.monsters[0]}else{g.clericReturn={turn:g.turn,phase:g.phase,helper:g.helper,reaction:g.reaction};g.turn=e.target;startCombat(g,m)}}
 if(key==='dying'&&monster)beginDying(g,e.target,monster);
 if(key==='trip'){const order=g.players.map((_,i)=>(e.target+i+1)%g.players.length).filter(i=>i!==e.target&&!g.players[i].dead);if(order.length)g.pendingAxe={kind:'ccTrip',actor:order[0],order,index:0}}
 g.combatRevision=(g.combatRevision||0)+1;return{done:true,text:`${p.name}: ${e.card.desc}${!monster&&['clericalError','dying'].includes(key)?' В сбросе нет монстра.':''}`};
}
export function cureClericAfterKill(g,actors){for(const actor of actors.filter(i=>i!=null)){const p=g.players[actor],cured=(p.curses||[]).filter(c=>['amnesia','tourist'].includes(c.curseKey));p.curses=(p.curses||[]).filter(c=>!cured.includes(c));discard(g,cured)}}
