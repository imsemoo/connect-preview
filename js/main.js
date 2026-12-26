const english = document.documentElement.lang === 'en';
const localize = (ar, en) => english ? en : ar;
const find = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

function move(node,frames,duration=470,delay=0){
 if(reduced.matches||!node.animate)return;
 node.getAnimations().forEach(a=>a.cancel());
 return node.animate(frames,{duration,delay,easing:'cubic-bezier(.2,.7,.18,1)',fill:'backwards'});
}
// Run once, the first time an element is properly in view.
function onEnter(node,run){
  if(!('IntersectionObserver' in window)||reduced.matches)return;
  const watcher=new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting)return;
    watcher.disconnect();run();
  },{threshold:.3});
  watcher.observe(node);
}

// Sample posts, one per kind of work. Each lists [Instagram, Facebook, X].
const stories = {
  news:{images:['coast-umbrella','coast-taxi','coast-beacon'],
    alts:localize(['شاب بشمسية برتقالية على الكورنيش','تاكسي على طريق الكورنيش بعد المطر','فنار على الساحل وقت الشروق'],['A man with an orange umbrella by the sea','A taxi on the wet Corniche','A lighthouse at sunrise']),
    note:localize('الخبر بيتغيّر بسرعة: سطر مباشر لإكس، وسؤال يفتح النقاش على فيسبوك، ومعلومة تتشاف في ثانية على إنستجرام.','News moves fast: a straight line for X, a question that starts the thread on Facebook, and one fact people catch at a glance on Instagram.'),
    posts:localize(['خد الشمسية معاك بكرة. أمطار خفيفة على الساحل من الصبح.','المطر هيأثر على طريقك بكرة؟ احكيلنا بتتحرك الساعة كام.','الساحل: أمطار خفيفة بكرة من ٧ الصبح، والحرارة ١٨.'],['Take an umbrella tomorrow. Light rain on the coast from early morning.','Will the rain change your commute tomorrow? Tell us when you head out.','Coast: light rain tomorrow from 7 AM, high of 18°C.'])},
  brand:{images:['zest','zest-glass','zest-ice'],
    alts:localize(['علبة زيست بين نصفي برتقالة','زيست مع كوباية عصير بالثلج','زيست وسط التلج وشرايح البرتقال'],['A Zest can between two orange halves','Zest served in a glass over ice','Zest nestled in ice and orange slices']),
    note:localize('حملة واحدة بنبرة مختلفة لكل جمهور، والنسخ التلاتة بتنزل في نفس الميعاد.','One campaign, a different tone for each audience, and all three versions go out together.'),
    posts:localize(['طعم البرتقال في كل رشفة. زيست الجديدة نزلت.','ساقعة ولا متلّجة؟ قولنا بتشربها إزاي.','برتقال. تلج. زيست.'],['A sip of sunshine in every can. The new Zest is here.','Chilled or over ice? Tell us how you drink yours.','Orange. Ice. Zest.'])},
  creator:{images:['mug','creator','studio-light'],
    alts:localize(['مج خزف مخطط بالأزرق','صانع الخزف بيصوّر المج بالموبايل','حامل الموبايل والمج جنب شباك الورشة'],['A handmade blue-striped mug','A potter filming his mug','A phone tripod and the mug by the studio window']),
    note:localize('يوم تصوير واحد يطلّع كذا منشور: لقطة لإنستجرام، وحكاية لفيسبوك، ومعلومة سريعة لإكس.','One day of filming makes several posts: a shot for Instagram, a story for Facebook and a quick tip for X.'),
    posts:localize(['يوم كامل في الورشة، من أول حتة طين لآخر كوباية.','سألتوني بصوّر لوحدي إزاي. دي كل المعدات اللي على الترابيزة.','حامل موبايل وشباك بيدخّل شمس. دي كل الإضاءة.'],['A full day in the studio, from the first piece of clay to the last mug.','You asked how I film alone. Everything I use is on this table.','A phone stand and a sunny window. That’s the whole setup.'])}
};
const digits = new Intl.NumberFormat(english?'en-US':'ar-EG');

