import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chicagoBalance,balancedChicagoScene} from '../src/chicago-balance.ts';
import {chicagoPaths,nextChicagoScene} from '../src/chicago-story.ts';
import {chicagoPlan,prepareCosaNostra} from '../server/cosa-nostra-preparation.ts';
import {chicagoSessionPreview} from '../server/cosa-nostra-session.ts';
import {createNarrativeSession,applyNarrativeCommand,narrativeView} from '../src/founders-live.ts';
import {fixture} from './helpers/chicago.mjs';

const gauges=['PRO','EMP','POL','UNI','DIS'];
const all=Object.keys(chicagoBalance).sort();
const crises=[['01.01','01.05','01.06'],['02.04','02.05','02.06'],['03.01','03.03','03.06'],['04.04','04.05','04.06'],['05.04','05.05','05.06']];
const pivots=all.filter(id=>!crises.flat().includes(id));
const standard=crises.flatMap(group=>group.slice(0,2));
const fields=id=>chicagoBalance[id][0];
const scenarios=crises.reduce((paths,group)=>paths.flatMap(p=>[[],...group.map(id=>[id]),...group.map(id=>group.filter(x=>x!==id))].map(group=>[...p,...group])),[[]]);
const occurrences=ids=>gauges.map(g=>ids.filter(id=>fields(id)[g]).length);
const alias=id=>'CN_'+id.replace('.','_');

test('Chicago · 16 807 sélections, chaque jauge intervient au moins une fois sur quatre, y compris aux bornes',()=>{
 assert.equal(scenarios.length,16807);
 assert.deepEqual(occurrences(all),Array(5).fill(18));
 assert.deepEqual(occurrences(pivots),Array(5).fill(9));
 assert.deepEqual(occurrences([...pivots,...standard]),Array(5).fill(15));
 for(const g of gauges)assert.equal(pivots.filter(id=>fields(id)[g]===6).length,3);
 const masks={};
 for(const id of all){
  const scene=balancedChicagoScene({id,options:[{choice:'CONTRE'},{choice:'POUR'}]},Object.fromEntries(gauges.map(k=>[k,k])));
  const [no,yes]=scene.options;
  assert.equal(yes.public_trends.length,3);
  assert.equal(no.public_trends.length,3);
  for(const option of scene.options){
   assert.ok(option.public_trends.some(t=>t.direction==='↑')&&option.public_trends.some(t=>t.direction==='↓'));
   for(const t of option.public_trends)assert.equal(t.direction,option.effects[t.gauge]>0?'↑':'↓');
  }
  masks[id]=0;
  for(const [g,x] of Object.entries(yes.effects)){
   assert.equal(no.effects[g],-x);
   for(const start of [0,50,100]){
    const after=delta=>Math.min(100,Math.max(0,start+delta));
    assert.notEqual(after(x),after(-x));
   }
   masks[id]|=1<<gauges.indexOf(g);
  }
 }
 for(const plan of scenarios){
  const sequence=[...pivots,...plan].sort();
  for(let i=3;i<sequence.length;i++){
   const cover=masks[sequence[i]]|masks[sequence[i-1]]|masks[sequence[i-2]]|masks[sequence[i-3]];
   if(cover!==31)assert.fail('Jauge absente · '+sequence.slice(i-3,i+1).join(', '));
  }
 }
});

test('Chicago · les 243 formats dynamiques gardent le rythme et deux occasions d’écart au plus',()=>{
 for(let n=0;n<243;n++){
  const plan=crises.flatMap((group,k)=>group.slice(0,Math.floor(n/3**k)%3));
  const opening=plan.includes('01.05');
  const alternatives=chicagoPaths(plan).filter(path=>path.includes('01.01')===opening);
  assert.ok(alternatives.length);
  for(const path of alternatives){
   for(const group of crises)assert.equal(path.filter(x=>group.includes(x)).length,plan.filter(x=>group.includes(x)).length);
   const counts=occurrences([...pivots,...path]);
   assert.ok(Math.max(...counts)-Math.min(...counts)<=2);
  }
 }
});

function route(preferred, decide){
 const opening=preferred.filter(x=>crises[0].includes(x)).length===2;
 const story={mode:'adaptive',preferred,opening,selected:{}};
 let s={scenario:{chicago:{story},dilemmas:all.map(sourceId=>({id:alias(sourceId),sourceId,chapter:Number(sourceId.slice(0,2)),tension:'Enjeu'}))},revealedHistory:[]};
 let next=opening?'01.01':'01.02';
 const sequence=[],echoes=[];
 while(next){
  assert.ok(!sequence.includes(next)&&sequence.length<25);
  sequence.push(next);
  const scene=s.scenario.dilemmas.find(x=>x.sourceId===next);
  if(scene.callback)echoes.push([next,scene.callback]);
  s.revealedHistory.push({id:alias(next),winner:decide(next)});
  s=JSON.parse(JSON.stringify(s));
  const id=nextChicagoScene(s);
  next=s.scenario.dilemmas.find(d=>d.id===id)?.sourceId;
 }
 assert.deepEqual(sequence,[...sequence].sort());
 assert.deepEqual(sequence.filter(x=>pivots.includes(x)),pivots);
 assert.equal(sequence.length,15+preferred.length);
 return {sequence,echoes};
}
test('Chicago · même rythme, deux histoires différentes et aucun rappel d’une crise non jouée',()=>{
 const a=route(standard,()=> 'pour'),b=route(standard,()=> 'contre');
 assert.notDeepEqual(a.sequence,b.sequence);
 assert.ok(a.echoes.some(([id,t])=>id==='03.02'&&t.includes('réserve')));
 assert.ok(!b.echoes.some(([id,t])=>id==='03.02'&&t.includes('réserve')));
 const short=route([],()=> 'contre');
 assert.ok(!short.echoes.some(([,t])=>t.includes('clés')));
 for(let n=0;n<243;n++)route(crises.flatMap((group,k)=>group.slice(0,Math.floor(n/3**k)%3)),id=>Number(id.at(-1))%2?'contre':'pour');
});

