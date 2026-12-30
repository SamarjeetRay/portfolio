(() => {
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const local = location.protocol === 'file:';
  const start = performance.now();
  function finish() {
    root.classList.remove('intro-loading');
  }
  // The short opening animation never blocks keyboard or pointer access.
  if (!reduced.matches && !location.hash) {
    root.classList.add('intro-loading');
    setTimeout(finish, 2500);
    for (const event of ['keydown','pointerdown','wheel','touchstart']) {
      addEventListener(event,finish,{once:true,passive:true});
    }
    addEventListener('DOMContentLoaded', () => {
      const kitten = document.querySelector('.kitten');
      Promise.allSettled([kitten.decode(), document.fonts.ready]).then(() => {
        setTimeout(finish,Math.max(0,1050-(performance.now()-start)));
      });
    });
  }
  const color = document.querySelector('meta[name=theme-color]');
  const syncColor = () => color.content=root.classList.contains('dark') ? '#111010' : '#F6F3EE';
  syncColor();
  new MutationObserver(syncColor).observe(root,{attributes:true,attributeFilter:['class']});
  if (local || !('serviceWorker' in navigator) || !isSecureContext) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'})
      .catch(error=>console.warn('Offline cache unavailable',error));
  });
  let pending;
  function showInstall(){
    const button = document.querySelector('#install');
    if (button) button.hidden=!pending;
  }
  addEventListener('beforeinstallprompt', event=>{
    if(matchMedia('(display-mode: standalone)').matches) return;
    event.preventDefault();
    pending=event;
    showInstall();
  });
  addEventListener('appinstalled',()=>{pending=null;showInstall()});
  addEventListener('DOMContentLoaded',()=>{
    showInstall();
    document.querySelector('#install').addEventListener('click', async ()=>{
      if(!pending) return;
      const prompt=pending;
      pending=null;
      showInstall();
      await prompt.prompt();
    });
    const note=document.querySelector('.note');
    const onlineMessage=note.textContent;
    const update=()=>{
      note.textContent=navigator.onLine ? onlineMessage : 'You’re offline. Reconnect to open Gmail or visit external links.';
      document.querySelector('#enquiry .cta').disabled=!navigator.onLine;
    };
    addEventListener('offline',update);
    addEventListener('online',update);
    update();
  });
})();

// A direct browser download may bypass the service worker. Fetch the cached
// response from this page and download the original bytes via a local URL.
document.addEventListener('DOMContentLoaded',()=>{
  const resume=document.querySelector('a.resume');
  if(!('serviceWorker' in navigator) || location.protocol==='file:')return;
  resume.addEventListener('click',async event=>{
    if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||!navigator.serviceWorker.controller)return;
    event.preventDefault();
    try {
      const response=await fetch(resume.href);
      if(!response.ok)throw Error('Missing PDF');
      const url=URL.createObjectURL(await response.blob());
      const link=document.createElement('a');
      link.download=resume.download;
      link.href=url;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(()=>URL.revokeObjectURL(url),60000);
    }catch{
      location.assign(resume.href);
    }
  });
});
