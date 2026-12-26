'use strict'
const cloud = {
  book:null,connected:false,loaded:false,busy:false,cacheReady:false,error:'',generation:0,
  off:[],auth:null,db:null,sdk:null,
  get configured(){return !!window.familyConfig},
  status(){
    const count=this.book?.count || 0
    let text=this.error || (!this.connected || !navigator.onLine ? 'Offline' :
      this.loaded ? (count ? 'Syncing' : 'Synced') : 'Connecting')
    if(count)text+=' · '+count+' pending'
    if(!$('network'))return
    $('network').textContent=text
    $('network').className=this.error?'error':this.connected&&this.loaded&&!count?'live':''
    $('saved').textContent=this.error|| (count?'Changes saved on this device':this.cacheReady?'Saved on this device · Offline ready':'Saved on this device')
    if($('syncDetails'))$('syncDetails').textContent=text
  },
  gate(message=''){
    document.body.classList.add('locked')
    $('login').hidden=false
    $('authError').textContent=message
    $('enter').disabled=!this.auth
    $('password').value=''
    setVisible(false)
  },
  async start(){
    this.gate('Connecting to the family game…')
    if(!this.configured){this.gate('Family hosting is awaiting setup.');return}
    try {
      const base='https://www.gstatic.com/firebasejs/12.6.0/'
      const [main,auth,db]=await Promise.all(['app','auth','database'].map(k=>import(base+'firebase-'+k+'.js')))
      this.sdk={...auth,...db}
      const application=main.initializeApp(window.familyConfig.firebase)
      this.auth=auth.getAuth(application)
      this.db=db.getDatabase(application)
      auth.onAuthStateChanged(this.auth,user=>this.session(user))
    }catch{this.gate('Can’t connect. Check your connection and reload.')}
  },
  async signIn(event) {
    event.preventDefault()
    const password=$('password').value
    $('password').value=''
    $('enter').disabled=true
    $('authError').textContent='Opening the game…'
    try{
      await this.sdk.signInWithEmailAndPassword(this.auth,window.familyConfig.account,password)
    }catch(e){
      this.gate(e.code==='auth/too-many-requests'?'Too many attempts. Try again later.':
        e.code==='auth/network-request-failed'?'Go online to sign in for the first time.':'Couldn’t sign in. Check the family password.')
    }
  },
  async session(user){
    const generation=++this.generation
    this.off.splice(0).forEach(stop=>stop())
    this.connected=this.loaded=this.busy=false
    this.error=''
    this.book=null
    if(!user){this.gate();return}
    if(user.uid!==window.familyConfig.uid){
      await this.sdk.signOut(this.auth)
      this.gate('This account is not authorised for the game.')
      return
    }
    try{
      this.book=Scorebook.open(localStorage,user.uid,quests.map(q=>q.id))
    }catch{
      this.gate('Unable to read device storage. Allow browser storage and reload.')
      return
    }
    if(this.book.names?.[this.book.active])this.paint()
    else this.gate('Loading family profiles…')
    const {ref,onValue,update}=this.sdk
    this.write=patch=>update(ref(this.db,'family/skills'),patch)
    this.off.push(onValue(ref(this.db,'.info/connected'),snap=>{
      if(generation!==this.generation)return
      this.connected=snap.val()===true
      this.status()
      this.flush()
    }))
    this.off.push(onValue(ref(this.db,'family'),snap=>{
      if(generation!==this.generation)return
      try{
        this.book.receive(snap.val())
        this.loaded=true
        this.error=''
        this.paint()
        this.flush()
      }catch(e){
        this.loaded=false
        this.error=e.message==='Missing player names'?'Player setup incomplete':'Storage error'
        this.status()
        if(!this.book.names?.[this.book.active])this.gate(this.error+'. Check setup and reload.')
      }
    },()=>{
      if(generation!==this.generation)return
      this.loaded=false
      this.error='Sync access denied'
      this.status()
      this.gate('Family access denied. Check the database rules or sign in again.')
    }))
  },
  paint(){
    if(!this.book?.names?.[this.book.active])return
    const next=this.book.snapshot()
    const opening=!$('login').hidden
    const changed=opening || names.length!==this.book.names.length || this.book.names.some((name,i)=>names[i]!==name) ||
      next.buckets.some((state,i)=>state!==save.buckets[i]) ||
      next.skills.some((ids,i)=>ids.length!==save.skills[i].length||ids.some(id=>!save.skills[i].includes(id)))
    names.splice(0,names.length,...this.book.names)
    save=next
    document.body.classList.remove('locked')
    $('login').hidden=true
    if(changed){
      render()
      if(opening)window.scrollTo(0,0)
      if($('modal').open&&$('inner').querySelector('.players'))switcher()
      if($('modal').open&&$('bucketDialog'))bucketDialog()
    }
    this.status()
  },
  record(){
    if(!this.book || !this.book.names)return
    try{
      this.book.change(save)
      $('warning').hidden=true
      this.status()
      this.flush()
    }catch{
      warning()
    }
  },
  async flush(){
    if(!this.connected||!this.loaded||this.busy||!this.book?.count||!navigator.onLine)return
    const generation=this.generation
    this.busy=true
    try{
      await Scorebook.send(this.book,this.write)
    }catch{
      if(this.generation!==generation)return
      this.error='Sync failed'
      this.busy=false
      this.status()
      return
    }
    if(this.generation!==generation)return
    this.busy=false
    this.error=''
    this.status()
    if(this.book.count)this.flush()
  },
  async leave(){
    if(!this.book||this.book.count||this.busy){
      $('syncDetails').textContent='Wait for all pending changes to sync before signing out.'
      return
    }
    const key=this.book.key
    closeDialog()
    this.gate('Signing out…')
    await this.sdk.signOut(this.auth)
    localStorage.removeItem(key)
    location.reload()
  }
}
$('access').addEventListener('submit',e=>cloud.signIn(e))
window.addEventListener('online',()=>{if(!cloud.auth)location.reload();else{cloud.status();cloud.flush()}})
window.addEventListener('offline',()=>cloud.status())
window.addEventListener('storage',event=>{
  if(cloud.book&&event.key===cloud.book.key&&event.newValue){
    const active=cloud.book.active
    if(!cloud.book.read())return
    cloud.book.active=active
    cloud.paint()
  }
})
document.addEventListener('visibilitychange',()=>{if(!document.hidden)cloud.flush()})

function setVisible(visible){
  $('password').type=visible?'text':'password'
  $('reveal').textContent=visible?'Hide':'Show'
  $('reveal').setAttribute('aria-pressed',visible)
}
$('reveal').onclick=()=>setVisible($('password').type==='password')
