// This cache belongs only to the portfolio. Bump its version when deploying changed assets.
const prefix='sr-portfolio-';
const version=prefix+'2026-12-30-persimmon';
const files=[
  "app.js",
  "assets/Samarjeet_Ray_Resume.pdf",
  "assets/app-192.png",
  "assets/app-512.png",
  "assets/app-768.png",
  "assets/stack-sans-notch.woff2",
  "assets/pacifico.woff2",
  "assets/cat-16.png",
  "assets/cat-180.png",
  "assets/cat-32.png",
  "assets/cat-48.png",
  "assets/cat.webp",
  "assets/desk.png",
  "assets/fish-active.svg",
  "assets/fish.svg",
  "assets/inter.woff2",
  "assets/mark.svg",
  "assets/poses.webp",
  "assets/quicknews.jpg",
  "assets/rankrush.png",
  "assets/samarjeet.png",
  "assets/skills/cplusplus.svg",
  "assets/skills/css.svg",
  "assets/skills/docker.svg",
  "assets/skills/express.svg",
  "assets/skills/fastapi.svg",
  "assets/skills/git.svg",
  "assets/skills/github.svg",
  "assets/skills/googlegemini.svg",
  "assets/skills/html5.svg",
  "assets/skills/inngest.svg",
  "assets/skills/java.svg",
  "assets/skills/javascript.svg",
  "assets/skills/mongodb.svg",
  "assets/skills/mysql.svg",
  "assets/skills/nodedotjs.svg",
  "assets/skills/postgresql.svg",
  "assets/skills/postman.svg",
  "assets/skills/pydantic.svg",
  "assets/skills/python.svg",
  "assets/skills/react.svg",
  "assets/skills/render.svg",
  "assets/skills/sqlalchemy.svg",
  "assets/skills/vercel.svg",
  "assets/skills/vite.svg",
  "assets/splitkaro.png",
  "assets/three.min.js",
  "assets/walkthroughs/ticket-details.png",
  "assets/walkthroughs/tickets-list.png",
  "assets/walkthroughs/rank-edited.jpg",
  "assets/walkthroughs/rank-compare.jpg",
  "assets/walkthroughs/split-group.jpg",
  "assets/walkthroughs/split-expenses.jpg",
  "assets/walkthroughs/split-payment.jpg",
  "assets/walkthroughs/news-tech.jpg",
  "assets/walkthroughs/news-tech2.jpg",
  "cat.js",
  "favicon.png",
  "index.html",
  "manifest.webmanifest",
  "motion.js",
  "script.js",
  "style.css",
  "yarn.js"
];
const absolute=file=>new URL(file,self.registration.scope).href;
const urls=new Set(files.map(absolute));
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(version).then(cache=>cache.addAll(
    files.map(file=>new Request(absolute(file),{cache:'no-cache',priority:'low'}))
  )));
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const key of await caches.keys()){
      if(key.startsWith(prefix)&&key!==version) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET' || req.headers.has('range')) return;
  const parsed=new URL(req.url);
  if(parsed.origin!==self.location.origin)return;
  parsed.search='';
  parsed.hash='';
  const url=parsed.href===self.registration.scope?absolute('index.html'):parsed.href;
  if(!urls.has(url))return;
  event.respondWith((async()=>{
    const cache=await caches.open(version);
    return (await cache.match(url)) || fetch(req);
  })());
});
