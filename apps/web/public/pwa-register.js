// Registers the offline-first Field PWA Service Worker when supported.
if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('/sw.js').catch(function () {});
  });
}

if('serviceWorker' in navigator && 'caches' in window){
navigator.serviceWorker.ready.then(async()=>{
const path=document.documentElement.lang==='en'?'/en/week/':'/pt/semana/';
if(await caches.match(path)){const badge=document.getElementById('cache-confirmation');if(badge)badge.hidden=false}
}).catch(()=>{})
}