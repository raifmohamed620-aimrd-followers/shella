// شلّة - prototype server. No dependencies. Run: node server.js
const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const PORT=process.env.PORT||3000,DB=path.join(__dirname,'db.json'),UP=path.join(__dirname,'uploads');
fs.mkdirSync(UP,{recursive:true});
let db={users:[],posts:[],sessions:{},stories:[],msgs:[],notifs:[],friends:[],groups:[],pages:[],gchats:[],reports:[],site:{name:'شلّة',logo:'',cover:'',welcome:''}};
if(fs.existsSync(DB)&&!process.env.GH_TOKEN)db=Object.assign(db,JSON.parse(fs.readFileSync(DB)));
const GH=process.env.GH_TOKEN,REPO=process.env.GH_REPO||'raifmohamed620-aimrd-followers/shella-data';
const gh=(m,p,b,raw)=>fetch('https://api.github.com/repos/'+REPO+'/contents/'+p,{method:m,headers:{authorization:'Bearer '+GH,'user-agent':'shella','accept':raw?'application/vnd.github.raw':'application/vnd.github+json'},body:b?JSON.stringify(b):undefined});
let sha=null,busy=false,dirty=false,tmr=null,loaded=false;
const ARR=['users','posts','stories','msgs','notifs','friends','groups','pages','gchats'];
function mergeIn(rem){try{for(const k of ARR){const local=Array.isArray(db[k])?db[k]:[],seen=new Set(local.map(x=>x&&x.id));for(const x of (rem[k]||[])){if(x&&x.id&&!seen.has(x.id)){local.push(x);seen.add(x.id)}}db[k]=local}if(rem&&rem.sessions){db.sessions=Object.assign({},rem.sessions,db.sessions||{})}}catch(e){console.log('merge failed',e.message)}}
async function load(){if(!GH){loaded=true;return}
 for(let i=0;i<6;i++){try{const m=await gh('GET','db.json');
  if(m.ok){sha=(await m.json()).sha;const r=await gh('GET','db.json',null,true);
   if(r.ok){db=Object.assign(db,JSON.parse(await r.text()));console.log('loaded db from github',db.users.length,'users');loaded=true;founderFix();return}}
  else if(m.status===404){console.log('no remote db yet, starting fresh');loaded=true;return}
  else console.log('load attempt failed',m.status)}catch(e){console.log('load failed',e.message)}
  await new Promise(r=>setTimeout(r,2500))}
 console.log('LOAD GAVE UP - writes disabled, retrying in 30s');setTimeout(load,30000)}
async function push(){if(!GH||!loaded)return;if(busy){dirty=true;return}busy=true;dirty=false;
 try{for(let i=0;i<4;i++){const c=Buffer.from(JSON.stringify(db)).toString('base64');
   const r=await gh('PUT','db.json',{message:'save',content:c,sha:sha||undefined});
   if(r.ok){sha=(await r.json()).content.sha;break}
   if(r.status===409||r.status===422){const m=await gh('GET','db.json');
    if(m.ok){sha=(await m.json()).sha;const raw=await gh('GET','db.json',null,true);
     if(raw.ok){mergeIn(JSON.parse(await raw.text()));fs.writeFileSync(DB,JSON.stringify(db));console.log('merged remote before retry',db.users.length,'users')}}else sha=null}
   else{console.log('push status',r.status);break}}
 }catch(e){console.log('push failed',e.message)}
 busy=false;if(dirty)setTimeout(push,2000)}
