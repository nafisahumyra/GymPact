// Run locally with Node 24 and Chrome; no live service or real pact is used.
import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {once} from "node:events";
import {createServer} from "node:http";
import {readFile,mkdtemp,writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join,extname,resolve,sep} from "node:path";
import {setTimeout as wait} from "node:timers/promises";
const root = resolve(import.meta.dirname,"..");
const profile = await mkdtemp(join(tmpdir(),"gp-logger-browser-"));
const ref = process.env.GYMPACT_LOGGER_REFERENCE;
const monthRef = process.env.GYMPACT_MONTH_PROGRESS_REFERENCE;
const server = createServer(async (req,res) => {
  try {
    let file = resolve(root,"."+new URL(req.url,"http://localhost").pathname);
    if (!file.startsWith(root+sep)) {res.writeHead(403).end();return;}
    const referenceSource = req.url === "/reference" ? ref : req.url === "/month-reference" ? monthRef : null;
    if (referenceSource) {
      const source = await readFile(referenceSource,"utf8");
      // Only load the reference's scoped styles and content, not its widget
      // host integration or remote dependencies.
      const styles = source.slice(0,source.indexOf("</style>")+8);
      const markup = source.slice(styles.length,source.indexOf("<script>"));
      res.writeHead(200,{"content-type":"text/html"}).end(`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style>${styles}${markup}`);
      return;
    }
    let contents = await readFile(file);
    if (["/public/dashboard.html?workout-edit-fixture","/public/preview-layout.html?workout-edit-fixture"].includes(req.url)) {
      const fixture = await readFile(join(root,"tests/workout-activity-fixture.js"),"utf8");
      const script = req.url.includes("preview-layout") ? "preview-layout.js" : "dashboard.js";
      contents = contents.toString()
        .replace(/<script src="(?:https:[^"]+|supabase-config\.js|supabase-client\.js|protected-page-guard\.js[^"]*)"><\/script>/g,"")
        .replace("</body>",`<script>${fixture}</script><script src="${script}"></script></body>`);
    }
    const type = {".css":"text/css",".js":"text/javascript",".html":"text/html"}[extname(file)];
    res.writeHead(200,{"content-type":type || "application/octet-stream"}).end(contents);
  } catch {res.writeHead(404).end();}
});
server.listen(0,"127.0.0.1"); await once(server,"listening");
const base = `http://127.0.0.1:${server.address().port}`;
const chrome = spawn(process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",[
  "--headless","--no-first-run","--use-mock-keychain","--remote-debugging-port=0",`--user-data-dir=${profile}`,"about:blank"
],{stdio:"ignore"});
const eventually = async fn => {
  for (let i=0;i<160;i++) {
    try { const v = await fn(); if (v) return v; } catch { /* Wait for startup or async render. */ }
    await wait(75);
  }
  throw new Error("Timed out waiting for browser");
};
let ws;
try {
  const port = (await eventually(() => readFile(join(profile,"DevToolsActivePort"),"utf8"))).split("\n")[0];
  const targets = await eventually(async () => (await fetch(`http://127.0.0.1:${port}/json/list`)).json());
  ws = new WebSocket(targets.find(t => t.type === "page").webSocketDebuggerUrl);
  await once(ws,"open");
  let seq = 0; const pending = new Map();
  ws.addEventListener("message",e => { const m = JSON.parse(e.data); if (m.id) pending.get(m.id)?.(m); });
  const send = (method,params={}) => new Promise((resolve,reject) => {
    const id = ++seq; pending.set(id,m => {pending.delete(id);if(m.error)reject(new Error(m.error.message));else resolve(m.result);});
    ws.send(JSON.stringify({id,method,params}));
  });
  const run = async expression => {
    const result = await send("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    return result.result.value;
  };
  const load = async path => {
    await send("Page.navigate",{url:base+path});
    await eventually(() => run(`location.pathname === ${JSON.stringify(path)} && document.readyState === "complete"`));
  };
  const metrics = (selector,keys) => `(() => {const s=getComputedStyle(document.querySelector(${JSON.stringify(selector)}));return ${JSON.stringify(keys)}.map(k=>s[k]);})()`;
  const screen = async (width,height) => send("Emulation.setDeviceMetricsOverride",{width,height,deviceScaleFactor:1,mobile:true,screenWidth:width,screenHeight:height});
  const snapshot = async name => {
    if (!process.env.GYMPACT_SCREENSHOTS) return;
    const {data} = await send("Page.captureScreenshot",{format:"png"});
    await writeFile(join(process.env.GYMPACT_SCREENSHOTS,name+".png"),Buffer.from(data,"base64"));
  };
  for (const width of [390,320]) {
    await screen(width,780);
    let reference;
    if (ref) {
      await load("/reference");
      const get = (selector,keys) => run(metrics("#gp-logger-refined "+selector,keys));
      reference = await Promise.all([
        get(".modal",["backgroundColor","borderRadius","paddingTop","fontFamily"]),
        get("h1",["fontSize","fontWeight","lineHeight","letterSpacing"]),
        get(".photo-attachment",["minHeight","backgroundColor","borderTopStyle"]),
        get(".notes",["minHeight","fontSize","backgroundColor"])
      ]);
    }
    await load("/tests/workout-logger-browser.html");
    assert.equal(await run(`["focus-today","focus-pact","focus-field","focus-link"].every(id=>{
      const control=document.getElementById(id);
      document.activeElement?.blur();
      const visuals=()=>{const s=getComputedStyle(control);return [s.borderColor,s.boxShadow,s.backgroundColor];};
      const before=visuals();
      control.focus({preventScroll:true});
      return document.activeElement===control && getComputedStyle(control).outlineStyle==="none" &&
        String(visuals())===String(before);
    })`),true);
    await run('document.querySelector("#launch").click()');
    const js = expression => run(`(async () => {
      const $ = n => document.querySelector('[data-wl="'+n+'"]');
      const click = n => $(n).click();
      const choice = n => document.querySelector('[data-choice="'+n+'"]');
      const input = (label,value) => {
        const field = document.querySelector('input[aria-label="'+label+'"]');
        field.value=value; field.dispatchEvent(new Event("input",{bubbles:true}));
      };
      const unit = (name,value) => {
        const field=document.querySelector('select[aria-label="'+name+' measurement unit"]');
        field.value=value;field.dispatchEvent(new Event("change",{bubbles:true}));
      };
      ${expression}
    })()`);
    if (reference) {
      const get = (selector,keys) => run(metrics(selector,keys));
      const shell = await get(".gp-workout-logger",["backgroundColor","borderRadius","fontFamily"]);
      const padding = await get(".wl-body",["paddingTop"]);
      assert.deepEqual([shell[0],shell[1],padding[0],shell[2]],reference[0]);
      assert.deepEqual(await get("#wl-heading",["fontSize","fontWeight","lineHeight","letterSpacing"]),reference[1]);
    }
    assert.equal(await js('return $("details").children.length'),1);
    assert.equal(await js('return document.activeElement === $("heading") && ! $("close").matches(":focus-visible")'),true);
    await send("Input.dispatchKeyEvent",{type:"keyDown",key:"Tab",code:"Tab",windowsVirtualKeyCode:9});
    await send("Input.dispatchKeyEvent",{type:"keyUp",key:"Tab",code:"Tab",windowsVirtualKeyCode:9});
    assert.equal(await js('return document.activeElement === $("close") && getComputedStyle($("close")).outlineStyle === "none"'),true);
    const assets = {
      Abs:"Ab.png",Back:"back.png",Biceps:"Bicep.png",Chest:"chest.png",Legs:"Leg.png",
      Shoulders:"shoulder.png",Triceps:"triecep.png",boxing:"Boxing.png",cardio:"Cardio.png",
      hiit:"HIIT.png",pullups:"Pullup.png",pushups:"pushup.png"
    };
    const assetIds = JSON.stringify(Object.keys(assets));
    await eventually(() => js(`return ${assetIds}.every(id=>{ const image=choice(id)?.querySelector("img"); return image?.complete && image.naturalWidth > 0; })`));
    assert.deepEqual(await js(`return Object.fromEntries(${assetIds}.map(id=>[id,new URL(choice(id).querySelector("img").src).pathname.split("/").at(-1)]))`),assets);
    await js(`choice("Back").click();document.querySelector('[aria-label="Remove Workout duration measurement"]').click();
      choice("pushups").click();unit("Pushups","sets_reps");input("Pushups sets","3");input("Pushups reps per set","10");
      choice("pushups").click();choice("pushups").click();
      choice("cardio").click();`);
    assert.equal(await js('return document.querySelector(\'[aria-label="Cardio measurement unit"]\').value'),"miles");
    await js(`input("Cardio amount","1");unit("Cardio","kilometers");`);
    assert.equal(await js('return document.querySelector(\'[aria-label="Cardio amount"]\').value'),"1.609344");
    assert.equal(await js('return document.querySelector(\'[aria-label="Pushups reps per set"]\').value'),"10");
    await js(`document.querySelector(".wl-add").click();$("name").value="Swimming";$("family").value="distance";
      [...$("icon-choices").children].find(button=>button.textContent==="Shoulders").click();
      if ($("icon-choices").querySelector("[aria-pressed=true]").textContent!=="Shoulders") throw Error("Icon choice did not select");
      click("add");
      document.querySelector(".wl-add").click();$("name").value="Cancel me";click("cancel");`);
    assert.equal(await js('return $("details").children.length'),3);
    assert.equal(await js('return [...$("activities").children].some(b=>b.textContent.includes("Cancel me"))'),false);
    assert.equal(await js('return new URL([...$("activities").children].find(b=>b.textContent==="Swimming").querySelector("img").src).pathname.split("/").at(-1)'),"shoulder.png");
    await snapshot("page-one-"+width);
    await js('click("continue");$("notes").value="Draft preserved";click("back");click("continue")');
    assert.equal(await js('return document.activeElement === $("heading") && ! $("close").matches(":focus-visible")'),true);
    assert.equal(await js('return $("notes").value'),"Draft preserved");
    assert.equal(await js('return $("summary").textContent'),"Back · Swimming");
    assert.match(await js('return $("measures").textContent'),/Pushups · 3 × 10 reps/);
    assert.ok(!(await js('return $("measures").textContent')).includes("Total time"));
    if (reference) {
      assert.deepEqual(await run(metrics(".wl-photo-row",["minHeight","backgroundColor","borderTopStyle"])),reference[2]);
      assert.deepEqual(await run(metrics(".wl-notes",["minHeight","fontSize","backgroundColor"])),reference[3]);
    }
    await screen(width,355);
    await js('$("notes").focus();document.querySelector(".wl-body").scrollTop=10000');
    const header = await run('document.querySelector(".wl-header").getBoundingClientRect().top - document.querySelector(".gp-workout-logger").getBoundingClientRect().top');
    assert.ok(header >= 0 && header < 3, `sticky heading at ${width}: ${header}`);
    await snapshot("page-two-short-"+width);
    await screen(width,780);
    const attach = color => js(`const c=document.createElement("canvas");c.width=60;c.height=60;const ctx=c.getContext("2d");ctx.fillStyle="${color}";ctx.fillRect(0,0,60,60);
      const blob=await new Promise(r=>c.toBlob(r));const dt=new DataTransfer();dt.items.add(new File([blob],"proof.png",{type:"image/png"}));
      $("file").files=dt.files;await $("file").onchange();`);
    await attach("blue");
    assert.match(await js('return $("image").src'),/^blob:/);
    await attach("red");
    await js('click("remove-photo")');
    assert.equal(await js('return $("save").disabled'),true);
    await attach("green");
    await js('click("back");click("continue")');
    await snapshot("page-two-"+width);
    assert.equal(await js('return $("image").hidden'),false);
    await js('click("save");click("save")');
    await eventually(() => js('return $("error").textContent'));
    assert.equal(await run("requests.length"),1);
    assert.equal(await js('return $("notes").value'),"Draft preserved");
    await js('click("save")');
    await eventually(() => run("outcome"));
    assert.equal(await run("requests.length"),2);
    assert.equal(await run('requests[0].get("requestId") === requests[1].get("requestId")'),true);
    assert.equal(await run('requests[1].get("dataEnvironment")'),"dev");
    assert.equal(await run('requests[1].get("photo").type'),"image/jpeg");
    assert.equal(await run('JSON.parse(requests[1].get("activities")).find(a=>a.name==="Swimming").iconMuscle'),"Shoulders");
    assert.deepEqual(await run('JSON.parse(requests[1].get("measurements"))'),[
      {activityId:"pushups",unit:"sets_reps",amount:3,repsPerSet:10},{activityId:"cardio",unit:"kilometers",amount:1.609344}
    ]);
    await eventually(() => run('!document.querySelector(".gp-workout-logger")'));
    await run('document.querySelector("#launch").focus(); document.querySelector("#launch").click()');
    assert.equal(await js('return new URL([...$("activities").children].find(b=>b.textContent==="Swimming").querySelector("img").src).pathname.split("/").at(-1)'),"shoulder.png");
    await send("Input.dispatchKeyEvent",{type:"keyDown",key:"Escape",code:"Escape",windowsVirtualKeyCode:27});
    await send("Input.dispatchKeyEvent",{type:"keyUp",key:"Escape",code:"Escape",windowsVirtualKeyCode:27});
    await eventually(() => run('!document.querySelector(".gp-workout-logger") && document.activeElement.id === "launch"'));
    console.log(`Passed visual measurements and logger flow at ${width}px`);
  }
  await screen(390,780);
  await send("Page.navigate",{url:base+"/public/dashboard.html?workout-edit-fixture"});
  await eventually(() => run('location.search === "?workout-edit-fixture" && document.readyState === "complete"'));
  await run('document.getElementById("activity-tab").click()');
  await eventually(() => run('document.querySelector(".activity-card-menu-toggle") !== null'));
  await run('document.querySelector(".activity-card-menu-toggle").click(); document.querySelector(".activity-card-menu button").click()');
  assert.equal(await run('document.querySelector(".gp-workout-logger h1").textContent'),"Edit workout");
  assert.equal(await run('document.getElementById("wl-date").value'),"2025-01-03T00:23");
  assert.equal(await run('document.getElementById("wl-date").getBoundingClientRect().height > 0'),true);
  assert.equal(await run('document.getElementById("wl-date").getBoundingClientRect().bottom < innerHeight'),true);
  const save = 'document.querySelector("[data-wl=save]").click()';
  await run('document.getElementById("wl-date").value="2090-01-02T23:23";'+save);
  assert.equal(await run('workoutEditRequests.length'),0);
  await run('document.getElementById("wl-date").value="2025-01-02T23:23";'+save);
  await eventually(() => run('workoutEditRequests.length===1 && !document.querySelector(".gp-workout-logger")'));
  assert.equal(await run('workoutEditRequests[0].loggedAt'),"2025-01-03T04:23:00.000Z");
  assert.equal(await run('workoutEditRequests[0].notes'),"Keep original notes");
  assert.deepEqual(await run('workoutEditRequests[0].measurements'),[{activityId:"cardio",unit:"miles",amount:2.5}]);
  await eventually(() => run('document.querySelector(".activity-timestamp")?.textContent.includes("11:23")'));
  console.log("Passed Activity Edit: backdate displayed workout across New York midnight");
  for (const width of [390,360,320]) {
    await screen(width,780);
    const pairs = [
      [".update-form",".mp-form",["paddingTop","paddingLeft","fontFamily"]],
      [".update-form h2",".mp-form h2",["fontSize","fontWeight","lineHeight","letterSpacing","marginBottom"]],
      [".header label",".mp-header label",["fontSize","fontWeight"]],
      [".control-row button",".mp-row button",["width","height","borderRadius","borderTopColor"]],
      [".current",".mp-current",["fontSize","fontWeight","lineHeight","letterSpacing","color"]],
      ["textarea",".mp-note textarea",["minHeight","fontSize","backgroundColor","borderRadius","paddingTop"]],
      [".actions .save",".mp-actions .mp-save",["minHeight","fontSize","fontWeight","backgroundColor","borderRadius"]]
    ];
    let expected;
    if (monthRef) {
      await load("/month-reference");
      expected = await Promise.all(pairs.map(([source,,keys])=>run(metrics("#gp-chosen-progress "+source,keys))));
    }
    await load("/tests/monthly-progress-browser.html");
    const openProgress = () => run('document.querySelector("#progress-open").click()');
    await openProgress();
    if (expected) assert.deepEqual(await Promise.all(pairs.map(([,actual,keys])=>run(metrics(actual,keys)))),expected);
    await snapshot("month-progress-"+width);
    const edit = (selector,value) => run(`{const el=document.querySelector(${JSON.stringify(selector)});el.value=${JSON.stringify(value)};el.dispatchEvent(new Event("input",{bubbles:true}));}`);
    const click = selector => run(`document.querySelector(${JSON.stringify(selector)}).click()`);
    const sliderKey = key => run(`document.querySelector("#mp-slider").dispatchEvent(new KeyboardEvent("keydown",{key:${JSON.stringify(key)},cancelable:true}));`);
    const amount = () => run('document.querySelector("#mp-value").value');
    const range = () => run('document.querySelector("#mp-slider").value');
    assert.equal(await amount(),"7");
    await edit("#mp-value","17.5");
    assert.equal(await run(`(() => {
      const label=document.querySelector(".mp-target"), text=label.firstElementChild;
      return getComputedStyle(label).whiteSpace==="nowrap" && text.getBoundingClientRect().width<=label.clientWidth+1;
    })()`),true,`Full target label fits on one line at ${width}px`);
    await edit("#mp-slider","7.28"); assert.equal(await amount(),"7.5");
    await click(".mp-plus"); assert.equal(await amount(),"8.5");
    await click(".mp-minus"); assert.equal(await amount(),"7.5");
    await edit("#mp-value","3.7"); assert.equal(await range(),"3.7");
    assert.equal(await run('document.querySelector(".mp-percentage").textContent'),"19% complete");
    await sliderKey("ArrowLeft"); assert.equal(await amount(),"3.5");
    await sliderKey("ArrowRight"); assert.equal(await amount(),"4");
    await sliderKey("PageUp"); assert.equal(await amount(),"6.5");
    await sliderKey("PageDown"); assert.equal(await amount(),"4");
    await sliderKey("End"); assert.equal(await amount(),"20");
    assert.equal(await run('document.querySelector(".mp-plus").disabled'),true);
    await sliderKey("Home"); assert.equal(await amount(),"0");
    assert.equal(await run('document.querySelector(".mp-minus").disabled'),true);
    await edit("#mp-value","3.75"); assert.equal(await run('document.querySelector(".mp-save").disabled'),true);
    await edit("#mp-value","21"); assert.equal(await run('document.querySelector(".mp-save").disabled'),true);
    await edit("#mp-value","");
    await run('document.querySelector("#mp-value").focus();document.querySelector("#mp-note").focus()');
    assert.equal(await amount(),"");
    await edit("#mp-value","3.5");
    await edit("#mp-note","Discard this draft");
    await screen(width,355);
    await run('document.querySelector("#mp-note").focus();document.querySelector(".gp-month-progress").scrollTop=10000');
    assert.equal(await run('document.querySelector(".mp-save").getBoundingClientRect().bottom < innerHeight'),true);
    await screen(width,780);
    await run('document.querySelector("#mp-value").focus();document.querySelector("#mp-value").dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",cancelable:true}))');
    assert.equal(await run('progressRequests.length+progressEntries.size'),0);
    await click(".mp-cancel");
    await eventually(() => run('!document.querySelector(".gp-month-progress")'));
    assert.equal(await run('fixtureProgress.reportedProgress'),7);
    await openProgress(); assert.equal(await amount(),"7");
    assert.equal(await run('document.querySelector("#mp-note").value'),"");
    await edit("#mp-value","9"); await edit("#mp-note","Test note");
    await run('document.querySelector(".mp-save").click();document.querySelector(".mp-save").click()');
    await eventually(() => run('document.querySelector(".mp-save-error").textContent.includes("Response lost")'));
    assert.equal(await run('progressRequests.length'),1);
    assert.equal(await amount(),"9");
    assert.equal(await run('document.querySelector("#fixture-total").textContent'),"7");
    await click(".mp-save");
    await eventually(() => run('!document.querySelector(".gp-month-progress")'));
    assert.deepEqual(await run('[progressRequests.length,progressEntries.size,progressRequests[0].requestId===progressRequests[1].requestId,document.querySelector("#fixture-total").textContent,document.querySelector("#fixture-journey").textContent]'),[2,1,true,"9","Test note"]);
    await openProgress(); await sliderKey("Home"); await click(".mp-save");
    await eventually(() => run('!document.querySelector(".gp-month-progress")'));
    assert.equal(await run('fixtureProgress.reportedProgress'),0);
    await run('fixtureProgress={goalType:"cumulative",target:60,unit:"minutes",reportedProgress:61.125}');
    await openProgress(); assert.equal(await amount(),"61.125"); assert.equal(await range(),"60");
    await edit("#mp-note","Note without a numeric change");
    await click(".mp-save");
    await eventually(() => run('!document.querySelector(".gp-month-progress")'));
    assert.equal(await run('fixtureProgress.reportedProgress'),61.125);
    await run('fixtureProgress.goalType="single"'); await openProgress();
    assert.equal(await run('document.querySelector(".gp-month-progress")===null'),true);
    console.log(`Passed month progress visuals, draft/cancel, keyboard, bounds and retry at ${width}px`);
  }
  for (const [page,card,person,update,total,journey,environment] of [
    ["dashboard",".home-month-shortcut",".home-month-journey-people button",".home-month-journey-progress-update",".home-month-journey-progress-meta strong",".home-month-journey-entry-note",null],
    ["preview-layout","[data-open-monthly-journey]","[data-journey-person]","[data-update-dev-monthly-progress]",".journey-progress-meta strong",".journey-entry-note","dev"]
  ]) {
    await screen(390,780);
    await send("Page.navigate",{url:base+`/public/${page}.html?workout-edit-fixture`});
    const query = selector => `document.querySelector(${JSON.stringify(selector)})`;
    const queryAll = selector => `document.querySelectorAll(${JSON.stringify(selector)})`;
    await eventually(() => run(`location.pathname==="/public/${page}.html" && document.readyState==="complete"`));
    await run(page==="dashboard" ? "loadMonthlyPact({preserveOnError:true})" : "loadPreview()");
    assert.equal(await run(`${query(card)}!==null`),true,`${page}: Home month card present`);
    await run(`${query(card)}.click(); ${queryAll(person)}[1].click()`);
    assert.equal(await run(`${query(update)}===null`),true, `${page}: partner cannot edit`);
    await run(`${queryAll(person)}[0].click(); ${query(update)}.click()`);
    await run(`const amount=document.querySelector("#mp-value"); amount.value="9"; amount.dispatchEvent(new Event("input")); document.querySelector("#mp-note").value="Fixture Journey note"; document.querySelector(".mp-save").click();`);
    await eventually(() => run(`${query(journey)}?.textContent==="Fixture Journey note"`));
    assert.match(await run(`${query(total)}.textContent`),/^9\s*\//);
    assert.equal(await run('fixtureMonthlyRequests[0].dataEnvironment ?? null'),environment);
    await run(`(async()=>{activityFixtureMonth.commitments[0].goalType="single"; await ${page === "dashboard" ? "loadMonthlyPact()" : "loadPreview().then(openDevMonthlyJourney)"}; ${query(update)}.click()})()`);
    assert.equal(await run('document.querySelector(".gp-month-progress")===null'),true);
    assert.match(await run(`${page === "dashboard" ? 'document.getElementById("monthly-progress-title")' : 'document.querySelector("#preview-monthly-progress-form h3")'}.textContent`),/Update current best/i);
    console.log(`Passed ${page} monthly integration: readonly partner, saved Progress and Journey, original Current best`);
  }
} finally {
  ws?.close();
  chrome.kill();
  server.close();
}
