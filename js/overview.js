// Overview and Analytics widgets. dashboard.js owns the posts, routing and editor.
// All performance numbers here are sample data.
const plotted = ['ig','fb','x'];
const lastWeek = {
  reach:{ig:[600,1800,1100,2200,1700,2300,2800],fb:[450,1300,800,1550,1250,1700,1950],x:[250,900,600,1050,850,1100,1250]},
  actions:{ig:[40,128,78,152,118,168,202],fb:[52,140,88,164,132,182,212],x:[12,40,27,48,38,50,55]},
  followers:{ig:[9,21,14,30,22,35,41],fb:[4,9,6,12,9,14,16],x:[3,7,5,9,7,10,12]}
};
// Earlier weeks follow the same rhythm at a lower level, so every comparison is computed.
const weekLevel = [1,.84,.8,.77,.71,.68,.64,.61,.58];
const metricSlope = {reach:1,actions:1.3,followers:.7};
function daily(metric, ch, daysAgo) {
  const base = lastWeek[metric][ch][6-daysAgo%7];
  const wobble = daysAgo<7 ? 1 : 1+.09*Math.sin(daysAgo*2.3);
  return Math.round(base*weekLevel[Math.floor(daysAgo/7)]**metricSlope[metric]*wobble);
}
function series(metric, channels, days, offset=0) {
  return Array.from({length:days},(_,i)=>{
    const daysAgo = offset+days-1-i;
    const sum = key => channels.reduce((total,ch)=>total+daily(key,ch,daysAgo),0);
    return metric==='rate' ? 100*sum('actions')/sum('reach') : sum(metric);
  });
}
function totalOf(metric, channels, days, offset=0) {
  const sum = key => series(key,channels,days,offset).reduce((a,b)=>a+b,0);
  return metric==='rate' ? 100*sum('actions')/sum('reach') : sum(metric);
}
const metrics = {
  reach:{icon:'eye',label:t('الوصول','Reach')},
  actions:{icon:'heart',label:t('التفاعلات','Interactions')},
  rate:{icon:'gauge',label:t('معدل التفاعل','Engagement rate')},
  followers:{icon:'person',label:t('متابعين جدد','New followers')}
};
let metric='reach', days=7, scope='';
const inScope = () => scope ? [scope] : plotted;
const show = (value,key=metric) => key==='rate'
  ? (value/100).toLocaleString(locale,{style:'percent',minimumFractionDigits:1,maximumFractionDigits:1})
  : number(Math.round(value));
const dayBefore = n => {const d=new Date();d.setDate(d.getDate()-n);return d};
// Arabic weekday names read fine without the article, and then they fit narrow columns.
const shortDay = date => fmt(date,{weekday:'short'}).replace(/^ال/,'');
function icon(name) {
  const holder = el('span',null,'icon');
  holder.innerHTML = '<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
  return holder.firstChild;
}

function renderMetrics() {
  const focused = document.activeElement?.dataset?.metric;
  $('metrics').replaceChildren(...Object.entries(metrics).map(([key,{icon:name,label}])=>{
    const now = totalOf(key,inScope(),days), before = totalOf(key,inScope(),days,days);
    const change = (now-before)/before;
    const pick = button('',()=>{metric=key;renderPerformance()},key===metric);
    pick.dataset.metric = key;
    const name_ = el('span',null,'name');
    name_.append(icon(name),label);
    const delta = el('small',null,change<0?'down':'up');
    delta.append(icon(change<0?'fall':'rise'),el('bdi',Math.abs(change).toLocaleString(locale,{style:'percent',maximumFractionDigits:1})));
    delta.setAttribute('aria-label',(change<0?t('أقل بـ','Down '):t('أعلى بـ','Up '))+delta.textContent);
    pick.append(name_,el('strong',show(now,key)),delta);
    return pick;
  }));
  if(focused) $('metrics').querySelector('[data-metric="'+focused+'"]').focus();
}