// Opening demo: type, adapt, schedule, track. The markup already shows the last step.
const demo = find('.demo');
let draftText = localize('تشكيلة الخزف الجديدة وصلت، وكل مجّ معمول بالإيد.','Our new ceramics collection is here, and every mug is handmade.');
const sheets = all('.demo .print');
const phases = [3600,3000,2400,4200];
let phase=3, playing=!reduced.matches, started=false, demoVisible=false, demoTimer, typing;
const fillSheets = text => sheets.forEach(sheet=>sheet.querySelector('p').textContent=text??drafts[sheet.dataset.platform]);
function showPhase(next){
  phase=next;
  clearInterval(typing);
  demo.dataset.phase=phase;
  for(const step of all('[data-phase-to]')){
    if(Number(step.dataset.phaseTo)===phase)step.setAttribute('aria-current','step');
    else step.removeAttribute('aria-current');
  }
  if(phase>0)fillSheets();
  else if(!playing)fillSheets(draftText);
  else{
    const words=draftText.split(' ');
    let shown=0;
    fillSheets('');
    typing=setInterval(()=>{
      fillSheets(words.slice(0,++shown).join(' '));
      if(shown===words.length)clearInterval(typing);
    },260);
  }
}
function countUp(node,end,duration,format=digits){
  const start=performance.now();
  const token=node.countToken=Symbol();
  (function tick(now){
    if(node.countToken!==token)return;
    const t=Math.min(1,(now-start)/duration);
    node.textContent=format.format(end>1?Math.round(end*(1-(1-t)**3)):end*(1-(1-t)**3));
    if(t<1)requestAnimationFrame(tick);
  })(start);
}
function runDemo(){
  clearTimeout(demoTimer);
  if(!playing||!demoVisible||document.hidden)return;
  demoTimer=setTimeout(()=>{
    showPhase((phase+1)%4);
    runDemo();
  },phases[phase]);
}
for(const step of all('[data-phase-to]'))step.onclick=()=>{
  started=true;
  playing=false;
  clearTimeout(demoTimer);
  showPhase(Number(step.dataset.phaseTo));
};
if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{
  demoVisible=entry.isIntersecting;
  if(demoVisible&&playing&&!started){started=true;showPhase(0)}
  runDemo();
},{threshold:.25}).observe(find('.demo .spread'));
document.addEventListener('visibilitychange',runDemo);

// Editor
const copy = find('#copy');
const feedback = find('#feedback');
const defaults={ig:copy.value,
  fb:localize('كل مجّ في التشكيلة الجديدة معمول بإيدينا. بتحبوا تشربوا فيه قهوة ولا شاي؟','Each mug in our new collection is handmade. What would you pour first, coffee or tea?'),
  x:localize('خطوط زرقا وقهوة مظبوطة. تشكيلة الخزف الجديدة وصلت.','Blue stripes. Fresh coffee. Our new ceramics collection just dropped.')};
const tips={ig:find('#tip').textContent,
  fb:localize('ابدأ بسؤال يفتح النقاش قبل الصورة.','Ask your audience a question before showing the product.'),
  x:localize('اختصر الإعلان في سطر، وراجع قصّ الصورة بالعرض.','Keep the announcement short and check the landscape crop.')};
const drafts = {...defaults};
let current = 'ig';
function preview(){
 find('#caption').textContent=drafts[current];
 find('#count').textContent=copy.value.length+' / 280';
}
function selectPlatform(id){
 if(id===current)return;
 current=id;
 feedback.textContent='';
 all('[data-edit]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.edit===id)));
 copy.value=drafts[id];
 find('#tip').textContent=tips[id];
 find('.example').className='example '+id;
 find('#channel').setAttribute('href','#'+id);
 preview();
 move(find('.example'),[{transform:'rotate(4deg) translateY(12px)',opacity:.6},{transform:'none',opacity:1}]);
}
all('[data-edit]').forEach(button=>button.addEventListener('click',()=>selectPlatform(button.dataset.edit)));
for(const sheet of sheets)sheet.addEventListener('click',()=>selectPlatform(sheet.dataset.platform));
const imageInput=find('#photo');
const pictures=all('.demo .print img,.example img,.mine img,.dock img');
let temporary;
function replaceImage(url){
 if(temporary)URL.revokeObjectURL(temporary);
 temporary=url;
 for(const picture of pictures)picture.src=url||'assets/mug.webp';
 find('.example img').alt=url?localize('صورة المنشور المختارة', 'Selected post image'):localize('مج خزف مخطط بالأزرق', 'Blue striped ceramic mug');
 feedback.textContent='';
}
find('#choose').onclick=()=>imageInput.click();
imageInput.onchange=async()=>{
 const file=imageInput.files[0];if(!file)return;
 imageInput.value='';
 if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>12*1024*1024){
 feedback.dataset.error='true';feedback.textContent=localize('اختار صورة PNG أو JPG أو WebP لحد ١٢ ميجا.', 'Choose a PNG, JPG or WebP image up to 12 MB.');return
 }
 const url=URL.createObjectURL(file);
 const test=new Image();test.src=url;
 try{await test.decode();replaceImage(url)}
 catch{URL.revokeObjectURL(url);feedback.dataset.error='true';feedback.textContent=localize('الصورة مش مقروءة. جرّب صورة تانية.', 'This image could not be read. Try another one.')}
};
find('#reset-image').onclick=()=>replaceImage(null);
preview();
function changeDraft(){
 drafts[current]=copy.value;
 feedback.textContent='';
 preview();
 if(phase>0)fillSheets();
}
copy.addEventListener('input',changeDraft);
find('#restore').onclick=()=>{copy.value=defaults[current];changeDraft();copy.focus()};
find('#time').onchange=()=>feedback.textContent='';

