import {activeFounders} from './founders.ts';
import {averageIndicators} from './founders-scoring.ts';
import {hotspringScores,autonomyIndex,hotspringTrajectoryTarget,HOTSPRING_INDICATORS} from './hotspring-scoring.ts';
import {cinemaChapterTitle,cinemaSimulations,describeCinemaCity,selectCinemaView} from './hotspring-cinema.ts';
import {hotspringLandscape} from './hotspring-landscape.ts';
import art from '../content/hotspring-art-index-v1.json' with {type:'json'};

export const HOTSPRING_ID='les-colons-de-hotspring';
export {HOTSPRING_INDICATORS};
const hotspringSchemas={1:'1.0.0',2:'1.1.0',3:'1.2.0'};
export const isHotspring=s=>s.scenario?.scenario?.id===HOTSPRING_ID&&Object.hasOwn(hotspringSchemas,s.campaign?.version);
export const isManualHotspring=s=>isHotspring(s)&&s.campaign.version===3;
const cityLabels={economie:'Économie',ecologie:'Écologie',securite:'Sécurité',demographie:'Démographie',bien_etre:'Bien-être',stabilite:'Stabilité'};
const check=(ok,message)=>{if(!ok)throw new Error(message);};
const copy=structuredClone;
const sceneKey=(id,side)=>side?id+'_'+side:id;

export function hotspringArt(id,side){
 return copy(art[sceneKey(id,side)]??null);
}

export function validateHotspring(payload){
 const c=payload.campaign;
 if(!c)return [];
 const ds=payload.dilemmas;
 if(payload.scenario?.id!==HOTSPRING_ID||!Number.isInteger(c.version)||!Object.hasOwn(hotspringSchemas,c.version)||ds.length!==32||
   payload.schema_version!==hotspringSchemas[c.version])return ['Version des Colons de Hotspring invalide'];
 if(!c.rules||!c.intros||!c.checkpoints||!c.families||!c.epilogue||
   Object.keys(c.families).length!==5||!Array.isArray(c.charters)||c.charters.map(x=>x?.id).join('')!=='ABCDEF')
  return ['Configuration de la campagne Hotspring invalide'];
 const ids=Array.from({length:30},(_,i)=>'D'+String(i+1).padStart(2,'0')).flatMap(id=>
  ['D14','D26'].includes(id)?[id+'A',id+'B']:[id]);
 if(ids.some((id,i)=>ds[i]?.id!==id||id!=='D30'&&['pour','contre'].some(side=>
  !Array.isArray(c.rules[id]?.tendencies?.[side])||!Array.isArray(c.rules[id]?.markers?.[side]))))
  return ['Embranchements de Hotspring invalides'];
 if(c.version>=2){
  const validEffects=effects=>Array.isArray(effects)&&
   effects.every(e=>e&&HOTSPRING_INDICATORS.includes(e.indicator)&&e.operation==='delta'&&Number.isInteger(e.value)&&Math.abs(e.value)>=1&&Math.abs(e.value)<=3)&&
   new Set(effects.map(e=>e.indicator)).size===effects.length;
  if(ds.some(d=>['pour','contre'].some(side=>!validEffects(d.outcomes?.[side]?.effects)))||
     c.charters.some(charter=>!validEffects(charter.effects)||charter.effects.length<2||charter.effects.length>4))
   return ['Effets des dilemmes ou chartes de Hotspring invalides'];
  if(new Set(Object.values(c.families).map(f=>f.trajectory)).size!==5||
     Object.values(c.families).some(f=>!HOTSPRING_INDICATORS.includes(f.trajectory)))
   return ['Les cinq familles doivent avoir une trajectoire fondamentale distincte'];
 }
 return [];
}

export function calculateHotspringStability(city){
 return averageIndicators(HOTSPRING_INDICATORS.map(key=>city[key]));
}

const stabilityStates=['Ville condamnée','Ville fantôme','Ville en perdition','Ville en crise',
 'Équilibre précaire','Ville stable','Ville en développement','Ville prospère','Ville florissante',
 'Grande cité de l’Ouest','Légende de la frontière'];
export function hotspringStabilityLabel(stability){
 return stabilityStates[Math.floor(stability)];
}

export function hotspringCityIndicators(city){
 if(!Object.hasOwn(city,'bien_etre'))return {...city};
 return Object.fromEntries([...HOTSPRING_INDICATORS.map(key=>[key,city[key]]),['stabilite',calculateHotspringStability(city)]]);
}

function checkpointChanges(before,after){
 const keys=Object.keys(after).filter(key=>key!=='stabilite');
 return hotspringCityIndicators(Object.fromEntries(keys.map(k=>[k,after[k]-before[k]])));
}

