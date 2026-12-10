export class InventoryManager {
  constructor(initial={},capacity=18){this.items={...initial};this.capacity=capacity;}
  count(id){return this.items[id]||0;}
  get used(){return Object.values(this.items).reduce((n,v)=>n+v,0);}
  add(id,n=1){if(this.used+n>this.capacity)return false;this.items[id]=this.count(id)+n;return true;}
  remove(id,n=1){if(this.count(id)<n)return false;this.items[id]-=n;if(!this.items[id])delete this.items[id];return true;}
  hasAll(ids){const need=ids.reduce((m,id)=>(m[id]=(m[id]||0)+1,m),{});return Object.entries(need).every(([id,n])=>this.count(id)>=n);}
  snapshot(){return {...this.items};}
}