// A post typed in the hero plays through the three cards below it.
find('.starter').onsubmit=event=>{
 event.preventDefault();
 const text=find('#first-post').value.trim();
 if(text){
 draftText=text;
 for(const id in drafts)drafts[id]=text;
 copy.value=text;
 feedback.textContent='';
 preview();
 }
 started=true;
 playing=!reduced.matches;
 showPhase(playing?0:1);
 runDemo();
 find('#copies').scrollIntoView();
 find('#first-status').textContent=text?localize('منشورك ظهر على إنستجرام وفيسبوك وإكس.','Your post now shows on Instagram, Facebook and X.'):localize('ده مثال جاهز على التلات منصات.','Here is a ready example on all three platforms.');
};

// Scheduling moves the visitor's post into the week below.
const mine=find('#mine');
let queued=false;
function deliver(){
 if(reduced.matches||!Element.prototype.animate)return;
 const start=find('#queue').getBoundingClientRect();
 const end=find('.dock img').getBoundingClientRect();
 all('[data-edit]').forEach((button,i)=>{
 const stamp=button.querySelector('svg').cloneNode(true);
 stamp.classList.add('delivery');
 stamp.style.left=start.left+start.width/2-22+'px';
 stamp.style.top=start.top+start.height/2-22+'px';
 document.body.append(stamp);
 const x=end.left+end.width/2-start.left-start.width/2;
 const y=end.top+end.height/2-start.top-start.height/2;
 const flight=move(stamp,[
 {transform:'scale(.15)',opacity:0},
 {transform:'translate('+(x*.4+(i-1)*70)+'px,'+(y*.4-90)+'px) scale(1.12)',opacity:1,offset:.5},
 {transform:'translate('+x+'px,'+y+'px) scale(.42)',opacity:0}
 ],860,i*100);
 flight.onfinish=flight.oncancel=()=>stamp.remove();
 });
}
find('#queue').onclick=()=>{
 const missing=Object.keys(drafts).find(id=>!drafts[id].trim());
 feedback.dataset.error=String(!!missing);
 if(missing){
 selectPlatform(missing);
 feedback.textContent=localize('اكتب نص النسخة دي قبل الجدولة.', 'Add text to this post before scheduling.');
 copy.focus();return;
 }
 const time=find('#time');
 const label=time.selectedOptions[0].textContent;
 const link=document.createElement('a');
 link.href='#week';
 link.textContent=localize('شوفه في الأسبوع','See it in the week');
 feedback.replaceChildren(localize('اتجدول تجريبيًا: ','Demo scheduled: ')+label+' · ',link);
 all('.days>li')[time.value].append(mine);
 mine.dataset.state='scheduled';
 mine.querySelector('time').textContent=label.split(/[،,]\s*/)[1];
 mine.querySelector('em').textContent=localize('مجدول','Scheduled');
 queued=true;
 filterWeek();markSection();deliver();
};
let weekFilter='';
function filterWeek(){
  for(const tab of all('[data-status]'))tab.setAttribute('aria-pressed',String(tab.dataset.status===weekFilter));
  for(const slot of all('.slot'))slot.classList.toggle('dim',Boolean(weekFilter)&&slot.dataset.state!==weekFilter);
}
for(const tab of all('[data-status]'))tab.onclick=()=>{weekFilter=tab.dataset.status;filterWeek()};
onEnter(find('.days'),()=>all('.slot').forEach((slot,i)=>move(slot,[{opacity:0,transform:'translateY(-46px) rotate('+(i%2?4:-4)+'deg)'},{opacity:1,transform:'none'}],620,i*70)));
onEnter(find('.checks'),()=>all('.checks svg').forEach((tick,i)=>move(tick,[{opacity:0,transform:'scale(.2)'},{opacity:1,transform:'scale(1.2)',offset:.7},{opacity:1,transform:'none'}],480,250+i*380)));