export function createHotspringState(city,crisisMode='standard',presentationSeconds=35,version=1){
 check(['standard','extended'].includes(crisisMode),'Rythme des crises invalide');
 check(Number.isInteger(presentationSeconds)&&presentationSeconds>=5&&presentationSeconds<=7200,'Lecture : de 5 à 7200 secondes');
 return {version,chapter:1,trust:0,markers:[],initialCity:copy(city),checkpoints:[],completedChapters:[],
  playedCrises:[],crisesThisSitting:0,crisisMode,presentationSeconds,interlude:null,suspension:null,
  publicRanking:null,qualification:null,finalists:null,charter:null,interludeHistory:[]};
}

export function crisisCandidates(s){
 const c=s.campaign,m=new Set(c.markers),h=id=>m.has(id),n=(...ids)=>ids.filter(h).length;
 const fireBefore=2*n('CONSTRUCTION_SERREE')+n('GRAND_SALOON','SCIERIE_INTENSIVE','QUARTIER_PROVISOIRE');
 const fire=fireBefore-2*n('REGLEMENT_INCENDIE')-n('EAU_COMMUNALE');
 const health=2*n('DECHETS_LIBRES')+n('VILLE_BASSE','EAU_PRIVEE','QUARTIER_PROVISOIRE','ABATTOIR_CENTRAL','GRANDE_MINE')-
  2*n('ASSAINISSEMENT')-n('DISPENSAIRE','EAU_COMMUNALE','QUARTIER_PLANIFIE');
 const low=h('VILLE_BASSE');
 const water=low
  ?1+n('QUARTIER_PROVISOIRE','CENTRE_PRIVE','ABATTOIR_CENTRAL')-n('ASSAINISSEMENT','QUARTIER_PLANIFIE','MARSHAL','ALLIANCE_VALLEE')
  :1+n('EAU_PRIVEE','GRANDE_MINE','ABATTOIR_CENTRAL')-n('EAU_COMMUNALE','ALLIANCE_VALLEE','CHEMIN_DE_FER');
 const mine=2+n('SCRIP','SANS_MEDECIN','FINANCEMENT_PONCTUEL');
 const bank=2+n('CENTRE_PRIVE','SPECULATION_ACTIVE','DETTE_OUVRIERE','GRANDE_MINE','CHEMIN_DE_FER','FINANCEMENT_PONCTUEL','SECURITE_MINIERE','REPRISE_IMMEDIATE')+
  2*n('CENTRE_BRULE');
 const report=[
  {id:'D24',risk:fire,available:fire>=2,contained:fireBefore>=2&&h('REGLEMENT_INCENDIE')&&h('EAU_COMMUNALE'),reason:'Densité des bâtiments, bois et moyens de lutte contre le feu.'},
  {id:'D25',risk:health,available:health>=2,reason:'Rejets, eau, logement et services sanitaires.'},
  {id:low?'D26A':'D26B',risk:water,available:water>=2,reason:low?'Ville basse : exposition des terrains et moyens d’évacuation.':'Ville haute : demandes en eau et ravitaillement.'},
  {id:'D27',risk:mine,available:h('GRANDE_MINE'),reason:h('GRANDE_MINE')?'Grande mine, conditions de travail et moyens de secours.':'Grande mine absente.'},
  {id:'D28',risk:bank,available:h('BANQUE_CREDIT'),reason:h('BANQUE_CREDIT')?'Banque ouverte : hypothèques, dépendances et pertes récentes.':'Banque absente.'}
 ];
 return report.map(entry=>({...entry,played:c.playedCrises.includes(entry.id),
  available:entry.available&&!entry.contained&&!c.playedCrises.includes(entry.id)}));
}

export function availableCharters(s){
 const m=new Set(s.campaign.markers),n=(...ids)=>ids.filter(id=>m.has(id)).length;
 return s.scenario.campaign.charters.filter(({id})=>{
  switch(id){
   case 'D':return n('MARSHAL','ASSAINISSEMENT','IMPOT_LOCAL','REGLEMENT_INCENDIE','QUARTIER_PLANIFIE','CONSEIL_ELU')>=3;
   case 'E':return m.has('ACCORD_RESPECTE')&&n('COMPTOIR_COMMUN','ALLIANCE_VALLEE')>0&&s.campaign.trust>0&&!n('HOSTILITE_OUVERTE','ACCORD_ROMPU');
   case 'F':return m.has('EAU_COMMUNALE')&&s.game.city.ecologie>=6&&n('COUPE_REGULEE','ABATTOIR_ELOIGNE','ASSAINISSEMENT','QUARTIER_PLANIFIE','REGLEMENT_INCENDIE')>=2;
   default:return true;
  }
 });
}

