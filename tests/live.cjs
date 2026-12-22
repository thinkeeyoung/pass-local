const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const url='https://thinkeeyoung.github.io/pass-local/';
(async()=>{
  const b=await chromium.launch();
  try {
    const ctx=await b.newContext();
    const p=await ctx.newPage();
    for(const path of ['sw.js',...Object.keys(JSON.parse(fs.readFileSync('sw.js','utf8').match(/const files = (\{[^;]+\});/)[1])),'pass-local.html']) {
      const response=await ctx.request.get(url+path);
      assert(response.ok(),path);
      assert((await response.body()).equals(fs.readFileSync(path)),path);
    }
    await p.goto(url);
    await p.waitForSelector('#offline:text("已支持离线使用")');
    await p.close();
    await ctx.setOffline(true);
    const off=await ctx.newPage();
    await off.goto(url);
    for (const [v,expected] of [['V1','ygUAbHaYS9MAIE1HuXbh'],['V2','8C1WijdEv5RCAlgr6J/T']]) {
      if(v==='V2') {
        await off.locator('summary').first().click();
        await off.selectOption('#version',v);
      }
      await off.waitForSelector('#go:enabled');
      await off.fill('#master','demo');
      await off.fill('#salt','github.com|alice|1');
      await off.click('#go');
      await off.waitForSelector('#copy:enabled');
      assert.equal(await off.inputValue('#out'),expected);
    }
    console.log('Production assets and offline V1/V2 verified');
  } finally {await b.close();}
})();
