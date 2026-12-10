export class OrderSystem {
  constructor(){this.orders=[
    {id:'mira',customer:'Mira Fen',portrait:'portrait-woman',request:'Something soothing for a scratchy throat.',product:'spring-tonic',reward:9,status:'waiting',thanks:'Mira says the mint smells like home.'},
    {id:'oren',customer:'Oren Vale',portrait:'portrait-man',request:'A little root infusion for a long walk.',product:'root-elixir',reward:11,status:'waiting',thanks:'Oren leaves a pressed fern as thanks.'},
    {id:'tamsin',customer:'Tamsin Reed',portrait:'portrait-child',request:'A cool, quieting blend for bedtime.',product:'quieting-balm',reward:14,status:'waiting',thanks:'Tamsin promises to bring you a story.'},
  ];}
  deliver(id,product,coins){const o=this.orders.find(x=>x.id===id&&x.status==='waiting');if(!o||o.product!==product)return null;o.status='served';return {coins:o.reward+coins,order:o};}
  get open(){return this.orders.filter(o=>o.status==='waiting');}
}