export function hotspringSupports(s,family,choice){
 check(s.phase==='CHARTER_SUPPORT','Qualification des chartes fermée');
 const q=s.campaign.qualification;
 check(activeFounders(s.game).includes(family)&&!Object.hasOwn(q.supports,family),'Cette famille a déjà soutenu une charte');
 check(q.candidates.includes(choice),'Charte indisponible dans ce tour');
 q.supports[family]=choice;
 if(Object.keys(q.supports).length<activeFounders(s.game).length)return false;
 const points=id=>Object.values(q.supports).filter(x=>x===id).length;
 const entries=q.candidates.map(id=>({id,points:points(id)})).sort((a,b)=>b.points-a.points);
 q.rounds.push({number:q.round,totals:Object.fromEntries(entries.map(e=>[e.id,e.points])),supports:copy(q.supports)});
 const slots=2-q.qualified.length,cutoff=entries[slots-1].points;
 q.qualified.push(...entries.filter(e=>e.points>cutoff).map(e=>e.id));
 const tied=entries.filter(e=>e.points===cutoff).map(e=>e.id);
 if(tied.length===2-q.qualified.length){
  q.qualified.push(...tied);
  s.campaign.finalists=[...q.qualified];
  return true;
 }
 // The legacy engine carries no public prestige ledger. Equal prestige leaves a runoff.
 q.candidates=tied;q.supports={};q.round++;
 return false;
}

function trustDelta(id,side,m){
 const forVote=side==='pour',agreement=m.has('ACCORD_RIVIERE');
 switch(id){
  case 'D09':return forVote?2:-2;
  case 'D10':return forVote?(agreement?-2:-1):(agreement?1:0);
  case 'D11':return forVote?2:-1;
  case 'D12':return forVote?-1:0;
  case 'D13':return forVote?3:-3;
  case 'D14A':return forVote?2:-2;
  case 'D14B':return forVote?2:-3;
  case 'D19':return forVote?(agreement||m.has('COMPTOIR_COMMUN')?-1:0):(agreement?1:0);
  default:return 0;
 }
}

export function hotspringOutcome(s,d,side){
 const c=s.campaign;
 if(d.id==='D30'){
  const charter=s.scenario.campaign.charters.find(x=>x.id===c.finalists[side==='pour'?0:1]);
  c.charter=charter.id;
  c.markers.push(charter.marker);
  return {narration:charter.narration,effects:copy(charter.effects),next_id:null,
   chronicle:{title:charter.title,summary:charter.narration},visual:hotspringArt('charter_'+charter.id.toLowerCase())};
 }
 const m=new Set(c.markers),h=id=>m.has(id),n=(...ids)=>ids.filter(h).length,yes=side==='pour',expanded=c.version>=2;
 const rule=s.scenario.campaign.rules[d.id],outcome=copy(d.outcomes[side]);
 const values=Object.fromEntries(outcome.effects.map(e=>[e.indicator,e.value]));
 switch(d.id){
  case 'D05':
  case 'D07':if(yes)values.economie=h('CENTRE_PRIVE')?-2:-1;break;
  case 'D16':if(yes)values.economie=h('CHEMIN_DE_FER')?3:2;break;
  case 'D17':if(!yes)values.economie=h('CENTRE_PRIVE')?-2:-1;break;
  case 'D19':if(yes&&h('CHEMIN_DE_FER')&&h('PASSAGE_DIRECT'))values.economie++;break;
  case 'D21':if(!expanded&&yes&&h('POSTE_TERRITORIAL'))values.securite++;break;
  case 'D22':
   if(yes)values.economie=h('CENTRE_PRIVE')?-3:expanded||n('RESERVES_PUBLIQUES','QUARTIER_PLANIFIE')?-1:-2;
   break;
  case 'D24':
   if(n('REGLEMENT_INCENDIE','EAU_COMMUNALE'))values[yes?'demographie':'economie']++;
   break;
  case 'D25':
   if(yes&&h('DISPENSAIRE')&&h('ASSAINISSEMENT')){values.economie=-1;values.demographie=0;if(expanded)values.bien_etre=0;}
   if(!yes&&n('EAU_COMMUNALE','QUARTIER_PLANIFIE'))values.demographie++;
   break;
  case 'D26A':
   values.demographie=Math.max(expanded?-3:-10,Math.min(0,(values.demographie??0)+
    Math.min(2,n('ASSAINISSEMENT','QUARTIER_PLANIFIE','MARSHAL','ALLIANCE_VALLEE'))-
    Math.min(2,n('QUARTIER_PROVISOIRE','CENTRE_PRIVE','ABATTOIR_CENTRAL'))));
   break;
  case 'D26B':
   if(h('EAU_COMMUNALE')&&h('ALLIANCE_VALLEE')){
    if(expanded)values.bien_etre++;
    else values.demographie++;
   }
   if(!yes&&h('EAU_PRIVEE')&&!expanded)values.securite--;
   break;
  case 'D27':if(yes&&h('SCRIP'))values.economie=-3;break;
  case 'D28':if(yes)values.economie=h('IMPOT_LOCAL')?-1:h('FINANCEMENT_PONCTUEL')?-3:-2;break;
 }
 for(const marker of rule.markers[side])m.add(marker);
 c.markers=[...m];
 c.trust+=trustDelta(d.id,side,m);
 if(/^D2[4-8]/.test(d.id)){
  c.playedCrises.push(d.id);
  c.crisesThisSitting++;
 }
 outcome.effects=Object.entries(values).filter(([,value])=>value!==0).map(([indicator,value])=>({indicator,operation:'delta',value}));
 outcome.next_id=null;
 outcome.visual=hotspringArt(d.id,side);
 return outcome;
}

