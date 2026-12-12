(()=>{
const lang=document.documentElement.lang==='en'?'en':'pt',dialog=document.querySelector('#global-search'),input=dialog.querySelector('input'),list=dialog.querySelector('ul');
for(const a of document.querySelectorAll('[data-locale-switch]')){a.search=location.search;a.hash=location.hash}
const norm=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
let index;
function show(){
 if(!index)return;
 const q=norm(input.value.trim()),matched=index.moves.map(m=>norm(m).includes(q));
 list.replaceChildren();
 function add(name,path){
 const link=document.createElement('a'),li=document.createElement('li');
 link.href='/'+lang+'/'+path+'/';link.textContent=name;link.className='flex min-h-11 items-center underline';li.append(link);list.append(li)
 }
 for(const [name,path] of index.bosses)if(norm(name).includes(q))add('★ '+name,path);
 if(q)for(const [id,en,pt,types,moves] of index.dex){
 if(norm(en+' '+pt+' '+types).includes(q)||moves.some(i=>matched[i]))add(lang==='pt'?pt:en,'dex/'+id);
 if(list.childElementCount>=24)break
 }
 if(!list.childElementCount)list.textContent=dialog.dataset.empty;
}
async function open(){
 dialog.showModal();input.focus();
 try{if(!index){list.textContent='…';index=await (await fetch('/search.json')).json()}show()}catch{list.textContent=dialog.dataset.error}
}
input.addEventListener('input',show);dialog.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();dialog.close()}});
document.addEventListener('keydown',e=>{if(e.key==='/'&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.target.closest('input,textarea,select,[contenteditable]')&&!document.querySelector('dialog[open]')){e.preventDefault();open()}});
document.addEventListener('click',e=>{
 if(e.target.closest('[data-global-search]'))open();
 const button=e.target.closest('[data-calendar]');if(!button)return;
 const row=button.closest('[data-event-start]'),{eventStart:start,eventEnd:end}=row.dataset;
 const fmt=s=>s.replace(/[-:]/g,'').replace(/\.\d+/,'');
 const name=button.dataset.calendar.replace(/[\r\n]/g,' ').replace(/[\\,;]/g,'\\$&');
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//RaidLab//Events//EN','BEGIN:VEVENT','UID:'+encodeURIComponent(row.querySelector('a').href)+'@raidlab','DTSTAMP:'+fmt(new Date().toISOString()),'DTSTART:'+fmt(start),'DTEND:'+fmt(end),'SUMMARY:'+name,'END:VEVENT','END:VCALENDAR',''];
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([lines.join('\r\n')],{type:'text/calendar'}));a.download='raidlab.ics';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
});
for(const btn of document.querySelectorAll('[data-calendar]')){
 const row=btn.closest('[data-event-start]'),start=Date.parse(row.dataset.eventStart),end=Date.parse(row.dataset.eventEnd);
 btn.hidden=!(end>Date.now()&&end>start);
 if(!btn.hidden&&start<Date.now()){const bar=document.createElement('progress');bar.value=(Date.now()-start)/(end-start);bar.setAttribute('aria-label',btn.dataset.calendar);btn.after(bar)}
}
})();