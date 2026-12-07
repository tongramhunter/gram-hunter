// GRAM Hunter bot: Telegram Stars (XTR) payments + small API. Node.js 18+, no packages.
const fs=require("fs"),path=require("path"),http=require("http"),crypto=require("crypto");
try{for(const l of fs.readFileSync(path.join(__dirname,".env"),"utf8").split(/\r?\n/)){const m=l.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);if(m&&!process.env[m[1]])process.env[m[1]]=m[2]}}catch(e){}
const TOKEN=process.env.BOT_TOKEN,WEBAPP=process.env.WEBAPP_URL||"",PORT=+process.env.PORT||3000;
if(!TOKEN){console.error("Не задан BOT_TOKEN в файле .env");process.exit(1)}
const DB_FILE=path.join(__dirname,"db.json");
let db={users:{},charges:{}};
try{db=JSON.parse(fs.readFileSync(DB_FILE,"utf8"))}catch(e){}
const save=()=>fs.writeFileSync(DB_FILE,JSON.stringify(db));
const user=id=>db.users[id]||(db.users[id]={stars:0});
async function tg(method,params={}){
const r=await fetch(`https://api.telegram.org/bot${TOKEN}/${method}`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(params)});
const j=await r.json();if(!j.ok)console.error(method,j.description);return j}
function invoice(chat,n){
return tg("sendInvoice",{chat_id:chat,title:`Пополнение ${n} ⭐`,description:`Пополнение баланса GRAM Hunter на ${n} Stars`,payload:`topup_${n}_${chat}`,provider_token:"",currency:"XTR",prices:[{label:`${n} Stars`,amount:n}]})}
function parseN(s){const n=Number(s);return Number.isInteger(n)&&n>=1&&n<=10000?n:null}
async function onMessage(m){
const chat=m.chat.id,uid=m.from&&m.from.id,t=(m.text||"").trim();
if(m.successful_payment){
const p=m.successful_payment,id=p.telegram_payment_charge_id;
if(db.charges[id])return;
db.charges[id]={uid,amount:p.total_amount,ts:Date.now()};
user(uid).stars+=p.total_amount;save();
return tg("sendMessage",{chat_id:chat,text:`Оплата получена: +${p.total_amount} ⭐. Баланс: ${user(uid).stars} ⭐`})}
if(t.startsWith("/start")){
const arg=t.split(/\s+/)[1]||"";
if(arg.startsWith("topup_")){const n=parseN(arg.slice(6));if(n)return invoice(chat,n)}
const p={chat_id:chat,text:"GRAM Hunter. Пополнение: /topup 50 (от 1 до 10000). Баланс: /balance"};
if(WEBAPP.startsWith("https://"))p.reply_markup={inline_keyboard:[[{text:"Играть",web_app:{url:WEBAPP}}]]};
return tg("sendMessage",p)}
if(t.startsWith("/topup")){
const n=parseN(t.split(/\s+/)[1]);
if(!n)return tg("sendMessage",{chat_id:chat,text:"Формат: /topup 100(число от 1 до 10000)"});
return invoice(chat,n)}
if(t.startsWith("/balance"))return tg("sendMessage",{chat_id:chat,text:`Баланс: ${user(uid).stars} ⭐`});
}
async function poll(){
let offset=0;
for(;;){
try{
const j=await tg("getUpdates",{offset,timeout:30,allowed_updates:["message","pre_checkout_query"]});
for(const u of j.result||[]){
offset=u.update_id+1;
if(u.pre_checkout_query)await tg("answerPreCheckoutQuery",{pre_checkout_query_id:u.pre_checkout_query.id,ok:true});
else if(u.message)await onMessage(u.message).catch(e=>console.error(e))}
}catch(e){console.error(e.message);await new Promise(r=>setTimeout(r,3000))}}}
function authUser(initData){
if(!initData)return null;
const p=new URLSearchParams(initData),hash=p.get("hash");p.delete("hash");
const str=[...p.entries()].map(([k,v])=>`${k}=${v}`).sort().join("\n");
const key=crypto.createHmac("sha256","WebAppData").update(TOKEN).digest();
const h=crypto.createHmac("sha256",key).update(str).digest("hex");
if(h!==hash)return null;
if(Date.now()/1000-Number(p.get("auth_date")||0)>86400)return null;
try{return JSON.parse(p.get("user")).id}catch(e){return null}}
const MIME={".html":"text/html; charset=utf-8",".js":"text/javascript",".css":"text/css",".png":"image/png"};
http.createServer((req,res)=>{
const send=(c,o)=>{res.writeHead(c,{"Content-Type":"application/json"});res.end(JSON.stringify(o))};
if(req.url.startsWith("/api/")){
const uid=authUser(req.headers["x-init-data"]);
if(!uid)return send(401,{ok:false,error:"auth"});
if(req.url==="/api/balance")return send(200,{ok:true,stars:user(uid).stars});
if(req.url==="/api/spend"&&req.method==="POST"){
let b="";req.on("data",d=>{b+=d;if(b.length>1e4)req.destroy()});
req.on("end",()=>{let n;try{n=JSON.parse(b).amount}catch(e){}
if(!Number.isInteger(n)||n<1||n>10000)return send(400,{ok:false,error:"amount"});
const u=user(uid);if(u.stars<n)return send(200,{ok:false,error:"funds",stars:u.stars});
u.stars-=n;save();send(200,{ok:true,stars:u.stars})});return}
return send(404,{ok:false})}
const f=path.join(__dirname,"public",req.url==="/"?"index.html":path.normalize(req.url.split("?")[0]).replace(/^(\.\.[\/\\])+/,""));
fs.readFile(f,(e,d)=>{if(e){res.writeHead(404);return res.end("not found")}res.writeHead(200,{"Content-Type":MIME[path.extname(f)]||"application/octet-stream"});res.end(d)})
}).listen(PORT,()=>console.log("Сервер игры: http://localhost:"+PORT));
console.log("Бот запущен (long polling)");
poll();