function crisisReport(s){
 return crisisCandidates(s).filter(r=>r.available).sort((a,b)=>b.risk-a.risk||a.id.localeCompare(b.id));
}

export function campaignNext(s,requested){
 const c=s.campaign,id=s.currentDilemmaId,m=new Set(c.markers);
 if(id==='D30')return {end:true};
 if(['D03','D08','D14A','D14B','D20','D29'].includes(id))return {checkpoint:true};
 if(id==='D12'&&!m.has('ACCORD_RIVIERE')||id==='D13')
  return {id:c.trust>=3||m.has('ACCORD_RESPECTE')?'D14A':'D14B'};
 if(id==='D19'&&!['CHEMIN_DE_FER','GRANDE_MINE'].some(k=>m.has(k)))return {checkpoint:true};

 if(/^D2[3-8]/.test(id)){
  const report=crisisCandidates(s);
  if(report[0].contained&&!report[0].played){
   c.playedCrises.push('D24');
   c.markers.push('INCENDIE_CONTENU','CICATRICES_INCENDIE');
   c.interludeHistory.push('L’eau communale et le règlement coupe-feu ont permis de contenir un incendie.');
  }
  const available=crisisReport(s);
  if(requested!==undefined)check(c.crisisMode==='extended'&&available.some(r=>r.id===requested),'Crise indisponible');
  if(available.length&&(c.crisisMode==='extended'||c.crisesThisSitting<2))return {id:requested??available[0].id};
  if(!c.playedCrises.length)c.interlude='Une année difficile, sans catastrophe majeure.';
  return {checkpoint:true};
 }
 return {id:s.scenario.dilemmas.find(d=>d.id===id).outcomes.pour.next_id};
}

export function campaignCheckpoint(s,now,chapterBonus){
 const c=s.campaign,chapter=c.chapter;
 if(chapter===5&&c.markers.includes('IMPOT_LOCAL')&&!c.markers.includes('SERVICES_MAINTENUS')){
  const count=['ECOLE','DISPENSAIRE','MARSHAL','ASSAINISSEMENT','EAU_COMMUNALE','POSTE_TERRITORIAL','REGLEMENT_INCENDIE'].filter(m=>c.markers.includes(m)).length;
  if(count>=2){
   chapterBonus();
   c.markers.push('SERVICES_MAINTENUS');
   c.interludeHistory.push('Les services publics restent ouverts grâce au budget local. '+(c.version>=2?'Bien-être':'Démographie')+' +1.');
  }
 }
 if(chapter<=5&&!c.completedChapters.includes(chapter))c.completedChapters.push(chapter);
 const definition=s.scenario.campaign.checkpoints[chapter];
 const name=chapter===5?'Hotspring — Veille du conseil':chapter===6?'Hotspring — Gouvernement choisi':'Hotspring — '+definition.title;
 const before=hotspringCityIndicators(c.checkpoints.findLast(p=>p.chapter<chapter)?.city??c.initialCity);
 const city=hotspringCityIndicators(s.game.city);
 const cinema=selectCinemaView({stage:chapter,city,markers:c.markers,playedCrises:c.playedCrises});
 const checkpoint={chapter,name,at:now,city,markers:[...c.markers],trust:c.trust,
  cinemaViewId:cinema.view.id,playedCrises:[...c.playedCrises],
  scores:hotspringScores(s),decisions:s.revealedHistory.filter(h=>h.chapter===chapter).map(h=>h.id),
  changes:checkpointChanges(before,city)};
 c.checkpoints.push(checkpoint);
 c.publicRanking=checkpoint.scores.rows.map(r=>({family:r.family,name:r.name,total:r.total,maximum:r.maximum}));
 return checkpoint;
}

