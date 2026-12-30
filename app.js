(() => {
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const local = location.protocol === 'file:';
  const start = performance.now();
  function finish() {
    root.classList.remove('intro-loading');
  }
  // Keep the kitten launch screen for the installed app. Web visitors see the hero immediately.
  const standalone = matchMedia('(display-mode: standalone)');
  if ((standalone.matches || navigator.standalone) && !reduced.matches && !location.hash) {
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
  const syncColor = () => color.content=root.classList.contains('dark') ? '#181614' : '#FFFAF5';
  syncColor();
  new MutationObserver(syncColor).observe(root,{attributes:true,attributeFilter:['class']});
  if (!local && 'serviceWorker' in navigator && isSecureContext) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'})
        .catch(error=>console.warn('Offline cache unavailable',error));
    });
  }

  // Capture the one-use prompt even if it arrives before the header is ready.
  let pending = null;
  let installed = false;
  addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    pending = event;
  });
  function syncInstallButton() {
    const button = document.querySelector('#install');
    if (!button) return;
    button.hidden = installed || standalone.matches || !!navigator.standalone;
    if (button.hidden) document.querySelector('#install-help')?.close();
  }
  addEventListener('appinstalled', () => {
    installed = true;
    pending = null;
    syncInstallButton();
  });
  standalone.addEventListener('change', syncInstallButton);

  function showInstallHelp() {
    const ua = navigator.userAgent;
    let steps;
    if (local || !isSecureContext) {
      steps = 'Open https://samarjeet.vercel.app in your browser and choose Install app.';
    } else if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) {
      steps = 'In Safari, tap Share, then Add to Home Screen. Turn on Open as Web App if shown, then tap Add.';
    } else if (/Android/.test(ua)) {
      steps = 'In Chrome, open the ⋮ menu and tap Add to Home screen. Choose Install if offered, then confirm.';
    } else if (/Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome/.test(ua)) {
      steps = 'In Safari, choose File → Add to Dock, then click Add.';
    } else {
      steps = 'Look for the install icon in the address bar. In Chrome, open the ⋮ menu and choose Cast, save, and share → Install page as app. If unavailable, check whether the app is already installed.';
    }
    document.querySelector('#install-steps').textContent = steps;
    document.querySelector('#install-help').showModal();
  }

  async function installPortfolio() {
    if (!pending) return showInstallHelp();
    const prompt = pending;
    pending = null;
    try {
      await prompt.prompt();
      const choice = await prompt.userChoice;
      if (choice.outcome === 'accepted') {
        installed = true;
        syncInstallButton();
      }
    } catch {
      if (!installed) showInstallHelp();
    }
  }
  addEventListener('DOMContentLoaded',()=>{
    document.querySelector('#install').addEventListener('click', installPortfolio);
    syncInstallButton();
    const note=document.querySelector('#enquiry .handoff');
    const onlineMessage=note.textContent;
    const update=()=>{
      note.textContent=navigator.onLine ? onlineMessage : 'You’re offline. Connect to the internet to open Gmail or visit other sites.';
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