// Round the axis up to a readable step.
function niceStep(top) {
  const raw = top/4, unit = 10**Math.floor(Math.log10(raw));
  return [1,2,2.5,5,10].find(n=>n*unit>=raw)*unit;
}
function drawChart() {
  const width = $('graph').clientWidth, height = 232;
  if(!width) return;
  const now = series(metric,inScope(),days), before = series(metric,inScope(),days,days);
  const step = niceStep(Math.max(...now,...before)), top = step*Math.ceil(Math.max(...now,...before)/step);
  // Time follows the reading direction, like the week and the best-time grid.
  const box = {left:en?46:14,right:en?12:50,top:12,bottom:28};
  const place = i => box.left+i*(width-box.left-box.right)/(days-1);
  const x = i => place(en?i:days-1-i);
  const y = v => height-box.bottom-v/top*(height-box.top-box.bottom);
  const curve = values => values.map((v,i)=>{
    if(!i) return 'M'+x(0)+' '+y(v);
    const middle = (x(i-1)+x(i))/2;
    return 'C'+middle+' '+y(values[i-1])+' '+middle+' '+y(v)+' '+x(i)+' '+y(v);
  }).join('');
  let art = '';
  for(let v=0;v<=top+step/2;v+=step) {
    const label = metric==='rate' ? (v/100).toLocaleString(locale,{style:'percent',maximumFractionDigits:1}) : v.toLocaleString(locale,{notation:'compact'});
    art += '<path class="grid" d="M'+box.left+' '+y(v)+'H'+(width-box.right)+'"/><text x="'+(en?box.left-10:width-box.right+10)+'" y="'+(y(v)+4)+'" text-anchor="'+(en?'end':'start')+'">'+label+'</text>';
  }
  const every = days===7 ? 1 : width<520 ? 7 : 4;
  for(let i=days-1;i>=0;i-=every) {
    const date = dayBefore(days-1-i), label = days===7 ? shortDay(date) : fmt(date,{day:'numeric',month:'short'});
    art += '<text x="'+x(i)+'" y="'+(height-6)+'" text-anchor="'+(i===days-1?(en?'end':'start'):i?'middle':(en?'start':'end'))+'">'+label+'</text>';
  }
  const line = curve(now);
  art += '<path class="area" d="'+line+'V'+y(0)+'H'+x(0)+'Z"/><path class="before" d="'+curve(before)+'"/><path class="now" d="'+line+'"/>'
    +'<g class="cursor" hidden><path/><circle class="was" r="4"/><circle class="is" r="5.5"/></g><circle class="end" cx="'+x(days-1)+'" cy="'+y(now[days-1])+'" r="4.5"/>';
  const svg = $('graph').querySelector('svg');
  svg.setAttribute('viewBox','0 0 '+width+' '+height);
  svg.innerHTML = art;
  const cursor = svg.querySelector('.cursor'), tip = $('tip');
  let at = days-1;
  function point(i) {
    at = Math.max(0,Math.min(days-1,i));
    cursor.removeAttribute('hidden');
    cursor.querySelector('path').setAttribute('d','M'+x(at)+' '+box.top+'V'+y(0));
    for(const [cls,values] of [['.was',before],['.is',now]]) {
      const dot = cursor.querySelector(cls);
      dot.setAttribute('cx',x(at)); dot.setAttribute('cy',y(values[at]));
    }
    const row = (name,value,cls) => {const r=el('div',null,cls);r.append(el('span',name),el('b',value));return r};
    tip.replaceChildren(
      el('strong',fmt(dayBefore(days-1-at),{weekday:'long',day:'numeric',month:'short'})),
      row(metrics[metric].label,show(now[at]),'now'),row(t('الفترة اللي قبلها','Previous period'),show(before[at]),'before')
    );
    if(!scope) for(const ch of plotted) tip.append(row(names[ch],show(series(metric,[ch],days)[at]),'by'));
    tip.hidden = false;
    const beside = x(at)+16+tip.offsetWidth>width ? x(at)-16-tip.offsetWidth : x(at)+16;
    tip.style.transform = 'translate('+Math.max(0,beside)+'px,6px)';
  }
  const leave = () => {cursor.setAttribute('hidden','');tip.hidden=true};
  leave();
  $('graph').onpointermove = $('graph').onpointerdown = event => {
    const left = $('graph').getBoundingClientRect().left;
    const i = Math.round((event.clientX-left-box.left)/(width-box.left-box.right)*(days-1));
    point(en?i:days-1-i);
  };
  $('graph').onpointerleave = $('graph').onblur = leave;
  $('graph').onfocus = () => {if($('graph').matches(':focus-visible')) point(at)};
  $('graph').onkeydown = event => {
    const move = {ArrowLeft:en?-1:1,ArrowRight:en?1:-1,Home:-days,End:days}[event.key];
    if(event.key==='Escape') leave();
    if(!move) return;
    event.preventDefault(); point(at+move);
  };
  $('graph').setAttribute('aria-label',metrics[metric].label+t('، آخر ',', last ')+number(days)+t(' يوم. الإجمالي ',' days. Total ')+show(totalOf(metric,inScope(),days))+t('. استخدم الأسهم لقراءة كل يوم.','. Use arrow keys to read each day.'));
}
function drawTable() {
  const table = el('table'), head = el('tr'), body = el('tbody'), thead = el('thead');
  for(const label of [t('اليوم','Day'),metrics[metric].label,t('الفترة اللي قبلها','Previous period')]) {
    const cell = el('th',label); cell.scope='col'; head.append(cell);
  }
  thead.append(head);
  const now = series(metric,inScope(),days), before = series(metric,inScope(),days,days);
  now.forEach((value,i)=>{
    const row = el('tr'), day = el('th',fmt(dayBefore(days-1-i),{weekday:'short',day:'numeric',month:'short'}));
    day.scope='row'; row.append(day,el('td',show(value)),el('td',show(before[i]))); body.append(row);
  });
  table.append(thead,body); $('numbers').replaceChildren(table);
}
function renderChannels() {
  const key = metric, values = plotted.map(ch=>totalOf(key,[ch],days));
  const most = Math.max(...values), all = values.reduce((a,b)=>a+b,0);
  $('split').querySelector('h2').textContent = metrics[key].label+t(' حسب القناة',' by channel');
  $('shares').replaceChildren(...Object.keys(names).map(ch=>{
    const row = el('li'), i = plotted.indexOf(ch);
    row.append(badge(ch),el('b',names[ch]));
    if(i<0 || !state.connected.includes(ch)) {
      const link = el('a',t('ربط القناة','Connect')); link.href='#accounts'; link.setAttribute('aria-label',t('ربط ','Connect ')+names[ch]);
      row.append(link); return row;
    }
    const bar = el('i'), share = key==='rate' ? '' : (values[i]/all).toLocaleString(locale,{style:'percent',maximumFractionDigits:0});
    bar.style.setProperty('--share',values[i]/most);
    row.append(el('span',show(values[i])),bar,el('small',share));
    return row;
  }));
  const leader = m => {const sums=plotted.map(ch=>totalOf(m,[ch],days));return names[plotted[sums.indexOf(Math.max(...sums))]]};
  const far = leader('reach'), close = leader('actions');
  $('finding').textContent = far===close
    ? t(far+' الأول في الوصول والتفاعلات.',far+' leads both reach and interactions.')
    : t(far+' بيوصل لناس أكتر، بس '+close+' بيجيب تفاعل أعلى.',far+' reaches more people, but '+close+' gets more interactions.');
}
function renderPerformance() {
  for(const choice of $('period').children) choice.setAttribute('aria-pressed',Number(choice.dataset.days)===days);
  renderMetrics(); drawChart(); drawTable(); renderChannels();
}
for(const ch of plotted) $('scope').add(new Option(names[ch],ch));
$('scope').onchange = () => {scope=$('scope').value;renderPerformance()};
for(const choice of $('period').children) choice.onclick = () => {days=Number(choice.dataset.days);renderPerformance()};
$('asTable').onclick = () => {
  const table = $('numbers').hidden;
  $('numbers').hidden = !table; $('graph').hidden = table;
  $('asTable').textContent = table ? t('عرض الرسم','Show chart') : t('عرض كجدول','Show as table');
  if(!table) drawChart();
};
new ResizeObserver(drawChart).observe($('graph'));

