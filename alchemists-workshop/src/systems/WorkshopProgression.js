export class WorkshopProgression {
  constructor(){this.coins=12;this.upgrades={shelves:false,stove:false,greenhouse:false};this.day=1;}
  buy(id){const choices={shelves:{cost:15,label:'Woven Ingredient Shelves'},stove:{cost:18,label:'Copper-Bellied Stove'},greenhouse:{cost:24,label:'Repaired Glasshouse'}};const u=choices[id];if(!u||this.upgrades[id]||this.coins<u.cost)return null;this.coins-=u.cost;this.upgrades[id]=true;return u;}
  earn(amount){this.coins+=amount;}
}
