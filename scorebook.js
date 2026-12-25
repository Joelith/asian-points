'use strict'
// Keep the last confirmed snapshot and local changes in a single atomic browser write.
// A skill is a boolean, never an increment. Replaying a change cannot award it twice.
class Scorebook {
  constructor(storage, key, skillIds) {
    this.key = key
    this.storage = storage
    this.paths = []
    for (const player of [0,1,2]) {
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
    this.active = [0,1,2].includes(data.active) ? data.active : 0
    this.names = Scorebook.validNames(data.names) ? data.names : null
    this.base = {}
    this.pending = {}
    for (const path of this.paths) {
      if(data.base?.[path]===true)this.base[path]=true
      const row=data.pending?.[path]
      if(typeof row?.value==='boolean' && typeof row.token==='string')this.pending[path]=row
    }
  }
  static validNames(v){
    return Array.isArray(v)&&v.length===3&&v.every(n=>typeof n==='string'&&/^[A-Za-z]{1,12}$/.test(n))
  }
  store() {
    const {active,names,base,pending}=this
    this.storage.setItem(this.key, JSON.stringify({active,names,base,pending}))
  }
  get count(){return Object.keys(this.pending).length}
  snapshot(){
    const skills=[[],[],[]]
    for(const path of this.paths){
      if(this.pending[path]?.value ?? this.base[path])skills[+path[1]].push(Number(path.slice(4)))
    }
    return {active:this.active,skills}
  }
  change(next) {
    const before=this.snapshot()
    this.active=next.active
    for(const path of this.paths) {
      const i=+path[1],id=Number(path.slice(4))
      const value=next.skills[i].includes(id)
      if(before.skills[i].includes(id)!==value){
        this.pending[path]={value,token:crypto.randomUUID()}
      }
    }
    this.store()
  }
  receive(family) {
    if(!Scorebook.validNames(family?.names))throw Error('Missing player names')
    this.names=family.names.slice()
    this.base={}
    for(const path of this.paths){
      const [player,skill]=path.split('/')
      if(family.skills?.[player]?.[skill]===true)this.base[path]=true
    }
    this.store()
  }
  acknowledge(batch) {
    for(const [path,entry] of Object.entries(batch)){
      if(this.pending[path]?.token!==entry.token)continue
      if(entry.value)this.base[path]=true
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
