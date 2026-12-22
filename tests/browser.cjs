const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {pathToFileURL} = require('node:url');
const http = require('node:http');
let stage = 0;
const server = http.createServer((req,res) => {
  const path = req.url.slice('/pass-local/'.length) || 'index.html';
  if (!req.url.startsWith('/pass-local/') || path.includes('..') || !fs.statSync(path,{throwIfNoEntry:false})?.isFile()) {
    res.writeHead(404).end(); return;
  }
  res.setHeader('Content-Type',({html:'text/html',css:'text/css',js:'text/javascript',png:'image/png',webmanifest:'application/manifest+json'})[path.split('.').pop()] || 'text/plain');
  let bytes = fs.readFileSync(path);
  if (stage && path === 'sw.js') bytes = bytes.toString().replace("const build = '","const build = '"+stage);
  if (stage === 1 && path === 'style.css') bytes = 'corrupted';
  res.end(bytes);
});
const sample = 'github.com|alice|1';
const expected = ['ygUAbHaYS9MAIE1HuXbh','8C1WijdEv5RCAlgr6J/T'];
async function generate(p,v=0) {
  await p.waitForSelector('#go:enabled');
  await p.fill('#master','demo');
  await p.fill('#salt',sample);
  await p.press('#salt','Enter');
  await p.waitForSelector('#copy:enabled');
  assert.equal(await p.inputValue('#out'),expected[v]);
  assert.equal(await p.inputValue('#master'),'');
}
async function advanced(p) {
  await p.locator('summary').first().click();
  await p.selectOption('#version','V2');
  await generate(p,1);
}
(async () => {
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const b = await chromium.launch();
  try {
    const ctx = await b.newContext({viewport:{width:375,height:812},colorScheme:'dark',permissions:['clipboard-write','clipboard-read']});
    ctx.setDefaultTimeout(8000);
    const url = 'http://127.0.0.1:'+server.address().port+'/pass-local/';
    const logs = [], requests = [];
    ctx.on('request',r=>requests.push(r.url()));
    ctx.on('console',m=>logs.push(m.text()));
    let p = await ctx.newPage();
    await p.goto(url);
    await p.waitForSelector('#offline:text("已支持离线使用")');
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await p.click('#go');
    assert.match(await p.innerText('#msg'),/填写/);
    await p.click('#eye');
    assert.equal(await p.getAttribute('#master','type'),'text');
    await generate(p);
    await p.click('#reveal');
    assert.equal(await p.getAttribute('#out','type'),'text');
    await p.click('#copy');
    assert.equal(await p.evaluate(()=>navigator.clipboard.readText()),expected[0]);
    await p.click('#mode');
    assert.equal(await p.innerText('#preview'),sample);
    await p.fill('#master','demo');
    await p.evaluate(()=>{go.click();go.click()});
    await p.waitForSelector('#copy:enabled');
    assert.equal(await p.inputValue('#out'),expected[0]);
    await p.click('#reset');
    await p.click('#mode');
    await p.fill('#master','demo');
    await p.fill('#salt',sample);
    await p.evaluate(()=>{go.click();window.dispatchEvent(new PageTransitionEvent('pagehide'))});
    await p.waitForTimeout(550);
    assert.equal(await p.inputValue('#out'),'');
    await p.locator('summary').first().click();
    await p.selectOption('#delay','15');
    await generate(p);
    await p.waitForFunction(()=>!out.value && !salt.value,null,{timeout:17000});
    const state = await p.evaluate(async()=>{
      const cache = await caches.open((await caches.keys())[0]);
      return [localStorage.length,sessionStorage.length,document.cookie,(await indexedDB.databases()).length,
        (await cache.keys()).map(r=>r.url)];
    });
    assert.deepEqual(state.slice(0,4),[0,0,'',0]);
    assert.equal(state[4].length,11);
    assert(requests.every(r=>r.startsWith(url)&&!r.includes('?')));
    for (const secret of ['demo',sample,...expected]) assert(!JSON.stringify([logs,requests,state]).includes(secret));
    console.log('UI, clipboard, expiry, isolation OK');
    await p.close();
    await ctx.setOffline(true);
    p = await ctx.newPage();
    await p.goto(url);
    await p.waitForSelector('#offline:text("已支持离线使用")');
    await generate(p); await advanced(p);
    await p.reload();
    await generate(p);
    console.log('offline startup + both algorithms OK');
    await ctx.setOffline(false);
    await p.evaluate(()=>caches.open('unrelated'));
    stage=1;
    await p.evaluate(async()=>{
      const reg=await navigator.serviceWorker.ready;
      await reg.update();
      const worker=reg.installing;
      if (worker) await new Promise(r=>worker.onstatechange=()=>{if(worker.state==='redundant')r()});
    });
    await ctx.setOffline(true);
    await p.reload(); await generate(p);
    await ctx.setOffline(false);
    stage=2;
    await p.fill('#master','demo');
    await p.evaluate(async()=>{await (await navigator.serviceWorker.ready).update()});
    await p.waitForSelector('#update:visible');
    assert.equal(await p.inputValue('#master'),'demo');
    p.once('dialog',d=>d.accept());
    await Promise.all([p.waitForEvent('load'),p.click('#update')]);
    await p.waitForSelector('#go:enabled');
    assert.equal(await p.inputValue('#master'),'');
    assert(await p.evaluate(()=>caches.has('unrelated')));
    await p.evaluate(async()=>{
      for (const key of await caches.keys()) if(key.startsWith('pass-local:')) await caches.delete(key);
      window.dispatchEvent(new Event('offline'));
    });
    await p.waitForSelector('#offline:text("离线资源不完整")');
    console.log('rollback, upgrade, cache loss OK');
    await ctx.setOffline(true);
    await p.goto(pathToFileURL('pass-local.html').href);
    await generate(p); await advanced(p);
    console.log('single file OK');
    await p.fill('#master','demo');
    await p.fill('#salt',sample);
    await p.evaluate(()=>{
      go.click();
      Object.defineProperty(document,'hidden',{value:true,configurable:true});
      document.dispatchEvent(new Event('visibilitychange'));
      delete document.hidden;
    });
    await p.waitForTimeout(500);
    assert.deepEqual(await p.evaluate(()=>[master.value,salt.value,out.value]),['','','']);
    await p.fill('#master','demo');
    await p.goto('about:blank');
    await p.goBack();
    await p.waitForSelector('#go:enabled');
    assert.equal(await p.inputValue('#master'),'');
    const broken=await b.newPage();
    await broken.addInitScript(()=>{window.Worker=class {
      postMessage(){queueMicrotask(()=>this.onmessage({data:false}))}
      terminate(){}
    }});
    await broken.goto(pathToFileURL('pass-local.html').href);
    await broken.waitForSelector('#msg:text("自检失败")');
    assert(await broken.isDisabled('#go'));
    console.log('visibility, history navigation and fail-closed OK');
  } finally {await b.close();}
})().finally(()=>server.close());