// The next post fans out to the channels it is actually going to, like the sign-in mark.
function drawFlow(channels) {
  const spots = {1:[105],2:[52,158],3:[34,105,176],4:[24,78,132,186]}[channels.length]||[];
  const strand = (from,to,width,spread) => Array.from({length:9},(_,k)=>{
    let path = '';
    for(let s=0;s<=24;s++) {
      const p = s/24, ease = p*p*(3-2*p), swell = Math.sin(Math.PI*p)*spread;
      path += (s?'L':'M')+(from[0]+width*p).toFixed(1)+' '+(from[1]+(to-from[1])*ease+swell*Math.cos(k*.39+p*2.4)).toFixed(1);
    }
    return '<path d="'+path+'"/>';
  }).join('');
  $('strands').innerHTML = strand([128,112],105,112,24)+spots.map(y=>strand([262,105],y,150,14)).join('')
    +'<g class="beat">'+spots.map(y=>'<path pathLength="100" d="M128 108L240 105C310 105 330 '+y+' 412 '+y+'"/>').join('')+'</g>';
  $('destinations').replaceChildren(...channels.map((ch,i)=>{
    const node = badge(ch); node.style.top = spots[i]/210*100+'%'; return node;
  }));
}
function renderNext(next) {
  $('launch').classList.toggle('empty',!next);
  $('headline').textContent = next ? titleOf(next) : t('مفيش حاجة مجدولة','Nothing is scheduled');
  $('blurb').textContent = next ? textOf(next,next.channels[0]) : t('جهز منشورك الجاي، واختار القنوات والميعاد.','Write your next post, then pick its channels and time.');
  $('when').hidden = !next;
  if(next) {
    const hours = (new Date(next.date)-Date.now())/3600000, format = new Intl.RelativeTimeFormat(locale,{numeric:'auto'});
    $('countdown').textContent = hours<1 ? format.format(Math.max(1,Math.round(hours*60)),'minute') : hours<24 ? format.format(Math.round(hours),'hour') : format.format(Math.round(hours/24),'day');
    $('moment').textContent = when(next);
  }
  $('review').textContent = next ? t('مراجعة المنشور','Review post') : t('منشور جديد','New post');
  drawFlow(next?.channels||[]);
}

