const $=s=>document.querySelector(s),E=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const ST={'Новый':'#0a7cff','Подтверждён':'#7a52ff','В пути':'#fdbf1a','Выполнен':'#4de592','Отменён':'#f93b51'};
const PAY=['Наличные','Перевод','Безналичный расчёт','Смешанная оплата'];
const EXP={fuel:'Топливо',loaders:'Грузчики',toll:'Платные дороги',park:'Парковка',other:'Прочие расходы'};
let db,O=[],C=[],tab='cal',mode='Месяц',day=iso(new Date()),q='',per='Месяц';
function iso(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
const D=s=>new Date(s+'T12:00'),add=(s,n)=>{const d=D(s);d.setDate(d.getDate()+n);return iso(d)};
const ru=s=>s.split('-').reverse().join('.'),N=v=>+v||0,R=v=>v.toLocaleString('ru-RU')+' ₽';
const live=o=>o.status!='Отменён',got=o=>N(o.prepay)+N(o.paid),debt=o=>live(o)?Math.max(0,N(o.price)-got(o)):0,exp=o=>Object.keys(EXP).reduce((s,k)=>s+N(o[k]),0);
const at=o=>new Date(o.date+'T'+(o.time||'00:00')),end=o=>+at(o)+(N(o.dur)||2)*36e5,open=o=>live(o)&&o.status!='Выполнен';
const clash=o=>open(o)?O.filter(x=>x.id!=o.id&&open(x)&&at(o)<end(x)&&at(x)<end(o)):[];
const sort=a=>a.sort((x,y)=>at(x)-at(y));
const req=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
function tx(f){return new Promise((ok,no)=>{const t=db.transaction(['o','c'],'readwrite');f(t.objectStore('o'),t.objectStore('c'));t.oncomplete=ok;t.onabort=t.onerror=()=>no(t.error)})}
async function save(f){try{await tx(f);await load();return true}catch(e){alert('Не сохранено: '+(e?.message||e)+'. Освободите память или удалите крупные вложения.');return false}}
async function load(){const t=db.transaction(['o','c']);[O,C]=await Promise.all([req(t.objectStore('o').getAll()),req(t.objectStore('c').getAll())])}
const stats=a=>`<div class="stats">${a.map(([n,v,k])=>`<div style="--k:var(--${k})">${n}<b>${v}</b></div>`).join('')}</div>`;
const card=o=>`<div class="c" style="--k:${ST[o.status]}" data-a="edit" data-id="${o.id}"><b>${ru(o.date)} ${E(o.time)} · ${E(o.name||'Без имени')}</b><br>${E(o.from)} → ${E(o.to)}<br><small>${E(o.status)} · ${R(N(o.price))}${debt(o)?' · долг '+R(debt(o)):''}</small>${clash(o).length?'<br><span class="red">⚠ Пересекается по времени</span>':''}</div>`;
const list=(a,t='Пока пусто')=>a.map(card).join('')||`<p><small>${t}</small></p>`;
const chips=(a,cur,act)=>`<div class="row">${a.map(x=>`<button class="${x==cur?'y':''}" data-a="${act}" data-v="${x}">${x}</button>`).join('')}</div>`;
function inPer(o){const t=iso(new Date());if(per=='Всё время')return true;if(per=='День')return o.date==day;if(per=='Неделя'){const m=add(day,-(D(day).getDay()+6)%7);return o.date>=m&&o.date<=add(m,6)}return o.date.startsWith(day.slice(0,per=='Год'?4:7))}
const V={
cal(){const month=iso(new Date()).slice(0,7),mo=O.filter(o=>o.date.startsWith(month)&&live(o));
let h=`<h1><img src="icon-180.png" alt="">Календарь заказов</h1><small>${new Date().toLocaleDateString('ru-RU',{weekday:'long',day:'numeric',month:'long'})}</small><p><button class="y" data-a="new" style="width:100%">＋ Новый заказ</button></p>`;
h+=stats([['Заказов за месяц',mo.length,'b'],['Получено',R(mo.reduce((s,o)=>s+got(o),0)),'g'],['Долг всего',R(O.reduce((s,o)=>s+debt(o),0)),'r']])+chips(['День','Неделя','Месяц'],mode,'mode');
h+=`<div class="row"><button data-a="move" data-v="-1">‹</button><input type="date" id="day" value="${day}"><button data-a="move" data-v="1">›</button></div>`;
if(mode!='День'){const first=mode=='Месяц'?day.slice(0,8)+'01':day,s=add(first,-(D(first).getDay()+6)%7);h+='<div class="cal">'+'Пн Вт Ср Чт Пт Сб Вс'.split(' ').map(x=>`<small>${x}</small>`).join('');
for(let i=0;i<(mode=='Месяц'?42:7);i++){const d=add(s,i);h+=`<button class="${d==day?'sel':''} ${mode=='Месяц'&&d.slice(0,7)!=day.slice(0,7)?'off':''}" data-a="day" data-v="${d}">${+d.slice(8)}<div class="dots">${O.filter(o=>o.date==d).slice(0,3).map(o=>`<i style="background:${ST[o.status]}"></i>`).join('')}</div></button>`}h+='</div>'}
return h+`<h2>Заказы на ${ru(day)}</h2>`+list(sort(O.filter(o=>o.date==day)))+'<h2>Ближайшие</h2>'+list(sort(O.filter(o=>open(o)&&at(o)>=new Date())).slice(0,5))},
ord(){return`<h1>Заказы</h1><input id="q" placeholder="Клиент, телефон, адрес, груз, дата, статус" value="${E(q)}"><div id="res">${V.res()}</div>`},
res(){const s=q.toLowerCase(),f=a=>list(sort(a).reverse()),a=O.filter(o=>!s||[o.name,o.phone,o.phones,o.from,o.to,o.cargo,o.items,ru(o.date),o.status].join(' ').toLowerCase().includes(s));
return'<h2>Активные</h2>'+f(a.filter(o=>!o.arch&&open(o)))+'<h2>История</h2>'+f(a.filter(o=>!o.arch&&!open(o)))+`<details><summary>Архив (${a.filter(o=>o.arch).length})</summary>${f(a.filter(o=>o.arch))}</details>`},
cli(){return'<h1>Клиенты</h1><button class="y" data-a="client">＋ Клиент</button><p><input id="q" placeholder="Имя или телефон" value="'+E(q)+'"></p><div id="res">'+V.clients()+'</div>'},
clients(){return C.filter(c=>(c.name+c.phone+c.phones).toLowerCase().includes(q.toLowerCase())).map(c=>{const a=O.filter(o=>o.cid==c.id);return`<div class="c" data-a="client" data-id="${c.id}"><b>${c.regular?'★ ':''}${E(c.name)}</b><br>${E(c.phone)}<br><small>Заказов: ${a.length} · на ${R(a.filter(live).reduce((s,o)=>s+N(o.price),0))}</small></div>`}).join('')},
ctl(){return'<h1>Контроль</h1><h2 class="red">Просроченные</h2>'+list(sort(O.filter(o=>open(o)&&at(o)<new Date())))+'<h2>Неоплаченные</h2>'+list(sort(O.filter(o=>debt(o))))+'<h2>Ближайшие подачи</h2>'+list(sort(O.filter(o=>open(o)&&at(o)>=new Date())))},
fin(){const a=O.filter(o=>inPer(o)),l=a.filter(live),sum=(x,f)=>x.reduce((s,o)=>s+f(o),0),acc=sum(l,o=>N(o.price)),in_=sum(l,got),out=sum(l,exp);
return'<h1>Финансы</h1>'+chips(['День','Неделя','Месяц','Год','Всё время'],per,'per')+`<label>Дата периода<input type="date" id="day" value="${day}"></label>`+stats([['Начислено',R(acc),'b'],['Получено',R(in_),'g'],['Долг',R(sum(l,debt)),'r'],['Расходы',R(out),'p'],['Чистыми',R(in_-out),'y'],['Средний чек',R(l.length?Math.round(acc/l.length):0),'m']])
+`<div class="c">Из них предоплата: ${R(sum(l,o=>N(o.prepay)))}<br>Оплачены: ${l.filter(o=>N(o.price)&&!debt(o)).length}, частично: ${l.filter(o=>debt(o)&&got(o)).length}, не оплачены: ${l.filter(o=>debt(o)&&!got(o)).length}<h2>Доход по способам оплаты</h2>${PAY.map(p=>`${p}: ${R(sum(l.filter(o=>o.pay==p),got))}`).join('<br>')}<h2>Расходы</h2>${Object.entries(EXP).map(([k,n])=>`${n}: ${R(sum(l,o=>N(o[k])))}`).join('<br>')}</div>
<div class="row"><button data-a="pdf">PDF / печать</button><button data-a="csv">CSV для Excel</button></div><h2>Резервная копия</h2><div class="row"><button class="y" data-a="backup">Сохранить JSON</button><label class="btn">Восстановить<input type="file" id="restore" accept=".json" hidden></label></div>`}};
function render(){$('#m').innerHTML=V[tab]();$('#n').innerHTML=[['cal','▦','Календарь'],['ord','☰','Заказы'],['cli','☺','Клиенты'],['ctl','◔','Контроль'],['fin','₽','Финансы']].map(([k,i,n])=>`<button class="${k==tab?'on':''}" data-a="tab" data-v="${k}"><b>${i}</b>${n}</button>`).join('')}
let cur,files=[];
const inp=(k,n,t='text',v=cur[k])=>`<label>${n}${t=='area'?`<textarea name="${k}" rows="2">${E(v)}</textarea>`:`<input name="${k}" type="${t}" value="${E(v)}"${t=='number'?' min="0" step="any" inputmode="decimal"':''}>`}</label>`;
const sel=(k,n,a)=>`<label>${n}<select name="${k}">${a.map(x=>`<option${x==cur[k]?' selected':''}>${x}</option>`).join('')}</select></label>`;
const chk=(k,n)=>`<label><input type="checkbox" name="${k}"${cur[k]?' checked':''}> ${n}</label>`;
const tel=p=>String(p||'').replace(/[^\d+]/g,'').replace(/^8(?=\d{10}$)/,'+7');
const isMax=u=>/^https:\/\/max\.ru\/u\/[\w-]+$/.test(u||'');
const contact=(p,m)=>p||isMax(m)?`<div class="row">${p?`<a class="btn" href="tel:${tel(p)}">Позвонить</a><a class="btn" target="_blank" href="https://wa.me/${tel(p).replace('+','')}">WhatsApp</a>`:''}<button type="button" data-a="max" data-v="${E(isMax(m)?m:tel(p))}">MAX</button></div>`:'';
const drawFiles=()=>$('#files').innerHTML=files.map((f,i)=>`<div class="row"><a class="btn" download="${E(f.name)}" href="${E(f.data)}">${E(f.name)}</a><button type="button" data-a="unfile" data-v="${i}" style="flex:0">✕</button></div>`).join('');
function edit(o){cur=o?{...o}:{date:day,time:'09:00',dur:2,status:'Новый',pay:PAY[0]};files=[...cur.files||[]];
$('#n').innerHTML='';scrollTo(0,0);$('#m').innerHTML=`<h1>${cur.id?'Заказ':'Новый заказ'}</h1><form id="f">
${sel('status','Статус',Object.keys(ST))}<div class="row">${inp('date','Дата','date')}${inp('time','Подача','time')}${inp('dur','Часов','number')}</div>
<label>Клиент из базы<select id="pick"><option value="">Новый / вручную</option>${C.map(c=>`<option value="${c.id}"${c.id==cur.cid?' selected':''}>${E(c.name)} ${E(c.phone)}</option>`).join('')}</select></label>
${inp('name','Имя клиента')}${inp('phone','Телефон','tel')}${inp('phones','Дополнительные телефоны (через запятую)')}${inp('max','Ссылка на профиль MAX','url')}${contact(cur.phone,cur.max)}
${inp('from','Адреса загрузки (каждый с новой строки)','area')}${inp('to','Адреса выгрузки (каждый с новой строки)','area')}
<div class="row"><button type="button" data-a="route">Построить маршрут</button><button type="button" data-a="copyaddr">Копировать адреса</button></div>
${inp('cargo','Описание груза','area')}${inp('items','Состав груза','area')}${inp('weight','Вес, кг','number')}${inp('men','Грузчиков','number')}
<div class="row">${inp('floor1','Этаж загрузки')}${inp('floor2','Этаж выгрузки')}</div>${chk('lift1','Лифт на загрузке')}${chk('lift2','Лифт на выгрузке')}${inp('cond','Условия погрузки и разгрузки','area')}
<h2>Оплата</h2>${inp('price','Стоимость, ₽','number')}${inp('prepay','Предоплата, ₽','number')}${inp('paid','Получено позже, ₽','number')}${sel('pay','Способ оплаты',PAY)}${chk('full','Оплачено полностью')}<p id="left"></p>
<h2>Расходы, ₽</h2>${Object.entries(EXP).map(([k,n])=>inp(k,n,'number')).join('')}${inp('notes','Примечания','area')}
<label>Фото и PDF (до 5 МБ каждый)<input type="file" id="add" multiple accept="image/*,application/pdf"></label><div id="files"></div>${chk('arch','В архив')}
<p><button class="y" style="width:100%">Сохранить заказ</button></p><div class="row"><button type="button" data-a="tab" data-v="${tab}">Назад</button>${cur.id?'<button type="button" data-a="copy">Копировать</button><button type="button" data-a="week">Повторить через неделю</button></div><div class="row"><button type="button" data-a="ics">Напоминания в календарь</button><button type="button" class="red" data-a="del">Удалить</button>':''}</div></form>`;drawFiles();left()}
const form=()=>{const f=$('#f'),o={...cur,files};for(const e of f.elements)if(e.name)o[e.name]=e.type=='checkbox'?e.checked:e.value.trim();return o};
function left(){const o=form();$('#left').textContent='Остаток: '+R(debt(o))}
function client(c={}){cur={...c};$('#n').innerHTML='';scrollTo(0,0);const a=sort(O.filter(o=>o.cid&&o.cid==c.id)).reverse();
$('#m').innerHTML=`<h1>Клиент</h1><form id="cf">${inp('name','Имя или название')}${inp('phone','Телефон','tel')}${inp('phones','Дополнительные телефоны')}${inp('max','Ссылка на профиль MAX','url')}${contact(c.phone,c.max)}${inp('notes','Комментарии','area')}${inp('prefs','Предпочтения','area')}${chk('regular','Постоянный клиент')}<p><button class="y" style="width:100%">Сохранить клиента</button></p><button type="button" data-a="tab" data-v="cli">Назад</button></form><h2>История: ${a.length}, на ${R(a.filter(live).reduce((s,o)=>s+N(o.price),0))}</h2>${list(a)}`}
async function share(name,text,type){const f=new File([text],name,{type});if(navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]});return}catch(e){if(e.name=='AbortError')return}}const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=name;a.click()}
const copy=async t=>{try{await navigator.clipboard.writeText(t);return true}catch{prompt('Скопируйте:',t)}};
const lines=s=>String(s||'').split('\n').map(x=>x.trim()).filter(Boolean);
function ics(o){const t=d=>new Date(d).toISOString().replace(/[-:]|\.\d{3}/g,''),x=s=>String(s||'').replace(/[\\;,]/g,'\\$&').replace(/\r?\n/g,'\\n');
return['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//orders//RU','BEGIN:VEVENT','UID:'+o.id+'@orders','DTSTAMP:'+t(Date.now()),'DTSTART:'+t(at(o)),'DTEND:'+t(end(o)),'SUMMARY:'+x('Заказ: '+(o.name||'')),'LOCATION:'+x(o.from),'DESCRIPTION:'+x([o.phone,o.to,o.cargo].join('\n')),...['-P1D','-PT1H'].flatMap(v=>['BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Заказ','TRIGGER:'+v,'END:VALARM']),'END:VEVENT','END:VCALENDAR'].join('\r\n')}
function csv(){const cols={date:'Дата',time:'Время',status:'Статус',name:'Клиент',phone:'Телефон',from:'Загрузка',to:'Выгрузка',cargo:'Груз',price:'Стоимость',prepay:'Предоплата',paid:'Получено позже',pay:'Оплата',...EXP};
const x=v=>{v=String(v??'');if(/^[=+\-@]/.test(v))v="'"+v;return'"'+v.replace(/"/g,'""')+'"'};
return'\ufeff'+[Object.values(cols),...sort(O.filter(inPer)).map(o=>Object.keys(cols).map(k=>o[k]))].map(r=>r.map(x).join(';')).join('\r\n')}
const A={
tab:v=>{tab=v;q='';render()},new:()=>edit(),edit:(v,id)=>edit(O.find(o=>o.id==id)),day:v=>{day=v;render()},mode:v=>{mode=v;render()},per:v=>{per=v;render()},
move:v=>{if(mode=='Месяц'){const d=D(day.slice(0,8)+'01');d.setMonth(d.getMonth()+ +v);day=iso(d)}else day=add(day,v*(mode=='Неделя'?7:1));render()},
client:(v,id)=>client(C.find(c=>c.id==id)),
unfile:v=>{files.splice(v,1);drawFiles()},
max:async v=>{if(isMax(v))return open_(v);if(await copy(v))alert('Номер скопирован. Вставьте его в поиск MAX.');location.href='https://max.ru/'},
route:()=>{const o=form(),p=[...lines(o.from),...lines(o.to)];if(p.length<2)return alert('Укажите адреса загрузки и выгрузки');open_('https://yandex.ru/maps/?rtt=auto&rtext='+p.map(encodeURIComponent).join('~'))},
copyaddr:async()=>{const o=form();if(await copy('Загрузка:\n'+o.from+'\nВыгрузка:\n'+o.to))alert('Адреса скопированы')},
copy:()=>{const o=form();delete o.id;edit({...o,status:'Новый',prepay:'',paid:'',full:false,arch:false,...Object.fromEntries(Object.keys(EXP).map(k=>[k,'']))})},
week:()=>{A.copy();$('[name=date]').value=add($('[name=date]').value,7)},
ics:()=>share('zakaz.ics',ics(form()),'text/calendar'),
del:async()=>{if(confirm('Удалить заказ безвозвратно?')&&await save(o=>o.delete(cur.id)))render()},
pdf:()=>print(),csv:()=>share('zakazy.csv',csv(),'text/csv'),
backup:()=>share('zakazy-'+iso(new Date())+'.json',JSON.stringify({app:'orders',v:1,orders:O,clients:C}),'application/json')};
const open_=u=>window.open(u,'_blank')||(location.href=u);
document.onclick=e=>{const b=e.target.closest('[data-a]');if(b)A[b.dataset.a](b.dataset.v,b.dataset.id)};
document.oninput=e=>{const t=e.target;if(t.id=='q'){q=t.value;$('#res').innerHTML=tab=='ord'?V.res():V.clients()}else if(t.closest('#f')&&t.type!='file'){if(t.name=='full'){const f=$('#f').elements;f.paid.value=t.checked?Math.max(0,N(f.price.value)-N(f.prepay.value)):''}else if(['price','prepay','paid'].includes(t.name))$('[name=full]').checked=false;left()}};
document.onchange=async e=>{const t=e.target;
if(t.id=='day'&&t.value){day=t.value;render()}
if(t.id=='pick'){const c=C.find(c=>c.id==t.value),f=$('#f').elements;if(c)for(const k of['name','phone','phones','max'])f[k].value=c[k]||''}
if(t.id=='add'){for(const f of t.files){if(f.size>5e6){alert(f.name+': больше 5 МБ');continue}const r=new FileReader();r.readAsDataURL(f);await new Promise(ok=>r.onload=ok);files.push({name:f.name,data:r.result})}t.value='';drawFiles()}
if(t.id=='restore'&&t.files[0]){try{const j=JSON.parse(await t.files[0].text());if(j.app!='orders'||![j.orders,j.clients].every(a=>Array.isArray(a)&&a.every(x=>x&&x.id))||!j.orders.every(o=>/^\d{4}-\d\d-\d\d$/.test(o.date)&&ST[o.status]&&(o.files||[]).every(f=>String(f.data).startsWith('data:'))))throw 0;
if(confirm('Все текущие данные будут ЗАМЕНЕНЫ копией ('+j.orders.length+' заказов). Продолжить?')&&await save((o,c)=>{o.clear();c.clear();j.orders.forEach(x=>o.put(x));j.clients.forEach(x=>c.put(x))})){render();alert('Восстановлено')}}catch{alert('Это не резервная копия приложения или файл повреждён')}t.value=''}};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
document.onsubmit=async e=>{e.preventDefault();
if(e.target.id=='cf'){const c={...cur,id:cur.id||uid()};for(const i of e.target.elements)if(i.name)c[i.name]=i.type=='checkbox'?i.checked:i.value.trim();if(!c.name)return alert('Укажите имя');if(await save((o,s)=>s.put(c))){tab='cli';render()}return}
const o=form();if(!o.date||!o.time)return alert('Укажите дату и время');o.id=o.id||uid();
const id=$('#pick').value;let c=C.find(x=>x.id==id)||(o.phone&&C.find(x=>tel(x.phone)==tel(o.phone)));
if(!c&&(o.name||o.phone))c={id:uid(),name:o.name||o.phone,phone:o.phone,phones:o.phones};if(c&&o.max)c={...c,max:o.max};o.cid=c?.id||'';
const x=clash(o);if(x.length&&!confirm('Пересекается с заказом в '+x[0].time+'. Всё равно сохранить?'))return;
if(await save((s,cs)=>{s.put(o);if(c)cs.put(c)})){day=o.date;render()}};
const r=indexedDB.open('orders',1);r.onupgradeneeded=()=>{r.result.createObjectStore('o',{keyPath:'id'});r.result.createObjectStore('c',{keyPath:'id'})};
req(r).then(async d=>{db=d;await load();render();navigator.storage?.persist?.()}).catch(()=>$('#m').textContent='Хранилище недоступно. Отключите частный доступ в Safari и откройте снова.');
navigator.serviceWorker?.register('sw.js');
