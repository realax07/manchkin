import {CLERIC_FINAL} from './cleric-final-cards.js';
import {CLERIC_MONSTERS} from './cleric-monsters.js';
// Clerical Errors, classic 2010+ printing. Membership is separate from rules:
// repeated cards reuse the existing implementation, not another physical card.
export const CLERIC_SOURCE='https://munchkin.game/products/games/munchkin/munchkin-3-clerical-errors/';
export const CLERIC_SCAN='https://disk.yandex.ru/i/PmgpY0oCmgTu4';
const rows=[];
function add(en,name,type,extra){rows.push({id:'cleric-'+en.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-$/,''),set:'cleric',en,name,type,icon:type==='monster'?'troll':type==='potion'?'potion':type==='item'?'sword':'star',rulesStatus:'partial',rulesSource:CLERIC_SCAN,rulesNote:'Сверено по изображению старой русской карты; редакция 2010+ и актуальная английская печать сверяются отдельно.',...extra})}
function item(en,name,bonus,slot,gold,extra={}){add(en,name,'item',{bonus,slot,gold,deck:'treasures',...extra})}
item('Fake Ears','Нахлобушки',0,'none',100,{icon:'elf',itemIdentity:'Elf',desc:'Позволяют пользоваться вещами только для эльфов. Для реакции монстров считаешься эльфом; вместе с фальшивой бородой — эльфом-дварфом. Других способностей эльфа не дают.'});
item('Two-Handed Sword','Двуручный меч',2,'hand',800,{hands:1,extraHands:1,desc:'+2. Занимает одну руку, но даёт ещё одну руку для снаряжения. После его снятия лишнее оружие возвращается в руку.'});
item('Joy Buzzer','Розззыгрыжжж',5,'hand',400,{hands:1,requires:['Gnome'],desc:'+5, одна рука. Только гному.'});
item('Big Fat Lyre','Неприкрытая лжира',4,'hand',500,{hands:1,big:true,requires:['Bard'],desc:'+4, одна рука, большая шмотка. Только барду.'});
item('Foot-Mounted Mace','Ножная булава',4,'none',400,{runAway:-2,desc:'+4. Не занимает рук или слот обувки. −2 к смывке.'});
item('Ghoul Lash','Лич-бич',3,'hand',500,{hands:1,forbids:['Bard'],undeadCombatBonus:3,desc:'+3, одна рука. Барду нельзя. В бою с нежитью ещё +3, однократно на весь бой.'});
item('Vorpal Blade','Ворпал-клинок',3,'hand',400,{hands:1,monsterInitialBonus:{letter:'J',bonus:10},rulesSource:'https://bdm.unb.br/bitstream/10483/6723/6/2011_JuliaCamposMMaia.pdf',rulesNote:'Английская карта на странице PDF 64: одна рука, +10 против названий на J. Русская локализация использует Б; игра последовательно проверяет исходные английские названия.',desc:'+3, одна рука. Ещё +10, если в бою есть монстр, чьё английское название начинается на J. Бонус один на бой.'});
for(const [en,name]of [['Blessed','Благословенный'],['Poisoned','Ядированный']])add(en,name,'special',{deck:'treasures',effect:'ofDoom',bonus:2,desc:'Прикрепи к своей шмотке с боевым бонусом: ещё +2. Усилитель остаётся с этой вещью при передаче и теряется вместе с ней.'});
for(const [en,name,bonus,gold,fire]of [
 ['Monster Chow','Монстрикорм',5,300,false],['Oil of Boiling','Маслёнка-палёнка',3,200,true],
 ['Royal Oil','Царска смазка',3,100,false],['Liquid Wench','Проточная девица',3,400,false]
])add(en,name,'potion',{deck:'treasures',bonus,gold,isItem:true,isPotion:false,...(fire?{fire:true}:{}),desc:`+${bonus} любой стороне одного боя.${fire?' Огненная атака.':''} Одноразовая шмотка. ${gold} золотых.`});
for(const [en,name]of [
 ['Illustrate Your Character (GUAL)','Нарисуй своего персонажа'],["Remember the GM's Birthday (GUAL)",'Вспомни о днюхе мастера'],
 ['Rewrite That Dirty Old Character Sheet (GUAL)','Перепиши старую грязную карточку персонажа'],
 ['Shiny Dice . . . Spinning . . . Spinning . . . (GUAL)','Смотри на кубики…'],
 ['Threaten to Switch Systems (GUAL)','Угрожай сменить систему']
])add(en,name,'level',{deck:'treasures',desc:'Дай 1 уровень любому игроку. Победный уровень не даёт.'});
add('Goldfish','Золотая рыбка','monster',{deck:'doors',power:1,reward:1,levels:1,neverPursues:true,badStuff:[{type:'narrative',text:'Соперники смеются над тобой: даже от золотой рыбки пришлось убегать!'}],desc:'Никого не преследует: смывка автоматическая. Непотребство — насмешки соперников, без потери уровней и карт.'});
add('Rapier Twit','Обнаглый пшиц','monster',{deck:'doors',power:2,reward:1,levels:1,againstClassless:3,badStuff:[{type:'discardHand',count:1}],desc:'+3 против бойцов без класса. Непотребство: сбрось одну карту из руки на свой выбор.'});
for(const [en,name,delta,treasureDelta,extra]of [
 ['Big Honking Sword of Character Whupping','Большой жуткий меч унижения персонажей',10,2,{}],
 ['Underdressed','В неглиже',5,0,{}],
 ['. . . From Hell','…из Ада',5,1,{against:[{identity:'Cleric',bonus:5}]}],
 ['Very Depressed','Крайне подавленный',-5,-1,{}]
])add(en,name,'enhancer',{deck:'doors',delta,treasureDelta,...extra,desc:`${delta>0?'+':''}${delta} к силе одного монстра. Изменение награды: ${treasureDelta>0?'+':''}${treasureDelta} сокровищ (минимум одно).${extra.against?' Ещё +5 против клириков.':''}`});
add('Typographical Error','Типаграфская ошибка','special',{deck:'doors',effect:'typographical',desc:'В бою базовый уровень одного монстра становится 1. Усиления, реакции на бойцов, непотребство и награды сохраняются.'});
add('Curse! Exploding Kneecaps','Проклятие! Наколенный взрыв','curse',{deck:'doors',icon:'curse',desc:'Потеряй 1 уровень. Если надеты колючие коленки или наколенники развода — потеряй их и 2 уровня вместо одного.'});
export const CLERIC_ADDITIONS=[...rows,...CLERIC_MONSTERS,...CLERIC_FINAL];
export const CLERIC_SHARED_NAMES=[
 'Cheat!','Cleric','Dwarf','Elf','Half-Breed','Halfling','Orc',
 'Super Munchkin','Thief','Undead','Warrior','Wizard',
 'Hireling','Loaded Die','Wishing Ring'
];
export function appendClericSharedCards(cards,copies){
 for(const en of CLERIC_SHARED_NAMES){
  if(cards.some(c=>c.set==='cleric'&&c.en===en))continue;
  const original=cards.find(c=>['base','axe'].includes(c.set)&&c.en===en);
  if(!original||!copies.cleric[en])throw Error('Missing shared Clerical Errors rule: '+en);
  cards.push({...structuredClone(original),id:'cleric-copy-'+original.id,set:'cleric',copies:copies.cleric[en],membershipSource:CLERIC_SOURCE,sharedRuleFrom:original.id});
 }
}