// Results
const sample={reach:[12500,9000,6000],actions:[886,970,270]};
const sum=values=>values.reduce((a,b)=>a+b,0);
sample.rate=sample.actions.map((value,i)=>value/sample.reach[i]);
const reports={
  reach:[find('#unit').textContent,find('.finding').textContent],
  actions:[localize('إجمالي التفاعلات','Total interactions'),localize('فيسبوك جاب ٩٧٠ تفاعل، أكتر من إنستجرام بـ٨٤ تفاعل رغم إن وصوله أقل. السؤال اللي في أول المنشور فرق.','Facebook earned 970 interactions, 84 more than Instagram despite reaching fewer people. Opening with a question made the difference.')],
  rate:[localize('نسبة التفاعل الإجمالية','Overall engagement rate'),localize('فيسبوك في المقدمة بنسبة ١٠٫٨٪. بنقسم عدد التفاعلات على الوصول لكل منصة.','Facebook leads at 10.8%. Each rate is the number of interactions divided by reach.')]
};
function report(key,duration=0){
  const values=sample[key];
  const percent=key==='rate';
  const format=new Intl.NumberFormat(english?'en-US':'ar-EG',percent?{style:'percent',maximumFractionDigits:1}:{});
  countUp(find('#total'),percent?sum(sample.actions)/sum(sample.reach):sum(values),duration,format);
  find('#unit').textContent=reports[key][0];
  if(find('.finding').textContent!==reports[key][1])find('.finding').textContent=reports[key][1];
  for(const control of all('[data-metric]'))control.setAttribute('aria-pressed',String(control.dataset.metric===key));
  all('.bar').forEach((bar,i)=>{
    bar.querySelector('b').textContent=format.format(values[i]);
    bar.querySelector('i').style.setProperty('--amount',100*values[i]/Math.max(...values)+'%');
  });
}
for(const control of all('[data-metric]'))control.onclick=()=>report(control.dataset.metric,reduced.matches?0:500);
onEnter(find('#chart'),()=>{
  all('.bar i').forEach(bar=>{bar.style.setProperty('--amount','0%');bar.getBoundingClientRect()});
  report('reach',1100);
});

// Use cases
const cases=all('[data-case]');
function showCase(tab){
  const item=stories[tab.dataset.case];
  for(const other of cases){
    other.setAttribute('aria-selected',String(other===tab));
    other.tabIndex=other===tab?0:-1;
  }
  find('#case').setAttribute('aria-labelledby',tab.id);
  find('.case-note').textContent=item.note;
  all('.cases .print').forEach((sheet,i)=>{
    sheet.querySelector('p').textContent=item.posts[i];
    const image=sheet.querySelector('img');
    image.alt=item.alts[i];
    image.src='assets/'+item.images[i]+'.webp';
    move(sheet,[{transform:'translate('+((i-1)*-34)+'%,24px) rotate('+((1-i)*7)+'deg)',opacity:.2},{transform:'none',opacity:1}],620,i*70);
  });
}
cases.forEach((tab,i)=>{
  tab.onclick=()=>showCase(tab);
  tab.onkeydown=event=>{
    const step={ArrowRight:1,ArrowLeft:-1}[event.key];
    if(!step)return;
    event.preventDefault();
    const next=cases.at((i+(english?step:-step)+cases.length)%cases.length);
    next.focus();showCase(next);
  };
});

// Fold the post into a plane before opening Orbit.
const canvas=find('#flight');
function renderer(){
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true});
 if(!gl)return null;
 const prog=gl.createProgram();
 for(const [kind,src] of [[gl.VERTEX_SHADER,'attribute vec2 pos;attribute vec3 rgb; varying vec3 ink;void main(){ink=rgb;gl_Position=vec4(pos,0.,1.);}'],[gl.FRAGMENT_SHADER,'precision mediump float;varying vec3 ink;void main(){gl_FragColor=vec4(ink,1.);}']]){
 const shader=gl.createShader(kind);gl.shaderSource(shader,src);gl.compileShader(shader);gl.attachShader(prog,shader)
 }
 gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))return null;
 gl.useProgram(prog);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
 for(const [name,count,offset] of [['pos',2,0],['rgb',3,8]]){
 const slot=gl.getAttribLocation(prog,name);gl.enableVertexAttribArray(slot);gl.vertexAttribPointer(slot,count,gl.FLOAT,false,20,offset)
 }
 return data=>{
 gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT);
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.DYNAMIC_DRAW);
 gl.drawArrays(gl.TRIANGLES,0,data.length/5);
 }
}
let render;
const paper=[[-.5,0],[-.5,-.5],[.5,-.5],[.5,-.12],[.5,.12],[.5,.5],[-.5,.5]];
const plane=[[-.62,0],[.12,-.26],[.55,-.41],[.27,-.055],[.36,.19],[.11,.085],[.55,.36]];
const colors=[[255,163,67],[255,121,28],[179,58,6],[20,39,71],[237,73,4]];


