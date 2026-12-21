const fs=require('node:fs')
const path=require('node:path')
const os=require('node:os')
const {randomBytes,timingSafeEqual}=require('node:crypto')
const folder=path.join(process.env.LOCALAPPDATA||os.homedir(),'.dark-kitsune')
const file=path.join(folder,'owner.txt')
if(require.main===module){
  fs.mkdirSync(folder,{recursive:true,mode:0o700})
  if(!fs.existsSync(file))fs.writeFileSync(file,randomBytes(16).toString('hex'),{flag:'wx',mode:0o600})
  console.log('Private owner code. Keep it to yourself.')
  console.log('Enter a race or LAN lobby on localhost, press F8 and paste this code:')
  console.log(fs.readFileSync(file,'utf8'))
}
module.exports=function authorized(req){
  if(!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress))return false
  const {host,origin}=req.headers
  if(!/^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/.test(host)||origin&&origin!=='http://'+host)return false
  const code=req.headers['x-kitsune-owner']
  if(!/^[a-f0-9]{32}$/.test(code))return false
  try{return timingSafeEqual(Buffer.from(code),fs.readFileSync(file))}catch{return false}
}