function renderWeek() {
  let scheduled = 0, drafts = 0;
  $('days').replaceChildren(...Array.from({length:7},(_,i)=>{
    const date = dayBefore(-i), key = localDate(date).slice(0,10), day = el('li',null,i?'':'today');
    const head = el('h3'); head.append(el('span',i?fmt(date,{weekday:'short'}):t('النهارده','Today')),el('b',number(date.getDate())));
    day.append(head);
    const posts = state.posts.filter(p=>p.date.startsWith(key)).sort((a,b)=>a.date.localeCompare(b.date));
    for(const post of posts) {
      if(post.status==='scheduled') scheduled++; else if(post.status==='draft') drafts++;
      const card = button('',()=>edit(post)), img = el('img'), line = el('span',null,'line');
      card.className = 'card '+post.status;
      img.src = asset(post.image); img.alt = ''; img.loading = 'lazy';
      line.append(el('time',post.status==='draft'?states.draft:fmt(post.date,{hour:'numeric',minute:'2-digit'})),...post.channels.map(badge));
      card.append(img,el('b',titleOf(post)),line);
      day.append(card);
      if(post.file) loadThumbnail(post,img);
    }
    const add = button('',()=>edit(null,key+'T18:00'));
    add.className = 'add'; add.append(icon('plus'));
    add.setAttribute('aria-label',t('منشور جديد يوم ','New post on ')+fmt(date,{weekday:'long',day:'numeric',month:'long'}));
    day.append(add);
    return day;
  }));
  $('weekSummary').textContent = t('مجدول: ','Scheduled: ')+number(scheduled)+t('، مسودات: ',', drafts: ')+number(drafts);
}

const slots = [9,12,15,18,21];
const dayPull = [.5,.56,.62,.7,.95,.8,.68], slotPull = [.38,.58,.5,1,.8];
const average = (day,slot) => Math.round(62*dayPull[day]*slotPull[slot]*(1+.12*Math.sin(day*3+slot*2)));
const clock = hour => fmt(new Date(2025,5,1,hour),{hour:'numeric'});
const weekday = (day,style) => fmt(new Date(2025,5,1+day),{weekday:style});
function renderBestTime() {
  const cells = slots.flatMap((_,s)=>dayPull.map((_,d)=>({d,s,value:average(d,s)})));
  const best = cells.reduce((a,b)=>b.value>a.value?b:a), low = Math.min(...cells.map(c=>c.value));
  const table = el('table'), head = el('tr'), thead = el('thead'), body = el('tbody');
  head.append(el('td'));
  for(let d=0;d<7;d++) {const th=el('th',shortDay(new Date(2025,5,1+d)));th.scope='col';head.append(th)}
  thead.append(head);
  slots.forEach((hour,s)=>{
    const row = el('tr'), th = el('th',clock(hour)); th.scope='row'; row.append(th);
    for(const cell of cells.filter(c=>c.s===s)) {
      const td = el('td',number(cell.value));
      td.dataset.heat = Math.min(4,Math.floor((cell.value-low)/(best.value-low+.01)*5));
      td.title = weekday(cell.d,'long')+t('، ',', ')+clock(hour)+': '+number(cell.value)+t(' تفاعل للمنشور في المتوسط',' interactions per post on average');
      if(cell===best) td.className = 'best';
      row.append(td);
    }
    body.append(row);
  });
  table.append(thead,body); $('heat').replaceChildren(table);
  const label = weekday(best.d,'long')+t('، ',', ')+clock(slots[best.s]);
  $('bestTime').textContent = label;
  $('useTime').textContent = t('جدول منشور ','Schedule for ')+label;
  $('useTime').onclick = () => {
    const date = new Date(); date.setHours(slots[best.s],0,0,0);
    date.setDate(date.getDate()+(best.d-date.getDay()+7)%7);
    if(date<=new Date()) date.setDate(date.getDate()+7);
    edit(null,localDate(date));
  };
}

