const $ = id => document.getElementById(id);
const en = document.documentElement.lang === 'en';
const t = (ar, english) => en ? english : ar;
const locale = t('ar-EG','en-US');
const fmt = (date,options) => new Date(date).toLocaleString(locale,options);
const number = n => n.toLocaleString(locale);
const names = {ig:'Instagram',fb:'Facebook',x:'X',tt:'TikTok'};
const states = {draft:t('مسودة','Draft'),scheduled:t('مجدول','Scheduled'),published:t('منشور','Published')};
const media = ['creator','mug','zest'];
const asset = key => key === 'creator' ? 'assets/creator.png?v=potter' : 'assets/'+key+'.png';
function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
function button(text,action,pressed) {
  const node = el('button',text);
  node.onclick = action;
  if (pressed !== undefined) node.setAttribute('aria-pressed',pressed);
  return node;
}
function badge(channel) {
  const node = el('span',null,'badge '+channel);
  node.title = names[channel];
  node.setAttribute('role','img');
  node.setAttribute('aria-label',names[channel]);
  node.innerHTML = '<svg aria-hidden="true"><use href="#'+channel+'"/></svg>';
  return node;
}
function localDate(d) {
  return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16);
}
function relative(hours) {
  const d = new Date(Date.now()+hours*3600000);
  d.setMinutes(30);
  return localDate(d);
}
function initial() {
  const posts = [
    [2,'creator',['ig','fb'],'من جوّه الاستوديو','Inside the studio','شوفوا إزاي بنشكّل كل قطعة بإيدينا.','Watch us shape each piece by hand.'],
    [6,'mug',['ig','x'],'تشكيلة الخزف الجديدة','New ceramics','خطوط زرقا وقهوة مظبوطة.','Blue stripes and freshly brewed coffee.'],
    [29,'zest',['fb','x','ig'],'حملة الصيف','Summer launch','طعم البرتقال في كل رشفة.','A sip of sunshine in every can.'],
    [48,'mug',['ig'],'ورشة نهاية الأسبوع','Weekend workshop','جرّبوا عجلة الخزف معانا.','Try the pottery wheel with us.'],
    [-25,'creator',['fb','ig'],'يوم مع صانع الخزف','Meet the maker','دي حكاية أول مج عملناه.','The story of our first mug.'],
    [-55,'zest',['x'],'جلسة تصوير','Product shoot','لقطات من آخر جلسة تصوير.','Behind the scenes at our latest shoot.']
  ].map(([hours,image,channels,ar,eng,caption,copy],id)=>({
    id,image,channels,title:[ar,eng],base:[caption,copy],texts:{},date:relative(hours),
    status:hours<0?'published':hours===48?'draft':'scheduled'
  }));
  return {posts,connected:['ig','fb','x']};
}
const storageKey = 'connect.studio.v1';
let state;
try {state = JSON.parse(localStorage.getItem(storageKey))} catch {}
state ||= initial();
// Refresh the bilingual demo title without touching edits or personal drafts.
const makerPost = state.posts.find(post => post.id === 4 && Array.isArray(post.title) && post.title[1] === 'Meet the maker');
if (makerPost) makerPost.title[0] = 'يوم مع صانع الخزف';
function persist() {
  try {localStorage.setItem(storageKey,JSON.stringify(state));return true}
  catch {return false}
}
persist();
let timer;
function toast(message) {
  $('toast').hidden=false;
  $('toast').textContent=message;
  clearTimeout(timer);
  timer=setTimeout(()=>$('toast').hidden=true,3200);
}
const titleOf = post => Array.isArray(post.title) ? post.title[Number(en)] : post.title;
const textOf = (post,ch) => post.texts[ch] ?? post.base?.[Number(en)] ?? '';
const when = post => fmt(post.date,{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'});
let filter='', selectedDay='', month=new Date(), current, period=7;
month.setDate(1);
const tabs = [...document.querySelectorAll('nav a')];
const sections = tabs.map(a=>a.hash.slice(1));
const filters = [...document.querySelectorAll('[data-filter]')];
for(const key of Object.keys(names)) $('network').add(new Option(names[key],key));
$('today').textContent=fmt(new Date(),{weekday:'long',day:'numeric',month:'long',year:'numeric'});
function setMenu(open) {
  document.querySelector('aside').classList.toggle('open',open);
  $('shade').hidden=!open;
  $('toggle').setAttribute('aria-expanded',open);
  document.querySelector('main').inert=open;
  if(open) tabs[0].focus();
}
$('toggle').onclick=()=>setMenu(true);
$('shade').onclick=()=>{setMenu(false);$('toggle').focus()};
window.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&!$('shade').hidden) $('shade').click();
});
matchMedia('(max-width:930px)').onchange=()=>setMenu(false);
function route() {
  setMenu(false);
  current=sections.includes(location.hash.slice(1))?location.hash.slice(1):'overview';
  for(const section of sections) $(section).hidden=section!==current && !(['overview','planner'].includes(current)&&section==='library');
  for(const link of tabs) {
    if(link.hash==='#'+current) {
      link.setAttribute('aria-current','page');
      document.querySelector('h1').textContent=link.textContent;
    } else link.removeAttribute('aria-current');
  }
  $('lang').hash=current;
  $(current==='insights'?'history':'overview').append(document.querySelector('.pulse'));
  $('network').value=$('query').value=filter=selectedDay='';
  render();
  window.scrollTo(0,0);
}
window.onhashchange=route;
for(const link of document.querySelectorAll('aside a[href^="#"]')) link.onclick=()=>{if(location.hash===link.hash)route()};
function render() {
  const scheduled=state.posts.filter(p=>p.status==='scheduled').sort((a,b)=>a.date.localeCompare(b.date));
  const next=scheduled[0];
  const cover=$('cover');
  cover.dataset.post=next?.id??'';
  cover.src=asset(next?.image||'creator');
  cover.hidden=!!next?.video;
  if(next?.file&&!next.video)loadThumbnail(next,cover);
  const movie=$('coverVideo');
  if(movie.src)URL.revokeObjectURL(movie.src);
  movie.removeAttribute('src');
  movie.hidden=true;
  if(next?.video)mediaStore(next.id).then(blob=>{
    if(blob&&cover.dataset.post===String(next.id)){
      movie.src=URL.createObjectURL(blob);
      movie.hidden=false;
    }
  }).catch(()=>{});
  $('headline').textContent=next?titleOf(next):t('مفيش منشورات مجدولة','Nothing scheduled');
  $('when').textContent=next?when(next):'';
  $('destinations').replaceChildren(...(next?.channels||[]).map(badge));
  $('review').firstChild.textContent=next?t('مراجعة المنشور ','Review post '):t('منشور جديد ','New post ');
  $('review').onclick=()=>edit(next);
  accounts();
  calendar();
  list();
}
function list() {
  for(const tab of filters) tab.setAttribute('aria-pressed',tab.dataset.filter===filter);
  $('rows').replaceChildren();
  const query=$('query').value.trim().toLowerCase();
  const posts=state.posts.filter(p=>
    (current!=='planner'||p.date.startsWith(localDate(month).slice(0,7)))&&
    (!filter||p.status===filter)&&(!selectedDay||p.date.startsWith(selectedDay))&&
    (!$('network').value||p.channels.includes($('network').value))&&
    [titleOf(p),...p.channels.map(ch=>textOf(p,ch))].join(' ').toLowerCase().includes(query)
  );
  const order=['scheduled','draft','published'];
  posts.sort((a,b)=>order.indexOf(a.status)-order.indexOf(b.status)||(a.status==='published'?-1:1)*a.date.localeCompare(b.date));
  for(const post of posts) {
    const row=button('',()=>edit(post));
    row.className='entry';
    const img=el('img');
    img.src=asset(post.image);
    img.alt='';
    if(post.file) loadThumbnail(post,img);
    const copy=el('div'), destinations=el('div');
    copy.append(el('b',titleOf(post)),el('small',textOf(post,post.channels[0])));
    destinations.append(...post.channels.map(badge));
    row.append(img,copy,destinations,el('time',when(post)),el('em',states[post.status],post.status),el('span',t('‹','›')));
    $('rows').append(row);
  }
  if(!posts.length) $('rows').append(el('p',t('مفيش منشورات مطابقة.','No matching posts.')));
}
for(const tab of filters)tab.onclick=()=>{filter=tab.dataset.filter;list()};
$('query').oninput=$('network').onchange=list;
function calendar() {
  $('month').textContent=fmt(month,{month:'long',year:'numeric'});
  const grid=$('dates');
  grid.replaceChildren();
  for(let d=0;d<7;d++)grid.append(el('small',fmt(new Date(2025,5,1+d),{weekday:'short'})));
  const date=new Date(month);
  for(let d=0;d<month.getDay();d++)grid.append(el('span'));
  while(date.getMonth()===month.getMonth()){
    const key=localDate(date).slice(0,10);
    const day=button(number(date.getDate()),()=>{
      selectedDay=selectedDay===key?'':key;
      calendar();list();grid.querySelector('[data-date="'+key+'"]').focus();
    },selectedDay===key);
    day.dataset.date=key;
    const count=state.posts.filter(p=>p.date.startsWith(key)).length;
    if(count)day.classList.add('busy');
    day.setAttribute('aria-label',fmt(date,{day:'numeric',month:'long'})+' · '+count+t(' منشورات',' posts'));
    grid.append(day);
    date.setDate(date.getDate()+1);
  }
}
function turnMonth(step) {
  month.setMonth(month.getMonth()+step);
  selectedDay='';calendar();list();
}
$('prev').onclick=()=>turnMonth(-1);
$('next').onclick=()=>turnMonth(1);
function accounts() {
  $('channels').replaceChildren();
  $('links').replaceChildren();
  for(const [ch,name] of Object.entries(names)){
    const active=state.connected.includes(ch);
    const shortcut=button('',()=>{if(current==='accounts')route();else location.hash='accounts'});
    shortcut.append(badge(ch),name);
    shortcut.classList.toggle('off',!active);
    $('channels').append(shortcut);
    const row=el('div',null,'platform');
    const action=button(active?t('فصل','Disconnect'):t('ربط تجريبي','Connect demo'),()=>{
      if(active){
        const affected=state.posts.filter(p=>p.status==='scheduled'&&p.channels.includes(ch));
        if(affected.length&&!confirm(t('فصل الحساب هيحوّل المنشورات المجدولة عليه لمسودات. تكمّل؟','Disconnecting moves scheduled posts using this account to drafts. Continue?')))return;
        for(const p of affected)p.status='draft';
        state.connected=state.connected.filter(k=>k!==ch);
      }else state.connected.push(ch);
      if(!persist())toast(t('التغيير للجلسة الحالية بس.','Change applies to this session only.'));
      render();
    });
    row.append(badge(ch),el('b',name),el('small',active?'@teen.studio':t('غير مرتبط','Disconnected')),action);
    $('links').append(row);
  }
}
function plot(){
  const week=period===7;
  const values=week?[1300,4000,2500,4800,3800,5100,6000]:[12800,16200,12400,18400,15300,21500,21200];
  $('reach').textContent=number(values.reduce((sum,n)=>sum+n,0));
  $('trend').textContent=week?'↗ 18.6%':'↗ 24.2%';
  $('period').textContent=number(period)+t(week?' أيام':' يوم',' days')+' ▾';
  const y=values.map(v=>91-v/Math.max(...values)*80);
  let path='M0 '+y[0];
  for(let i=1;i<7;i++)path+=' C'+(i*50-25)+' '+y[i-1]+' '+(i*50-25)+' '+y[i]+' '+i*50+' '+y[i];
  $('graph').innerHTML='<svg viewBox="0 0 300 95" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="wash" x2="0" y2="1"><stop stop-color="#ff872e" stop-opacity=".38"/><stop offset="1" stop-color="#ff872e" stop-opacity="0"/></linearGradient></defs><path d="M0 20H300M0 50H300M0 80H300" stroke="#eee" stroke-dasharray="3 5"/><path fill="url(#wash)" d="'+path+'V95H0Z"/><path class="line" pathLength="1" d="'+path+'" stroke="#f26b0c" stroke-width="3"/><circle cx="300" cy="'+y[6]+'" r="4" fill="#ff791c"/></svg>';
  const labels=el('div');
  values.forEach((v,i)=>{
    const date=new Date();date.setDate(date.getDate()-Math.round((6-i)*(period-1)/6));
    const label=el('span',fmt(date,week?{weekday:'short'}:{day:'numeric',month:'numeric'}));
    label.title=number(v);labels.append(label);
  });
  $('graph').append(labels);
  $('insights').querySelector('h2').textContent=week?t('نتائج آخر ٧ أيام','Last 7 days'):t('نتائج آخر ٣٠ يوم','Last 30 days');
  const data=week?[['ig',12500,1080],['fb',9000,720],['x',6000,326]]:[['ig',48400,3720],['fb',39200,2901],['x',30200,1284]];
  const total=data.reduce((sum,row)=>sum+row[2],0);
  $('engagement').textContent=number(total);
  $('rate').textContent=t('معدل التفاعل حسب الوصول ','Engagement by reach ')+(100*total/values.reduce((a,b)=>a+b,0)).toFixed(2)+'%';
  $('stats').replaceChildren();
  for(const [ch,reach,actions] of data){
    const row=el('div',null,'platform'),meter=el('meter');
    meter.max=data[0][1];meter.value=reach;
    row.append(badge(ch),el('b',names[ch]),meter,el('span',t('الوصول ','Reach ')+number(reach)),el('span',t('التفاعلات ','Interactions ')+number(actions)));
    $('stats').append(row);
  }
}
$('period').onclick=()=>{period=period===7?30:7;plot()};
plot();

