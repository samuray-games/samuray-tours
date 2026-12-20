const {chromium,devices}=require("playwright"), A=require("node:assert/strict");
const path=require("node:path");
const base=new URL(process.env.CATALOG_PREVIEW||"http://127.0.0.1:8765/samuray-tours/");
if(!["127.0.0.1","localhost","::1","[::1]"].includes(base.hostname)) throw Error("Only local preview allowed");
const ids="3d asakusa tsukiji akiba yanaka architecture gardens depachika shinjuku classic contrast temples culinary nightfull express family imperial odaiba hanami momiji season-express season-special kamakura kawaguchiko karaoke".split(" ");
const cyr=/[\u0400-\u052f]/, wait=page=>page.waitForTimeout(850);
const injectProps=async scope=>scope.evaluate(el=>Array.from(el.querySelectorAll("[alt],[aria-label],[placeholder],[title]")).filter(x=>x.getClientRects().length).flatMap(x=>["alt","aria-label","placeholder","title"].map(a=>x.getAttribute(a)||"")).concat(Array.from(el.querySelectorAll("svg text")).filter(x=>x.getClientRects().length).map(x=>x.textContent)));
const checkEnglish=async(scope,label)=>{const chunks=[await scope.innerText(),...await injectProps(scope)];const bad=chunks.flatMap(t=>(t||"").split("\n")).find(t=>cyr.test(t)&&!/^(test|mock)/i.test(t)); A(!bad,label+": untranslated "+bad);};
const clickLang=async(page,lang)=>{await page.locator('[data-catalog-language="'+lang+'"]:visible').first().click();await wait(page);A.equal(await page.locator("html").getAttribute("lang"),lang);};
const state=async page=>page.evaluate(()=>({scrollY,detail:document.querySelector('#modal').scrollTop,filter:document.querySelector('#filters .active')?.getAttribute("onclick")||null,apply:document.querySelector("#applyModal").classList.contains("open"),checked:[...document.querySelectorAll('input[name=interests]:checked')].map(x=>x.value),values:[...document.querySelectorAll('#tourApplication input:not([type=hidden]):not([type=checkbox]), #tourApplication select, #tourApplication textarea')].map(x=>[x.name,x.value])}));
const approvedUSD={"3d":250,asakusa:230,shinjuku:260,tsukiji:280,classic:450,yanaka:220,akiba:260,architecture:270,gardens:230,depachika:250,"season-express":260,hanami:290,momiji:290,"season-special":500,express:500,imperial:450,culinary:480,odaiba:450,temples:450,contrast:450,family:460,karaoke:250,kamakura:480,kawaguchiko:550,nightfull:550};
const customGroups=new Set(['karaoke','kamakura','kawaguchiko','nightfull']);
const expectedCard=id=>Object.hasOwn(approvedUSD,id)?"US$"+approvedUSD[id]:"Request a quote in USD";
(async()=>{
const chrome=process.env.SPARTICUZ_MODULE ? ((await import(process.env.SPARTICUZ_MODULE)).default) : null;
const binary=process.env.CHROMIUM_BIN || (chrome ? await chrome.executablePath() : null);
const browser=await chromium.launch({...(binary?{executablePath:binary}:{}),...(chrome?{args:chrome.args}:{}),headless:true});
try{for(const [name,profile] of [["desktop",{viewport:{width:1440,height:1000}}],["mobile",devices["iPhone 13"]]]){
const ctx=await browser.newContext(profile),posts=[];let appResponse={ok:true};
const fakeOrigin=base.origin;
await ctx.route("**/*",async route=>{const req=route.request(),u=new URL(req.url());if (u.hostname==="script.google.com"&&req.method()==="POST"){posts.push(JSON.parse(req.postData()));return route.fulfill({status:200,contentType:"application/json",headers:{"access-control-allow-origin":"*"},body:JSON.stringify(appResponse)});}if(u.origin===fakeOrigin)return route.continue();if(u.hostname.endsWith("workers.dev"))return route.fulfill({status:204,body:""});return route.abort();});
const p=await ctx.newPage(),errors=[];p.on("pageerror",e=>errors.push(e.message));
await p.goto(base.href);await wait(p);A.equal(await p.locator("html").getAttribute("lang"),"ru");
const cards=p.locator("#grid .card[data-tour-id]"), found=await cards.evaluateAll(els=>els.map(e=>e.dataset.tourId));A.equal(found.length,25);A.deepEqual([...found].sort(),[...ids].sort());
const prices=async()=>cards.evaluateAll(xs=>xs.map(x=>x.querySelector(".price")?.textContent||""));const russian=await prices();A(russian.every(price=>price.includes("₽")));
await clickLang(p,"en");A.deepEqual(await prices(),found.map(expectedCard));await clickLang(p,"ru");A.deepEqual(await prices(),russian);await clickLang(p,"en");A.deepEqual(await cards.evaluateAll(els=>els.map(e=>e.dataset.tourId)),found);
const filters=p.locator("#filters button");if(await filters.count()>1){await filters.nth(1).click();await wait(p);const filtered=await cards.evaluateAll(e=>e.map(x=>x.dataset.tourId));A(filtered.length>0 && filtered.length<25);await p.evaluate(()=>scrollTo({top:250,behavior:"instant"}));const at=await p.evaluate(()=>scrollY);await clickLang(p,"ru");A.deepEqual(await cards.evaluateAll(e=>e.map(x=>x.dataset.tourId)),filtered);A(Math.abs((await p.evaluate(()=>scrollY))-at)<4,"window scroll reset");await clickLang(p,"en");}
await p.reload();await wait(p);A.equal(await p.locator("html").getAttribute("lang"),"en");await checkEnglish(p.locator("main"),name+" EN grid");
for(const id of ids){
 const url=new URL(base);url.searchParams.set("tour",id);url.searchParams.set("lang","en");await p.goto(url.href);await p.locator("#modal.open .route-list").waitFor();await wait(p);A.equal(new URL(p.url()).searchParams.get("tour"),id);
 await checkEnglish(p.locator("#modal.open"),name+" "+id);
 const detailPrice=await p.locator('#modal.open .info').filter({has:p.getByText('Price',{exact:true})}).locator('b').innerText();
 A(detailPrice.startsWith(expectedCard(id))&&!detailPrice.includes("₽"),id+" detail quote mismatch: "+detailPrice);
 if(customGroups.has(id))A(detailPrice.endsWith('Groups of 5 or more: request a quote.'),id+' missing group quote: '+detailPrice);
 if(p.viewportSize().width<600) A(await p.locator("#modal .modal-box").evaluate(e=>e.scrollWidth<=e.clientWidth+3),id+" mobile overflowing");
}
const old=new URL("shinjuku/?lang=en&channel=direct&utm_source=qa#legacy",base);
await p.goto(old.href);await p.locator("#modal.open .route-list").waitFor();await wait(p);
const redirected=new URL(p.url());A.equal(redirected.searchParams.get("tour"),"shinjuku");A.equal(redirected.searchParams.get("lang"),"en");A.equal(redirected.searchParams.get("utm_source"),"qa");A.equal(redirected.hash,"#legacy");
const modal=p.locator("#modal.open");await modal.evaluate(x=>x.scrollTop=180);
let before=await state(p);await clickLang(p,"ru");let after=await state(p);A(Math.abs(before.detail-after.detail)<4,"detail scroll reset");A.equal(new URL(p.url()).searchParams.get("tour"),"shinjuku");await clickLang(p,"en");
await p.locator("#modal.open [data-full-apply], #modal.open [data-detail-apply], #modal.open [data-catalog25-apply], #modal.open [onclick*='openApply']").first().click();await p.locator("#applyModal.open #name").waitFor();
await p.locator("#date").fill("2030-11-01");await p.locator("#name").fill("Synthetic Test");await p.locator("#contact").fill("qa@example.invalid");await p.locator("#children").selectOption("1");await p.locator("#childrenAges").fill("9");await p.locator('label.check-pill').first().click();A(await p.locator('[name=interests]').first().isChecked());await p.locator("#notes").fill("Synthetic QA only");
const canonical=await p.locator("#tourTitle").inputValue();A(cyr.test(canonical),"hidden CRM title lost RU canonical");A.equal(await p.locator("#tourId").inputValue(),"shinjuku");before=await state(p);await clickLang(p,"ru");after=await state(p);A.deepEqual(after.values,before.values);A.deepEqual(after.checked,before.checked);A(after.apply);await clickLang(p,"en");await checkEnglish(p.locator("#applyModal.open"),name+" EN form");
appResponse={ok:false,error:"Mock refusal"};await p.locator("#submitBtn").click();await p.waitForFunction(()=>{const submit=document.querySelector("#submitBtn"), status=document.querySelector("#formStatus");return submit&&!submit.disabled&&submit.textContent==="Send inquiry"&&status.textContent.includes("couldn't send");});A.equal(posts.length,1);A.equal(posts[0].tourId,"shinjuku");A.equal(posts[0].tour??posts[0].tourId,"shinjuku");A.equal(posts[0].tourTitle,canonical);A.equal(posts[0].tourPrice,await p.locator("#summaryPrice").innerText());A.match(posts[0].tourPrice,/^US\$260.*\+US\$50 per person\.$/);A.equal(posts[0].contact,"qa@example.invalid");await checkEnglish(p.locator("#applyModal.open"),name+" retry error");
appResponse={ok:true,notion:{url:"https://example.invalid/mock"},calendar:{url:"https://example.invalid/mock",title:"Заявка"}};await p.locator("#submitBtn").click();await p.locator(".success-box").getByText("Inquiry sent",{exact:true}).waitFor();A.equal(posts.length,2);await checkEnglish(p.locator("#applyModal.open"),name+" success");
A.deepEqual(errors,[]);console.log(name+" pass · 25 routes · mock form error/success · legacy URL");await ctx.close();
}}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