const mix=(a,b,t)=>a+(b-a)*t;
function depart(event){
 if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||reduced.matches)return;
 const source=event.currentTarget.matches('.primary') ? event.currentTarget : find('.hero-actions a');
 const box=source.getBoundingClientRect();
 if(box.top<0||box.bottom>innerHeight)return;
 render ||= renderer();
 if(!render)return;
 event.preventDefault();
 if(!canvas.hidden)return;
 const destination=event.currentTarget.href;
 const ratio=Math.min(devicePixelRatio,2);
 canvas.width=innerWidth*ratio;canvas.height=innerHeight*ratio;canvas.hidden=false;
 const start=performance.now();
 move(source,[{opacity:1},{opacity:0,offset:.24},{opacity:0}],1050);
 function animate(now){
 const t=Math.min(1,(now-start)/945);
 const k=Math.min(1,t*1.95),fold=k*k*(3-2*k);
 const flight=Math.max(0,(t-.4)/.6)**1.7;
 const x=mix(box.left+box.width/2,innerWidth+180,flight);
 const y=mix(box.top+box.height/2,-50,flight)-Math.sin(flight*Math.PI)*58;
 const angle=mix(-.05,2.74,fold);
 const points=paper.map(([a,b],i)=>{
 const u=mix(a*box.width,plane[i][0]*144,fold);
 const v=mix(b*box.height,plane[i][1]*144,fold);
 return [x+u*Math.cos(angle)-v*Math.sin(angle),y+u*Math.sin(angle)+v*Math.cos(angle)];
 });
 const buffer=[];
 colors.forEach((tint,i)=>{
 for(const [a,b] of [points[0],points[i+1],points[i+2]]){
 buffer.push(2*a/innerWidth-1,1-2*b/innerHeight,...tint.map(c=>mix(255,c,fold)/255));
 }
 });
 canvas.style.opacity=Math.min(1,t*9);
 render(buffer);
 if(t<1)requestAnimationFrame(animate);
 else{canvas.hidden=true;location.assign(destination)}
 }
 requestAnimationFrame(animate);
}
for(const link of all('a[href^="Connect-Orbit-Dark"]'))link.addEventListener('click',depart);

// Local TikTok preview
const description = find('#description');
function updateCaption() {
  find('#subtitle').textContent = description.value;
  find('#length').textContent = description.value.length + ' / 2,200';
  find('#copy-status').textContent = '';
}
description.addEventListener('input', updateCaption);
updateCaption();
find('#copy-description').onclick = async () => {
  try {
    await navigator.clipboard.writeText(description.value);
    find('#copy-status').textContent = localize('تم نسخ الوصف.', 'Caption copied.');
  } catch {
    description.select();
    find('#copy-status').textContent = localize('الوصف متحدد. اختار نسخ من جهازك.', 'Caption selected. Use your device’s Copy command.');
  }
};