export function startCharter(s){
 const ids=availableCharters(s).map(c=>c.id);
 s.campaign.charterSeed={game:copy(s.game),corrections:copy(s.corrections??[]),markers:[...s.campaign.markers],
  history:copy(s.revealedHistory),offers:copy(s.offers),reveal:copy(s.lastReveal)};
 s.currentDilemmaId='D30';s.lastReveal=null;
 s.campaign.qualification={round:1,candidates:ids,available:ids,supports:{},rounds:[],qualified:[]};
 s.phase='CHARTER_SUPPORT';
}

const publicCharter=({id,title,quote,tendencies})=>({id,title,quote,tendencies});

export function campaignDilemma(s,d){
 if(!['PRESENTATION','NEGOTIATION','COUNCIL','REVEALED','CHARTER_SUPPORT'].includes(s.phase))return null;
 const c=s.campaign;
 let variant=null;
 if(d.id==='D05')variant=c.markers.includes('CENTRE_PRIVE')?'variant_D05_CENTRE_PRIVE':'variant_D05_RESERVES_PUBLIQUES';
 if(d.id==='D20'&&!c.markers.includes('GRANDE_MINE'))variant='variant_D20_CHEMIN_DE_FER';
 const scene=(variant?hotspringArt(variant):null)??hotspringArt(d.id)??{url:null,status:'temporaire',alt:d.title};
 if(d.id==='D30'&&c.finalists){
  const [a,b]=c.finalists.map(id=>publicCharter(s.scenario.campaign.charters.find(x=>x.id===id)));
  return {image:scene,tendencies:{pour:a.tendencies,contre:b.tendencies},
   labels:{pour:a.title,contre:b.title},vote_question:a.quote+'\n'+b.quote};
 }
 const riverContext=d.id==='D10'&&c.markers.includes('EXPANSION_RIVIERE')?
  {public_text:'Les premiers lots ont été délimités près de la rivière. Le sentier reste praticable malgré le refus de réserver un corridor d’usage commun.\n'+d.public_text}:{};
 return {...riverContext,image:scene,tendencies:copy(s.scenario.campaign.rules[d.id]?.tendencies??null)};
}

function relationLabel(trust,markers){
 if(markers.includes('HOSTILITE_OUVERTE'))return 'Hostilité ouverte';
 if(markers.includes('ACCORD_ROMPU'))return 'Accord rompu';
 if(trust>=3)return 'Confiance solide';
 if(trust>=1)return 'Confiance prudente';
 return 'Confiance fragile';
}

function epilogueRecap(s){
 if(s.phase!=='EPILOGUE'||!s.campaign.charter)return [];
 const groups=[
  ['D13','D14A','D14B','D11','D09'],
  ['D16','D15','D17','D18','D19','D05'],
  ['D24','D25','D26A','D26B','D27','D28']
 ];
 return groups.flatMap(ids=>{
  const event=s.revealedHistory.findLast(h=>ids.includes(h.id)&&h.visual?.url);
  return event?[{title:event.chronicle?.title??event.title,visual:copy(event.visual)}]:[];
 });
}

function decisionLabel(s,event){
 const dilemma=s.scenario.dilemmas.find(d=>d.id===event.id);
 return dilemma?.labels?.[event.winner]??event.chronicle?.title??event.title;
}

