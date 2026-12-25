'use strict'
// Keep the last confirmed snapshot and local changes in a single atomic browser write.
// A skill is a boolean, never an increment. Replaying a change cannot award it twice.
class Scorebook {
  static players = [0,1,2,3]
  static bucketStates = ['locked','worn','hidden']
  static validValue(path,value){
    return path.endsWith('/bucket') ? Scorebook.bucketStates.includes(value) : typeof value==='boolean'
  }
  constructor(storage, key, skillIds) {
    this.key = key
    this.storage = storage
    this.paths = []
    for (const player of Scorebook.players) {
      this.paths.push('p'+player+'/bucket')
      for (const id of skillIds) this.paths.push('p'+player+'/s'+id)
    }
    this.base = {}
    this.pending = {}
    this.names = null
    this.active = 0
    this.read()
  }
  read() {
    const raw = this.storage.getItem(this.key)
    if(!raw)return
    const data = JSON.parse(raw)
    this.active = Scorebook.players.includes(data.active) ? data.active : 0
    this.names = Scorebook.roster(data)
    this.base = {}
    this.pending = {}
    for (const path of this.paths) {
      if(Scorebook.validValue(path,data.base?.[path]) && data.base[path])this.base[path]=data.base[path]
      const row=data.pending?.[path]
      if(Scorebook.validValue(path,row?.value) && typeof row.token==='string')this.pending[path]=row
    }
  }
  // Keep the original three names intact for phones still using the previous app.
  static roster(data){
    if(!Array.isArray(data?.names)||data.names.length!==3)return null
    const names=[...data.names,data.extraName ?? 'Tanuki']
    return names.every(n=>typeof n==='string'&&/^[A-Za-z]{1,12}$/.test(n)) ? names : null
  }
  store() {
    const {active,names,base,pending}=this
    this.storage.setItem(this.key, JSON.stringify({active,names:names?.slice(0,3),extraName:names?.[3],base,pending}))
  }
  get count(){return Object.keys(this.pending).length}
  snapshot(){
    const skills=Scorebook.players.map(()=>[])
    const buckets=Scorebook.players.map(()=>'locked')
    for(const path of this.paths){
      const value=this.pending[path]?.value ?? this.base[path],i=+path[1]
      if(path.endsWith('/bucket'))buckets[i]=value ?? 'locked'
      else if(value)skills[i].push(Number(path.slice(4)))
    }
    return {active:this.active,skills,buckets}
  }
  change(next) {
    const before=this.snapshot()
    this.active=next.active
    for(const path of this.paths) {
      const i=+path[1]
      const read=state=>path.endsWith('/bucket') ? state.buckets[i] : state.skills[i].includes(Number(path.slice(4)))
      const value=read(next)
      if(read(before)!==value){
        this.pending[path]={value,token:crypto.randomUUID()}
      }
    }
    this.store()
  }
  receive(family) {
    const roster=Scorebook.roster(family)
    if(!roster)throw Error('Missing player names')
    this.names=roster
    this.base={}
    for(const path of this.paths){
      const [player,skill]=path.split('/')
      const value=family.skills?.[player]?.[skill]
      if(Scorebook.validValue(path,value)&&value)this.base[path]=value
    }
    this.store()
  }
  acknowledge(batch) {
    for(const [path,entry] of Object.entries(batch)){
      if(this.pending[path]?.token!==entry.token)continue
      if(entry.value)this.base[path]=entry.value
      else delete this.base[path]
      delete this.pending[path]
    }
    this.store()
  }
  static async send(book,write){
    const batch={...book.pending}
    if(!Object.keys(batch).length)return
    const patch=Object.fromEntries(Object.entries(batch).map(([path,entry])=>[path,entry.value]))
    await write(patch)
    book.acknowledge(batch)
  }
}
