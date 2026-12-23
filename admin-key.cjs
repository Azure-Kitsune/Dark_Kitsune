const fs=require('node:fs')
const path=require('node:path')
const os=require('node:os')
const {randomBytes,timingSafeEqual,createHmac}=require('node:crypto')
const folder=path.join(process.env.LOCALAPPDATA||os.homedir(),'.dark-kitsune')
const file=path.join(folder,'owner.txt')
if(require.main===module){
  fs.mkdirSync(folder,{recursive:true,mode:0o700})
  if(!fs.existsSync(file))fs.writeFileSync(file,randomBytes(16).toString('hex'),{flag:'wx',mode:0o600})
  console.log('Private owner code. Keep it to yourself.')
  console.log('Enter a race or LAN lobby on localhost, press F8 and paste this code:')
  console.log(fs.readFileSync(file,'utf8'))
}
function local(req){
  if(!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress))return false
  const {host,origin}=req.headers
  return /^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/.test(host)&&(!origin||origin==='http://'+host)
}
module.exports=function authorized(req){
  if(!local(req))return false
  const code=req.headers['x-kitsune-owner']
  if(!/^[a-f0-9]{32}$/.test(code))return false
  try{return timingSafeEqual(Buffer.from(code),fs.readFileSync(file))}catch{return false}
}

// A remembered skin authorizes only that outfit. Changing owner.txt revokes it.
function skinSignature(payload){
  const secret=fs.readFileSync(file,'utf8')
  if(!/^[a-f0-9]{32}$/.test(secret))throw Error('Invalid owner code')
  return createHmac('sha256',secret).update('kitsune-skin:'+payload).digest('hex')
}
module.exports.rememberSkin=function(res,name){
  const age=name?31536000:0
  const payload=encodeURIComponent(name)+'.'+(Date.now()+age*1000)
  const value=name?payload+'.'+skinSignature(payload):''
  res.setHeader('Set-Cookie','kitsuneSkin='+value+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+age)
}
module.exports.savedSkin=function(req){
  if(!local(req))return ''
  const match=/(?:^|;\s*)kitsuneSkin=([^;.]+)\.(\d+)\.([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie||'')
  if(!match||Number(match[2])<=Date.now())return ''
  try{
    const signature=skinSignature(match[1]+'.'+match[2])
    return timingSafeEqual(Buffer.from(signature),Buffer.from(match[3]))?decodeURIComponent(match[1]):''
  }catch{return ''}
}
