'use strict'
const fruitRules = {
  tiers: ['Common','Rare','Epic','Mythical','Legendary','God','Haker','Tydzy'],
  // null clears the entire difficulty.
  points: [5,10,15,20,50,100,300,null],
  coins: [0,0,0,1,2,3,6,12],
  tints: ['88f484','50caff','ff79bd','bd83ff','ff893d','ffdf43','ff304d','baffff'],
  chances: [44.999,25,14,9,4,2,1,.001],
  get tydzy(){return this.tiers.length-1},
  get tydzyChance(){return this.chances[this.tydzy]/100},
  spawnChance(difficulty){
    return difficulty==='Impossible' ? 0.009 : this.tydzyChance
  },
  roll(value = Math.random(), difficulty) {
    // The extra Tydzy rolls come from the Common range.
    if(value<this.spawnChance(difficulty))return this.tydzy
    let total=this.chances[this.tydzy]
    return this.chances.findIndex(rate => value < (total+=rate)/100)
  },
  seed(count, spawn, random=Math.random, difficulty) {
    // Each opening slot rolls for Tydzy without guaranteeing one.
    const counts = count === 22 ? [8,5,3,2,2,1,1] : [13,7,5,3,2,1,1]
    counts.forEach((amount,type)=>{
      for(let i=0;i<amount;i++) spawn(random()<this.spawnChance(difficulty)?this.tydzy:type)
    })
  }
}
if(typeof module !== 'undefined') module.exports = fruitRules

