import {roleLabel} from './founders-role-badges.js';
import {teamLabel} from './founders-identity.js';
export const validNarrativeSession=id=>typeof id==='string'&&/^[a-f0-9]{24}$/.test(id);
export function councilGuidance(s){
 const name=id=>teamLabel(s,id);
 if(s.campaign){
  const phases={
   READY:{step:2,title:'Préparez les cinq familles',hint:'Distribuez les QR vérifiés, ouvrez la projection puis lancez le prologue.'},
   INTRO:{step:3,title:'Lisez l’ouverture',hint:'Présentez ensuite le premier dilemme du chapitre.'},
   PRESENTATION:{step:3,title:'Lisez le dilemme et la question',hint:'Les équipes voient les tendances. Ouvrez les négociations quand le groupe est prêt.'},
   CHECKPOINT:{step:3,title:'Le chapitre est sauvegardé',hint:'Lisez le bilan, puis poursuivez la campagne ou sauvegardez la séance pour la reprendre plus tard.'},
   SUSPENDED:{step:3,title:'La séance est sauvegardée',hint:s.campaign.version>=3?'La reprise restaure la phase, les mises et les engagements.':'La reprise restaure la phase, les mises et le temps restant.'},
   CHARTER_SUPPORT:{step:3,title:'Les familles qualifient les chartes',hint:'Les porte-paroles soutiennent une charte depuis leur terminal.'},
   REVEALED:{step:3,title:s.reveal?.chronicle?.title??'Le résultat est affiché',hint:s.reveal?.id==='D30'?'Lisez l’épilogue de la ville.':'Laissez le groupe découvrir les effets et le panorama, puis poursuivez.'},
   EPILOGUE:{step:3,title:'Annoncez le résultat et lisez l’épilogue',hint:'La projection affiche le classement. Vous pouvez ensuite dévoiler les objectifs et le détail des points.'},
   FINISHED:{step:3,title:'La campagne est archivée',hint:'Vous pouvez consulter le panorama, la chronique et les résultats.'}
  };
  if(s.campaign.version>=3&&s.phase==='NEGOTIATION')return {step:3,title:'Les familles négocient',hint:'Laissez les équipes discuter. Cliquez sur « Ouvrir le vote » quand elles sont prêtes.'};
  if(phases[s.phase])return phases[s.phase];
 }
 if(s.succession&&s.phase==='SUCCESSION')return {step:3,title:'La succession du Parrain',hint:'Suivez le scrutin et sa proclamation dans la Commission.'};
 if(s.chicago&&s.phase==='READY')return {step:2,title:'Préparez les cinq familles de Chicago',hint:'Distribuez les accès des porte-paroles et ouvrez la projection avant de lancer le premier Conseil.'};
 if(s.chicago&&s.phase==='SUSPENDED')return {step:3,title:'La séance est sauvegardée',hint:'La reprise restaure la phase, les mises et les engagements.'};
 if(s.chicago&&s.phase==='PRESENTATION')return {step:3,title:'Présentez le dilemme',hint:'Les familles voient les propositions et leurs tendances. Ouvrez la négociation quand le groupe est prêt.'};
 if(s.chicago&&s.phase==='NEGOTIATION')return {step:3,title:'Les familles négocient',hint:'Ouvrez le vote lorsque les familles sont prêtes.'};
 if(s.chicago&&s.phase==='FINISHED')return {step:3,title:'Les Conseils sont terminés',hint:'Les décisions et les jauges finales restent consultables dans la régie.'};
 if(s.chicago&&s.phase==='REVEALED'&&(s.chicagoNext===null||s.reveal?.nextId===null))return {step:3,title:'Le dernier résultat est affiché',hint:'Déclenchez la finale pour ouvrir la succession du Parrain.'};
 if(s.chicago&&s.phase==='REVEALED'&&s.chicagoNext)return {step:3,title:'Le résultat est affiché',hint:'Après la lecture, présentez le prochain dilemme avec le bouton « Suite ».'};
 if(s.phase==='READY')return {step:2,title:'Votre partie est prête à être lancée',hint:'Distribuez les accès aux porte-paroles des familles actives et ouvrez l’écran à projeter. Cliquez ensuite sur « Lancer la partie » : le premier dilemme s’affichera et le Maire pourra voter.'};
 if(s.phase==='NEGOTIATION')return {step:3,title:'Les familles négocient',hint:'Le vote s’ouvre à la fin du chrono si les transitions automatiques sont activées. Vous pouvez aussi l’ouvrir maintenant.'};
 if(s.phase==='COUNCIL')return {step:3,title:'La partie est lancée',hint:s.council.turn?'Le vote se fait sur les écrans des équipes. C’est au tour de '+name(s.council.turn)+'.':s.council.phase==='await_moderator'?(s.chicago?roleLabel(s,'sheriff'):'Le Shérif')+' doit départager le vote sur son écran d’équipe.':s.chicago?roleLabel(s,'sheriff')+' doit désigner le nouveau titulaire du rôle « '+roleLabel(s,'mayor')+' ».':'Le Shérif doit choisir le nouveau Maire sur son écran d’équipe.'};
 if(s.phase==='AWAITING_REVEAL')return {step:3,title:'Le vote est terminé : révélez la décision',hint:'Cliquez sur « Révéler la décision ». Les conséquences et l’évolution des indicateurs seront affichées sur la projection.'};
 if(s.phase==='REVEALED'){
  if(s.progression?.blocked)return {step:3,title:'La réserve narrative nécessite une vérification',hint:s.progression.blocked};
  const terminal=s.progression?s.progression.terminal:s.reveal?.nextId===null;
  return {step:3,title:terminal?'Le dernier résultat est affiché':'Le résultat est affiché',hint:terminal?'Cliquez sur « Terminer la partie » pour afficher le classement final.':s.progression?'Lisez la chronique, puis laissez le moteur choisir ou sélectionnez un chapitre admissible dans la réserve.':'Laissez les équipes découvrir les conséquences, puis cliquez sur « Dilemme suivant ».'};
 }
 return {step:3,title:'La partie est terminée',hint:'Le classement final est affiché sur la projection. Retrouvez une autre partie avec « Mes parties ».'};
}
// Names may change while the organizer presses Start. Re-read state and retry
// exactly once for a revision conflict; never open a second council.
export async function startCouncil(request){
 let view=await request('');
 if(view.phase!=='READY')return {view,started:false};
 try{return {view:await request('/commands','POST',{kind:'start',data:{},expectedRevision:view.revision}),started:true};}
 catch(error){
  if(!/Révision périmée/.test(error.message))throw error;
  view=await request('');
  if(view.phase!=='READY')return {view,started:false};
  return {view:await request('/commands','POST',{kind:'start',data:{},expectedRevision:view.revision}),started:true};
 }
}
export function organizerError(error){
 const code=error.code||'',message=error.message||'Connexion impossible.';
 if(code==='auth/popup-blocked')return 'La fenêtre Google a été bloquée. Autorisez les fenêtres pour ce site, puis cliquez de nouveau sur « Se connecter avec Google ».';
 if(code==='auth/popup-closed-by-user'||code==='auth/cancelled-popup-request')return 'La connexion Google n’a pas été terminée. Cliquez sur « Se connecter avec Google » pour réessayer.';
 if(code==='auth/unauthorized-domain')return 'Cette adresse n’est pas autorisée pour la connexion Google. Ouvrez la régie depuis le lien officiel de la partie.';
 if(/organisateur Google|Clé régie requise/.test(message))return 'Connectez-vous pour afficher les commandes de la partie.';
 if(error.status===403||/refusé|réservé|Accès régie|organisateur.*requis|organisateur.*autorisé/i.test(message))return 'Ce compte n’a pas accès à cette régie. Utilisez le compte du propriétaire de la partie ou celui de l’animateur invité, via « Changer de compte Google ».';
 return message;
}
