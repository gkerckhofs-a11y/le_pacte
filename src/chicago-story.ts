import {chicagoBalance} from './chicago-balance.ts';

// Each trigger refers to a resolved public decision. Ties use the organizer's preferences.
// No private objectives, provisional bids, team names or random draws drive the story.
const events = {
 '01.05': [
  ['01.01','contre',5,'Sans arbitre commun, les maisons se disputent déjà la tête du cortège. Le fleuriste attend devant la veuve, cinq couronnes à ses pieds.'],
  ['01.03','pour',3,'Depuis que les cinq financent les rues commerçantes, les photographes les suivent. Ils attendent devant le corbillard de Serra. Le fleuriste arrive avec cinq couronnes.']
 ],
 '01.06': [
  ['01.02','pour',4,'En rangeant les premières contributions au trésor commun, Nino découvre trois clés sous le tiroir du coffre. Une note de Serra interdit de les laisser en une seule main.'],
  ['01.01','pour',2,'Le Conseil des cinq vient de recevoir la succession de Serra. Dans le coffre, il trouve trois clés. À qui confier les secrets du défunt ?']
 ],
 '02.04': [
  ['02.03','pour',5,'Les nouvelles salles reliées par les caves attendent leurs caisses. La livraison de l’Est est incomplète. Le fournisseur réclame un supplément avant l’aube.'],
  ['01.04','pour',3,'Le Raven Club est ouvert et son cellier se vide. Des caisses manquent à la livraison de l’Est. Le fournisseur exige un supplément.']
 ],
 '02.05': [
  ['02.02','contre',5,'Depuis que le registre circule aux archives, le Chronicle cite des intermédiaires jusque-là inconnus. Le rédacteur en chef attend une réponse avant la prochaine édition.'],
  ['01.03','pour',4,'Le Chronicle a recoupé la liste des mécènes de la mairie avec celle des patrons de cabarets. Les cinq font la une. La prochaine édition part ce soir.']
 ],
 '02.06': [
  ['01.03','contre',4,'Après le refus de financer les rues, le maire revient par la petite porte. Il offre une loge aux mécènes du théâtre. Les associations ouvrières sollicitent les mêmes fonds.'],
  ['02.01','pour',3,'L’accord des dockers a donné des idées aux associations ouvrières. Leur demande arrive le même jour que celle du théâtre municipal. Les fonds ne suffiront pas pour les deux.']
 ],
 '03.01': [
  ['02.01','contre',5,'Les dockers ont repris le travail sans garanties. Une valise de bordereaux disparaît sur les quais. Cette fois, quand le contremaître interroge les équipes, personne ne répond.'],
  ['02.04','contre',4,'Le fournisseur réclame toujours son argent. La valise qui contenait les bordereaux de la livraison vient de disparaître au port. Chacun cherche déjà un responsable.']
 ],
 '03.03': [
  ['02.05','pour',5,'Les inspecteurs ont souligné les adresses citées dans la réponse au Chronicle. Dimanche, ils ont fait fermer plusieurs salles avant minuit. Une nouvelle tournée est annoncée.'],
  ['01.04','pour',3,'La file devant le Raven Club a attiré les inspecteurs. Dimanche, ils ont fermé plusieurs salles plus tôt. Les patrons redoutent leur prochaine tournée.']
 ],
 '03.06': [
  ['02.04','pour',5,'Le supplément payé au fournisseur de l’Est a fait le tour des comptoirs. Un émissaire de New York propose des tarifs stables en échange d’un partage des marchés.'],
  ['02.03','contre',3,'La fermeture des caves a laissé des rues sans fournisseur. Un émissaire de New York propose de se partager les marchés et de ne plus se faire concurrence.']
 ],
 '04.04': [
  ['04.02','pour',5,'Les trois salles du West End viennent de rejoindre le réseau. Leur première livraison est bloquée dans un train disparu depuis trois jours. Qui recevra les dernières caisses ?'],
  ['03.06','contre',3,'Depuis le refus de l’accord avec New York, les livraisons sont irrégulières. Un train manque depuis trois jours. Les stocks ne suffiront pas pour toutes les salles.']
 ],
 '04.05': [
  ['02.05','contre',5,'Les cinq avaient gardé le silence. Le Chronicle a poursuivi seul son enquête. Son directeur pose aujourd’hui un dossier sur la table et propose un dernier droit de réponse.'],
  ['03.04','pour',4,'Une photo de la délégation chez le juge Callahan ouvre le dossier du Chronicle. Plusieurs responsables y sont mis en cause. Le directeur leur accorde un droit de réponse.'],
  ['04.01','contre',2,'Le Conseil a classé la lettre anonyme. Une copie est arrivée au Chronicle. Le journal a monté un dossier et propose un droit de réponse.']
 ],
 '04.06': [
  ['03.01','contre',5,'Depuis qu’une seule maison a porté le blâme de la valise disparue, deux invitations au banquet de Serra sont restées sans réponse. On commence à retirer les couverts.'],
  ['04.03','contre',4,'Les patrons se déchirent sur les tarifs des chauffeurs. Deux maisons ont renvoyé leurs invitations au banquet annuel. Le maître d’hôtel demande combien de couverts dresser.']
 ],
 '05.04': [
  ['03.05','contre',5,'Depuis le refus de la caisse commune, les veuves du port écrivent à la fille de Serra. Elle apporte la dernière lettre de son père, qui demandait de veiller sur les anciens et leurs proches.'],
  ['04.04','contre',3,'Les petites salles ont gardé le souvenir des stocks réservés aux plus riches. La fille de Serra lit une lettre où son père demande de penser à ceux qui ont porté les affaires.']
 ],
 '05.05': [
  ['01.06','pour',5,'Les trois gardiens réunissent enfin les clés de Serra. Elles ouvrent un coffret contenant son livre noir. À chaque page, une promesse en contredit une autre.'],
  ['03.02','contre',4,'Nino n’a jamais pu rapprocher les bilans des cabarets. Il vient de retrouver le livre personnel de Serra. Les mêmes recettes y sont promises à plusieurs maisons.'],
  ['05.01','pour',2,'Le serment vient d’être réaffirmé. Dans la reliure, un reçu conduit au livre noir de Serra. Les engagements pris envers les cinq maisons se contredisent.']
 ],
 '05.06': [
  ['04.06','contre',5,'La photo des chaises vides au banquet est encore sur la table. À la veille de la Commission, un dernier plan d’expansion attend les cinq. Sont-ils encore prêts à le porter ensemble ?'],
  ['05.02','contre',4,'Les excédents ont été distribués. À la veille de l’élection, les cinq peuvent les engager dans de nouvelles affaires ou resserrer leurs liens autour d’un projet commun.']
 ]
};