function cinemaMoment(s,preview=false){
 const c=s.campaign,checkpoints=c.checkpoints,last=checkpoints.at(-1),history=s.revealedHistory;
 const ending=s.phase==='EPILOGUE'||s.phase==='FINISHED';
 const atCheckpoint=s.phase==='CHECKPOINT'||s.phase==='SUSPENDED'&&c.suspension?.phase==='CHECKPOINT';
 const arriving=s.phase==='READY'||s.phase==='INTRO'&&c.chapter===1;
 if(!preview&&!ending&&!atCheckpoint&&!arriving)return null;

 const founded=c.markers.includes('VILLE_BASSE')||c.markers.includes('VILLE_HAUTE');
 const lastVote=history.at(-1);
 const actualChapter=lastVote?.chapter??s.scenario.dilemmas.find(d=>d.id===lastVote?.id)?.chapter??last?.chapter??0;
 const completed=Boolean(c.charter&&history.some(d=>d.id==='D30'));
 const record=!preview&&atCheckpoint?last:null;
 let stage;
 if(ending)stage=completed?7:founded?actualChapter:0;
 else if(preview)stage=atCheckpoint?Math.min(c.chapter+1,7):s.currentDilemmaId==='D30'?7:c.chapter;
 else stage=atCheckpoint?(record?.chapter??c.chapter):0;
 const city=hotspringCityIndicators(record?.city??s.game.city);
 // A saved checkpoint is immutable, including if the organizer subsequently corrects a gauge.
 const markers=record?.markers??c.markers;
 const chapter=Math.min(stage,6);
 const previous=record?checkpoints.at(-2):last;
 const events=record?.decisions?history.filter(d=>record.decisions.includes(d.id)):history;
 const crises=record?.playedCrises??(record?events.filter(d=>/^D2[4-8]/.test(d.id)).map(d=>d.id):c.playedCrises);
 const charter=completed?c.charter:null;
 const savedId=ending?s.narrativeEnding?.cinemaViewId:record?.cinemaViewId;
 const choice=selectCinemaView({stage,city,markers,playedCrises:crises,charter},savedId,preview);
 let decisions=[];
 if(ending){
  // Summarize founding, external relations, and subsequent development across councils.
  const groups=[['D01'],['D13','D14A','D14B','D11','D09'],['D24','D25','D26A','D26B','D27','D28','D19','D18','D17','D16','D15','D04']];
  decisions=groups.map(ids=>history.findLast(d=>ids.includes(d.id))).filter(Boolean);
 }else if(stage){
  decisions=events.filter(d=>d.chapter===chapter&&!(previous?.chapter===chapter&&previous.decisions?.includes(d.id))).slice(-3);
 }
 const governance=markers.includes('CONSEIL_ELU')?'Conseil élu':markers.includes('CONSEIL_FONDATEURS')?'Conseil des Fondateurs':null;
 const stabilityLabel=Number.isFinite(city.stabilite)?hotspringStabilityLabel(city.stabilite):null;
 return {...choice,stage,chapter,chapterTitle:cinemaChapterTitle(stage),title:choice.view.title,
  city,changes:checkpointChanges(hotspringCityIndicators(previous?.city??c.initialCity),city),
  summary:stage?describeCinemaCity(city):'Les premiers chariots arrivent dans la vallée de Hotspring.',
  decisions:decisions.map(d=>decisionLabel(s,d)),stabilityLabel,governance,
  charter:s.scenario.campaign.charters.find(a=>a.id===charter)?.title??null,early:ending&&!completed};
}

export function campaignPresentation(s,privateAudience=false){
 const c=s.campaign,content=s.scenario.campaign;
 const endingScores=privateAudience&&s.phase==='EPILOGUE'?hotspringScores(s,{final:true}):null;
 const checkpoint=c.checkpoints.at(-1);
 const cinema=cinemaMoment(s);
 const yearChapter=cinema?.early?Math.max(cinema.chapter,1):c.chapter;
 const q=c.qualification;
 const summary=s.revealedHistory.slice(-4).map(h=>({id:h.id,title:h.chronicle?.title??h.title,summary:h.narration}));
 const chapterScreen=['CHECKPOINT','SUSPENDED'].includes(s.phase);
 const intro=s.phase==='INTRO'?{...copy(content.intros[c.chapter]),visual:hotspringArt('opening_'+c.chapter)}:null;
 const stopsAtCheckpoint=s.phase==='CHECKPOINT'||c.suspension?.phase==='CHECKPOINT';
 return {
  chapter:c.chapter,version:c.version,cinema,
  year:yearChapter===1?s.scenario.scenario.year:yearChapter===6?s.scenario.scenario.year+21:null,
  ...(endingScores?{epilogueResults:{
   winners:endingScores.winners,
   rows:endingScores.rows.map(({family,name,total,maximum})=>({family,name,total,maximum}))
  }}:{}),
  ...(isManualHotspring(s)?{stabilityLabel:hotspringStabilityLabel(calculateHotspringStability(s.game.city))}:{}),
  familyPitches:s.phase==='READY'?Object.values(content.families).map(f=>({role:f.publicRole,text:f.pitch})):null,relation:c.chapter>=3?relationLabel(c.trust,c.markers):null,
  landscape:hotspringLandscape(s),intro,recap:intro||c.justResumed?summary:[],epilogueRecap:epilogueRecap(s),
  checkpoint:chapterScreen?{title:stopsAtCheckpoint?checkpoint?.name:'Hotspring — Fin de séance',
   ...(c.version>=2?{city:hotspringCityIndicators(stopsAtCheckpoint&&checkpoint?checkpoint.city:s.game.city)}:{}),
   text:stopsAtCheckpoint?content.checkpoints[c.chapter].text:'L’histoire de Hotspring se poursuit…',
   decisions:stopsAtCheckpoint?s.revealedHistory.filter(h=>h.chapter===c.chapter).map(h=>({
    id:h.id,title:h.chronicle?.title??h.title,summary:h.narration})):summary,
   changes:stopsAtCheckpoint&&checkpoint
    ?checkpointChanges(c.checkpoints.findLast(p=>p.chapter<checkpoint.chapter)?.city??c.initialCity,checkpoint.city)
    :{},interlude:c.interlude,
   events:c.chapter===5?copy(c.interludeHistory):[],
   ...(privateAudience?{ranking:copy(c.publicRanking)}:{})}:null,
  qualification:s.phase==='CHARTER_SUPPORT'&&q?{
   round:q.round,candidates:s.scenario.campaign.charters.filter(a=>q.candidates.includes(a.id)).map(publicCharter),
   supports:copy(q.supports),qualified:copy(q.qualified),previous:copy(q.rounds.at(-1)??null)
  }:null,
  archive:s.phase==='FINISHED'?{at:c.archivedAt,charter:c.charter,governance:c.markers.includes('CONSEIL_ELU')?'Conseil élu':c.markers.includes('CONSEIL_FONDATEURS')?'Conseil des Fondateurs':null}:null
 };
}