const clip = find('#clip');
const player = find('#player');
const clipStatus = find('#clip-status');
const discard = find('#discard');
function clearVideo(message = '') {
  player.pause();
  if (player.src) {
    URL.revokeObjectURL(player.src);
    player.removeAttribute('src');
    player.load();
  }
  player.hidden = discard.hidden = true;
  find('#poster').hidden = false;
  clipStatus.textContent = message;
}
discard.onclick = () => clearVideo();
find('#pick-clip').onclick = () => clip.click();
clip.onchange = () => {
  const file = clip.files[0];
  if (!file) return;
  clip.value = '';
  if (file.type !== 'video/mp4' || !/\.mp4$/i.test(file.name) || file.size > 32 * 1024 * 1024) {
    clipStatus.textContent = localize('اختار ملف MP4 حجمه ٣٢ ميجابايت أو أقل.', 'Choose an MP4 file up to 32 MB.');
    return;
  }
  clearVideo(localize('بنراجع الفيديو…', 'Checking video…'));
  player.onerror = () => {
    if (player.hasAttribute('src')) clearVideo(localize('الفيديو مش قابل للتشغيل. جرّب ملف MP4 تاني.', 'Cannot play this video. Try another MP4.'));
  };
  player.onloadedmetadata = () => {
    const duration = player.duration;
    if (!player.videoWidth || !Number.isFinite(duration) || duration <= 0 || duration > 600) {
      clearVideo(localize('اختار فيديو قابل للتشغيل مدته ١٠ دقايق أو أقل.', 'Choose a playable video up to 10 minutes long.'));
      return;
    }
    player.hidden = discard.hidden = false;
    find('#poster').hidden = true;
    const seconds = Math.ceil(duration);
    clipStatus.textContent = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2,'0') +
      localize(' دقيقة · ', ' min · ') + (file.size / 1048576).toFixed(2) + localize(' ميجابايت', ' MB');
  };
  player.src = URL.createObjectURL(file);
};

// Masthead: one panel open at a time, and a marker for the section in view.
const masthead = find('.masthead');
const toggles = all('.menu-toggle,.product-toggle');
const closePanels = () => toggles.forEach(toggle => toggle.setAttribute('aria-expanded','false'));
for (const toggle of toggles) toggle.onclick = () => {
  const open = toggle.getAttribute('aria-expanded') !== 'true';
  closePanels();
  toggle.setAttribute('aria-expanded', open);
};
find('#sections').addEventListener('click', event => {
  if (event.target.closest('a')) closePanels();
});
document.addEventListener('click', event => {
  if (!event.target.closest('.masthead')) closePanels();
});
document.addEventListener('keydown', event => {
  const open = toggles.find(toggle => toggle.getAttribute('aria-expanded') === 'true');
  if (event.key !== 'Escape' || !open) return;
  closePanels();
  open.focus();
});
masthead.addEventListener('focusout', event => {
  if (event.relatedTarget && !masthead.contains(event.relatedTarget)) closePanels();
});

const sectionLinks = all('#sections a[href^="#"]');
const productToggle = find('.product-toggle');
const marker = find('.marker');
const steps = all('.dock a');
function markJourney(hash) {
  const at = steps.findIndex(step => step.hash === hash);
  if (at < 0) return;
  steps.forEach((step, i) => {
    step.parentElement.classList.toggle('done', i <= at);
    if (i === at) step.setAttribute('aria-current','step');
    else step.removeAttribute('aria-current');
  });
  find('#dock-status').textContent = [
    queued ? localize('مجدول','Scheduled') : localize('مسودة','Draft'),
    queued ? localize('مجدول','Scheduled') : localize('مستني الجدولة','Ready to schedule'),
    localize('مستني موافقتك','Awaiting approval'),
    localize('اتنشر','Published')
  ][at];
}
function markSection() {
  masthead.classList.toggle('scrolled', scrollY > 8);
  const line = innerHeight * .4;
  const link = sectionLinks.findLast(item => find(item.hash).getBoundingClientRect().top <= line);
  const inView = link && find('.end').getBoundingClientRect().top > line ? link : null;
  for (const item of sectionLinks) {
    if (item === inView) item.setAttribute('aria-current','location');
    else item.removeAttribute('aria-current');
  }
  markJourney(inView?.hash);
  const inProduct = Boolean(inView?.closest('.product'));
  productToggle.classList.toggle('current', inProduct);
  marker.classList.toggle('on', Boolean(inView));
  if (!inView) return;
  const box = (inProduct ? productToggle : inView).getBoundingClientRect();
  marker.style.setProperty('--x', box.left + box.width / 2 + 'px');
}
addEventListener('scroll', markSection, {passive:true});
addEventListener('resize', markSection);
document.fonts?.ready.then(markSection);
markSection();

// Assemble each paper cutout once when it enters the reading area.
const origins = [[-58,35,-38],[30,68,24],[75,-20,45],[-34,-57,-22],[40,20,18]];
for(const art of all('.cutout,.relay-art'))onEnter(art,()=>[...art.children].forEach((part,i)=>{
  const [x,y,r]=origins[i%origins.length];
  move(part,[
    {opacity:0,transform:'translate('+x+'px,'+y+'px) rotate('+r+'deg) scale(.6)'},
    {opacity:1,offset:.72,transform:'rotate('+(-r*.08)+'deg) scale(1.055)'},
    {opacity:1,transform:'none'}
  ],640,i*75);
}));