const bridges = {
 '02.02': ['01.06','contre','Parmi les dossiers ouverts avec les clés de Serra, un registre rassemble les noms de tous les intermédiaires. Faut-il protéger ces noms ou garder la liste à portée des cinq ?'],
 '03.02': ['01.02','pour','Nino a posé les contributions à la réserve à côté des bilans des cabarets. Les chiffres ne collent pas. Il réclame une méthode de contrôle commune.'],
 '03.05': ['02.01','pour','Deux accidents ont endeuillé le port. Les dockers montrent l’accord signé par les cinq. Il promet une protection aux proches. Reste à décider qui la financera.'],
 '04.01': ['02.02','pour','Malgré le code de confidentialité, une lettre accuse un membre du Conseil d’avoir monnayé des secrets communs. Elle ne contient aucune preuve.'],
 '04.02': ['03.03','contre','Depuis le déplacement des activités, le West End accueille une partie des soirées de Chicago. Trois salles y sont à vendre. Les cinq pourraient enfin y posséder leurs propres murs.'],
 '05.01': ['04.01','pour','La procédure disciplinaire est encore sur la table quand un ancien de la maison Serra apporte le premier serment des cinq. Ses clauses de fidélité et de secret sont plus sévères encore.'],
 '05.02': ['03.02','pour','Le dernier contrôle des comptes fait apparaître un excédent. Nino attend les instructions des cinq avant de remettre les livres au prochain Parrain.']
};

const alias = id=>'CN_'+id.replace('.','_');
const crises=[['01.01','01.05','01.06'],['02.04','02.05','02.06'],['03.01','03.03','03.06'],['04.04','04.05','04.06'],['05.04','05.05','05.06']];
const fields=['PRO','POL','EMP','UNI','DIS'];
const impact=id=>chicagoBalance[id][0];
const count=(ids,key)=>ids.filter(id=>Object.hasOwn(impact(id),key)).length;
const spread=ids=>{
 const counts=fields.map(key=>count(ids,key));
 return Math.max(...counts)-Math.min(...counts);
};

// At most 3^5 schedules. Each has the same 15 pivots, with 9 opportunities
// per gauge. Only the crisis slots can change the difference between families.
export function chicagoPaths(preferred) {
 let paths=[[]];
 for(const group of crises){
  const n=group.filter(id=>preferred.includes(id)).length;
  const variants=n===0?[[]]:group.map(id=>n===1?[id]:group.filter(other=>other!==id));
  paths=paths.flatMap(path=>variants.map(ids=>[...path,...ids]));
 }
 // The vacancy opens a long first chapter. A single slot is reserved for its consequences.
 const opening=preferred.filter(id=>crises[0].includes(id)).length===2;
 paths=paths.filter(path=>path.includes('01.01')===opening);
 const limit=Math.max(2,Math.min(...paths.map(spread)));
 return paths.filter(path=>spread(path)<=limit);
}

function trigger(id, decisions) {
 return events[id]?.find(([from,side])=>decisions.get(alias(from))===side);
}

export function nextChicagoScene(s) {
 const story=s.scenario.chicago.story;
 const decisions=new Map(s.revealedHistory.map(h=>[h.id,h.winner]));
 for(const d of s.scenario.dilemmas){
  if(decisions.has(d.id))continue;
  const id=d.sourceId,group=crises[d.chapter-1];
  if(story.mode==='adaptive' && group.includes(id)){
   const chapter=String(d.chapter).padStart(2,'0');
   if(!story.selected[chapter]){
    // Wait until after the first three pivots to choose the second funeral scene.
    if(id==='01.01' && story.opening) return d.id;
    if(id==='01.01')continue;
    const schedules=chicagoPaths(story.preferred).filter(path=>
     Object.values(story.selected).flat().every(chosen=>path.includes(chosen)));
    const score=path=>path.filter(x=>group.includes(x)).reduce((sum,x)=>
     sum+10*(trigger(x,decisions)?.[2]??0)+(story.preferred.includes(x)?1:0),0);
    const chosen=schedules.sort((a,b)=>score(b)-score(a))[0];
    if(!chosen)throw new Error('Aucun parcours de crises compatible.');
    story.selected[chapter]=chosen.filter(x=>group.includes(x));
   }
   if(!story.selected[chapter].includes(id))continue;
  }
  const link=bridges[id];
  const intro=trigger(id,decisions)?.[3]??(link&&decisions.get(alias(link[0]))===link[1]?link[2]:null);
  if(intro){
   d.public_text=intro+'\n\n'+d.tension;
   d.callback=intro;
  }
  return d.id;
 }
 return null;
}