const save=()=>{fs.writeFileSync(DB,JSON.stringify(db));if(GH){clearTimeout(tmr);tmr=setTimeout(push,3000)}};
const upImg=async(f)=>{if(!GH)return;for(let i=0;i<3;i++){try{const r=await gh('PUT','uploads/'+f,{message:'img',content:fs.readFileSync(path.join(UP,f)).toString('base64')});if(r.ok||r.status===422)return}catch{}await new Promise(r=>setTimeout(r,2000))}};
const getImg=async(f)=>{if(!GH)return false;try{const r=await gh('GET','uploads/'+f,null,true);if(!r.ok)return false;fs.writeFileSync(path.join(UP,f),Buffer.from(await r.arrayBuffer()));return true}catch{return false}};
const flush=async()=>{clearTimeout(tmr);fs.writeFileSync(DB,JSON.stringify(db));await push();process.exit(0)};
process.on('SIGTERM',flush);process.on('SIGINT',flush);
const id=()=>crypto.randomBytes(6).toString('hex');
const hash=(p,s)=>crypto.scryptSync(p,s,32).toString('hex');
const normPh=v=>String(v||'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[^0-9]/g,'');
const isAdmin=u=>!!u&&(String(u.phone||'')==='01017693768'||/^mohamed\s*raif$/i.test(String(u.name||'').trim()));
const isFounderU=u=>!!u&&(String(u.phone||'')==='01017693768'||/^mohamed\s*raif$/i.test(String(u.name||'').trim()));
const WELCOME_DEF='أنا صاحب تطبيق شلة. أهلاً بيكم في أول مجتمع مصري بنبنيه سوا 🤝';
const welcomeText=()=>((db.site&&db.site.welcome)||WELCOME_DEF);
const welcomeIdx=()=>{const f=db.users.filter(isFounderU)[0];if(!f)return -1;
 let i=db.posts.findIndex(p=>p&&p.uid===f.id&&p.wl===true);
 if(i<0)i=db.posts.findIndex(p=>p&&p.uid===f.id&&String(p.text||'').indexOf('أنا صاحب تطبيق شلة')>=0);
 return i};
const pub=u=>({id:u.id,username:u.username,name:u.name,bio:u.bio||'',fc:u.fc||0,avatar:u.avatar||'',cover:u.cover||'',followers:u.followers||[],online:Date.now()-(u.last||0)<12e4,last:u.last||0,recvMsg:u.recvMsg!==false,verified:!!u.verified,city:u.city||'',job:u.job||'',ig:u.ig||'',fb:u.fb||''});
const rel=(x,y)=>db.friends.find(f=>(f.from===x&&f.to===y)||(f.from===y&&f.to===x));
const R_TYPES=['like','love','haha','wow','sad','angry'];
const normP=p=>{if(!Array.isArray(p.reactions))p.reactions=[];if(!Array.isArray(p.likes))p.likes=[];if(!Array.isArray(p.comments))p.comments=[];
 for(const u of p.likes){if(!p.reactions.find(r=>r.uid===u))p.reactions.push({uid:u,t:'like'})}
 p.likes=p.reactions.map(r=>r.uid);return p};
const blocked=(a,b)=>{const A=db.users.find(x=>x.id===a),B=db.users.find(x=>x.id===b);return !!(A&&(A.blocked||[]).includes(b)||B&&(B.blocked||[]).includes(a))};
const canSee=(po,me)=>{if(!po)return false;if(po.uid===me)return true;if(blocked(me,po.uid))return false;if(po.privacy!=='friends')return true;const r=rel(me,po.uid);return !!(r&&r.ok)};
const tagsOf=t=>{const m=String(t||'').match(/#([\p{L}\p{N}_]+)/gu);return m?m.map(x=>x.slice(1).toLowerCase()):[]};
const fview=(u,me)=>{const r=rel(me,u.id);const fl=db.friends.filter(f=>f.ok&&(f.from===u.id||f.to===u.id)).map(f=>db.users.find(x=>x.id===(f.from===u.id?f.to:f.from))).filter(Boolean).map(pub);
 const mf=u.id===me?[]:fl.filter(f=>{const r2=rel(me,f.id);return r2&&r2.ok});
 return {...pub(u),friends:fl,blkd:((db.users.find(x=>x.id===me)||{}).blocked||[]).includes(u.id),followersList:(u.followers||[]).map(f=>pub(db.users.find(x=>x.id===f)||{name:'؟'})),mutual:mf,pin:u.pin||'',fs:!r?'none':r.ok?'friends':r.from===me?'sent':'received'}};
const AUDIO={'t1':'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Desert%20City.mp3','t2':'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Mystery%20Bazaar.mp3','t3':'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Tabuk.mp3','t4':'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Desert%20of%20Lost%20Souls.mp3','t5':'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Curse%20of%20the%20Scarab.mp3','t6':'https://archive.org/download/turkish-instrumental-music/oriental-world-128321.mp3','t7':'https://archive.org/download/turkish-instrumental-music/journey-to-the-middle-east-267316.mp3','t8':'https://archive.org/download/turkish-instrumental-music/maqam-reflections-340297.mp3','t9':'https://archive.org/download/turkish-instrumental-music/desert-spirit-beautiful-ethnic-inspirational-382434.mp3'};
const mime={'.html':'text/html;charset=utf-8','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.gif':'image/gif','.mp4':'video/mp4','.webm':'video/webm','.mp3':'audio/mpeg','.wav':'audio/wav','.m4a':'audio/mp4','.aac':'audio/aac','.ogg':'audio/ogg','.webmanifest':'application/manifest+json;charset=utf-8'};
function body(req){return new Promise(r=>{let b=[],n=0;req.on('data',c=>{n+=c.length;if(n<30e6)b.push(c)});req.on('end',()=>{try{r(JSON.parse(Buffer.concat(b)))}catch{r({})}})})}
async function saveImg(d){const m=/^data:(?:image|video|audio)\/(png|jpeg|webp|gif|mp4|webm|quicktime|mpeg|mp3|wav|x-wav|m4a|aac|ogg);base64,(.+)$/.exec(d||'');if(!m)return '';const ex={jpeg:'jpg',quicktime:'mp4',mpeg:'mp3','x-wav':'wav'}[m[1]]||m[1];const f=id()+'.'+ex;fs.writeFileSync(path.join(UP,f),Buffer.from(m[2],'base64'));await upImg(f);return '/uploads/'+f}
const note=(to,from,type,ref,rx)=>{if(to!==from)db.notifs.push({id:id(),to,from,type,ref,rx,ts:Date.now(),read:false})};
async function sendCode(u){if(u.vc&&Date.now()-u.vc.last<60000)return {ok:true};
 const code=String(crypto.randomInt(100000,1000000)),sl=id();
 try{const r=await fetch('https://api.brevo.com/v3/smtp/email',{method:'POST',headers:{'api-key':process.env.BREVO_KEY,'content-type':'application/json',accept:'application/json'},body:JSON.stringify({sender:{name:'شلّة',email:process.env.MAIL_FROM},to:[{email:u.email}],subject:'كود تفعيل شلّة: '+code,htmlContent:'<div dir="rtl" style="font-family:Arial,sans-serif;font-size:16px">أهلاً '+String(u.name).replace(/[<>&]/g,'')+'،<br>كود تفعيل حسابك في شلّة:<h2 style="letter-spacing:4px">'+code+'</h2>الكود صالح ١٠ دقايق. لو مش إنت اللي سجّلت تجاهل الرسالة دي.</div>'})});
 if(!r.ok){console.log('mail failed',r.status,(await r.text()).slice(0,200));return {ok:false,st:502,error:'مقدرناش نبعت الكود دلوقتي، جرّب كمان شوية'}}}
 catch(e){console.log('mail error',e.message);return {ok:false,st:502,error:'مقدرناش نبعت الكود دلوقتي، جرّب كمان شوية'}}
 u.vc={h:hash(code,sl),s:sl,exp:Date.now()+600000,att:0,last:Date.now()};return {ok:true}}
const view=(p,me)=>{normP(p);const u=db.users.find(x=>x.id===p.uid)||{};const rc={};for(const r of p.reactions)rc[r.t]=(rc[r.t]||0)+1;
 const imgs=p.images&&p.images.length?p.images:(p.image?[p.image]:[]);
 let sh=null;
 if(p.shared){const sp=db.posts.find(x=>x.id===p.shared);
  if(sp&&canSee(sp,me)){normP(sp);const su=db.users.find(x=>x.id===sp.uid)||{};
   sh={id:sp.id,text:sp.text,ts:sp.ts,images:sp.images&&sp.images.length?sp.images:(sp.image?[sp.image]:[]),author:pub(su)}}
  else sh={gone:true}}
 return{id:p.id,text:p.text,image:p.image,images:imgs,ts:p.ts,edited:!!p.edited,privacy:p.privacy||'public',bg:p.bg||'',music:p.music||'',location:p.location||'',event:p.event||null,live:!!p.live,shared:sh,shares:db.posts.filter(x=>x.shared===p.id).length,saved:(((db.users.find(x=>x.id===me)||{}).saved)||[]).includes(p.id),likes:p.likes.length,liked:p.likes.includes(me),reactions:{total:p.reactions.length,counts:rc,mine:(p.reactions.find(r=>r.uid===me)||{}).t||null,rlist:p.reactions.map(r=>({t:r.t,author:pub(db.users.find(x=>x.id===r.uid)||{})}))},author:pub(u),comments:p.comments.map(c=>({...c,author:pub(db.users.find(x=>x.id===c.uid)||{})}))}};
function founderFix(){try{const FOUNDER='مؤسس تطبيق شلة';let BRAND={};try{BRAND=require('./brandimg.json')}catch(e){}
 let PWA={};try{PWA=require('./pwa.json')}catch(e){}
 const isF=u=>/^mohamed\s*raif$/i.test(String(u.name||'').trim())||String(u.phone||'')==='01017693768';
 const list=db.users.filter(isF);if(!list.length)return;
 let ch=false;const fu=db.users.find(u=>String(u.phone||'')==='01017693768');if(process.env.FOUNDER_PW&&fu&&(!fu.salt||fu.pw!==hash(process.env.FOUNDER_PW,fu.salt))){fu.salt=id();fu.pw=hash(process.env.FOUNDER_PW,fu.salt);ch=true;console.log('founder pw set from env')}
 for(const u of list){if(!u.verified){u.verified=true;ch=true}if(u.bio!==FOUNDER){u.bio=FOUNDER;ch=true}if(!(u.fc>=10000)){u.fc=10000;ch=true}if(BRAND.v&&u.brandv!==BRAND.v){if(BRAND.avatar)u.avatar=BRAND.avatar;if(BRAND.cover)u.cover=BRAND.cover;u.brandv=BRAND.v;ch=true}else{if(BRAND.avatar&&!u.avatar){u.avatar=BRAND.avatar;ch=true}if(BRAND.cover&&!u.cover){u.cover=BRAND.cover;ch=true}}if(PWA.i192&&u.pwav!==PWA.v){u.avatar=PWA.i192;u.pwav=PWA.v;ch=true}}
 const f=list[0],WELCOME=welcomeText();
 const idx=welcomeIdx();
 if(idx<0){db.posts.push({id:id(),uid:f.id,text:WELCOME,image:'',ts:Date.now(),likes:[],comments:[],wl:true});ch=true;console.log('founder welcome post added')}
 else{const wp=db.posts[idx];if(wp.wl!==true){wp.wl=true;ch=true}if(String(wp.text||'')!==WELCOME){wp.text=WELCOME;ch=true}
  if(idx!==db.posts.length-1){db.posts.splice(idx,1);db.posts.push(wp);ch=true;console.log('founder welcome post moved to feed top')}}
 if(ch){save();console.log('founder profile fixed',list.length)}return ch}catch(e){console.log('founderFix failed',e.message)}}
load().then(()=>http.createServer(async(req,res)=>{
 const send=(c,o)=>{res.writeHead(c,{'content-type':'application/json'});res.end(JSON.stringify(o))};
 const url=new URL(req.url,'http://x');const p=url.pathname;
 const tok=(/tok=(\w+)/.exec(req.headers.cookie||'')||[])[1];const me=db.sessions[tok];const meU=db.users.find(u=>u.id===me);
 if(p.startsWith('/api/')){
  const b=req.method==='POST'?await body(req):{};
  if(p==='/api/signup'){const ph=normPh(b.phone),em=String(b.email||'').trim().toLowerCase(),pw=String(b.password||'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d));
   if(!b.name||!String(b.name).trim())return send(400,{error:'اكتب اسمك'});
   if(!ph&&!em)return send(400,{error:'اكتب رقم موبايل أو إيميل'});
   if(ph&&!/^\d{8,15}$/.test(ph))return send(400,{error:'اكتب رقم موبايل صحيح'});
   if(em&&(em.length>100||!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)))return send(400,{error:'اكتب إيميل صحيح'});
   if(pw.length<4)return send(400,{error:'الباسورد لازم يكون ٤ حروف أو أكتر'});
   if(em&&!process.env.BREVO_KEY)return send(503,{error:'التسجيل بالإيميل مش شغال دلوقتي، سجّل برقم الموبايل'});
   db.users=db.users.filter(u=>!(u.ev===false&&((em&&u.email===em)||(ph&&u.phone===ph))));
   if(ph&&db.users.find(u=>u.phone===ph))return send(400,{error:'الرقم ده مسجل قبل كده، سجّل دخول'});
   if(em&&db.users.find(u=>(u.email||'')===em))return send(400,{error:'الإيميل ده مسجل قبل كده، سجّل دخول'});
   const salt=id();const u={id:id(),username:'u'+id(),phone:ph,email:em,name:String(b.name).trim().slice(0,40),salt,pw:hash(pw,salt),bio:'',avatar:'',followers:[],ts:Date.now()};
   if(em){u.ev=false;const r=await sendCode(u);if(!r.ok)return send(r.st||502,{error:r.error});db.users.push(u);save();return send(200,{pending:true,email:em})}
   db.users.push(u);
   const t=id()+id();db.sessions[t]=u.id;save();res.setHeader('set-cookie',`tok=${t};Path=/;HttpOnly;Max-Age=31536000`);return send(200,pub(u))}
  if(p==='/api/verify'){const em=String(b.email||'').trim().toLowerCase(),code=String(b.code||'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g,'');const u=db.users.find(x=>x.ev===false&&x.email===em);
   if(!u||!u.vc)return send(400,{error:'اطلب كود جديد'});
   if(Date.now()>u.vc.exp)return send(400,{error:'الكود انتهت صلاحيته، اطلب كود جديد'});
   if(u.vc.att>=5)return send(429,{error:'محاولات كتير غلط، اطلب كود جديد'});
   if(hash(code,u.vc.s)!==u.vc.h){u.vc.att++;save();return send(400,{error:'الكود غلط'})}
   delete u.ev;delete u.vc;const t=id()+id();db.sessions[t]=u.id;save();res.setHeader('set-cookie',`tok=${t};Path=/;HttpOnly;Max-Age=31536000`);return send(200,pub(u))}
  if(p==='/api/resend'){const em=String(b.email||'').trim().toLowerCase();const u=db.users.find(x=>x.ev===false&&x.email===em);
   if(!u)return send(400,{error:'مفيش تسجيل مستني تفعيل'});
   if(u.vc&&Date.now()-u.vc.last<60000)return send(429,{error:'استنى دقيقة وبعدين اطلب كود تاني'});
   const r=await sendCode(u);if(!r.ok)return send(r.st||502,{error:r.error});save();return send(200,{ok:true})}
  if(p==='/api/login'){const k=String(b.phone||b.login||'').trim(),ph=normPh(k),pw=String(b.password||'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d));
   const u=k.includes('@')?db.users.find(x=>x.email&&x.email===k.toLowerCase()):(ph?db.users.find(x=>x.phone===ph):null);
   if(!u||hash(pw,u.salt)!==u.pw)return send(401,{error:'رقم الموبايل أو الإيميل أو الباسورد غلط'});
   if(u.banned)return send(403,{error:'الحساب ده موقوف. كلّم إدارة شلّة'});
   if(u.ev===false){const r=await sendCode(u);if(r.ok)save();return send(403,{error:'فعّل الإيميل الأول، بعتنالك كود',needVerify:true,email:u.email})}
   const t=id()+id();db.sessions[t]=u.id;save();res.setHeader('set-cookie',`tok=${t};Path=/;HttpOnly;Max-Age=31536000`);return send(200,pub(u))}
  if(p==='/api/logout'){delete db.sessions[tok];save();res.setHeader('set-cookie','tok=;Path=/;Max-Age=0');return send(200,{})}
  if(p==='/api/me')return meU?send(200,Object.assign(pub(meU),{admin:isAdmin(meU)})):send(401,{});
  if(!meU)return send(401,{error:'سجل دخول الأول'});
  meU.last=Date.now();
  if(p==='/api/feed'){const u=url.searchParams.get('user');let l=db.posts.filter(x=>canSee(x,me));if(u)l=l.filter(x=>x.uid===u);return send(200,[...l].reverse().slice(0,100).map(x=>view(x,me)))}
  if(p==='/api/postview'){const po=db.posts.find(x=>x.id===url.searchParams.get('id'));return po&&canSee(po,me)?send(200,view(po,me)):send(404,{error:'البوست مش موجود أو مش متاح ليك'})}
  if(p==='/api/post'){if(meU&&meU.banned)return send(403,{error:'الحساب موقوف، مش قادر تنشر'});const text=String(b.text||'').slice(0,2000).trim();
   let images=[];if(Array.isArray(b.images))images=(await Promise.all(b.images.slice(0,4).map(u=>saveImg(u)))).filter(Boolean);
   let image=images[0]||'';if(!image)image=await saveImg(b.image);
   if(!text&&!image&&!b.audio&&!b.music)return send(400,{error:'اكتب حاجة أو حط صورة'});
   if(!images.length&&image)images=[image];
   const BG=['','sunset','purple','pink','red','black','magenta','white'];let musicV=String(b.music||'').slice(0,80);if(b.music&&typeof b.music==='object'&&b.music.u)musicV={n:String(b.music.n||'أغنية').slice(0,60),u:String(b.music.u).slice(0,200)};if(b.audio){const au=await saveImg(b.audio);if(au)musicV={n:String(b.audioName||'أغنية من جهازي').slice(0,60),u:au}}const po={id:id(),uid:me,text,image,images,bg:BG.includes(b.bg)?b.bg:'',music:musicV,location:String(b.location||'').slice(0,80),event:(b.event&&b.event.t?{t:String(b.event.t).slice(0,80),d:String(b.event.d||'').slice(0,20),p:String(b.event.p||'').slice(0,80)}:null),live:!!b.live,ts:Date.now(),likes:[],comments:[],reactions:[],privacy:b.privacy==='friends'?'friends':'public'};db.posts.push(po);save();return send(200,view(po,me))}
  if(p==='/api/share'){const po=db.posts.find(x=>x.id===b.id);if(!po||!canSee(po,me))return send(404,{});
   if((po.privacy||'public')!=='public')return send(400,{error:'البوست ده مش عام، مينفعش يتشارك'});
   const t=String(b.text||'').slice(0,500).trim();
   const np={id:id(),uid:me,text:t,image:'',images:[],ts:Date.now(),likes:[],comments:[],reactions:[],privacy:'public',shared:po.shared||po.id};
   db.posts.push(np);note(po.uid,me,'share',po.id);save();return send(200,view(np,me))}
  if(p==='/api/likecomment'){const po=db.posts.find(x=>x.id===b.id);if(!po||!canSee(po,me))return send(404,{});
   const c=po.comments.find(x=>x.id===b.cid);if(!c)return send(404,{});
   if(!Array.isArray(c.likes))c.likes=[];const i=c.likes.indexOf(me);i<0?c.likes.push(me):c.likes.splice(i,1);if(i<0)note(c.uid,me,'clike',po.id);save();return send(200,view(po,me))}
  if(p==='/api/like'||p==='/api/react'){const po=db.posts.find(x=>x.id===b.id);if(!po||!canSee(po,me))return send(404,{});normP(po);
   let t=p==='/api/like'?'tap':String(b.type||'tap');const i=po.reactions.findIndex(r=>r.uid===me),had=i>=0?po.reactions[i].t:null;
   if(t==='tap'){if(i>=0)po.reactions.splice(i,1);else{po.reactions.push({uid:me,t:'like'});note(po.uid,me,'like',po.id,'like')}}
   else{t=R_TYPES.includes(t)?t:'like';if(had===t)po.reactions.splice(i,1);else{if(i>=0)po.reactions.splice(i,1);po.reactions.push({uid:me,t});note(po.uid,me,'like',po.id,t)}}
   po.likes=po.reactions.map(r=>r.uid);save();return send(200,view(po,me))}
  if(p==='/api/comment'){const po=db.posts.find(x=>x.id===b.id),t=String(b.text||'').slice(0,500).trim();if(!po||!t||!canSee(po,me))return send(400,{});
   const cm={id:id(),uid:me,text:t,ts:Date.now()};const pc=b.pid?po.comments.find(x=>x.id===b.pid):null;if(pc)cm.pid=pc.id;
   po.comments.push(cm);note(po.uid,me,'comment',po.id);if(pc)note(pc.uid,me,'reply',po.id);save();return send(200,view(po,me))}
  if(p==='/api/editpost'){const po=db.posts.find(x=>x.id===b.id&&x.uid===me);if(!po)return send(404,{});const t=String(b.text||'').slice(0,2000).trim();
   if(!t&&!po.image)return send(400,{error:'اكتب حاجة'});po.text=t;po.edited=true;if(b.privacy==='public'||b.privacy==='friends')po.privacy=b.privacy;save();return send(200,view(po,me))}
  if(p==='/api/editcomment'){const po=db.posts.find(x=>x.id===b.id);if(!po||!canSee(po,me))return send(404,{});
   const c=po.comments.find(x=>x.id===b.cid&&x.uid===me);if(!c)return send(404,{});const t=String(b.text||'').slice(0,500).trim();if(!t)return send(400,{});
   c.text=t;c.edited=true;save();return send(200,view(po,me))}
  if(p==='/api/delcomment'){const po=db.posts.find(x=>x.id===b.id);if(!po)return send(404,{});
   const c=po.comments.find(x=>x.id===b.cid);if(!c)return send(404,{});if(c.uid!==me&&po.uid!==me)return send(403,{});
   po.comments=po.comments.filter(x=>x.id!==c.id&&x.pid!==c.id);save();return send(200,view(po,me))}
  if(p==='/api/search'){const q=String(url.searchParams.get('q')||'').trim().slice(0,60),ql=q.toLowerCase();
   if(!ql)return send(200,{users:[],posts:[]});
   const users=db.users.filter(u=>u.ev!==false&&((u.name||'').toLowerCase().includes(ql)||(u.username||'').toLowerCase().includes(ql))).slice(0,20).map(pub);
   const posts=db.posts.filter(po=>canSee(po,me)&&(po.text||'').toLowerCase().includes(ql)).reverse().slice(0,50).map(x=>view(x,me));
   return send(200,{users,posts})}
  if(p==='/api/hashtag'){const t=String(url.searchParams.get('tag')||'').replace(/^#/,'').toLowerCase().slice(0,60);
   return send(200,db.posts.filter(po=>canSee(po,me)&&tagsOf(po.text).includes(t)).reverse().slice(0,100).map(x=>view(x,me)))}

  if(p==='/api/gchat'){const nm2=String(b.name||'').slice(0,50).trim();if(!nm2)return send(400,{error:'اكتب اسم المجموعة'});
   const mem=[...new Set([me,...(Array.isArray(b.members)?b.members:[]).filter(x=>db.users.find(u=>u.id===x))])];
   const im=b.image?await saveImg(b.image):'';
   const g={id:id(),name:nm2,image:im,members:mem,owner:me,ts:Date.now()};db.gchats.push(g);save();return send(200,{id:g.id})}
  if(p==='/api/gchats'){const l=db.gchats.filter(g=>g.members.includes(me)).map(g=>{const ms=db.msgs.filter(m=>m.gid===g.id);const last=ms[ms.length-1]||null;return{id:g.id,name:g.name,image:g.image||'',count:g.members.length,last:last?{text:last.text,ts:last.ts,from:last.from}:null,unread:ms.filter(m=>m.from!==me&&!(m.seen||[]).includes(me)).length}}).sort((a,b2)=>(b2.last?b2.last.ts:0)-(a.last?a.last.ts:0));return send(200,l)}
  if(p==='/api/gdm'){const gid=url.searchParams.get('g');const g=db.gchats.find(x=>x.id===gid);if(!g||!g.members.includes(me))return send(404,{});
   db.msgs.filter(m=>m.gid===gid).forEach(m=>{m.seen=m.seen||[];if(!m.seen.includes(me))m.seen.push(me)});save();
   return send(200,{group:{id:g.id,name:g.name,image:g.image||'',owner:g.owner,members:g.members.map(x=>pub(db.users.find(u=>u.id===x)||{}))},list:db.msgs.filter(m=>m.gid===gid).slice(-200).map(m=>({...m,fromUser:pub(db.users.find(u=>u.id===m.from)||{})}))})}
  if(p==='/api/gsend'){const g=db.gchats.find(x=>x.id===b.g);const t=String(b.text||'').slice(0,1000).trim();if(!g||!g.members.includes(me)||!t)return send(400,{});
   db.msgs.push({id:id(),gid:g.id,from:me,text:t,ts:Date.now(),seen:[me]});
   g.members.filter(x=>x!==me).forEach(x=>note(x,me,'msg',g.id));save();return send(200,{})}
  if(p==='/api/gadd'){const g=db.gchats.find(x=>x.id===b.g);if(!g||!g.members.includes(me))return send(404,{});
   (Array.isArray(b.members)?b.members:[]).forEach(x=>{if(db.users.find(u=>u.id===x)&&!g.members.includes(x))g.members.push(x)});save();return send(200,{count:g.members.length})}
  if(p==='/api/gname'){const g=db.gchats.find(x=>x.id===b.g);if(!g||!g.members.includes(me))return send(404,{});
   if(b.name)g.name=String(b.name).slice(0,50);if(b.image){const im=await saveImg(b.image);if(im)g.image=im}save();return send(200,{ok:1})}
  if(p==='/api/trends'){const since=Date.now()-7*864e5;const m={};db.posts.filter(po=>canSee(po,me)&&po.ts>=since).forEach(po=>{new Set(tagsOf(po.text)).forEach(t=>{m[t]=(m[t]||0)+1})});return send(200,Object.entries(m).sort((a,b2)=>b2[1]-a[1]).slice(0,30).map(([tag,n])=>({tag,n})))}
  if(p==='/api/suggestions'){const my=db.friends.filter(f=>f.ok&&(f.from===me||f.to===me)).map(f=>f.from===me?f.to:f.from);
   const pend=new Set(db.friends.filter(f=>!f.ok&&(f.from===me||f.to===me)).map(f=>f.from===me?f.to:f.from));const mySet=new Set(my);
   return send(200,db.users.filter(u=>u.id!==me&&u.ev!==false&&!mySet.has(u.id)&&!pend.has(u.id))
    .map(u=>({u,mut:my.filter(x=>{const r=rel(x,u.id);return r&&r.ok}).length}))
    .sort((a,b2)=>b2.mut-a.mut).slice(0,10).map(x=>({...pub(x.u),mutual:x.mut})))}
  if(p==='/api/delete'){const i=db.posts.findIndex(x=>x.id===b.id&&x.uid===me);if(i>=0){db.posts.splice(i,1);save()}return send(200,{})}
  if(p==='/api/profile'){if(b.name)meU.name=String(b.name).slice(0,40);if(typeof b.bio==='string')meU.bio=b.bio.slice(0,200);if(b.avatar)meU.avatar=await saveImg(b.avatar)||meU.avatar;if(b.cover)meU.cover=await saveImg(b.cover)||meU.cover;if(b.bday)meU.bday=String(b.bday).slice(0,5);if(typeof b.recvMsg==='boolean')meU.recvMsg=b.recvMsg;if(typeof b.city==='string')meU.city=b.city.slice(0,40);if(typeof b.job==='string')meU.job=b.job.slice(0,40);if(typeof b.ig==='string')meU.ig=b.ig.replace(/[^A-Za-z0-9._]/g,'').slice(0,30);if(typeof b.fb==='string')meU.fb=b.fb.replace(/[^A-Za-z0-9._]/g,'').slice(0,30);save();return send(200,pub(meU))}
  if(p==='/api/user'){const q=url.searchParams.get('u')||'';const u=db.users.find(x=>x.username===q||x.id===q);return u?send(200,fview(u,me)):send(404,{error:'مش موجود'})}
 if(p==='/api/block'){const u=db.users.find(x=>x.id===b.id);if(!u||u.id===me)return send(400,{});meU.blocked=meU.blocked||[];const i=meU.blocked.indexOf(u.id);
  if(i>=0)meU.blocked.splice(i,1);
  else{meU.blocked.push(u.id);const r=rel(me,u.id);if(r)db.friends.splice(db.friends.indexOf(r),1);meU.followers=(meU.followers||[]).filter(x=>x!==u.id);u.followers=(u.followers||[]).filter(x=>x!==me)}
  save();return send(200,{blocked:i<0})}
 if(p==='/api/friend'){const u=db.users.find(x=>x.id===b.id);if(!u||u.id===me)return send(400,{});const r=rel(me,u.id);
 if(!r)db.friends.push({id:id(),from:me,to:u.id,ok:false,ts:Date.now()}),note(u.id,me,'freq','');
 else if(r.ok||r.from===me)db.friends.splice(db.friends.indexOf(r),1);
 else{r.ok=true;note(u.id,me,'facc','')}
 save();return send(200,fview(u,me))}
 if(p==='/api/friend-respond'){const r=rel(me,b.id);if(!r||r.ok||r.to!==me)return send(400,{});
 if(b.accept){r.ok=true;note(b.id,me,'facc','')}else db.friends.splice(db.friends.indexOf(r),1);save();return send(200,{})}
  if(p==='/api/follow'){const u=db.users.find(x=>x.id===b.id);if(!u||u.id===me)return send(400,{});u.followers=u.followers||[];const i=u.followers.indexOf(me);i<0?u.followers.push(me):u.followers.splice(i,1);if(i<0)note(u.id,me,'follow','');save();return send(200,pub(u))}
  if(p==='/api/pin'){const po=db.posts.find(x=>x.id===b.id);if(!po||po.uid!==me)return send(400,{});meU.pin=meU.pin===po.id?null:po.id;save();return send(200,{pin:meU.pin})}
  if(p==='/api/storyview'){const st=db.stories.find(x=>x.id===b.id);if(!st)return send(404,{});if(st.uid!==me){st.views=st.views||[];if(!st.views.includes(me)){st.views.push(me);save()}}return send(200,{})}
  if(p==='/api/story'){const im=await saveImg(b.image);if(!im)return send(400,{error:'اختار صورة'});db.stories.push({id:id(),uid:me,image:im,text:String(b.text||'').slice(0,100),ts:Date.now()});save();return send(200,{})}
  if(p==='/api/memories'){const my=db.posts.filter(x=>x.uid===me).sort((a,b2)=>a.ts-b2.ts);const d=new Date();
   const sameDay=t=>{const x=new Date(t);return x.getMonth()===d.getMonth()&&x.getDate()===d.getDate()&&x.getFullYear()<d.getFullYear()};
   const today=my.filter(x=>sameDay(x.ts)).slice(-6).reverse().map(x=>({...view(x,me),years:d.getFullYear()-new Date(x.ts).getFullYear()}));
   const first=my.slice(0,2).reverse().map(x=>view(x,me));
   return send(200,{today,first,total:my.length})}
  if(p==='/api/reels'){return send(200,db.posts.filter(x=>canSee(x,me)&&(x.images||[]).some(u=>/\.(mp4|webm)(\?|$)/.test(u))).reverse().slice(0,40).map(x=>view(x,me)))}
  if(p==='/api/groups'){return send(200,(db.groups||[]).map(g=>({id:g.id,name:g.name,desc:g.desc||'',members:(g.members||[]).length,mine:(g.members||[]).includes(me),owner:g.owner===me})))}
  if(p==='/api/group'){if(b.action==='join'){const g=(db.groups||[]).find(x=>x.id===b.id);if(!g)return send(404,{});g.members=g.members||[];const i=g.members.indexOf(me);i<0?g.members.push(me):g.members.splice(i,1);save();return send(200,{joined:i<0,members:g.members.length})}
   const n=String(b.name||'').trim().slice(0,60);if(!n)return send(400,{error:'اكتب اسم المجموعة'});
   const g={id:id(),name:n,desc:String(b.desc||'').slice(0,200),owner:me,members:[me],ts:Date.now()};db.groups.push(g);save();return send(200,{id:g.id})}
  if(p==='/api/groupfeed'){const g=(db.groups||[]).find(x=>x.id===url.searchParams.get('id'));if(!g)return send(404,{});
   return send(200,{group:{id:g.id,name:g.name,desc:g.desc||'',members:(g.members||[]).length,mine:(g.members||[]).includes(me),owner:g.owner===me},posts:db.posts.filter(x=>x.gid===g.id).reverse().slice(0,50).map(x=>view(x,me))})}
  if(p==='/api/grouppost'){const g=(db.groups||[]).find(x=>x.id===b.id);if(!g||!(g.members||[]).includes(me))return send(400,{});const text=String(b.text||'').slice(0,2000).trim();if(!text)return send(400,{error:'اكتب حاجة'});
   const po={id:id(),uid:me,text,image:'',images:[],ts:Date.now(),likes:[],comments:[],reactions:[],privacy:'public',gid:g.id};db.posts.push(po);save();return send(200,view(po,me))}
  if(p==='/api/pages'){return send(200,(db.pages||[]).map(g=>({id:g.id,name:g.name,desc:g.desc||'',likes:(g.likes||[]).length,mine:(g.likes||[]).includes(me),owner:g.owner===me})))}
  if(p==='/api/page'){if(b.action==='like'){const g=(db.pages||[]).find(x=>x.id===b.id);if(!g)return send(404,{});g.likes=g.likes||[];const i=g.likes.indexOf(me);i<0?g.likes.push(me):g.likes.splice(i,1);save();return send(200,{liked:i<0,likes:g.likes.length})}
   const n=String(b.name||'').trim().slice(0,60);if(!n)return send(400,{error:'اكتب اسم الصفحة'});
   const g={id:id(),name:n,desc:String(b.desc||'').slice(0,200),owner:me,likes:[me],ts:Date.now()};db.pages.push(g);save();return send(200,{id:g.id})}
  if(p==='/api/pagefeed'){const g=(db.pages||[]).find(x=>x.id===url.searchParams.get('id'));if(!g)return send(404,{});
   return send(200,{page:{id:g.id,name:g.name,desc:g.desc||'',likes:(g.likes||[]).length,mine:(g.likes||[]).includes(me),owner:g.owner===me},posts:db.posts.filter(x=>x.pid===g.id).reverse().slice(0,50).map(x=>view(x,me))})}
  if(p==='/api/pagepost'){const g=(db.pages||[]).find(x=>x.id===b.id);if(!g||g.owner!==me)return send(400,{});const text=String(b.text||'').slice(0,2000).trim();if(!text)return send(400,{error:'اكتب حاجة'});
   const po={id:id(),uid:me,text,image:'',images:[],ts:Date.now(),likes:[],comments:[],reactions:[],privacy:'public',pid:g.id};db.posts.push(po);save();return send(200,view(po,me))}
  if(p==='/api/birthdays'){const fl=db.friends.filter(f=>f.ok&&(f.from===me||f.to===me)).map(f=>f.from===me?f.to:f.from);
   const d=new Date(),m=d.getMonth()+1,day=d.getDate();
   const list=db.users.filter(u=>fl.includes(u.id)&&u.bday&&Number(String(u.bday).slice(0,2))===m).map(u=>({...pub(u),bday:u.bday,day:Number(String(u.bday).slice(3,5))}))
    .sort((a,b2)=>a.day-b2.day).map(u=>({...u,today:u.day===day}));
   return send(200,{month:m,today:list.filter(u=>u.today),list,mine:meU.bday||''})}
  if(p==='/api/stories'){const m={};db.stories.filter(x=>Date.now()-x.ts<864e5).forEach(x=>(m[x.uid]=m[x.uid]||[]).push(x));return send(200,Object.entries(m).map(([u,l])=>({author:pub(db.users.find(x=>x.id===u)),items:l.map(x=>({id:x.id,uid:x.uid,image:x.image,text:x.text,ts:x.ts,vc:(x.views||[]).length,viewers:x.uid===me?(x.views||[]).map(v=>pub(db.users.find(z=>z.id===v)||{name:'؟'})):[]}))}))) }
  if(p==='/api/notifs'){const l=db.notifs.filter(n=>n.to===me).reverse().slice(0,50).map(n=>{const r=n.type==='freq'?rel(me,n.from):null;return {...n,pending:!!(r&&!r.ok&&r.to===me),author:pub(db.users.find(x=>x.id===n.from)||{})}});const un=l.filter(n=>!n.read).length;const pend=db.friends.filter(f=>!f.ok&&f.to===me).length;if(url.searchParams.get('read')){db.notifs.forEach(n=>{if(n.to===me)n.read=true});save()}return send(200,{unread:Math.max(un,pend),pending:pend,list:l})}
  if(p==='/api/inbox'){const o={};db.msgs.filter(m=>!m.gid&&(m.from===me||m.to===me)).forEach(m=>{const k=m.from===me?m.to:m.from;o[k]=m});const un=db.msgs.filter(m=>!m.gid&&m.to===me&&!m.read).length;return send(200,{unread:un,list:Object.entries(o).map(([k,m])=>({user:pub(db.users.find(x=>x.id===k)||{}),last:m.text,ts:m.ts,unread:db.msgs.filter(x=>!x.gid&&x.to===me&&x.from===k&&!x.read).length})).sort((a,b)=>b.ts-a.ts)})}
  if(p==='/api/typing'){meU.typing={to:b.to,ts:Date.now()};return send(200,{})}
  if(p==='/api/dm'){const w=url.searchParams.get('with');db.msgs.forEach(m=>{if(m.to===me&&m.from===w)m.read=true});save();const ou=db.users.find(x=>x.id===w);const tp=ou&&ou.typing&&ou.typing.to===me&&Date.now()-ou.typing.ts<5000;return send(200,{list:db.msgs.filter(m=>(m.from===me&&m.to===w)||(m.from===w&&m.to===me)).slice(-200),typing:!!tp})}
  if(p==='/api/save'){const po=db.posts.find(x=>x.id===b.id);if(!po||!canSee(po,me))return send(404,{});meU.saved=meU.saved||[];const i=meU.saved.indexOf(po.id);i<0?meU.saved.push(po.id):meU.saved.splice(i,1);save();return send(200,{saved:i<0})}
  if(p==='/api/saved'){meU.saved=meU.saved||[];return send(200,db.posts.filter(x=>meU.saved.includes(x.id)&&canSee(x,me)).reverse().map(x=>view(x,me)))}
  if(p==='/api/reactmsg'){const m=db.msgs.find(x=>x.id===b.id);if(!m||(m.from!==me&&m.to!==me))return send(404,{});m.rx=m.rx||{};if(m.rx[me])delete m.rx[me];else m.rx[me]='❤️';save();return send(200,{})}
  if(p==='/api/delmsg'){const i=db.msgs.findIndex(m=>m.id===b.id&&m.from===me);if(i>=0){db.msgs.splice(i,1);save()}return send(200,{})}
  if(p==='/api/send'){const t=String(b.text||'').slice(0,1000).trim();if(!t||!db.users.find(x=>x.id===b.to))return send(400,{});db.msgs.push({id:id(),from:me,to:b.to,text:t,ts:Date.now(),read:false});save();return send(200,{})}
  if(p==='/api/people'){return send(200,db.users.filter(u=>u.id!==me&&u.ev!==false&&!blocked(me,u.id)).map(pub))}

  if(p==='/api/site'){const st=db.site||{};return send(200,{name:st.name||'شلّة',logo:st.logo||'',cover:st.cover||'',welcome:st.welcome||''})}
  if(p==='/api/admin/stats'){if(!isAdmin(meU))return send(403,{error:'للأدمين بس'});
   const day=864e5;const t0=new Date();t0.setHours(0,0,0,0);const since=t0.getTime();
   return send(200,{users:db.users.length,posts:db.posts.length,comments:db.posts.reduce((a,x)=>a+((x.comments||[]).length),0),likes:db.posts.reduce((a,x)=>a+((x.reactions||[]).length),0),follows:db.users.reduce((a,u)=>a+((u.followers||[]).length),0),today:db.users.filter(u=>(u.ts||0)>=since).length,banned:db.users.filter(u=>u.banned).length,verified:db.users.filter(u=>u.verified).length})}
  if(p==='/api/admin/posts'){if(!isAdmin(meU))return send(403,{error:'للأدمين بس'});
   const q=String(url.searchParams.get('q')||'').toLowerCase().slice(0,60);
   const l=db.posts.filter(x=>!q||String(x.text||'').toLowerCase().includes(q)||String((db.users.find(u=>u.id===x.uid)||{}).name||'').toLowerCase().includes(q))
    .sort((a,b2)=>b2.ts-a.ts).slice(0,60).map(x=>{const u=db.users.find(y=>y.id===x.uid)||{};return{id:x.id,text:String(x.text||'').slice(0,200),image:(x.images&&x.images[0])||x.image||'',ts:x.ts,privacy:x.privacy||'public',likes:(x.reactions||[]).length,comments:(x.comments||[]).length,cm:(x.comments||[]).map(c=>({id:c.id,text:String(c.text||'').slice(0,120),author:((db.users.find(y=>y.id===c.uid)||{}).name)||'?'})),author:{id:u.id||'',name:u.name||'؟',username:u.username||''}}});
   return send(200,l)}
  if(p==='/api/admin/users'){if(!isAdmin(meU))return send(403,{error:'للأدمين بس'});
   const q=String(url.searchParams.get('q')||'').toLowerCase().slice(0,60);
   const l=db.users.filter(u=>!q||String(u.name||'').toLowerCase().includes(q)||String(u.phone||'').includes(q)||String(u.username||'').toLowerCase().includes(q))
    .slice(0,80).map(u=>({id:u.id,name:u.name||'؟',username:u.username||'',phone:String(u.phone||'').slice(-4),verified:!!u.verified,banned:!!u.banned,avatar:u.avatar||'',followers:(u.followers||[]).length,posts:db.posts.filter(x=>x.uid===u.id).length}));
   return send(200,l)}
  if(p==='/api/admin/delpost'){if(!isAdmin(meU))return send(403,{error:'للأدمين بس'});const i=db.posts.findIndex(x=>x.id===b.id);if(i<0)return send(404,{});db.posts.splice(i,1);save();return send(200,{ok:1})}
  if(p==='/api/admin/delcomment'){if(!isAdmin(meU))return send(403,{error:'للأدمين بس'});const po=db.posts.find(x=>x.id===b.pid);if(!po)return send(404,{});const i=(po.comments||[]).findIndex(c=>c.id===b.cid);if(i<0)return send(404,{});po.comments.splice(i,1);save();return send(200,{ok:1})}
  if(p==='/api/admin/ban'){if(!isAdmin(meU))return send(403,{error:'للأدمين بس'});const u=db.users.find(x=>x.id===b.id);if(!u)return send(404,{});if(isAdmin(u))return send(400,{error:'مش ممكن توقف حساب الأدمن'});u.banned=b.v!==false;if(u.banned){Object.keys(db.sessions).forEach(k=>{if(db.sessions[k]===u.id)delete db.sessions[k]})}save();return send(200,{id:u.id,banned:!!u.banned})}
  if(p==='/api/admin/deluser'){if(!isAdmin(meU))return send(403,{error:'للأدمين بس'});const u=db.users.find(x=>x.id===b.id);if(!u)return send(404,{});if(isAdmin(u))return send(400,{error:'مش ممكن تمسح حساب الأدمن'});
   db.users=db.users.filter(x=>x.id!==u.id);db.posts=db.posts.filter(x=>x.uid!==u.id);db.stories=db.stories.filter(x=>x.uid!==u.id);
   db.msgs=db.msgs.filter(x=>x.from!==u.id&&x.to!==u.id);db.notifs=db.notifs.filter(x=>x.to!==u.id&&x.from!==u.id);
   db.friends=db.friends.filter(x=>x.from!==u.id&&x.to!==u.id);
   db.users.forEach(x=>{x.followers=(x.followers||[]).filter(f=>f!==u.id);x.following=(x.following||[]).filter(f=>f!==u.id)});
   Object.keys(db.sessions).forEach(k=>{if(db.sessions[k]===u.id)delete db.sessions[k]});
   (db.gchats||[]).forEach(g=>{g.members=(g.members||[]).filter(m=>m!==u.id)});
   save();return send(200,{ok:1})}
  if(p==='/api/report'){const po=db.posts.find(x=>x.id===b.id);if(!po)return send(404,{error:'البوست مش موجود'});
   db.reports=db.reports||[];
   if(db.reports.some(r=>r.pid===po.id&&r.uid===me&&r.status==='open'))return send(200,{ok:1,dup:true});
   db.reports.push({id:id(),pid:po.id,uid:me,reason:String(b.reason||'').slice(0,200),ts:Date.now(),status:'open'});save();return send(200,{ok:1})}
  if(p==='/api/admin/reports'){if(!isAdmin(meU))return send(403,{error:'للأدمين بس'});db.reports=db.reports||[];
   const l=db.reports.filter(r=>r.status==='open').sort((a,b2)=>b2.ts-a.ts).slice(0,80).map(r=>{const po=db.posts.find(x=>x.id===r.pid);const u=db.users.find(x=>x.id===(po?po.uid:''))||{};
    return{id:r.id,pid:r.pid,reason:r.reason||'',ts:r.ts,text:po?String(po.text||'').slice(0,160):'',gone:!po,author:{id:u.id||'',name:u.name||'؟',username:u.username||''},reporter:(db.users.find(x=>x.id===r.uid)||{}).name||'؟'}});
   return send(200,l)}
  if(p==='/api/admin/report-act'){if(!isAdmin(meU))return send(403,{error:'للأدمين بس'});db.reports=db.reports||[];
   const r=db.reports.find(x=>x.id===b.rid);if(!r)return send(404,{error:'البلاغ مش موجود'});const po=db.posts.find(x=>x.id===r.pid);
   if(b.act==='del'){if(po){db.posts=db.posts.filter(x=>x.id!==po.id);db.reports=db.reports.filter(x=>x.pid!==po.id)}else db.reports=db.reports.filter(x=>x.id!==r.id)}
   else if(b.act==='ban'){if(po){const u=db.users.find(x=>x.id===po.uid);if(u&&!isAdmin(u)){u.banned=true;Object.keys(db.sessions).forEach(k=>{if(db.sessions[k]===u.id)delete db.sessions[k]})}}db.reports=db.reports.filter(x=>x.id!==r.id)}
   else db.reports=db.reports.filter(x=>x.id!==r.id);
   save();return send(200,{ok:1})}
  if(p==='/api/admin/broadcast'){if(!isAdmin(meU))return send(403,{error:'للأدمين بس'});
   const t=String(b.text||'').trim().slice(0,300);if(!t)return send(400,{error:'اكتب الرسالة الأول'});
   let n=0;for(const u of db.users){if(u.id===me)continue;db.notifs.push({id:id(),to:u.id,from:me,type:'admin',text:t,ts:Date.now(),read:false});n++}
   save();return send(200,{sent:n})}
  if(p==='/api/admin/growth'){if(!isAdmin(meU))return send(403,{error:'للأدمين بس'});
   const out=[];const t0=new Date();t0.setHours(0,0,0,0);
   for(let i=6;i>=0;i--){const st=t0.getTime()-i*864e5,en=st+864e5;
    out.push({d:st,u:db.users.filter(x=>(x.ts||0)>=st&&(x.ts||0)<en).length,p:db.posts.filter(x=>(x.ts||0)>=st&&(x.ts||0)<en).length})}
   return send(200,out)}
  if(p==='/api/admin/backup'){if(!isAdmin(meU))return send(403,{error:'للأدمين بس'});
   const dump={app:'shella',v:1,at:Date.now(),users:db.users,posts:db.posts,stories:db.stories,msgs:db.msgs,notifs:db.notifs,friends:db.friends,groups:db.groups,pages:db.pages,gchats:db.gchats||[],reports:db.reports||[],site:db.site||{}};
   const d=new Date();const two=n=>String(n).padStart(2,'0');
   const nm='shella-backup-'+d.getFullYear()+'-'+two(d.getMonth()+1)+'-'+two(d.getDate())+'-'+two(d.getHours())+two(d.getMinutes())+'.json';
   res.writeHead(200,{'content-type':'application/json; charset=utf-8','content-disposition':'attachment; filename="'+nm+'"','cache-control':'no-store'});
   return res.end(JSON.stringify(dump))}
  if(p==='/api/admin/restore'){if(!isAdmin(meU))return send(403,{error:'للأدمين بس'});
   const d=b&&b.data;if(!d||!Array.isArray(d.users)||!Array.isArray(d.posts))return send(400,{error:'الملف ده مش نسخة شلّة صحيحة'});
   if(d.users.length>5000||d.posts.length>50000)return send(400,{error:'الملف كبير أكتر من المسموح'});
   if(!d.users.some(u=>u&&String(u.phone||'')==='01017693768'))return send(400,{error:'النسخة دي مفيهاش حساب المؤسس، مش هينفع ترجعها'});
   const arr=k=>Array.isArray(d[k])?d[k]:[];
   db.users=d.users.filter(u=>u&&u.id&&u.name);
   db.posts=d.posts.filter(x=>x&&x.id);
   db.stories=arr('stories');db.msgs=arr('msgs');db.notifs=arr('notifs');db.friends=arr('friends');
   db.groups=arr('groups');db.pages=arr('pages');db.gchats=arr('gchats');db.reports=arr('reports');
   if(d.site&&typeof d.site==='object')db.site={name:String(d.site.name||'شلّة').slice(0,30),logo:String(d.site.logo||''),cover:String(d.site.cover||''),welcome:String(d.site.welcome||'').slice(0,300)};
   const ids=new Set(db.users.map(u=>u.id));Object.keys(db.sessions).forEach(k=>{if(!ids.has(db.sessions[k]))delete db.sessions[k]});
   save();founderFix();
   return send(200,{ok:1,users:db.users.length,posts:db.posts.length,comments:db.posts.reduce((a,x)=>a+((x.comments||[]).length),0)})}
  if(p==='/api/admin/settings'){if(!isAdmin(meU))return send(403,{error:'للأدمين بس'});
   db.site=db.site||{};
   if(typeof b.name==='string'&&b.name.trim())db.site.name=b.name.trim().slice(0,30);
   if(typeof b.welcome==='string'){db.site.welcome=b.welcome.slice(0,300);
    const wv=welcomeText();const wi=welcomeIdx();
    if(wi>=0){db.posts[wi].text=wv;db.posts[wi].wl=true}
    else{const f=db.users.filter(isFounderU)[0];if(f)db.posts.push({id:id(),uid:f.id,text:wv,image:'',ts:Date.now(),likes:[],comments:[],wl:true})}}
   if(b.logo){const im=await saveImg(b.logo);if(im)db.site.logo=im}
   if(b.cover){const im=await saveImg(b.cover);if(im)db.site.cover=im}
   save();return send(200,{name:db.site.name,logo:db.site.logo||'',cover:db.site.cover||'',welcome:db.site.welcome||''})}
  if(p==='/api/admin/verify'){if(!isAdmin(meU))return send(403,{error:'للأدمين بس'});const u=db.users.find(x=>x.id===b.id);if(!u)return send(404,{});u.verified=b.v!==false;save();return send(200,{id:u.id,verified:!!u.verified,name:u.name})}
  if(p==='/api/admin/users'){if(!isAdmin(meU))return send(403,{error:'للأدمين بس'});return send(200,db.users.slice().sort((a,b2)=>(b2.verified?1:0)-(a.verified?1:0)||String(a.name).localeCompare(String(b2.name))).slice(0,200).map(u=>({id:u.id,name:u.name,username:u.username,verified:!!u.verified,avatar:u.avatar||''})))}
  if(p==='/api/dash'){const mine=db.posts.filter(x=>x.uid===me);const rx=mine.reduce((a,x)=>a+(x.reactions||[]).length,0);const cm=mine.reduce((a,x)=>a+(x.comments||[]).length,0);const st=db.stories.filter(x=>x.uid===me);const vw=st.reduce((a,x)=>a+((x.views||[]).length),0);const mu=db.users.find(x=>x.id===me)||{};
   return send(200,{posts:mine.length,reactions:rx,comments:cm,friends:db.friends.filter(f=>f.ok&&(f.from===me||f.to===me)).length,followers:(mu.followers||[]).length,stories:st.length,storyViews:vw,totalUsers:db.users.length,totalPosts:db.posts.length,groups:(db.groups||[]).length,pages:(db.pages||[]).length})}
  if(p==='/api/badges'){const week=Date.now()-7*864e5;const wp=db.posts.filter(x=>x.ts>=week);
   const score={};for(const po of wp){const v=(po.reactions||[]).length+(po.comments||[]).length;score[po.uid]=(score[po.uid]||0)+v}
   const top=Object.entries(score).sort((a,b)=>b[1]-a[1]).slice(0,10).map(([u,v])=>({user:pub(db.users.find(x=>x.id===u)||{}),n:v}));
   const cnt={};wp.forEach(po=>cnt[po.uid]=(cnt[po.uid]||0)+1);
   const posters=Object.entries(cnt).sort((a,b)=>b[1]-a[1]).slice(0,10).map(([u,v])=>({user:pub(db.users.find(x=>x.id===u)||{}),n:v}));
   const mineAll=db.posts.filter(x=>x.uid===me);const rx=mineAll.reduce((a,x)=>a+(x.reactions||[]).length,0);const fr=db.friends.filter(f=>f.ok&&(f.from===me||f.to===me)).length;
   const b=[];const rank=top.findIndex(t=>t.user.id===me);
   if(rank===0)b.push({i:'👑',t:'نجم الأسبوع',d:'الناس بتتفاعل معاك أكتر من أي حد الأسبوع ده'});
   else if(rank>0&&rank<3)b.push({i:'🥈',t:'تاني الأسبوع',d:'من أكتر ٣ بيتفاعلوا'});
   if(mineAll.length>=10)b.push({i:'✍️',t:'كاتب نشيط',d:mineAll.length+' بوست'});
   if(rx>=50)b.push({i:'🔥',t:'متفاعل',d:rx+' تفاعل على بوستاتك'});
   if(fr>=10)b.push({i:'🤝',t:'صاحب شلة',d:fr+' صديق'});
   if(db.users.findIndex(x=>x.id===me)<100)b.push({i:'🚀',t:'من أول 100',d:'من أول الناس اللي دخلوا شلة'});
   if(!b.length)b.push({i:'🌱',t:'البداية',d:'انشر بوستات وتفاعل عشان تاخد مواجز'});
   return send(200,{top,posters,mine:b})}
  return send(404,{});
 }
 if(p.startsWith('/audio/')){const k=path.basename(p).replace(/\.mp3$/,'');const src=AUDIO[k];if(!src){res.writeHead(404);return res.end()}
  const af=path.join(UP,'a_'+k+'.mp3');
  if(!fs.existsSync(af)){try{const r=await fetch(src);if(!r.ok){res.writeHead(502);return res.end()}fs.writeFileSync(af,Buffer.from(await r.arrayBuffer()))}catch(e){res.writeHead(502);return res.end()}}
  res.writeHead(200,{'content-type':'audio/mpeg'});return fs.createReadStream(af).pipe(res)}
  if(p==='/robots.txt'){res.writeHead(200,{'content-type':'text/plain; charset=utf-8'});return res.end('User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: https://shella-1z2c.onrender.com/sitemap.xml\n')}
  if(p==='/sitemap.xml'){const base='https://shella-1z2c.onrender.com';const pages=['/','/menu','/reels','/groups','/trends','/pages','/events','/badges','/friends','/birthdays'];const posts=db.posts.filter(x=>(x.privacy||'public')==='public').slice(-800).map(x=>'/p/'+x.id);const urls=[...pages,...posts];const xml='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.map(u=>'<url><loc>'+base+u+'</loc></url>').join('')+'</urlset>';res.writeHead(200,{'content-type':'application/xml; charset=utf-8'});return res.end(xml)}
  if(p==='/manifest.webmanifest'||p==='/manifest.json'){const m={name:'شلّة',short_name:'شلّة',description:'شلّة تطبيق مصري للتواصل الاجتماعي: بوستات وريلز وقصص وشات ومجموعات',lang:'ar',dir:'rtl',start_url:'/',scope:'/',display:'standalone',orientation:'portrait',background_color:'#0b0616',theme_color:'#7b2ff7',icons:[{src:'/icon-192.png',sizes:'192x192',type:'image/png',purpose:'any'},{src:'/icon-512.png',sizes:'512x512',type:'image/png',purpose:'any'},{src:'/icon-maskable-512.png',sizes:'512x512',type:'image/png',purpose:'maskable'}]};res.writeHead(200,{'content-type':'application/manifest+json;charset=utf-8','cache-control':'public, max-age=3600'});return res.end(JSON.stringify(m))}
  if(p==='/icon-192.png'||p==='/icon-512.png'||p==='/icon-maskable-512.png'||p==='/apple-touch-icon.png'||p==='/favicon.png'){try{const P=require('./pwa.json');const k={'/icon-192.png':'i192','/icon-512.png':'i512','/icon-maskable-512.png':'imask','/apple-touch-icon.png':'i192','/favicon.png':'ifav'}[p];const b=Buffer.from(String(P[k]||P.i192||'').split(',')[1]||'','base64');if(!b.length)throw 0;res.writeHead(200,{'content-type':'image/png','cache-control':'public, max-age=604800'});return res.end(b)}catch(e){res.writeHead(404);return res.end()}}
  if(p==='/og.jpg'||p==='/preview.jpg'){try{const B=require('./brandimg.json');const b=Buffer.from(String(B.og||'').split(',')[1]||'','base64');if(!b.length)throw 0;res.writeHead(200,{'content-type':'image/jpeg','cache-control':'public, max-age=86400'});return res.end(b)}catch(e){res.writeHead(404);return res.end()}}
 let f=p.startsWith('/uploads/')?path.join(UP,path.basename(p)):path.join(__dirname,p==='/'?'index.html':(['app.js','style.css','index.html','sw.js'].includes(path.basename(p))?path.basename(p):'index.html'));
 if(p.startsWith('/uploads/')&&!fs.existsSync(f)&&!(await getImg(path.basename(p)))){res.writeHead(404);return res.end()}
 if(!fs.existsSync(f)||fs.statSync(f).isDirectory())f=path.join(__dirname,'index.html');
 res.writeHead(200,{'content-type':mime[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res);
}).listen(PORT,()=>console.log('شلّة on http://localhost:'+PORT)));
