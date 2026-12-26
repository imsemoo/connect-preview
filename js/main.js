const english = document.documentElement.lang === 'en';
const localize = (ar, en) => english ? en : ar;
const find = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

const copy = find('#copy');
const feedback = find('#feedback');
const sheets=all('.print');
const defaults=Object.fromEntries(sheets.map(sheet=>[sheet.dataset.platform,sheet.querySelector('p').textContent]));

const drafts = {...defaults};
let current = 'ig';

function move(node,frames,duration=470,delay=0){
 if(reduced.matches||!node.animate)return;
 node.getAnimations().forEach(a=>a.cancel());
 return node.animate(frames,{duration,delay,easing:'cubic-bezier(.2,.7,.18,1)',fill:'backwards'});
}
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
 find('.example').className='example '+id;
 find('#channel').setAttribute('href','#'+id);
 preview();
 move(find('.example'),[{transform:'rotate(5deg) translateY(12px)',opacity:.6},{transform:'rotate(0deg)',opacity:1}]);
}
all('[data-platform],[data-edit]').forEach(button=>button.addEventListener('click',()=>selectPlatform(button.dataset.platform||button.dataset.edit)));

function syncSheets(){
 for(const sheet of sheets)sheet.querySelector('p').textContent=drafts[sheet.dataset.platform];
}
function spread(){
 sheets.forEach((sheet,i)=>move(sheet,[
 {transform:'translate('+((i-1)*64)+'%, 32px) rotate('+((i-1)*12)+'deg) scale(.82)',opacity:.12},
 {transform:'none',opacity:1}
 ],760,110*i));
}
const imageInput=find('#photo');
const pictures=all('.print img,.example img');
let temporary;
function replaceImage(url){
 if(temporary)URL.revokeObjectURL(temporary);
 temporary=url;
 for(const picture of pictures){picture.src=url||'assets/mug.png';picture.alt=url?localize('صورة المنشور المختارة', 'Selected post image'):localize('مج خزف مخطط بالأزرق', 'Blue striped ceramic mug')}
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
move(find('h1'),[{opacity:0,translate:'0 20px'},{opacity:1,translate:'0 0'}],530);
move(find('.hero-actions .primary'),[{opacity:0,translate:'0 16px'},{opacity:1,translate:'0 0'}],520,170);
if('IntersectionObserver' in window){
 const reveal=new IntersectionObserver(entries=>{
 for(const entry of entries)if(entry.isIntersecting){
 if(entry.target.matches('.spread'))spread();
 else move(entry.target,[{opacity:0,translate:'0 45px',rotate:'-8deg'},{opacity:1,translate:'0 0',rotate:'0deg'}],720);
 reveal.unobserve(entry.target)
 }
 },{threshold:.12});
 reveal.observe(find('.spread'));reveal.observe(find('.lens'));
}
preview();
function changeDraft(){
 drafts[current]=copy.value;syncSheets();
 feedback.textContent='';
 preview();
}
copy.addEventListener('input',changeDraft);
find('#restore').onclick=()=>{copy.value=defaults[current];changeDraft();copy.focus()};
find('#time').onchange=()=>feedback.textContent='';
function deliver(){
 if(reduced.matches||!Element.prototype.animate)return;
 const start=find('#queue').getBoundingClientRect();
 all('[data-edit]').forEach((button,i)=>{
 const end=button.getBoundingClientRect();
 const stamp=button.querySelector('svg').cloneNode(true);
 stamp.classList.add('delivery');
 stamp.style.left=start.left+start.width/2-22+'px';
 stamp.style.top=start.top+start.height/2-22+'px';
 document.body.append(stamp);
 const x=end.left+end.width/2-start.left-start.width/2;
 const y=end.top+end.height/2-start.top-start.height/2;
 const flight=move(stamp,[
 {transform:'scale(.15)',opacity:0},
 {transform:'translate('+x*1.6+'px,'+y*.52+'px) scale(1.12)',opacity:1,offset:.52},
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
 feedback.textContent=localize('تمت الجدولة التجريبية للنسخ الثلاث · ', 'Demo scheduled for all three posts · ')+find('#time').value;
 deliver();
 move(find('.example'),[{transform:'rotate(0deg)'},{transform:'translateY(-15px) rotate(4deg)'},{transform:'rotate(0deg)'}],620);
};
for(const filter of all('[data-status]')){
  filter.onclick=()=>{
    const state=filter.dataset.status;
    for(const tab of all('[data-status]'))tab.setAttribute('aria-pressed',tab===filter);
    for(const row of all('[data-state]'))row.hidden=state!=='-1'&&row.dataset.state!==state;
  };
}

const sample={reach:[12500,9000,6000],actions:[886,970,270]};
const sum=values=>values.reduce((a,b)=>a+b,0);
sample.rate=sample.actions.map((value,i)=>value/sample.reach[i]);
const reports={
  reach:[localize('مجموع وصول المنصّات','Combined reach'),find('.finding').textContent],
  actions:[localize('إجمالي التفاعلات','Total interactions'),localize('فيسبوك جاب ٩٧٠ تفاعل، أكتر من إنستجرام بـ٨٤ تفاعل رغم إن وصوله أقل.','Facebook earned 970 interactions, 84 more than Instagram despite reaching fewer people.')],
  rate:[localize('نسبة التفاعل الإجمالية','Overall engagement rate'),localize('فيسبوك في المقدمة بنسبة ١٠٫٨٪. بنقسم عدد التفاعلات على الوصول لكل منصة.','Facebook leads at 10.8%. Each rate is the number of interactions divided by reach.')]
};
for(const button of all('[data-metric]')){
  button.onclick=()=>{
    const key=button.dataset.metric;
    const values=sample[key];
    const percent=key==='rate';
    const format=new Intl.NumberFormat(english?'en-US':'ar-EG',percent?{style:'percent',maximumFractionDigits:1}:{});
    find('#total').textContent=format.format(percent?sum(sample.actions)/sum(sample.reach):sum(values));
    find('#unit').textContent=reports[key][0];
    find('.finding').textContent=reports[key][1];
    for(const control of all('[data-metric]'))control.setAttribute('aria-pressed',button===control);
    all('.bar').forEach((bar,i)=>{
      bar.querySelector('b').textContent=format.format(values[i]);
      bar.querySelector('i').style.setProperty('--amount',100*values[i]/Math.max(...values)+'%');
    });
  };
}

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
 const source=event.currentTarget.closest('.end') ? find('.end img') : find('.hero-actions .primary');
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

const menuToggle = find('.menu-toggle');
function closeMenu(){
  menuToggle.setAttribute('aria-expanded','false');
}
menuToggle.onclick=()=>menuToggle.setAttribute('aria-expanded',menuToggle.getAttribute('aria-expanded')!=='true');
find('#sections').addEventListener('click',closeMenu);
document.addEventListener('click',event=>{
  if(!event.target.closest('.top'))closeMenu();
});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&menuToggle.getAttribute('aria-expanded')==='true'){
    closeMenu();
    menuToggle.focus();
  }
});
find('.top').addEventListener('focusout',event=>{
  if(!event.relatedTarget?.closest('.top'))closeMenu();
});

// Assemble each paper cutout once when it enters the reading area.
if ('IntersectionObserver' in window && !reduced.matches) {
  const pieces = all('.cutout,.preview .orbit-mark');
  const origins = [[-58,35,-38],[30,68,24],[75,-20,45],[-34,-57,-22],[40,20,18]];
  const assemble = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const art = entry.target;
      assemble.unobserve(art);
      const parts = [...art.children].filter(part=>part.tagName!=='title');
      parts.forEach((part,index)=>{
        const [x,y,r]=origins[index%origins.length];
        const hinge=part.classList.contains('hinge');
        move(part,[
          {opacity:0,transform:hinge?'rotate(-40deg)':'translate('+x+'px,'+y+'px) rotate('+r+'deg) scale(.6)'},
          {opacity:1,offset:.72,transform:hinge?'rotate(-12deg)':'translate(0,0) rotate('+(-r*.08)+'deg) scale(1.055)'},
          {opacity:1,transform:'none'}
        ],hinge?830:640,index*75);
      });
    }
  },{threshold:.32});
  pieces.forEach(art=>assemble.observe(art));
}