// User media stays in the browser. Store blobs separately from the post index.
function mediaStore(id, value) {
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open('connect-media',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('files');
    req.onerror=()=>reject(req.error);
    req.onsuccess=()=>{
      const db=req.result;
    const tx=db.transaction('files',value===undefined?'readonly':'readwrite');
      const files=tx.objectStore('files');
    const op=value===null ? files.delete(id) : value ? files.put(value,id) : files.get(id);
      tx.oncomplete=()=>{db.close();resolve(op.result)};
      tx.onabort=()=>{db.close();reject(tx.error)};
    };
  });
}
async function loadThumbnail(post,img) {
  if(post.video){img.replaceWith(el('span','▶'));return}
  const blob=await mediaStore(post.id).catch(()=>null);
  if(!blob||!img.isConnected||(img.id==='cover'&&img.dataset.post!==String(post.id)))return;
  const url=URL.createObjectURL(blob);
  img.onload=img.onerror=()=>URL.revokeObjectURL(url);
  img.src=url;
}
let post,channel,upload,url,busy=false;
function previewMedia() {
  if(url)URL.revokeObjectURL(url);
  url=upload?URL.createObjectURL(upload):'';
  $('video').pause();
  $('video').removeAttribute('src');
  $('video').hidden=!post.video;
  $('image').hidden=!!post.video;
  if(post.video)$('video').src=url;
  else $('image').src=url||asset(post.image);
  for(const btn of $('photos').children)btn.setAttribute('aria-pressed',!upload&&btn.dataset.key===post.image);
}
for(const key of media){
  const pick=button('',()=>{
    post.image=key;post.video=false;upload=null;
    $('file').value='';previewMedia();
  });
  const img=el('img');img.src=asset(key);
  img.alt={creator:t('الاستوديو','Studio'),mug:t('الخزف','Ceramics'),zest:t('برتقال','Orange')}[key];
  pick.dataset.key=key;pick.append(img);$('photos').append(pick);
}
$('file').onchange=()=>{
  const file=$('file').files[0];
  if(!file)return;
  $('file').value='';
  if(file.size>33554432||!['image/png','image/jpeg','image/webp','video/mp4'].includes(file.type)){
    $('notice').textContent=t('اختار صورة أو MP4 لحد ٣٢ ميجابايت.','Choose an image or MP4 up to 32 MB.');return;
  }
  $('notice').textContent='';
  upload=file;post.video=file.type==='video/mp4';previewMedia();
};
function showVersion(){
  $('versions').replaceChildren();
  $('targets').replaceChildren();
  for(const ch of state.connected){
    const selected=post.channels.includes(ch);
    const pick=button('',()=>{
      if(selected&&post.channels.length===1)return;
      if(selected)post.channels=post.channels.filter(c=>c!==ch);
      else {
        post.texts[ch]??=textOf(post,channel);
        post.channels.push(ch);
      }
      if(!post.channels.includes(channel))channel=post.channels[0];
      showVersion();
      $('targets').children[state.connected.indexOf(ch)].focus();
    },selected);
    pick.append(badge(ch));$('targets').append(pick);
  }
  for(const ch of post.channels){
    const version=button(names[ch],()=>{channel=ch;showVersion();$('text').focus()},channel===ch);
    $('versions').append(version);
  }
  $('author').replaceChildren(badge(channel),el('bdi','@teen.studio'));
  $('author').parentElement.dataset.platform=channel;
  $('captionLabel').textContent=t('نص المنشور · ','Caption · ')+names[channel];
  $('text').value=$('caption').textContent=textOf(post,channel);
  $('text').maxLength=channel==='tt'?2200:280;
}
$('text').oninput=()=>{post.texts[channel]=$('caption').textContent=$('text').value};
$('applyAll').onclick=()=>{
  if($('text').value.length>280&&post.channels.length>1){$('notice').textContent=t('اختصر النص لـ٢٨٠ حرف.','Shorten the caption to 280 characters.');return}
  for(const ch of post.channels)post.texts[ch]=$('text').value;
  $('notice').textContent=t('تم نسخ النص.','Caption applied.');
};
async function edit(existing) {
  if(busy)return;
  if(!state.connected.length){location.hash='accounts';toast(t('اربط حساب تجريبي الأول.','Connect a demo account first.'));return}
  busy=true;
  post=existing?structuredClone(existing):{id:Date.now(),image:'mug',title:'',texts:{},channels:[state.connected[0]],date:selectedDay?selectedDay+'T18:00':relative(2)};
  if(post.status==='published'){post.id=Date.now();post.date=relative(2)}
  post.channels=post.channels.filter(ch=>state.connected.includes(ch));
  if(!post.channels.length){
    location.hash='accounts';
    toast(t('اربط الحساب الأصلي لتعديل المنشور.','Reconnect the original account to edit this post.'));
    return;
  }
  channel=post.channels[0];
  upload=post.file?await mediaStore(existing.id).catch(()=>null):null;
  busy=false;
  if(post.file&&!upload){toast(t('الملف المحلي مش موجود.','Local file unavailable.'));return}
  $('notice').textContent='';
  $('editorTitle').textContent=!existing?t('منشور جديد','New post'):post.status==='published'?t('إعادة استخدام المنشور','Reuse post'):t('تعديل المنشور','Edit post');
  $('subject').value=titleOf(post);
  $('time').value=post.date;
  $('file').value='';
  previewMedia();showVersion();
  $('editor').showModal();
  $('editor').scrollTop=0;
}
$('create').onclick=()=>edit();
$('close').onclick=()=>$('editor').close();
$('editor').onclose=()=>{
  $('video').pause();
  if(url)URL.revokeObjectURL(url);
  upload=null;url='';
};
async function save(status){
  if(busy)return;
  const fail=message=>$('notice').textContent=message;
  post.date=$('time').value||relative(2);
  if(status==='scheduled'){
    if(!$('time').value||new Date(post.date)<=new Date())return fail(t('حدّد ميعاد في المستقبل.','Choose a future time.'));
    const missing=post.channels.find(ch=>!textOf(post,ch).trim()||textOf(post,ch).length>(ch==='tt'?2200:280));
    if(missing){channel=missing;showVersion();return fail(t('راجع نص المنشور على ','Check the caption for ')+names[channel])}
    if(post.channels.includes('tt')&&!post.video)return fail(t('اختار ملف MP4 لتيك توك.','Choose an MP4 for TikTok.'));
  }
  if(post.video&&(!$('video').videoWidth||!Number.isFinite($('video').duration)||$('video').duration>600))return fail(t('راجع الفيديو. الحد ١٠ دقايق.','Check your video. Maximum 10 minutes.'));
  if(!post.video&&!$('image').naturalWidth)return fail(t('اختار صورة صالحة.','Select a valid image.'));
  const subject=$('subject').value.trim();
  if(subject!==titleOf(post)||!subject)post.title=subject||textOf(post,channel).slice(0,56)||t('بدون عنوان','Untitled');
  post.status=status;post.file=!!upload;
  busy=true;
  try{
    if(upload)await mediaStore(post.id,upload);
    const before=state.posts;
    state.posts=[post,...before.filter(p=>p.id!==post.id)];
    if(!persist()){state.posts=before;throw Error()}
    if(!upload&&before.some(p=>p.id===post.id&&p.file))mediaStore(post.id,null).catch(()=>{});
  }catch{return fail(t('الحفظ المحلي مش متاح. راجع مساحة المتصفح.','Local save failed. Check browser storage.'))}
  finally{busy=false}
  $('editor').close();
  if(current!=='overview'&&current!=='library')location.hash='library';
  else route();
  toast(status==='draft'?t('اتحفظت المسودة','Draft saved'):t('تمت الجدولة التجريبية','Scheduled in demo'));
}
$('draft').onclick=()=>save('draft');
$('schedule').onclick=()=>save('scheduled');
window.addEventListener('pageshow',event=>{
  if(event.persisted){
    try {state=JSON.parse(localStorage.getItem(storageKey))||state} catch {}
    route();
  }
});
route();

