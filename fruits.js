'use strict'
const fruitRules = {
  tiers: ['Common','Rare','Epic','Mythical','Legendary','God','Haker','Tydzy'],
  // null awards the exact points remaining in the current level.
  points: [5,10,15,20,50,100,300,null],
  tints: ['88f484','50caff','ff79bd','bd83ff','ff893d','ffdf43','ff304d','baffff'],
  chances: [44.999,25,14,9,4,2,1,.001],
  get tydzy(){return this.tiers.length-1},
  get tydzyChance(){return this.chances[this.tydzy]/100},
  roll(value = Math.random()) {
    if(value<this.tydzyChance)return this.tydzy
    let total=this.chances[this.tydzy]
    return this.chances.findIndex(rate => value < (total+=rate)/100)
  },
  seed(count, spawn, random=Math.random) {
    // Each opening slot rolls for Tydzy without guaranteeing one.
    const counts = count === 22 ? [8,5,3,2,2,1,1] : [13,7,5,3,2,1,1]
    counts.forEach((amount,type)=>{
      for(let i=0;i<amount;i++) spawn(random()<this.tydzyChance?this.tydzy:type)
    })
  }
}
if(typeof module !== 'undefined') module.exports = fruitRules

