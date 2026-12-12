let hide;
function fallback(value){
 const focus=document.activeElement, area=document.createElement('textarea');
 area.value=value;area.readOnly=true;area.style.position='fixed';area.style.opacity='0';
 document.body.append(area);
 try{area.select();area.setSelectionRange(0,value.length);return Boolean(document.execCommand('copy'));}
 catch{return false}finally{area.remove();focus?.focus({preventScroll:true})}
}
document.addEventListener('click',async event=>{
 const text=event.target.closest?.('[data-copy-text]')?.dataset.copyText;
 if(!text)return;
 let status='long';
 if(text.length<=5000){
 try{await navigator.clipboard.writeText(text);status='copy'}catch{status=fallback(text)?'copy':'err'}
 }
 const toast=document.getElementById('copy-status');
 if(toast){toast.textContent=(status==='copy'&&event.target.closest('[data-copy-text]').dataset.copiedLabel)||toast.dataset[status];clearTimeout(hide);hide=setTimeout(()=>toast.textContent='',3500)}
 document.dispatchEvent(new CustomEvent('raidlab:copy-string',{detail:{success:status==='copy',status}}))
});