function renderAlerts() {
  const alerts = [];
  for(const post of state.posts) {
    const late = post.status==='scheduled' && new Date(post.date)<=new Date();
    if(late) alerts.push(['timer',titleOf(post),t('ميعاده عدى. اختار ميعاد جديد.','Its time has passed. Pick a new one.'),()=>edit(post)]);
    if(post.status==='draft') alerts.push(['content',titleOf(post),t('لسه مسودة. راجعه وجدوله.','Still a draft. Review and schedule it.'),()=>edit(post)]);
  }
  for(const ch of Object.keys(names)) if(!state.connected.includes(ch))
    alerts.push(['person',names[ch],t('القناة مش مرتبطة.','This channel is not connected.'),()=>{location.hash='accounts'}]);
  $('alertCount').hidden = !alerts.length;
  $('alertCount').textContent = number(alerts.length);
  $('bell').setAttribute('aria-label',t('محتاج منك: ','Needs you: ')+number(alerts.length));
  $('alertList').replaceChildren(...alerts.map(([name,title,note,action])=>{
    const item = button('',()=>{$('alerts').hidePopover();action()}), copy = el('span');
    copy.append(el('b',title),el('small',note)); item.append(icon(name),copy);
    return item;
  }));
  if(!alerts.length) $('alertList').append(el('p',t('كله تمام. مفيش حاجة مستنياك.','All clear. Nothing is waiting on you.')));
}

// Quick search: pages, actions and posts from one field.
function renderPalette() {
  const query = $('ask').value.trim().toLowerCase();
  const go = hash => () => {if(location.hash===hash) route(); else location.hash=hash};
  const entries = [['plus',t('منشور جديد','New post'),'',()=>edit()],
    ...tabs.map(a=>[a.querySelector('use').getAttribute('href').slice(1),a.querySelector('span').textContent,'',go(a.hash)]),
    ...state.posts.map(p=>['',titleOf(p),states[p.status],()=>edit(p),p])];
  const found = entries.filter(([,label,,,p])=>(label+' '+(p?p.channels.map(ch=>textOf(p,ch)).join(' '):'')).toLowerCase().includes(query)).slice(0,9);
  $('answers').replaceChildren(...found.map(([name,label,note,action,p])=>{
    const item = button('',()=>{$('palette').close();action()});
    if(p) {const img=el('img');img.src=asset(p.image);img.alt='';item.append(img);if(p.file)loadThumbnail(p,img)} else item.append(icon(name));
    item.append(el('b',label),el('small',note));
    return item;
  }));
  if(!found.length) $('answers').append(el('p',t('مفيش نتيجة بالكلمة دي.','Nothing matches that.')));
}
function openPalette() {
  if(document.querySelector('dialog[open]')) return;
  $('ask').value = ''; renderPalette(); $('palette').showModal();
}
$('find').onclick = openPalette;
$('ask').oninput = renderPalette;
$('palette').onclick = event => {if(event.target===$('palette')) $('palette').close()};
$('palette').onkeydown = event => {
  const items = [...$('answers').querySelectorAll('button')], at = items.indexOf(document.activeElement);
  if(event.key==='Enter' && at<0) {event.preventDefault();items[0]?.click()}
  if(event.key!=='ArrowDown' && event.key!=='ArrowUp') return;
  event.preventDefault();
  const to = at+(event.key==='ArrowDown'?1:-1);
  (items[to]||(to<0?$('ask'):items[at]))?.focus();
};
window.addEventListener('keydown',event=>{
  if((event.ctrlKey||event.metaKey) && event.code==='KeyK') {event.preventDefault();openPalette()}
});

function setRail(on) {
  document.body.classList.toggle('rail',on);
  $('rail').setAttribute('aria-expanded',!on);
  $('rail').setAttribute('aria-label',on?t('توسيع القائمة','Expand menu'):t('تصغير القائمة','Collapse menu'));
}
let railChoice = null;
try {railChoice = localStorage.getItem('connect.rail')} catch {}
setRail(railChoice ? railChoice==='1' : innerWidth<1180);
$('rail').onclick = () => {
  const on = !document.body.classList.contains('rail');
  setRail(on);
  try {localStorage.setItem('connect.rail',on?'1':'0')} catch {}
};

function renderOverview(next) {
  renderNext(next); renderWeek(); renderAlerts(); renderPerformance();
  $('postCount').textContent = number(state.posts.length);
}
renderBestTime();