export function campaignFamily(s,family){
 const index=activeFounders(s.game).indexOf(family);
 const def=Object.values(s.scenario.campaign.families)[index];
 const current=['CHECKPOINT','SUSPENDED','FINISHED'].includes(s.phase);
 const labels=new Map();
 for(const d of s.scenario.dilemmas){
  for(const [side,marks] of Object.entries(s.scenario.campaign.rules[d.id]?.markers??{})){
   for(const m of marks)labels.set(m,d.labels[side]);
  }
 }
 for(const [marker,label] of Object.entries({
  CENTRE_SAUVE:'Sauver le centre',QUARTIERS_SAUVES:'Sauver les quartiers',EPIDEMIE_CONTENUE:'Contenir l’épidémie',
  EVACUATION_ORDONNEE:'Ordonner l’évacuation',SECURITE_MINIERE:'Renforcer la sécurité minière',
  SAUVETAGE_BANQUE:'Sauver la banque',RATIONNEMENT_HABITANTS:'Réserver l’eau aux habitants',
  ACCORD_RESPECTE:'Respecter l’accord de la rivière',ALLIANCE_VALLEE:'Conclure l’alliance de la vallée',
  ENQUETE_CONJOINTE:'Mener une enquête conjointe'
 }))labels.set(marker,label);
 const objectives=def.objectives.map(o=>{
  const options=o.groups.map(group=>group.map(mark=>labels.get(mark)).filter(Boolean).join(' ou '));
  return o.title+' ('+o.required+' choix) — '+options.join(', ')+'.';
 });
 const score=current?(s.finalResults??hotspringScores(s)).rows.find(r=>r.family===family):null;
 const target=hotspringTrajectoryTarget(s.campaign,def.trajectory);
 const indicator=cityLabels[def.trajectory];
 const trajectory=isManualHotspring(s)
  ?'Votre famille donne la priorité à la jauge « '+indicator+' ». Au bilan, vous marquez 2 points si elle est parmi les deux plus élevées, égalités incluses. Sinon, vous marquez 0 point.'
  :def.trajectory==='autonomy'
  ?'Un indice d’autonomie d’au moins '+target+' au bilan vous rapporte 2 points. En dessous, vous marquez 0 point.'
  :target>10
   ?'La jauge « '+indicator+' » a commencé à 10/10. Le seuil de progression est hors d’atteinte et rapporte 0 point.'
   :'La jauge « '+indicator+' » doit atteindre au moins '+target+'/10 au bilan pour vous rapporter 2 points. En dessous, vous marquez 0 point.';
 return {role:def.publicRole,briefing:def.briefing,objectives,
  trajectory,
  score,maySupport:!s.clock?.paused&&s.phase==='CHARTER_SUPPORT'&&!Object.hasOwn(s.campaign.qualification.supports,family)};
}

