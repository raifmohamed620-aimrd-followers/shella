const $=s=>document.querySelector(s),app=$('#app');let me=null,mode='login';
const api=async(p,b)=>{const r=await fetch('/api/'+p,b===undefined?{}:{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)});const j=await r.json().catch(()=>({}));if(!r.ok){const e=new Error(j.error||'حصل خطأ');if(j.needVerify)e.nv=j.email;throw e}return j};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const ago=t=>{const m=(Date.now()-t)/6e4;return m<1?'دلوقتي':m<60?`من ${Math.floor(m)} دقيقة`:m<1440?`من ${Math.floor(m/60)} ساعة`:`من ${Math.floor(m/1440)} يوم`};
const av=(u,big)=>`<div class="av ${big?'big':''}" onclick="go('${u.username}')">${u.avatar?`<img src="${u.avatar}">`:esc((u.name||'?')[0])}</div>`;
const fileData=f=>new Promise(r=>{const x=new FileReader();x.onload=()=>{const i=new Image();i.onload=()=>{const s=Math.min(1,1200/i.width),c=document.createElement('canvas');c.width=i.width*s;c.height=i.height*s;c.getContext('2d').drawImage(i,0,0,c.width,c.height);r(c.toDataURL('image/jpeg',.82))};i.src=x.result};x.readAsDataURL(f)});
let pending=null;
function route(){const m=/^\/(u|p)\/([^\/?#]+)\/?$/.exec(location.pathname);return m?{k:m[1],v:decodeURIComponent(m[2])}:null}
async function init(){try{me=await api('me')}catch{me=null}if(me)enter();else{pending=route();authView()}}
function enter(){const r=pending||route();pending=null;if(!r)return go();return r.k==='u'?go(r.v):openPost(r.v)}
async function copyLink(path,btn){const url=location.origin+path;let ok=false;
 try{await navigator.clipboard.writeText(url);ok=true}catch(e){const ta=document.createElement('textarea');ta.value=url;ta.style.position='fixed';ta.style.left='-9999px';document.body.appendChild(ta);ta.select();try{ok=document.execCommand('copy')}catch(_){ok=false}ta.remove()}
 if(btn){const t=btn.textContent;btn.textContent=ok?'✓ اتنسخ':'🔗';if(ok)setTimeout(()=>{btn.textContent=t},1500)}
 if(!ok)prompt('انسخ اللينك:',url)}
async function openPost(id){img='';let po=null;try{po=await api('postview?id='+encodeURIComponent(id))}catch(e){}
 try{history.replaceState(null,'','/p/'+encodeURIComponent(id))}catch(e){}
 if(!po){shell(`<div class="card" style="text-align:center"><h3>البوست مش موجود</h3><p class="sub">يمكن اتحذف أو اللينك مش صح</p><button class="btn" onclick="go()">الرئيسية</button></div>`);return}
 shell(`<div class="card" style="text-align:center"><button class="btn light" onclick="go()">🏠 الرئيسية</button> <button class="btn light" onclick="copyLink('/p/${id}',this)">🔗 كوبي لينك البوست</button></div><div id="feed"></div>`);
 $('#feed').innerHTML=postHtml(po)}
function togglePw(b){const i=b.parentElement.querySelector('input');const show=i.type==='password';i.type=show?'text':'password';b.textContent=show?'🙈':'👁';b.setAttribute('aria-label',show?'إخفاء الباسورد':'إظهار الباسورد')}
function authView(err=''){const s=mode==='signup';app.innerHTML=`<div class="auth card"><h1>شلّة</h1><p>اتجمّع مع شلّتك 🎉</p>
${s?'<input id="n" type="text" placeholder="اسمك">':''}${s?'<input id="e" type="email" placeholder="الإيميل (اختياري لو كتبت رقم الموبايل)" dir="ltr">':''}<input id="u" type="${s?'tel':'text'}" inputmode="${s?'numeric':'text'}" placeholder="${s?'رقم الموبايل (اختياري لو كتبت إيميل)':'رقم الموبايل أو الإيميل'}" dir="ltr"><div style="position:relative"><input id="p" type="password" placeholder="الباسورد" dir="ltr" style="padding-left:44px"><button type="button" onclick="togglePw(this)" aria-label="إظهار الباسورد" style="position:absolute;left:6px;top:50%;transform:translateY(-50%);background:transparent;border:0;color:#b9b9c9;font-size:17px;padding:4px 6px;cursor:pointer">👁</button></div>
<div class="err">${err}</div><button class="btn" style="width:100%" onclick="auth()">${s?'سجّل حساب':'دخول'}</button>
<p><a onclick="mode='${s?'login':'signup'}';authView()">${s?'عندي حساب':'مفيش حساب؟ سجّل'}</a></p></div>`}
function codeView(em,err='',info=''){app.innerHTML=`<div class="auth card"><h1>شلّة</h1><p>بعتنا كود من ٦ أرقام على<br><b dir="ltr">${esc(em)}</b></p>
<input id="cd" type="tel" inputmode="numeric" maxlength="6" placeholder="الكود" dir="ltr"><div class="err">${err}</div><div class="sub">${info}</div>
<button class="btn" style="width:100%" onclick="verify('${esc(em)}')">تفعيل</button>
<p><a onclick="resend('${esc(em)}')">ابعت الكود تاني</a> · <a onclick="mode='login';authView()">رجوع</a></p></div>`}
async function verify(em){try{me=await api('verify',{email:em,code:$('#cd').value});enter()}catch(e){codeView(em,e.message)}}
async function resend(em){try{await api('resend',{email:em});codeView(em,'','اتبعت كود جديد ✓')}catch(e){codeView(em,e.message)}}
async function auth(){try{const r=await api(mode,{name:$('#n')?.value,email:$('#e')?.value,phone:$('#u').value,password:$('#p').value});if(r.pending)return codeView(r.email);me=r;enter()}catch(e){e.nv?codeView(e.nv):authView(e.message)}}
function shell(inner){app.innerHTML=`<header><h1 onclick="go()">شلّة</h1><nav><button onclick="go()">🏠</button><button onclick="inbox()">💬<i id="b1"></i></button><button onclick="notifs()">🔔<i id="b2"></i></button><button onclick="go('${me.username}')">👤</button><button onclick="logout()">خروج</button></nav></header><main>${inner}</main>`}
async function logout(){await api('logout',{});me=null;mode='login';authView()}
let img='';
async function go(u){img='';try{history.replaceState(null,'',u?'/u/'+encodeURIComponent(u):'/')}catch(e){}if(u){let pr,posts;try{pr=await api('user?u='+u);posts=await api('feed?user='+pr.id)}catch(e){return shell(`<div class="card" style="text-align:center"><h3>الصفحة مش موجودة</h3><p class="sub">${esc(e.message||'')}</p><button class="btn" onclick="go()">🏠 الرئيسية</button></div>`)}const mine=pr.id===me.id;
 shell(`<div class="card" style="text-align:center">${av(pr,1).replace('cursor:pointer','')}<h2 style="margin:8px 0 2px">${esc(pr.name)}</h2><p>${esc(pr.bio)||'<span class="sub">مفيش نبذة</span>'}</p><div class="sub">${pr.fc||pr.followers.length} متابع · ${pr.friends.length} صديق · ${posts.length} بوست</div><p>
 ${mine?`<button class="btn light" onclick="editP()">تعديل البروفايل</button>`:`<button class="btn" onclick="follow('${pr.id}','${pr.username}')">${pr.followers.includes(me.id)?'إلغاء المتابعة':'متابعة'}</button> <button class="btn light" onclick="friend('${pr.id}','${pr.username}')">${{none:'➕ إضافة صديق',sent:'تم إرسال الطلب ✓',received:'قبول طلب الصداقة',friends:'أصدقاء ✓'}[pr.fs]}</button>`} <button class="btn light" onclick="copyLink('/u/${pr.username}',this)">🔗 كوبي لينك البروفايل</button></p>${pr.friends.length?`<div class="sub" style="margin-top:6px">الأصدقاء:</div><div class="row" style="justify-content:center;flex-wrap:wrap">${pr.friends.slice(0,8).map(f=>av(f)).join('')}</div>`:''}</div><div id="feed"></div>`);
 renderPosts(posts)}else{shell(`<div id="stories" class="stories"></div><div class="card"><textarea id="t" placeholder="بتفكر في إيه يا ${esc(me.name)}؟"></textarea><div id="pv"></div><div class="bar"><label class="btn light">📷 صورة / 🎬 فيديو<input type="file" accept="image/*,video/*" hidden onchange="pick(this)"></label><button class="btn" onclick="post()">انشر</button></div></div><div id="feed"></div>`);renderPosts(await api('feed'));loadStories()}badges()}
const isV=u=>/\.(mp4|webm)$/.test(u)||/^data:video/.test(u);
const rawData=f=>new Promise(r=>{const x=new FileReader();x.onload=()=>r(x.result);x.readAsDataURL(f)});
async function pick(i){const f=i.files[0];if(!f)return;if(f.type.startsWith('video/')){if(f.size>20e6)return alert('الفيديو كبير، أقصى حجم ٢٠ ميجا');img=await rawData(f);$('#pv').innerHTML=`<video class="prev" src="${img}" controls></video>`}else{img=await fileData(f);$('#pv').innerHTML=`<img class="prev" src="${img}">`}}
async function post(){try{await api('post',{text:$('#t').value,image:img});go()}catch(e){alert(e.message)}}
async function friend(id,u){await api('friend',{id});go(u)}
async function respond(id,ok){await api('friend-respond',{id,accept:ok});notifs()}
async function follow(id,u){await api('follow',{id});go(u)}
function renderPosts(l){$('#feed').innerHTML=l.length?l.map(postHtml).join(''):'<div class="card sub" style="text-align:center">مفيش بوستات لسه. كن أول واحد! ✨</div>'}
function postHtml(p){return `<div class="card" id="p${p.id}"><div class="row">${av(p.author)}<div><div class="name" onclick="go('${p.author.username}')">${esc(p.author.name)}</div><div class="sub" style="cursor:pointer" onclick="openPost('${p.id}')">${ago(p.ts)}</div></div>${p.author.id===me.id?`<a style="margin-right:auto" onclick="del('${p.id}')">🗑</a>`:''}</div>
${p.text?`<div class="post-text">${esc(p.text)}</div>`:''}${p.image?(isV(p.image)?`<video class="post-img" src="${p.image}" controls playsinline preload="metadata"></video>`:`<img class="post-img" src="${p.image}">`):''}
<div class="actions"><button class="${p.liked?'on':''}" onclick="like('${p.id}')">${p.liked?'❤️':'🤍'} ${p.likes}</button><button onclick="document.querySelector('#c${p.id}').focus()">💬 ${p.comments.length}</button><button onclick="copyLink('/p/${p.id}',this)" title="كوبي لينك البوست">🔗</button></div>
${p.comments.map(c=>`<div class="cm"><b onclick="go('${c.author.username}')">${esc(c.author.name)}</b> ${esc(c.text)}</div>`).join('')}
<div class="row" style="margin-top:8px"><input type="text" id="c${p.id}" placeholder="اكتب تعليق..." onkeydown="if(event.key==='Enter')cmt('${p.id}')"><button class="btn" onclick="cmt('${p.id}')">إرسال</button></div></div>`}
const swap=p=>{$('#p'+p.id).outerHTML=postHtml(p)};
async function like(id){swap(await api('like',{id}))}
async function cmt(id){const t=$('#c'+id).value;if(t.trim())swap(await api('comment',{id,text:t}))}
async function del(id){if(confirm('تمسح البوست؟')){await api('delete',{id});$('#p'+id).remove()}}
function editP(){$('#feed').insertAdjacentHTML('beforebegin',`<div class="card"><input type="text" id="en" value="${esc(me.name)}"><br><br><textarea id="eb" placeholder="نبذة عنك">${esc(me.bio)}</textarea><div class="bar"><label class="btn light">📷 صورة البروفايل<input type="file" accept="image/*" hidden onchange="pickAv(this)"></label><button class="btn" onclick="saveP()">حفظ</button></div></div>`)}
let avd='';async function pickAv(i){avd=await fileData(i.files[0])}
async function saveP(){me=await api('profile',{name:$('#en').value,bio:$('#eb').value,avatar:avd});go(me.username)}
init();

let polls;
async function badges(){try{const[n,i]=await Promise.all([api('notifs'),api('inbox')]);const s=(id,v)=>{const e=$(id);if(e)e.textContent=v||'';if(e)e.className=v?'bd':''};s('#b2',n.unread);s('#b1',i.unread)}catch{}}
setInterval(badges,5000);
async function loadStories(){const l=await api('stories');window.ST=l;const el=$('#stories');if(!el)return;
 el.innerHTML=`<label class="st"><div class="ring add">+</div><span>قصتك</span><input type="file" accept="image/*" hidden onchange="addStory(this)"></label>`+l.map((s,i)=>`<div class="st" onclick="openStory(${i})"><div class="ring">${av(s.author).replace('onclick','data-x')}</div><span>${esc(s.author.name.split(' ')[0])}</span></div>`).join('')}
async function addStory(i){if(!i.files[0])return;await api('story',{image:await fileData(i.files[0])});loadStories()}
function openStory(i,j=0){const s=ST[i],it=s.items[j];let o=$('#ov');if(!o){o=document.createElement('div');o.id='ov';document.body.appendChild(o)}
 o.innerHTML=`<div class="ovb" onclick="this.parentNode.remove()"><div class="bars">${s.items.map((_,k)=>`<b class="${k<=j?'f':''}"></b>`).join('')}</div><div class="who">${esc(s.author.name)} · ${ago(it.ts)} ✕</div><img src="${it.image}"></div>`;
 clearTimeout(window.stT);window.stT=setTimeout(()=>{if(!$('#ov'))return;j+1<s.items.length?openStory(i,j+1):i+1<ST.length?openStory(i+1,0):$('#ov').remove()},4000)}
async function notifs(){const r=await api('notifs?read=1');const t={like:'اعجب ببوستك ❤️',comment:'علّق على بوستك 💬',follow:'بدأ يتابعك 👥',freq:'بعتلك طلب صداقة 🤝',facc:'قبل طلب الصداقة، بقيتوا أصدقاء 🎉'};
 shell(`<div class="card"><h3 style="margin-top:0">الإشعارات</h3>${r.list.map(n=>`<div class="row nt ${n.read?'':'new'}" onclick="go('${n.author.username}')">${av(n.author)}<div><b>${esc(n.author.name)}</b> ${t[n.type]}<div class="sub">${ago(n.ts)}</div>${n.pending?`<div style="margin-top:6px"><button class="btn" onclick="event.stopPropagation();respond('${n.from}',true)">قبول</button> <button class="btn light" onclick="event.stopPropagation();respond('${n.from}',false)">رفض</button></div>`:''}</div></div>`).join('')||'<div class="sub">مفيش إشعارات لسه</div>'}</div>`);badges()}
async function inbox(){const[r,pp]=await Promise.all([api('inbox'),api('people')]);
 shell(`<div class="card"><h3 style="margin-top:0">الرسائل</h3>${r.list.map(c=>`<div class="row nt ${c.unread?'new':''}" onclick="chat('${c.user.id}')">${av(c.user)}<div><b>${esc(c.user.name)}</b><div class="sub">${esc(c.last)}</div></div></div>`).join('')||'<div class="sub">مفيش محادثات</div>'}</div>
 <div class="card"><h3 style="margin-top:0">ابدأ محادثة مع حد</h3>${pp.map(u=>`<div class="row nt" onclick="chat('${u.id}')">${av(u)}<b>${esc(u.name)}</b></div>`).join('')||'<div class="sub">مفيش ناس لسه</div>'}</div>`);badges()}
async function chat(id){clearInterval(polls);const pp=(await api('people')).find(u=>u.id===id);
 shell(`<div class="card"><div class="row">${av(pp)}<b>${esc(pp.name)}</b></div><div id="msgs" class="msgs"></div><div class="row"><input type="text" id="mt" placeholder="اكتب رسالة..." onkeydown="if(event.key==='Enter')sendM('${id}')"><button class="btn" onclick="sendM('${id}')">إرسال</button></div></div>`);
 const load=async()=>{if(!$('#msgs'))return clearInterval(polls);const l=await api('dm?with='+id);$('#msgs').innerHTML=l.map(m=>`<div class="m ${m.from===me.id?'me':''}">${esc(m.text)}</div>`).join('');$('#msgs').scrollTop=1e9};
 await load();polls=setInterval(load,3000)}
async function sendM(id){const t=$('#mt').value;if(!t.trim())return;$('#mt').value='';await api('send',{to:id,text:t});chat(id)}

