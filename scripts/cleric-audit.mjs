import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {CARDS} from '../public/engine.js';
import {PRINTED_COPIES} from '../public/deck-composition.js';
export async function buildClericAudit(){
 const {sets}=JSON.parse(await readFile(new URL('../reference/core-publisher-lists.json',import.meta.url),'utf8'));
 const source=sets.find(s=>s.id==='cleric'),cards=CARDS.filter(c=>c.set==='cleric');
 const rows=source.groups.flatMap(group=>[...new Set(group.names)].map(en=>{
  const matches=cards.filter(c=>c.en===en),deck=group.section.startsWith('Doors')?'doors':'treasures',printedCopies=group.names.filter(n=>n===en).length;
  if(matches.length>1)throw Error('Duplicate Clerical Errors definition: '+en);
  const card=matches[0];
  if(card?.type==='monster'&&!Array.isArray(card.badStuff))throw Error('Missing Clerical Errors Bad Stuff: '+en);
  if(card?.type==='special'&&!card.effect&&!card.action)throw Error('Missing Clerical Errors special handler: '+en);
  if(card&&(card.deck!==deck||card.copies!==printedCopies||PRINTED_COPIES.cleric[en]!==printedCopies))throw Error('Incorrect Clerical Errors deck or copies: '+en);
  return {en,deck,printedCopies,present:!!card,id:card?.id??null,sharedRuleFrom:card?.sharedRuleFrom??null,rulesStatus:card?.rulesStatus??(card?'not-classified':'missing'),rulesSource:card?.rulesSource??null,description:card?.desc??null,note:card?.rulesNote??null,mechanics:card?Object.fromEntries(Object.entries(card).filter(([key])=>!['id','set','en','name','icon','desc','joke','source','rulesStatus','rulesSource','rulesNote','membershipSource','sharedRuleFrom'].includes(key))):null};
 }));
 if(cards.some(c=>!rows.some(r=>r.en===c.en)))throw Error('Unexpected Clerical Errors card');
 return {updated:'2026-11-21',set:'cleric',edition:'Classic 2010+; existing project rules retained',membershipSource:source.source,stage:rows.every(r=>r.present)?'mechanics-complete':'mechanics-in-progress',expectedUnique:rows.length,expectedCopies:rows.reduce((n,r)=>n+r.printedCopies,0),implementedDefinitions:cards.length,implementedCopies:cards.reduce((n,c)=>n+c.copies,0),missing:rows.filter(r=>!r.present).map(r=>r.en),rows};
}
export async function run(check=false){
 const audit=await buildClericAudit(),text=JSON.stringify(audit,null,2)+'\n',url=new URL('../reference/rules/cleric-implementation.json',import.meta.url);
 if(check){if(await readFile(url,'utf8')!==text)throw Error('Stale Clerical Errors audit')}else await writeFile(url,text);
 console.log(JSON.stringify({definitions:audit.implementedDefinitions,copies:audit.implementedCopies,expected:audit.expectedUnique,missing:audit.missing.length}));
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===fileURLToPath(pathToFileURL(process.argv[1])))await run(process.argv.includes('--check'));
