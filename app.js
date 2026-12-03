const $=s=>document.querySelector(s),app=$('#app');let me=null,mode='login';
const api=async(p,b)=>{const r=await fetch('/api/'+p,b===undefined?{}:{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)});const j=await r.json().catch(()=>({}));if(!r.ok){const e=new Error(j.error||'حصل خطأ');if(j.needVerify)e.nv=j.email;throw e}return j};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const ago=t=>{const m=(Date.now()-t)/6e4;return m<1?'دلوقتي':m<60?`من ${Math.floor(m)} دقيقة`:m<1440?`من ${Math.floor(m/60)} ساعة`:`من ${Math.floor(m/1440)} يوم`};
const RX={like:'👍',love:'❤️',haha:'😆',wow:'😮',sad:'😢',angry:'😡'};
const linkTags=s=>esc(s).replace(/#([\p{L}\p{N}_]+)/gu,(m,t)=>`<a onclick="openTag('${t}')">#${t}</a>`);
const av=(u,big)=>`<div class="av ${big?'big':''}" onclick="go('${u.username}')">${u.avatar?`<img src="${u.avatar}">`:esc((u.name||'?')[0])}${u.online?'<i class="onl"></i>':''}</div>`;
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
function shell(inner){app.innerHTML=`<header><h1 onclick="go()">شلّة</h1><nav><button onclick="go()">🏠</button><button onclick="searchView()">🔍</button><button onclick="savedView()">🔖</button><button onclick="inbox()">💬<i id="b1"></i></button><button onclick="notifs()">🔔<i id="b2"></i></button><button onclick="go('${me.username}')">👤</button><button onclick="logout()">خروج</button></nav></header><main>${inner}</main>`}
async function logout(){await api('logout',{});me=null;mode='login';authView()}
let img='',imgs=[];
async function go(u){img='';imgs=[];try{history.replaceState(null,'',u?'/u/'+encodeURIComponent(u):'/')}catch(e){}if(u){let pr,posts;try{pr=await api('user?u='+u);posts=await api('feed?user='+pr.id)}catch(e){return shell(`<div class="card" style="text-align:center"><h3>الصفحة مش موجودة</h3><p class="sub">${esc(e.message||'')}</p><button class="btn" onclick="go()">🏠 الرئيسية</button></div>`)}const mine=pr.id===me.id;window.PRF=pr.friends;window.PFL=pr.followersList||[];
 shell(`<div class="card" style="text-align:center;padding-top:0;overflow:hidden">${pr.cover?`<img class="cover" src="${pr.cover}">`:''}${av(pr,1).replace('cursor:pointer','')}<h2 style="margin:8px 0 2px">${esc(pr.name)}</h2><p>${esc(pr.bio)||'<span class="sub">مفيش نبذة</span>'}</p><div class="sub"><a onclick="showFollowers()">${pr.fc||pr.followers.length} متابع</a> · <a onclick="showFriends()">${pr.friends.length} صديق</a> · ${posts.length} بوست</div><p>
 ${mine?`<button class="btn light" onclick="editP()">تعديل البروفايل</button>`:`<button class="btn" onclick="follow('${pr.id}','${pr.username}')">${pr.followers.includes(me.id)?'إلغاء المتابعة':'متابعة'}</button> <button class="btn light" onclick="friend('${pr.id}','${pr.username}')">${{none:'➕ إضافة صديق',sent:'تم إرسال الطلب ✓',received:'قبول طلب الصداقة',friends:'أصدقاء ✓'}[pr.fs]}</button>`} <button class="btn light" onclick="copyLink('/u/${pr.username}',this)">🔗 كوبي لينك البروفايل</button></p>${pr.friends.length?`<div class="sub" style="margin-top:6px">الأصدقاء:</div><div class="row" style="justify-content:center;flex-wrap:wrap">${pr.friends.slice(0,8).map(f=>av(f)).join('')}</div>`:''}</div>${(()=>{const ph=posts.flatMap(p=>(p.images||[]).map(u=>({u,pid:p.id}))).filter(x=>!/\.(mp4|webm|mov)(\?|$)/.test(x.u));return ph.length?`<div class="card"><h3 style="margin-top:0">الصور</h3><div class="imgs">${ph.map(x=>`<img class="pgrid" style="width:calc(33% - 3px);cursor:pointer" src="${x.u}" onclick="openPost('${x.pid}')">`).join('')}</div></div>`:''})()}<div id="feed"></div>`);
 window.PIN=pr.pin||'';posts.sort((a,b)=>(b.id===window.PIN)-(a.id===window.PIN));renderPosts(posts)}else{window.PIN='';shell(`<div id="stories" class="stories"></div><div class="card"><textarea id="t" placeholder="بتفكر في إيه يا ${esc(me.name)}؟"></textarea><div id="pv"></div><div class="bar"><label class="btn light">📷 صورة / 🎬 فيديو<input type="file" accept="image/*,video/*" multiple hidden onchange="pick(this)"></label><select id="pr" class="prsel" title="خصوصية البوست"><option value="public">🌍 عامة</option><option value="friends">👥 الأصدقاء بس</option></select><button class="btn" onclick="post()">انشر</button></div></div><div class="card" id="sugg" style="display:none"></div><div id="feed"></div>`);renderPosts(await api('feed'));loadStories();suggCard()}badges()}
const isV=u=>/\.(mp4|webm)$/.test(u)||/^data:video/.test(u);
const rawData=f=>new Promise(r=>{const x=new FileReader();x.onload=()=>r(x.result);x.readAsDataURL(f)});
async function pick(i){const fs=[...i.files];if(!fs.length)return;imgs=[];
 if(fs[0].type.startsWith('video/')){if(fs[0].size>20e6)return alert('الفيديو كبير، أقصى حجم ٢٠ ميجا');img=await rawData(fs[0]);$('#pv').innerHTML=`<video class="prev" src="${img}" controls></video>`;return}
 img='';imgs=(await Promise.all(fs.slice(0,4).map(fileData)));
 $('#pv').innerHTML=imgs.map(s=>`<img class="prev" style="width:${imgs.length>1?'48%':'100%'}" src="${s}">`).join('')}
async function post(){try{await api('post',{text:$('#t').value,image:img,images:imgs,privacy:$('#pr')?$('#pr').value:'public'});go()}catch(e){alert(e.message)}}
async function friend(id,u){await api('friend',{id});go(u)}
async function respond(id,ok){await api('friend-respond',{id,accept:ok});notifs()}
async function follow(id,u){await api('follow',{id});go(u)}
function renderPosts(l){$('#feed').innerHTML=l.length?l.map(postHtml).join(''):'<div class="card sub" style="text-align:center">مفيش بوستات لسه. كن أول واحد! ✨</div>'}
function postHtml(p){const mine=p.reactions&&p.reactions.mine;const rt=p.reactions?p.reactions.total:0;
 const top=p.reactions&&rt?Object.entries(p.reactions.counts).sort((a,b)=>b[1]-a[1]).slice(0,3).map(x=>RX[x[0]]).join(''):'';
 const kids=cid=>p.comments.filter(c=>(c.pid||'')===cid);
 const cmRow=(c,d)=>`<div class="cm" id="cm${c.id}" data-raw="${esc(c.text)}"${d?' style="margin-right:16px"':''}><b onclick="go('${c.author.username}')">${esc(c.author.name)}</b> ${linkTags(c.text)}${c.edited?' <span class="sub">(اتعدّل)</span>':''}<div class="sub">${ago(c.ts)}${!d?` · <a onclick="replyTo('${p.id}','${c.id}')">رد</a>`:''} · <a onclick="likeC('${p.id}','${c.id}')">${c.likes&&c.likes.includes(me.id)?'❤️':'🤍'}${c.likes&&c.likes.length?' '+c.likes.length:''}</a>${c.uid===me.id?` · <a onclick="editC('${p.id}','${c.id}')">تعديل</a>`:''}${(c.uid===me.id||p.author.id===me.id)?` · <a onclick="delC('${p.id}','${c.id}')">مسح</a>`:''}</div><div id="rp${c.id}"></div></div>${!d?kids(c.id).map(k=>cmRow(k,1)).join(''):''}`; window.RXM=window.RXM||{};window.RXM[p.id]=(p.reactions&&p.reactions.rlist)||[];window.PPV=window.PPV||{};window.PPV[p.id]=p.privacy||'public';

 return `<div class="card" id="p${p.id}"><div class="row">${av(p.author)}<div><div class="name" onclick="go('${p.author.username}')">${esc(p.author.name)}</div><div class="sub" style="cursor:pointer" onclick="openPost('${p.id}')">${ago(p.ts)} · ${p.privacy==='friends'?'👥':'🌍'}${p.edited?' · اتعدّل':''}</div></div>${p.author.id===me.id?`<a style="margin-right:auto" onclick="pin('${p.id}')" title="تثبيت البوست">${window.PIN===p.id?'📌':'📍'}</a> <a onclick="editPost('${p.id}')">✏️</a> <a onclick="del('${p.id}')">🗑</a>`:''}</div>${window.PIN===p.id?'<div class="sub" style="margin-bottom:4px">📌 بوست مثبت</div>':''}
${p.text?`<div class="post-text" data-raw="${esc(p.text)}">${linkTags(p.text)}</div>`:''}${p.images&&p.images.length?(p.images.length>1?`<div class="imgs">${p.images.map(u=>`<img class="pgrid" src="${u}">`).join('')}</div>`:(isV(p.images[0])?`<video class="post-img" src="${p.images[0]}" controls playsinline preload="metadata"></video>`:`<img class="post-img" src="${p.images[0]}">`)):''}
${p.shared?(p.shared.gone?`<div class="sh sub">البوست الأصلي اتحذف أو مش متاح</div>`:`<div class="sh"><div class="row">${av(p.shared.author)}<div><div class="name" onclick="go('${p.shared.author.username}')">${esc(p.shared.author.name)}</div><div class="sub" style="cursor:pointer" onclick="openPost('${p.shared.id}')">${ago(p.shared.ts)}</div></div></div>${p.shared.text?`<div class="post-text">${linkTags(p.shared.text)}</div>`:''}${p.shared.images&&p.shared.images.length?(p.shared.images.length>1?`<div class="imgs">${p.shared.images.map(u=>`<img class="pgrid" src="${u}">`).join('')}</div>`:(isV(p.shared.images[0])?`<video class="post-img" src="${p.shared.images[0]}" controls playsinline preload="metadata"></video>`:`<img class="post-img" src="${p.shared.images[0]}">`)):''}</div>`):''}
${rt?`<div class="rsum" style="cursor:pointer" onclick="showReactors('${p.id}')">${top} ${rt}</div>`:''}
<div class="actions"><div class="rxw"><button class="${mine?'on':''}" onpointerdown="rDown('${p.id}')" onpointerup="rUp('${p.id}')" onpointerleave="rCancel('${p.id}')" oncontextmenu="event.preventDefault();showRx('${p.id}')">${mine?RX[mine]:'🤍'} ${rt||''}</button><div class="rxp" id="rxp${p.id}" style="display:none">${Object.keys(RX).map(t=>`<button onclick="react('${p.id}','${t}')">${RX[t]}</button>`).join('')}</div></div><button onclick="document.querySelector('#c${p.id}').focus()">💬 ${p.comments.length}</button><button onclick="share('${p.id}')">↗ ${p.shares||''}</button><button onclick="savePost2('${p.id}',this)" title="حفظ البوست">${p.saved?'🔖':'📑'}</button><button onclick="copyLink('/p/${p.id}',this)" title="كوبي لينك البوست">🔗</button></div>
${p.comments.filter(c=>!c.pid).map(c=>cmRow(c,0)).join('')}
<div class="row" style="margin-top:8px"><input type="text" id="c${p.id}" placeholder="اكتب تعليق..." onkeydown="if(event.key==='Enter')cmt('${p.id}')"><button class="btn" onclick="cmt('${p.id}')">إرسال</button></div></div>`}
const swap=p=>{$('#p'+p.id).outerHTML=postHtml(p)};
let rTimers={};
function rDown(id){rTimers[id]=setTimeout(()=>{rTimers[id]=null;showRx(id)},450)}
function rUp(id){if(rTimers[id]){clearTimeout(rTimers[id]);rTimers[id]=null;react(id,'tap')}}
function rCancel(id){if(rTimers[id]){clearTimeout(rTimers[id]);rTimers[id]=null}}
function showReactors(id){const l=(window.RXM&&window.RXM[id])||[];const RXL={like:'👍',love:'❤️',haha:'😆',wow:'😮',sad:'😢',angry:'😡'};let o=$('#ov');if(!o){o=document.createElement('div');o.id='ov';document.body.appendChild(o)}
 o.innerHTML=`<div class="ovb" onclick="if(event.target===this||event.target.className==='who')this.parentNode.remove()"><div class="who">التفاعلات (${l.length}) ✕</div><div class="flist">${l.map(r=>`<div class="row nt" onclick="this.parentNode.parentNode.parentNode.remove();go('${r.author.username}')">${av(r.author)}<b>${esc(r.author.name)}</b><span style="margin-right:auto">${RXL[r.t]||'👍'}</span></div>`).join('')||'<div class="sub">لسه مفيش تفاعلات</div>'}</div></div>`}
function showRx(id){document.querySelectorAll('.rxp').forEach(x=>x.style.display='none');const e=$('#rxp'+id);if(e)e.style.display='flex'}
async function react(id,type){const e=$('#rxp'+id);if(e)e.style.display='none';swap(await api('react',{id,type}))}
document.addEventListener('pointerdown',e=>{document.querySelectorAll('.rxp').forEach(x=>{if(!x.parentElement.contains(e.target))x.style.display='none'})});
async function cmt(id,pid){const el=pid?$('#ri'+pid):$('#c'+id);const t=el&&el.value;if(t&&t.trim())swap(await api('comment',{id,text:t,pid}))}
function replyTo(pid,cid){const el=$('#rp'+cid);if(!el)return;el.innerHTML=`<div class="row" style="margin-top:6px"><input type="text" id="ri${cid}" placeholder="اكتب رد..." onkeydown="if(event.key==='Enter')cmt('${pid}','${cid}')"><button class="btn" onclick="cmt('${pid}','${cid}')">رد</button></div>`;$('#ri'+cid).focus()}
function editC(pid,cid){const el=$('#cm'+cid);if(!el)return;const raw=el.getAttribute('data-raw')||'';
 el.innerHTML=`<div class="row"><input type="text" id="ec${cid}" value="${esc(raw)}" onkeydown="if(event.key==='Enter')saveC('${pid}','${cid}')"><button class="btn" onclick="saveC('${pid}','${cid}')">حفظ</button></div>`}
async function saveC(pid,cid){swap(await api('editcomment',{id:pid,cid,text:$('#ec'+cid).value}))}
async function delC(pid,cid){if(confirm('تمسح التعليق؟'))swap(await api('delcomment',{id:pid,cid}))}
function editPost(id){let el=document.querySelector('#p'+id+' .post-text');
 if(!el){const row=document.querySelector('#p'+id+' .row');if(!row)return;row.insertAdjacentHTML('afterend','<div class="post-text" data-raw=""></div>');el=document.querySelector('#p'+id+' .post-text')}
 const raw=el.getAttribute('data-raw')||'';
 const pv=(window.PPV&&window.PPV[id])||'public';
 el.innerHTML=`<textarea id="et${id}">${esc(raw)}</textarea><div class="row" style="margin-top:6px"><select id="ep${id}" class="prsel"><option value="public" ${pv==='public'?'selected':''}>🌍 عامة</option><option value="friends" ${pv==='friends'?'selected':''}>👥 الأصدقاء بس</option></select><button class="btn" onclick="savePost('${id}')">حفظ</button><button class="btn light" onclick="cancelEdit('${id}')">إلغاء</button></div>`}
async function savePost(id){swap(await api('editpost',{id,text:$('#et'+id).value,privacy:$('#ep'+id).value}))}
async function cancelEdit(id){swap(await api('postview?id='+encodeURIComponent(id)))}
async function del(id){if(confirm('تمسح البوست؟')){await api('delete',{id});$('#p'+id).remove()}}
async function savePost2(id,btn){const r=await api('save',{id});if(btn)btn.textContent=r.saved?'🔖':'📑'}
async function savedView(){shell(`<div class="card"><h3 style="margin-top:0">🔖 المحفوظات</h3></div><div id="feed"></div>`);renderPosts(await api('saved'));badges()}
function searchView(){shell(`<div class="card"><div class="row"><input type="text" id="q" placeholder="دوّر على ناس أو بوستات..." onkeydown="if(event.key==='Enter')doSearch()"><button class="btn" onclick="doSearch()">بحث</button></div></div><div id="sr"></div>`);$('#q').focus()}
async function doSearch(){const q=$('#q').value.trim();if(!q)return;const r=await api('search?q='+encodeURIComponent(q));
 $('#sr').innerHTML=(r.users.length?`<div class="card"><h3 style="margin-top:0">ناس</h3>${r.users.map(u=>`<div class="row nt" onclick="go('${u.username}')">${av(u)}<b>${esc(u.name)}</b></div>`).join('')}</div>`:'')+(r.posts.length?r.posts.map(postHtml).join(''):'')+(!r.users.length&&!r.posts.length?`<div class="card sub" style="text-align:center">مفيش نتايج لـ "${esc(q)}"</div>`:'')}
async function openTag(t){const l=await api('hashtag?tag='+encodeURIComponent(t));
 shell(`<div class="card"><h3 style="margin:0 0 4px">#${esc(t)}</h3><div class="sub">${l.length} بوست</div></div><div id="feed"></div>`);renderPosts(l)}
async function suggCard(){const el=$('#sugg');if(!el)return;let l=[];try{l=await api('suggestions')}catch(e){}
 if(!l.length){el.style.display='none';return}
 el.style.display='';el.innerHTML=`<h3 style="margin-top:0">ناس ممكن تعرفهم</h3><div class="sg">${l.map(u=>`<div class="sgc">${av(u)}<div class="name" style="font-size:13px;text-align:center" onclick="go('${u.username}')">${esc(u.name)}</div>${u.mutual?`<div class="sub">${u.mutual} صديق مشترك</div>`:''}<button class="btn" style="padding:5px 12px;font-size:13px" onclick="sgFriend('${u.id}')">➕ صديق</button><button class="btn light" style="padding:5px 12px;font-size:13px" onclick="sgFollow('${u.id}')">متابعة</button></div>`).join('')}</div>`}
async function sgFriend(id){await api('friend',{id});suggCard()}
async function sgFollow(id){await api('follow',{id});suggCard()}
async function share(id){const t=prompt('اكتب حاجة على المشاركة (اختياري):','');if(t===null)return;try{await api('share',{id,text:t});alert('اتشارك على صفحتك ✅');go()}catch(e){alert(e.message)}}
async function likeC(pid,cid){swap(await api('likecomment',{id:pid,cid}))}
function editP(){$('#feed').insertAdjacentHTML('beforebegin',`<div class="card"><input type="text" id="en" value="${esc(me.name)}"><br><br><textarea id="eb" placeholder="نبذة عنك">${esc(me.bio)}</textarea><div class="bar"><label class="btn light">📷 صورة البروفايل<input type="file" accept="image/*" hidden onchange="pickAv(this)"></label><label class="btn light">🖼 صورة الغلاف<input type="file" accept="image/*" hidden onchange="pickCv(this)"></label><button class="btn" onclick="saveP()">حفظ</button></div></div>`)}
let avd='',cvd='';async function pickAv(i){avd=await fileData(i.files[0])}
async function pickCv(i){cvd=await fileData(i.files[0])}
async function saveP(){me=await api('profile',{name:$('#en').value,bio:$('#eb').value,avatar:avd,cover:cvd});go(me.username)}
init();

let polls;
async function badges(){try{const[n,i]=await Promise.all([api('notifs'),api('inbox')]);const s=(id,v)=>{const e=$(id);if(e)e.textContent=v||'';if(e)e.className=v?'bd':''};s('#b2',n.unread);s('#b1',i.unread)}catch{}}
setInterval(badges,5000);
async function pin(id){const r=await api('pin',{id});window.PIN=r.pin||'';const u=location.pathname.startsWith('/u/')?decodeURIComponent(location.pathname.slice(3)):me.username;go(u)}
function showFollowers(){const l=window.PFL||[];let o=$('#ov');if(!o){o=document.createElement('div');o.id='ov';document.body.appendChild(o)}
 o.innerHTML=`<div class="ovb" onclick="if(event.target===this||event.target.className==='who')this.parentNode.remove()"><div class="who">المتابعين (${l.length}) ✕</div><div class="flist">${l.map(f=>`<div class="row nt" onclick="this.parentNode.parentNode.parentNode.remove();go('${f.username}')">${av(f)}<b>${esc(f.name)}</b></div>`).join('')||'<div class="sub">لسه مفيش متابعين</div>'}</div></div>`}
function showFriends(){const l=window.PRF||[];let o=$('#ov');if(!o){o=document.createElement('div');o.id='ov';document.body.appendChild(o)}
 o.innerHTML=`<div class="ovb" onclick="if(event.target===this||event.target.className==='who')this.parentNode.remove()"><div class="who">الأصدقاء (${l.length}) ✕</div><div class="flist">${l.map(f=>`<div class="row nt" onclick="this.parentNode.parentNode.parentNode.remove();go('${f.username}')">${av(f)}<b>${esc(f.name)}</b></div>`).join('')||'<div class="sub">مفيش أصدقاء لسه</div>'}</div></div>`}
function showViewers(i,j){const it=ST[i].items[j];let o=$('#ov2');if(!o){o=document.createElement('div');o.id='ov2';document.body.appendChild(o)}
 o.innerHTML=`<div class="ovb" onclick="if(event.target===this||event.target.className==='who')this.parentNode.remove()"><div class="who">شافها 👁 ${it.vc||0} ✕</div><div class="flist">${(it.viewers||[]).map(v=>`<div class="row nt">${av(v)}<b>${esc(v.name)}</b></div>`).join('')||'<div class="sub">لسه محدش شافها</div>'}</div></div>`}
async function loadStories(){const l=await api('stories');window.ST=l;const el=$('#stories');if(!el)return;
 el.innerHTML=`<label class="st"><div class="ring add">+</div><span>قصتك</span><input type="file" accept="image/*" hidden onchange="addStory(this)"></label>`+l.map((s,i)=>`<div class="st" onclick="openStory(${i})"><div class="ring">${av(s.author).replace('onclick','data-x')}</div><span>${esc(s.author.name.split(' ')[0])}</span></div>`).join('')}
async function addStory(i){if(!i.files[0])return;await api('story',{image:await fileData(i.files[0])});loadStories()}
function openStory(i,j=0){const s=ST[i],it=s.items[j];let o=$('#ov');if(!o){o=document.createElement('div');o.id='ov';document.body.appendChild(o)}
 if(s.author.id!==me.id&&!it._seen){it._seen=1;it.vc=(it.vc||0)+1;api('storyview',{id:it.id}).catch(()=>{})}
 o.innerHTML=`<div class="ovb" onclick="this.parentNode.remove()"><div class="bars">${s.items.map((_,k)=>`<b class="${k<=j?'f':''}"></b>`).join('')}</div><div class="who">${esc(s.author.name)} · ${ago(it.ts)} ✕</div><img src="${it.image}">${s.author.id===me.id?`<div class="vw" onclick="event.stopPropagation();showViewers(${i},${j})">👁 ${it.vc||0}</div>`:''}</div>`;
 clearTimeout(window.stT);window.stT=setTimeout(()=>{if(!$('#ov'))return;j+1<s.items.length?openStory(i,j+1):i+1<ST.length?openStory(i+1,0):$('#ov').remove()},4000)}
async function notifs(){const r=await api('notifs?read=1');const t={like:'اعجب ببوستك ❤️',comment:'علّق على بوستك 💬',reply:'رد على تعليقك 💬',share:'شارك بوستك ↗',clike:'أعجب بتعليقك ❤️',follow:'بدأ يتابعك 👥',freq:'بعتلك طلب صداقة 🤝',facc:'قبل طلب الصداقة، بقيتوا أصدقاء 🎉'};
 const RXN={like:'أعجب ببوستك 👍',love:'أحب بوستك ❤️',haha:'ضحك على بوستك 😆',wow:'اندهش من بوستك 😮',sad:'تحزّن على بوستك 😢',angry:'انزعج من بوستك 😡'};
 shell(`<div class="card"><h3 style="margin-top:0">الإشعارات</h3>${r.list.map(n=>`<div class="row nt ${n.read?'':'new'}" onclick="go('${n.author.username}')">${av(n.author)}<div><b>${esc(n.author.name)}</b> ${n.type==='like'?(RXN[n.rx]||RXN.like):t[n.type]}<div class="sub">${ago(n.ts)}</div>${n.pending?`<div style="margin-top:6px"><button class="btn" onclick="event.stopPropagation();respond('${n.from}',true)">قبول</button> <button class="btn light" onclick="event.stopPropagation();respond('${n.from}',false)">رفض</button></div>`:''}</div></div>`).join('')||'<div class="sub">مفيش إشعارات لسه</div>'}</div>`);badges()}
async function inbox(){const[r,pp]=await Promise.all([api('inbox'),api('people')]);
 shell(`<div class="card"><h3 style="margin-top:0">الرسائل</h3>${r.list.map(c=>`<div class="row nt ${c.unread?'new':''}" onclick="chat('${c.user.id}')">${av(c.user)}<div><b>${esc(c.user.name)}</b><div class="sub">${esc(c.last)}</div></div></div>`).join('')||'<div class="sub">مفيش محادثات</div>'}</div>
 <div class="card"><h3 style="margin-top:0">ابدأ محادثة مع حد</h3>${pp.map(u=>`<div class="row nt" onclick="chat('${u.id}')">${av(u)}<b>${esc(u.name)}</b></div>`).join('')||'<div class="sub">مفيش ناس لسه</div>'}</div>`);badges()}
async function chat(id){clearInterval(polls);const pp=(await api('people')).find(u=>u.id===id);
 shell(`<div class="card"><div class="row">${av(pp)}<div><b>${esc(pp.name)}</b><div class="sub">${pp.online?'🟢 متصل الآن':(pp.last?'آخر ظهور '+ago(pp.last):'')}</div></div></div><div id="msgs" class="msgs"></div><div class="row"><input type="text" id="mt" placeholder="اكتب رسالة..." onkeydown="if(event.key==='Enter')sendM('${id}');else tp('${id}')"><button class="btn" onclick="sendM('${id}')">إرسال</button></div></div>`);
 const load=async()=>{if(!$('#msgs'))return clearInterval(polls);const r=await api('dm?with='+id);const l=r.list||r;$('#msgs').innerHTML=l.map(m=>`<div class="m ${m.from===me.id?'me':''}" ondblclick="reactM('${m.id}','${id}')" title="دوس مرتين للتفاعل ❤️">${esc(m.text)}${m.rx&&Object.keys(m.rx).length?`<span class="mrx">${Object.values(m.rx).join('')}</span>`:''}${m.from===me.id?` <a onclick="delM('${m.id}','${id}')" style="cursor:pointer">🗑</a><span class="rc">${m.read?'✓✓':'✓'}</span>`:''}</div>`).join('')+(r.typing?'<div class="m">يكتب الآن ✏️...</div>':'');$('#msgs').scrollTop=1e9};
 await load();polls=setInterval(load,3000)}
function tp(id){const n=Date.now();if(window._lt&&n-window._lt<2500)return;window._lt=n;api('typing',{to:id}).catch(()=>{})}
async function reactM(mid,cid){await api('reactmsg',{id:mid});const r=await api('dm?with='+cid);const l=r.list||r;$('#msgs').innerHTML=l.map(m=>`<div class="m ${m.from===me.id?'me':''}" ondblclick="reactM('${m.id}','${cid}')" title="دوس مرتين للتفاعل ❤️">${esc(m.text)}${m.rx&&Object.keys(m.rx).length?`<span class="mrx">${Object.values(m.rx).join('')}</span>`:''}${m.from===me.id?` <a onclick="delM('${m.id}','${cid}')" style="cursor:pointer">🗑</a><span class="rc">${m.read?'✓✓':'✓'}</span>`:''}</div>`).join('')}
async function delM(mid,cid){if(confirm('تمسح الرسالة؟')){await api('delmsg',{id:mid});chat(cid)}}
async function sendM(id){const t=$('#mt').value;if(!t.trim())return;$('#mt').value='';await api('send',{to:id,text:t});chat(id)}
