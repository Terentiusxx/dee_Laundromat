const fs=require('node:fs');
const path=require('node:path');
const {spawn}=require('node:child_process');
const assert=require('node:assert/strict');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const dir=path.resolve('.test-artifacts');
 const browser=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--remote-debugging-port=9228','--user-data-dir='+path.join(dir,'chrome-profile'),'about:blank'],{windowsHide:true,stdio:'ignore'});
 let ws;
 try{
  let tabs;
  for(let i=0;i<30;i++){try{tabs=await(await fetch('http://127.0.0.1:9228/json/list')).json();break;}catch{await delay(300);}}
  assert(tabs,'Chrome debugger unavailable');
  ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
  await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});
  let id=0;const pending=new Map();const errors=[];
  ws.onmessage=event=>{const d=JSON.parse(event.data);if(d.id){const p=pending.get(d.id);pending.delete(d.id);if(d.error)p.reject(Error(JSON.stringify(d.error)));else p.resolve(d.result);}if(d.method==='Runtime.exceptionThrown')errors.push(d.params.exceptionDetails.text);};
  const send=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,{resolve,reject});ws.send(JSON.stringify({id:n,method,params}));});
  await send('Page.enable');await send('Runtime.enable');
  const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
  const visit=async route=>{await send('Page.navigate',{url:'http://127.0.0.1:3100'+route});await delay(700);return evaluate('document.body.innerText');};
  const shot=async name=>{const r=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});fs.writeFileSync(path.join(dir,name+'.png'),Buffer.from(r.data,'base64'));};
  for(const width of [1440,390]){
   await send('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false});
   for(const route of ['/','/services','/contact','/locations','/about','/faq','/how-it-works','/corporate','/privacy','/terms','/login','/register','/forgot-password']){
    const text=await visit(route);assert(!/Dee[’']s|Ghana|Accra|GHS/.test(text),route+' old branding');
    const overflow=await evaluate('document.documentElement.scrollWidth > innerWidth+2');assert(!overflow,route+' overflow at '+width);
    if(route==='/')await shot('home-'+width);
   }
  }
  const login=async email=>evaluate(`fetch('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json','X-Requested-With':'DeesWeb'},body:JSON.stringify({email:${JSON.stringify(email)},password:${JSON.stringify(email.startsWith('admin')?'AdminPass123!':'DemoPass123!')}})}).then(async r=>({status:r.status,body:await r.json()}))`);
  assert.equal((await login('alex.mensah@example.com')).status,200);
  const cross=await fetch('http://127.0.0.1:3100/api/auth/login',{method:'POST',headers:{Origin:'https://attacker.invalid','Content-Type':'application/json','X-Requested-With':'DeesWeb'},body:'{}'});assert.equal(cross.status,403);
  for(const route of ['/dashboard','/my-orders','/saved-addresses','/payments','/account-settings','/support','/book-a-pickup']){
   const text=await visit(route);assert(!text.includes('Application error'),route);
   assert(!await evaluate('document.documentElement.scrollWidth > innerWidth+2'),route+' mobile overflow');
   if(route==='/book-a-pickup'){assert(text.includes('Online booking opens soon'));await shot('booking-390');}
  }
  assert.equal((await login('admin@pressly.example.com')).status,200);
  const admin=await visit('/admin');assert(admin.includes('Launch configuration'));await shot('admin-390');
  await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});await visit('/admin');await shot('admin-1440');
  assert.deepEqual(errors,[]);
  console.log('PASS: 13 public routes at desktop/mobile; 7 authenticated routes; customer/admin login; configuration notice; no overflow or JS exceptions. Screenshots in .test-artifacts.');
 }finally{if(ws)ws.close();browser.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
