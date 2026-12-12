(()=>{
const banner=document.querySelector('#consent');
if(!banner)return;
const config=banner.dataset, key='raidlab_consent_v1', version=[config.ga,config.meta,config.umami].join('|');
let consent;
try{consent=JSON.parse(localStorage.getItem(key))}catch{}
if(consent?.version!==version)consent=null;
document.querySelector('#preferences').onclick=()=>{banner.hidden=false;banner.scrollIntoView()};
const stats=banner.querySelector('#stats'),ads=banner.querySelector('#ads');
if(stats)stats.checked=!!consent?.stats;
if(ads)ads.checked=!!consent?.ads;
function decide(allow){
 const next={version,stats:!!(allow&&stats?.checked),ads:!!(allow&&ads?.checked)};
 try{localStorage.setItem(key,JSON.stringify(next))}catch{banner.hidden=true;return}
 location.reload()
}
banner.querySelector('[data-yes]').onclick=()=>decide(true);
banner.querySelector('[data-no]').onclick=()=>decide(false);
if(!consent){banner.hidden=false;return}
function script(src,attrs={}){
 const tag=document.createElement('script');tag.src=src;tag.async=true;tag.referrerPolicy='no-referrer';
 for(const [k,v] of Object.entries(attrs))tag.setAttribute(k,v);
 document.head.append(tag);
}
const clean=location.origin+location.pathname;
const campaign={};
if(consent.stats){
 for(const [k,v] of new URLSearchParams(location.search)){
 if(/^utm_(source|medium|campaign|term|content)$/.test(k)&&/^[\w.-]{1,80}$/.test(v))campaign[k]=v;
 }
 try{if(Object.keys(campaign).length)sessionStorage.setItem('raidlab_utm',JSON.stringify(campaign))}catch{}
 if(config.umami)script('https://cloud.umami.is/script.js',{'data-website-id':config.umami,'data-exclude-search':'true','data-exclude-hash':'true'});
 if(config.ga){
 window.dataLayer=window.dataLayer||[];
 window.gtag=function(){window.dataLayer.push(arguments)};
 window.gtag('js',new Date());window.gtag('config',config.ga,{page_location:clean,allow_google_signals:false,allow_ad_personalization_signals:false});
 script('https://www.googletagmanager.com/gtag/js?id='+config.ga)
 }
}
if(consent.ads&&config.meta&&!location.hash){
 const fb=window.fbq=function(){if(fb.callMethod)fb.callMethod.apply(fb,arguments);else fb.queue.push(arguments)};
 fb.queue=[];fb.version='2.0';fb.loaded=true;window._fbq=fb;
 fb('set','autoConfig',false,config.meta);fb('init',config.meta);script('https://connect.facebook.net/en_US/fbevents.js')
}
function send(name){
 if(consent.stats){window.gtag?.('event',name,{page_location:clean});window.umami?.track(name)}
 if(consent.ads&&!location.hash)window.fbq?.(name==='ViewContent'?'track':'trackCustom',name);
}
if(/\/(boss|guides)\//.test(location.pathname))send('ViewContent');else setTimeout(()=>send('ViewContent'),15000);
document.addEventListener('raidlab:copy-string',e=>{if(e.detail?.success)send('CopySearchString')});
document.addEventListener('click',e=>{if(e.target.closest('.field-filters button,[data-tool]'))send('ToolInteraction')});
})();