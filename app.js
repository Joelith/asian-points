'use strict'
art[69]='tanuki.webp'
const names=Scorebook.players.map(()=>''), key='asianPoints.japan.v1'
const quests=branches.flatMap((b,branch)=>b.quests.map(([id,name,detail])=>({id,name,detail,branch})))
const labels=['All skills','Available','Unlocked']
let save={active:0,skills:names.map(()=>[]),buckets:names.map(()=>"locked")},view='tree',page='tree',filter=0,branch=0,toastTimer
function valid(v){
 return v&&(v.buckets===undefined||(Array.isArray(v.buckets)&&v.buckets.length===v.skills?.length&&v.buckets.every(state=>Scorebook.bucketStates.includes(state))))&&Number.isInteger(v.active)&&Array.isArray(v.skills)&&[3,Scorebook.players.length].includes(v.skills.length)&&v.active>=0&&v.active<v.skills.length&&v.skills.every(a=>Array.isArray(a)&&new Set(a).size===a.length&&a.every(n=>quests.some(q=>q.id===n)))
}
function warning(){ $('warning').hidden=false;$('saved').textContent='Session only' }
function persist(){cloud.record()}
const current=()=>save.skills[save.active],score=()=>current().length,level=()=>Math.floor(score()/5)
const active=n=>save.active===n
const done=id=>current().includes(id)
// A holiday challenge gives a cosmetic only. It never enters the scoring quest list.
const bucketIcon='<img src="bucket.webp" alt="" draggable="false">'
function avatar(i,wear=save.buckets[i]==='worn'){
 const base=img(66+i)
 return wear?'<span class="outfit f'+i+'">'+base+bucketIcon+'</span>':base
}
function bucketCard(query){
 const state=save.buckets[save.active],locked=state==='locked'
 if(filter && locked!==(filter===1))return ''
 if(query && !'food christmas kfc for christmas xmas fried chicken tradition festive bucket hat cosmetic holiday bonus'.includes(query))return ''
 const status=locked?'Bonus · Cosmetic':state==='worn'?'Unlocked · Wearing':'Unlocked · Equip'
 return '<button class="bucketCard" data-bucket aria-haspopup="dialog">'+bucketIcon+
   '<span><small>'+status+'</small><b>KFC for Christmas</b></span>'+(locked?'<em>+</em>':ico('check'))+'</button>'
}
function bucketDialog(){
 const i=save.active,state=save.buckets[i],locked=state==='locked',worn=state==='worn'
 show('<div id="bucketDialog" class="detail b1"><div class="eyebrow">Food · '+(locked?'Bonus challenge':'Cosmetic unlocked')+'</div>'+
   '<div class="tryOn">'+avatar(i,locked||worn)+'</div><h2 id="dialogTitle">KFC for Christmas</h2>'+
   '<p>'+(locked?'Try KFC for Christmas in Japan, as tradition demands. Earn the <b>Festive Bucket Hat</b> for '+names[i]+'.':'The <b>Festive Bucket Hat</b> belongs to '+names[i]+'. A Christmas tradition, served extra crispy.')+'</p>'+
   (locked?'<small>Cosmetic only · No change to points or rank</small><button class="wide primary" id="claimBucket">Unlock &amp; wear</button>':
   '<button class="wide" role="switch" aria-checked="'+worn+'" id="wearBucket">Wear bucket hat<span></span></button>'+
   '<button class="wide primary" id="finishBucket">Done</button><button id="removeBucket">Undo unlock</button>')+'</div>','quest')
 function setState(value){
   if(i!==save.active || save.buckets[i]!==state){bucketDialog();return}
   save.buckets[i]=value
   persist();render()
   if(value==='locked'){
     closeDialog();notify('Christmas KFC unlock removed')
   }else{
     bucketDialog()
     if(!locked)$('wearBucket').focus({preventScroll:true})
   }
 }
 if(locked)$('claimBucket').onclick=()=>setState('worn')
 else{
   $('wearBucket').onclick=()=>setState(worn?'hidden':'worn')
   $('finishBucket').onclick=closeDialog
   $('removeBucket').onclick=()=>setState('locked')
 }
}
const face=i=>'<span class="face f'+i+'">'+avatar(i)+'</span>'
const amount=b=>branches[b].quests.filter(q=>done(q[0])).length
const rankName=i=>i?'Rank '+String.fromCharCode(64+i):'Rank 0'
const rankBadge=i=>'<span class="badge">'+ico('star')+rankName(i)+'</span>'
function notify(html,action){
 clearTimeout(toastTimer)
 $('toast').innerHTML=html+(action?'<button id="undo">Undo</button>':'')
 if(action)$('undo').onclick=()=>{action();dismiss()}
 $('toast').hidden=false
 toastTimer=setTimeout(dismiss,4000)
}
function dismiss(){clearTimeout(toastTimer);$('toast').hidden=true}
function show(content,cls=''){
 dismiss()
 $('inner').innerHTML=content
 $('modal').className=cls
 if(!$('modal').open)$('modal').showModal()
 $('modal').scrollTop=0
 ;($('inner').querySelector('.primary,button')||$('close')).focus({preventScroll:true})
}
function closeDialog(){$('modal').close()}
function renderHero(){
 const i=level(),s=score(),n=save.active
 $('player').innerHTML=face(n)+'<span class="playerName">'+names[n]+'</span>'+ico('down')
 $('player').setAttribute('aria-label','Switch player, currently '+names[n])
 $('hero').innerHTML='<button class="character f'+n+'" aria-label="Switch player">'+avatar(n)+'</button>'+
 '<div class="stats"><h1>'+pixels(names[n])+'</h1>'+
 '<button id="rankChip">'+rankBadge(i)+'<strong>'+ranks[i][0]+'</strong><span lang="ja">'+ranks[i][1]+'</span></button>'+
 '<div class="score">'+img(11)+'<b>'+s+'</b> Asian Points</div>'+
 '<div class="meter" aria-label="Rank progress" role="progressbar" aria-valuemin="0" aria-valuemax="5" aria-valuenow="'+(i===12?5:s%5)+'">'+
 [0,1,2,3,4].map(j=>'<i class="'+(i===12||j<s%5?'fill':'')+'"></i>').join('')+'</div>'+
 '<div class="next">'+(i===12?'All skills mastered!':(5-s%5)+' point'+(s%5===4?'':'s')+' to <b>'+ranks[i+1][0]+'</b>')+'</div><button id="network" aria-label="Sync status and settings"></button></div>'
 $('network').onclick=settings
 cloud.status()
 $('rankChip').onclick=()=>changePage('ranks')
 document.querySelector('.character').onclick=switcher
}
function switcher(){
 show('<h2 id="dialogTitle">Switch player</h2><div class="players">'+names.map((name,i)=>{
   const s=save.skills[i].length
   return '<button data-player="'+i+'" aria-pressed="'+active(i)+'">'+face(i)+'<span><b>'+name+'</b><small>'+ranks[Math.floor(s/5)][0]+'</small></span><strong>'+img(11)+s+'</strong>'+(active(i)?ico('check'):'')+'</button>'
 }).join('')+'</div><p class="local">Choose who you are playing as on this device. Everyone can see the same scores.</p>')
 document.querySelectorAll('[data-player]').forEach(el=>el.onclick=()=>{
  save.active=Number(el.dataset.player);persist();closeDialog();changePage('tree')
 })
}
function node(q,list=false){
 const isDone=done(q.id)
 return '<button class="skill '+(isDone?'done':'')+'" data-skill="'+q.id+'" aria-label="'+q.name+' · '+(isDone?'Unlocked':'Available')+'">'+
 '<span class="tile">'+img(q.id)+'<span class="mark">'+(isDone?ico('check'):'+')+'</span></span>'+
 '<span class="label">'+q.name+(list?'<small>'+q.detail+'</small>':'')+'</span>'+(list?'<span class="points">'+(isDone?ico('check'):'+1')+'</span>':'')+'</button>'
}
function connectors(a,b){
 let x=[[],[50],[25,75],[100/6,50,500/6]]
 const span=Math.min(...x[a],...x[b])
 return '<div class="links" aria-hidden="true"><i style="left:'+span+'%;right:'+span+'%"></i>'+
 x[a].map(n=>'<b style="left:'+n+'%"></b>').join('')+x[b].map(n=>'<em style="left:'+n+'%"></em>').join('')+'</div>'
}
function tree(arr){
 let pos=0,last=0,html=''
 for(const n of [1,2,3,2,1,2,3,2,3,1]){
  if(last)html+=connectors(last,n)
  html+='<div class="tier">'+arr.slice(pos,pos+n).map(q=>node(q)).join('')+'</div>'
  pos+=n;last=n
 }
 return html
}
function drawTrees(){
 const q=$('query').value.trim().toLowerCase()
 const list=view==='list'||filter>0||!!q
 $('count').textContent=score()+' / 60 unlocked'
 $('filter').innerHTML=ico('filter')+labels[filter]+ico('down')
 $('options').innerHTML=labels.map((s,i)=>'<button data-filter="'+i+'">'+s+(filter===i?ico('check'):'')+'</button>').join('')
 document.querySelectorAll('[data-view]').forEach(btn=>btn.setAttribute('aria-pressed',btn.dataset.view===(list?'list':'tree')))
 $('mobile').innerHTML=branches.map((b,i)=>'<button class="b'+i+'" data-branch="'+i+'" aria-pressed="'+(branch===i)+'" >'+img(b.symbol)+'<span>'+b.name+'<small>'+amount(i)+' / 20</small></span></button>').join('')
 $('trees').className=(list?'lists':'')+(q?' searching':'')
 $('trees').innerHTML=branches.map((b,i)=>{
  const a=quests.filter(it=>it.branch===i&&(!filter||done(it.id)===(filter===2))&&(!q||(it.name+' '+it.detail+' '+b.name).toLowerCase().includes(q)))
  const title='<h3>'+img(b.symbol)+pixels(b.name)+'<span>'+amount(i)+'<em> / 20</em></span></h3>'
  const bonus=i===1?bucketCard(q):''
  return '<section class="branch b'+i+(branch===i?' selected':'')+'" aria-label="'+b.name+'">'+title+bonus+
  (list?'<div class="results">'+(a.map(it=>node(it,true)).join('')||(bonus?'':'<p class="empty">'+(q?'No matches':filter===2?'No skills unlocked yet':'All skills unlocked!')+'</p>'))+'</div>':tree(a))+'</section>'
 }).join('')
 $('mobile').hidden=!!q
}
function reward(i){
 if(save.active===3&&i===3)return 'Teach someone in the family a skill. You get to grade their technique.'
 if(save.active===3&&i===12)return 'Declare a victory feast, choose the cuisine and appoint someone to deliver a speech in your honour.'
 if(save.active===2&&i===3)return 'Teach the boys a skill. They get to grade your technique.'
 if(save.active===2&&i===12)return 'Declare a victory feast, choose the cuisine and make the boys deliver a speech in your honour.'
 return ranks[i][3]
}
function ladder(){
 $('ladder').innerHTML='<div class="rankHead"><h2>Ranks &amp; Perks</h2><p>Every five skills earns a new title and a family perk. Collect them in any order.</p></div>'+
 ranks.map(([name,jp,gloss,perk],i)=>'<article class="rank '+(i===level()?'now':i<level()?'earned':'')+'">'+
 '<div class="rankArt">'+img([18,0,12,55,23,19,24,54,21,32,16,15,65][i])+'</div><div class="rankTitle">'+rankBadge(i)+'<h3>'+name+' <span lang="ja">'+jp+'</span></h3><small>'+gloss+'</small></div>'+
 '<p>'+reward(i)+'</p><strong>'+ico(i<=level()?'check':'lock')+(i===level()?'Current':i<level()?'Unlocked':i*5+' pts')+'</strong></article>').join('')
}
function leaderboard(){
 const order=names.map((name,i)=>({name,i,n:save.skills[i].length})).sort((a,b)=>b.n-a.n||a.i-b.i)
 let place=0
 $('board').innerHTML='<div class="rankHead"><h2>Leaderboard</h2><p>One point per skill. Tied scores share a place.</p></div>'+
 order.map(({name,i,n},pos)=>{
  if(!pos||order[pos-1].n!==n)place=pos+1
  const counts=branches.map(b=>b.quests.filter(([id])=>save.skills[i].includes(id)).length)
  return '<button class="standing f'+i+(active(i)?' me':'')+'" data-choose="'+i+'" aria-label="Play as '+name+', place '+place+', '+n+(n===1?' point':' points')+'">'+
   '<span class="position">'+(place===1&&n>0?img(20):'#'+place)+'</span>'+
   '<span class="fighter">'+avatar(i)+'</span><span class="details"><b>'+name+(active(i)?'<small>Playing</small>':'')+'</b>'+
   '<span class="sub">'+ranks[Math.floor(n/5)][0]+'</span></span><strong>'+img(11)+n+'<small> / 60</small></strong>'+
   '<span class="breakdown">'+counts.map((v,j)=>'<span class="b'+j+'">'+img(branches[j].symbol)+'<span>'+branches[j].name+' <b>'+v+'</b></span><i style="--amt:'+v*5+'%"></i></span>').join('')+'</span></button>'
 }).join('')+'<p class="hint">Tap a player to open their skill tree.</p>'
}
function render(){
 renderHero()
 const treePage=page==='tree'
 for(const el of document.querySelectorAll('[data-page]'))el.setAttribute('aria-pressed',el.dataset.page===page)
 for(const id of ['toolbar','trees','mobile'])$(id).hidden=!treePage
 $('ladder').hidden=page!=='ranks'
 $('board').hidden=page!=='board'
 if(treePage)drawTrees();else if(page==='board')leaderboard();else ladder()
}
function clearFilters(){filter=0;$('query').value='';$('searchbar').hidden=true;menu(false)}
function changePage(p){dismiss();page=p;clearFilters();render();window.scrollTo(0,0)}
function editSkill(id){
 if(document.activeElement===$('query'))$('query').blur()
 const q=quests.find(it=>it.id===id),has=done(id)
 show('<div class="detail b'+q.branch+'"><div class="eyebrow">'+branches[q.branch].name+' · '+(has?'Unlocked':'Available')+'</div>'+
 '<div class="item">'+img(id)+'</div><h2 id="dialogTitle">'+q.name+'</h2><p>'+q.detail+'</p>'+
 '<div class="who">'+face(save.active)+names[save.active]+'<strong>'+img(11)+(has?'−1':'+1')+' point</strong></div>'+
 '<button class="wide primary" id="toggle">'+(has?'Undo unlock':'Unlock skill')+'</button></div>','quest')
 $('toggle').onclick=()=>{
   if(done(id)!==has){closeDialog();notify('This skill changed on another device.');return}
   const before=level(),old=current().slice(),who=save.active
   save.skills[save.active]=has?old.filter(x=>x!==id):[...old,id]
   persist();closeDialog();render()
   document.querySelector('[data-skill="'+id+'"]')?.focus({preventScroll:true})
   if(level()>before)celebrate()
   else notify(img(id)+'<span>'+q.name+(has?' removed':' unlocked!')+'</span><b>'+(has?'−1':'+1')+'</b>',()=>{
     const now=save.skills[who]
     if(now.includes(id)===has)return
     save.skills[who]=has?[...now,id]:now.filter(q=>q!==id)
     persist();render()
   })
 }
}
function celebrate(){
 const i=level(),[name,jp,gloss,perk]=ranks[i]
 show('<div class="detail"><div class="eyebrow">'+names[save.active]+' · '+score()+' Asian Points</div><div class="item">'+img(i===12?65:20)+'</div>'+
 '<h2 id="dialogTitle">'+(i===12?'All 60 skills mastered!':'Rank up!')+'</h2><div class="newTitle">'+rankBadge(i)+' '+name+' '+jp+'</div><p>'+reward(i)+'</p><button class="wide primary" id="continue">Keep playing</button></div>','celebrate')
 $('continue').onclick=closeDialog
}
function settings(){
 show('<h2 id="dialogTitle">Settings</h2><button class="wide" data-bucket>Cosmetics · Festive Bucket Hat</button><p>Scores sync across family devices. Changes made offline will sync when you reconnect with the game open.</p><div class="syncRow"><b id="syncDetails"></b><button id="retry">Retry sync</button></div><p class="caption">Backups include scores and cosmetics.</p><button class="wide primary" id="export">Export progress</button><button class="wide" id="import">Import progress</button><input type="file" id="file" accept=".json,application/json" hidden><p role="alert" id="error"></p><button class="wide" id="rules">How to play</button><button class="wide danger" id="reset">Reset '+names[save.active]+'’s progress</button><button class="wide" id="signOut">Sign out of this device</button>')
 cloud.status()
 $('signOut').onclick=()=>cloud.leave()
 $('retry').onclick=()=>{cloud.flush();cloud.status()}
 $('export').onclick=()=>{
   const a=document.createElement('a');a.download='asian-points-backup.json'
   a.href=URL.createObjectURL(new Blob([JSON.stringify({game:key,...save})],{type:'application/json'}))
   a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
 }
 $('import').onclick=()=>$('file').click()
 $('file').onchange=async e=>{
  const f=e.target.files[0];if(!f)return
  try{
   if(f.size>30000)throw Error()
   const v=JSON.parse(await f.text())
   if(v.game!==key||!valid(v)||v.skills.length>names.length)throw Error()
   const summary=names.map((name,i)=>v.skills[i] ? name+' will have '+v.skills[i].length+' points.' : name+' keeps their progress.').join(' ')
   confirmChange('Restore backup?', 'This updates scores on all family devices. '+summary+(v.buckets?' Includes cosmetics.':' Cosmetics stay unchanged.'),'Restore backup',()=>{
     save={active:v.active,skills:[...v.skills,...save.skills.slice(v.skills.length)],buckets:v.buckets?[...v.buckets,...save.buckets.slice(v.buckets.length)]:save.buckets}
   })
  }catch{if($('error'))$('error').textContent='Choose a valid Asian Points backup. Your scores are unchanged.'}
 }
 $('rules').onclick=help
 $('reset').onclick=()=>confirmChange('Reset '+names[save.active]+'?', 'This removes all of '+names[save.active]+'’s skills, cosmetics and ranks on every family device. The other players keep their progress.','Reset progress',()=>{save.skills[save.active]=[];save.buckets[save.active]="locked"})
}
function confirmChange(title,msg,label,cb){
 show('<h2 id="dialogTitle">'+title+'</h2><p>'+msg+'</p><button id="cancel" class="wide">Cancel</button><button class="wide danger" id="confirm">'+label+'</button>')
 $('confirm').onclick=()=>{cb();persist();closeDialog();changePage('tree');notify('Progress updated')}
 $('cancel').onclick=settings
}
function help(){
 show('<h2 id="dialogTitle">How to play</h2><p>Select your player at the top. Tap any skill to see its challenge. Once you’ve done it, choose <b>Unlock skill</b> to earn one point. Tap it again to undo.</p><p>Bonus challenges unlock cosmetics without changing your score. Use the Food card or Settings to put on or take off your hat.</p><p>If a food is off limits, find it on a menu and identify its ingredients for the point.</p><p>Follow any path through Lifestyle, Food and Culture. The lines are a guide, so you can count things you’ve already done.</p><p>Every five points earns a new rank and a family perk. Reach 60 to become Shōgun!</p><button class="wide primary" id="got">Got it</button>')
 $('got').onclick=closeDialog
}
function menu(open){$('options').hidden=!open;$('filter').setAttribute('aria-expanded',open)}
document.querySelectorAll('[data-i]').forEach(el=>el.innerHTML=ico(el.dataset.i))
$('brand').innerHTML=img(2)+pixels('Asian')+pixels('Points')
$('player').onclick=switcher
$('settings').onclick=settings
$('close').onclick=closeDialog
$('help').onclick=help
$('modal').onclick=e=>{if(e.target===$('modal')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDialog()}}
$('search').onclick=()=>{if(!$('searchbar').hidden)return $('clear').click();$('searchbar').hidden=false;$('query').focus()}
$('query').oninput=drawTrees
$('clear').onclick=()=>{$('searchbar').hidden=true;$('query').value='';drawTrees();$('search').focus()}
$('filter').onclick=()=>menu($('options').hidden)
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('modal').open){if(!$('options').hidden)menu(false);else if(!$('searchbar').hidden)$('clear').click()}})
document.addEventListener('click',e=>{
 const btn=e.target.closest('button')
 if(!e.target.closest('.filter'))menu(false)
 if(!btn)return
 const d=btn.dataset
 if(d.bucket!=null)bucketDialog()
 if(d.skill!=null)editSkill(Number(d.skill))
 if(d.page)changePage(d.page)
 if(d.choose!=null){save.active=Number(d.choose);persist();changePage('tree')}
 if(d.view){view=d.view;if(view==='tree')clearFilters();drawTrees()}
 if(d.filter!=null){filter=Number(d.filter);menu(false);drawTrees()}
 if(d.branch!=null){
  const edge=$('toolbar').getBoundingClientRect().top
  branch=Number(d.branch);drawTrees()
  if(edge<0)window.scrollTo(0,Math.max(0,window.scrollY+edge-document.querySelector('header').offsetHeight))
  $('mobile').querySelector('[aria-pressed=true]').focus({preventScroll:true})
 }
})
$('gameLogo').innerHTML=$('brand').innerHTML
$('loginCast').innerHTML=img(66)+img(68)+img(69)+img(67)
cloud.start()
if(location.protocol==='https:' && 'serviceWorker' in navigator){
 navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{
   cloud.cacheReady=true
   if(cloud.book)cloud.status()
 }).catch(()=>{})
}
