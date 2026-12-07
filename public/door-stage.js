import {art} from './art.js';
import {observeTreasureAwards} from './decks.js';
import {createCinematicScene, doorSceneDuration} from './door-scene.js';

const networkRevealPadding = 850;
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function createDoorReveals() {
 const states = new WeakMap();
 const session = Date.now().toString(36);
 let nextId = 0;
 function state(game) {
  if (!states.has(game)) {
   const view = {pending:null, active:null, rewards:[]};
   states.set(game,view);
   observeTreasureAwards(game,(player,card)=>{
    if(!view.rewards.length)view.prizeLog=game.log.slice(0,30);
    view.rewards.push({actor:game.players.indexOf(player),card,received:player.hand.includes(card)});
   });
  }
  return states.get(game);
 }
 function queue(game,kind,card=null) {
  const view=state(game);
  view.pending={kind,card,priorLog:game.log.slice(0,30)};
 }
 function begin(game,after,network=false) {
  const view=state(game);
  if(view.active) return view.active;
  const cue=view.pending || (view.rewards.length
   ? {kind:'treasure',rewards:view.rewards.splice(0),priorLog:view.prizeLog} : null);
  view.pending=null;
  if(!cue) return null;
  if(!network && reducedMotion()) {
   view.rewards.length=0;
   return null;
  }
  let release;
  const done=new Promise(resolve=>{ release=resolve; });
  const reveal={...cue,id:`${session}-${++nextId}`,done,release};
  view.active=reveal;
  reveal.timer=setTimeout(()=>{
   view.active=null;
   try { after(); }
   finally { release(); }
  },doorSceneDuration(cue.kind)+(network?networkRevealPadding:0));
  return reveal;
 }
 function clear(game) {
  const view=states.get(game);
  if(!view) return;
  if(view.active) {
   clearTimeout(view.active.timer);
   view.active.release();
   view.active=null;
  }
  view.pending=null;
  view.rewards.length=0;
 }
 const active=game=>states.get(game)?.active;
 return {queue,begin,clear,active,wait:game=>active(game)?.done};
}

function deckBack(kind) {
 const label=kind==='treasure' ? 'Сокровище' : 'Дверь';
 return `<div class="card-back" aria-label="Закрытая карта: ${label}">${art(kind==='treasure'?'chest':'door')}<strong>${label}</strong></div>`;
}

export function rewardFace(reveal,actor,renderCard) {
 const reward=reveal?.rewards?.find(reward=>reward.actor===actor&&reward.received);
 return reward ? renderCard(reward.card) : '';
}

export function renderDoorStage({game,reveal,canOpen,encounters='',renderCard,reward=''}) {
 const deck = (key,label,symbol) => `<div class="corridor-deck">
  <div class="deck-back" aria-hidden="true">${art(symbol)}</div>
  <div><strong>${label}</strong><small>${game[key].length} · сброс ${game.discards?.[key]?.length??0}</small></div>
 </div>`;
 const showing=reveal?.card ? renderCard(reveal.card)
  : reveal?.kind==='loot' || reveal?.kind==='treasure' ? reward || deckBack(reveal.kind) : '';
 return `<div class="door-stage" data-state="${reveal||game.phase==='door'?'idle':'done'}"${reveal?` data-reveal-id="${reveal.id}" data-kind="${reveal.kind}"`:''}>
  <div class="corridor-camera"><div class="corridor-world">
   <span class="torch-light" aria-hidden="true"></span><span class="torch-light torch-light-right" aria-hidden="true"></span>
   <div class="door-threshold">
    <div class="door-aperture" aria-hidden="true"></div>
    <div class="door-perspective" aria-hidden="true"><div class="door-leaf">
     <div class="door-panel door-panel-front"></div><div class="door-panel door-panel-back"></div>
    </div></div>
    <button type="button" class="door-hit" id="table-open-door" data-action="door" aria-label="Вышибить дверь"${canOpen?'':' disabled'}></button>
   </div>
  </div></div>
  <div class="corridor-grade" aria-hidden="true"></div>
  <canvas class="corridor-effects" aria-hidden="true"></canvas>
  <div class="corridor-decks">${deck('doors','Двери','door')}${deck('treasures','Сокровища','chest')}</div>
  ${encounters}
  <div class="result-card" data-door-result hidden></div>
  <canvas class="curse-smoke" aria-hidden="true"></canvas>
  ${showing?`<template data-door-card>${showing}</template>`:''}
 </div>`;
}

const mountedScenes = new WeakMap();
export function unmountDoorStage(stage) {
 mountedScenes.get(stage)?.dispose();
 mountedScenes.delete(stage);
}

export function mountDoorStage(root,previous=null) {
 const stage=root.querySelector('.door-stage');
 if(previous?.dataset.revealId && previous.dataset.revealId===stage?.dataset.revealId && mountedScenes.has(previous)) {
  stage.replaceWith(previous);
  return;
 }
 unmountDoorStage(previous);
 if(!stage) return;
 const scene=createCinematicScene(stage);
 mountedScenes.set(stage,scene);
 if(!stage.dataset.revealId) return;
 const holder=stage.querySelector('[data-door-result]');
 const model=stage.querySelector('[data-door-card]');
 const kind=stage.dataset.kind;
 if(model) {
  holder.append(model.content.cloneNode(true));
  holder.hidden=false;
 }
 function finish() {
  stage.dataset.state='done';
  if(kind==='loot') holder.hidden=true;
 }
 if(reducedMotion() || !doorSceneDuration(kind)) { finish(); return; }
 stage.dataset.state='playing';
 scene.play(kind,model?holder:null,null,finish);
}
