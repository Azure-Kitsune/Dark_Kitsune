'use strict'
const fruitRules = {
  tiers: ['Common','Rare','Epic','Mythical','Legendary','God','Haker'],
  points: [5,10,15,20,50,100,300],
  tints: ['88f484','50caff','ff79bd','bd83ff','ff893d','ffdf43','ff304d'],
  chances: [45,25,14,9,4,2,1],
  roll(value = Math.random()) {
    let total=0
    return this.chances.findIndex(rate => value < (total+=rate)/100)
  },
  seed(count, spawn) {
    // Give every fruit a spot in the opening round.
    const counts = count === 22 ? [8,5,3,2,2,1,1] : [13,7,5,3,2,1,1]
    counts.forEach((amount,type)=>{
      for(let i=0;i<amount;i++) spawn(type)
    })
  }
}
if(typeof module !== 'undefined') module.exports = fruitRules