export function campaignOrganizer(s){
 const c=s.campaign,m=new Set(c.markers);
 return {cinema:{...cinemaMoment(s,true),simulations:cinemaSimulations(hotspringStabilityLabel)},trust:c.trust,markers:[...c.markers],autonomy:autonomyIndex(m),
  crises:c.chapter>=5?crisisCandidates(s):[],crisisMode:c.crisisMode,crisesThisSitting:c.crisesThisSitting,
  mayResumeCrises:s.phase==='CHECKPOINT'&&c.chapter===5&&crisisReport(s).length>0,
  presentationSeconds:c.presentationSeconds,mayCreateVariant:s.phase==='FINISHED'&&Boolean(c.charterSeed),
  progression:[
   {id:'D13',available:m.has('ACCORD_RIVIERE'),reason:m.has('ACCORD_RIVIERE')?'Accord de la rivière conclu.':'Accord de la rivière absent.'},
   {id:c.trust>=3||m.has('ACCORD_RESPECTE')?'D14A':'D14B',available:true,reason:'Confiance et respect de l’accord de la rivière.'},
   {id:'D20',available:m.has('GRANDE_MINE')||m.has('CHEMIN_DE_FER'),reason:m.has('GRANDE_MINE')?'Employeur retenu : grande mine.':m.has('CHEMIN_DE_FER')?'Employeur retenu : compagnie ferroviaire.':'Grande mine et gare absentes.'}
  ],
  checkpoints:c.checkpoints.map(p=>({chapter:p.chapter,name:p.name,at:p.at})),
  scores:s.finalResults?{rows:s.finalResults.rows,winners:s.finalResults.winners}:
   hotspringScores(s,{final:s.phase==='EPILOGUE'||Boolean(c.charter)})};
}

export function campaignEpilogue(s){
 const c=s.campaign,city=s.game.city,e=s.scenario.campaign.epilogue,m=new Set(c.markers);
 const a=s.scenario.campaign.charters.find(x=>x.id===c.charter);
 const gov=m.has('CONSEIL_ELU')?'Le conseil élu gouverne Hotspring.':m.has('CONSEIL_FONDATEURS')?'Le Conseil des Fondateurs reste en place.':null;
 const paragraphs=a?[a.quote,gov,a.narration].filter(Boolean):['Les décisions de cette campagne demeurent inscrites dans Hotspring.'];
 for(const [k,value] of Object.entries(city)){
  const level=k==='bien_etre'?(value<=2?0:value<=4?1:value<=6?2:value<=8?3:4):value<=2?0:value<=4?1:value<=7?2:3;
  paragraphs.push(cityLabels[k]+' — '+e[k][level].label+' ('+value+'/10). '+e[k][level].text);
 }
 if(c.version>=2){
  const stability=calculateHotspringStability(city);
  const summary=['Ville au bord de la rupture','Équilibre fragile','Ville viable','Ville solidement établie','Hotspring durablement prospère et équilibrée'];
  const level=[3,5,7,9].filter(threshold=>stability>=threshold).length;
  paragraphs.push('Stabilité — '+(isManualHotspring(s)?hotspringStabilityLabel(stability):summary[level])+' ('+stability.toFixed(1).replace('.',',')+'/10).');
 }
 const memories=[['VILLE_BASSE','VILLE_HAUTE'],
  ['ACCORD_ROMPU','ACCORD_RESPECTE','CHEMIN_DE_FER','GRANDE_MINE','EAU_COMMUNALE','EAU_PRIVEE'],
  ['CENTRE_BRULE','EPIDEMIE_CONTENUE','FAILLITES_EN_CHAINE','SAUVETAGE_BANQUE','PACTE_VALLEE_FINAL','CHARTE_FRONTIERE_LIBRE']];
 for(const group of memories){
  const marker=group.find(x=>m.has(x));
  if(marker)paragraphs.push(e.memories[marker]);
 }
 const {economie,ecologie,securite,demographie}=city;
 const matches=[economie>=8&&ecologie<=3,economie<=3&&ecologie>=7,demographie>=8&&securite<=3,
  securite>=8&&m.has('CONSEIL_FONDATEURS'),demographie<=3&&economie>=7,c.trust>=3&&!m.has('PACTE_VALLEE_FINAL'),
  ecologie<=2&&m.has('EAU_PRIVEE'),securite<=2&&m.has('CHARTE_FRONTIERE_LIBRE')];
 const cross=matches.indexOf(true);
 if(cross>=0)paragraphs.push(e.cross[cross]);
 paragraphs.push(e.closing,'Qu’avez-vous fait de Hotspring ?');
 return {title:a?.title??'Épilogue de Hotspring',paragraphs,city:hotspringCityIndicators(city),cinemaViewId:cinemaMoment(s).view.id};
}

export function campaignResults(s){
 const scores=hotspringScores(s,{final:true});
 return {...scores,kind:'hotspring-results-v1',text:s.scenario.campaign.epilogue.revealText,
  rows:scores.rows.map(r=>({...r,briefing:campaignFamily(s,r.family).briefing,objectives:campaignFamily(s,r.family).objectives}))};
}