const org={id:'regie',role:'organizer'},ids=['A','B','C','D','E'];
function game(campaign,mode='legacy'){
 const {preview,names}=chicagoSessionPreview(prepareCosaNostra(campaign),[2,2,2,2,2],mode);
 let s=createNarrativeSession(preview,{id:'cd'.repeat(12),ownerId:'regie',code:'CN123',title:'Chicago',names,now:1});
 return {get s(){return s;},view:family=>narrativeView(s,family?{role:'team',family}:{role:'public'}),
  cmd(kind,data={},family){
   s=applyNarrativeCommand(s,family?{role:'team',family}:org,{kind,data,expectedRevision:s.revision},s.updatedAt+1);
  }};
}

test('Chicago · urne jusqu’à la proclamation, cinq affiches selon la famille d’origine même renommée',()=>{
 const files=new Set();
 for(const winner of ids){
  const campaign=fixture();
  campaign.metadata.family_objectives.reverse();
  const g=game(campaign);
  g.cmd('setIdentity',{name:'Les Invités',color:g.s.colors[winner]},winner);
  const house=g.s.scenario.chicago.ambitions[winner].family;
  assert.equal(g.view().commissionImage,null);
  g.cmd('requestChicagoFinale',{confirm:true});
  const voting=g.view().commissionImage.url;
  assert.match(voting,/commission-scrutin.webp$/);
  files.add(voting);
  g.cmd('openChicagoBallot');
  for(const id of ids){
   assert.equal(g.view(id).commissionImage.url,voting);
   g.cmd('castChicagoBallot',{round:1,candidate:id===winner?ids.find(i=>i!==id):winner},id);
  }
  g.cmd('closeChicagoBallot');
  assert.equal(g.view().succession.stage,'sealed');
  assert.equal(g.view().commissionImage.url,voting);
  assert.equal(g.view().finalResults,null);
  g.cmd('revealChicago');
  const image=g.view().commissionImage;
  assert.equal(image.url,'/assets/chicago/v3/commission-'+house.toLowerCase()+'.webp');
  assert.match(image.alt,/Les Invités/);
  assert.deepEqual(g.view('B').commissionImage,image);
  assert.deepEqual(narrativeView(g.s,org).commissionImage,image);
  files.add(image.url);
 }
 assert.equal(files.size,6);
 for(const file of files)assert.equal(readFileSync(new URL('../public'+file,import.meta.url)).toString('ascii',8,12),'WEBP');
});

test('Chicago · un autre scénario ne peut pas recevoir ces événements par erreur',()=>{
 const campaign=fixture();
 campaign.dilemmas[0].title='Une autre histoire';
 assert.ok(!chicagoPlan(prepareCosaNostra(campaign)).storyEdition);
 assert.throws(()=>game(campaign,'adaptive'),/édition/);
 assert.equal(game(campaign).s.scenario.chicago.story,undefined);
});

if(process.env.COSA_NOSTRA_TEST_CAMPAIGN)for(const mode of ['fixed','adaptive']){
 test('Chicago · 25 Conseils de la campagne privée, reprise et succession · '+mode,()=>{
  const g=game(fixture(),mode);
  g.cmd('start');
  for(let n=0;n<25;n++){
   assert.equal(g.s.phase,'PRESENTATION');
   const d=g.view().dilemma;
   assert.equal(d.public_text,g.view('A').dilemma.public_text);
   assert.equal(d.outcomes,undefined);
   if(n===10){
    g.cmd('endSitting');g.cmd('resumeSitting');assert.deepEqual(g.view().dilemma,d);
   }
   g.cmd('next');g.cmd('beginVote');
   const side=n%3?'pour':'contre';
   while(g.s.game.vote){
    const v=g.s.game.vote,id=v.turn;
    if(v.phase==='await_moderator')g.cmd('resolveTie',{winner:side},g.s.game.moderator);
    else if(v.phase==='await_leader')g.cmd('chooseLeader',{family:v.pendingLeaderChoices[0]},g.s.game.moderator);
    else g.cmd('vote',v.choices[id]?{kind:'maintien'}:g.s.game.families[id].power?{kind:side,amount:1}:{kind:'passe_pouvoir'},id);
   }
   assert.equal(g.s.phase,'REVEALED');
   const view=g.view();
   assert.equal(view.reveal.nextId,undefined);
   assert.equal(view.history.at(-1).nextId,undefined);
   assert.equal(view.reveal.effects.length,3);
   for(const e of view.reveal.effects) assert.ok(d.publicOptions[view.reveal.winner].trends.some(t=>t.name===view.skin.labels.resources[e.indicator]&&t.direction===(e.value>0?'↑':'↓')));
   assert.equal(narrativeView(g.s,org).chicagoNext===null,n===24);
   g.cmd('next');
  }
  assert.equal(g.s.phase,'SUCCESSION');
  assert.equal(new Set(g.s.game.history.map(x=>x.id)).size,25);
  for(const row of g.s.succession.frozen.scores)assert.equal(row.pivots.length,3);
 });
}
