(function(){
const svg=p=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const arrow=svg('<path d="m5 12 14 0M13 6l6 6-6 6"/>'),calendar=svg('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>'),pencil=svg('<path d="m4 20 4.2-1 10.5-10.5a2.2 2.2 0 0 0-3.1-3.1L5.1 15.8 4 20Z"/>'),chevron=svg('<path d="m7 9 5 5 5-5"/>'),flag=svg('<path d="M5 21V4m0 1c4-3 7 3 14 0v10c-7 3-10-3-14 0"/>'),gift=svg('<rect x="3" y="8" width="18" height="13" rx="2"/><path d="M12 8v13M3 12h18M12 8H7.5a2.5 2.5 0 1 1 2.5-2.5V8Zm0 0h4.5A2.5 2.5 0 1 0 14 5.5V8Z"/>'),trash=svg('<path d="M3 6h18M8 6V4h8v2M19 6l-1 15H6L5 6M10 11v5M14 11v5"/>');
const meta={workouts:["Workouts","sessions"],steps:["Steps","steps"],pushups:["Pushups","reps"],pullups:["Pullups","reps"],hiit:["HIIT sessions","sessions"]};
const addDays=(d,n)=>{const x=new Date(`${d}T12:00:00Z`);x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)},days=(a,b)=>Math.max(1,Math.round((new Date(`${b}T12:00:00Z`)-new Date(`${a}T12:00:00Z`))/864e5)),num=n=>Number(n).toLocaleString(),range=(a,b)=>`${new Date(`${a}T12:00:00`).toLocaleDateString(undefined,{month:"short",day:"numeric"})} – ${new Date(`${b}T12:00:00`).toLocaleDateString(undefined,{month:"short",day:"numeric"})}`,name=r=>r.type==="custom"?r.customName||"Custom requirement":meta[r.type]?.[0]||r.type,unit=r=>r.type==="custom"?r.unit||"":meta[r.type]?.[1]||"";

const initialsByUserId=new Map([
 ["4a1a21a1-0000-4000-8000-000000000001","NH"],
 ["4a1a21a1-0000-4000-8000-000000000002","MN"],
]);
const initialsPlaceholder=userId=>initialsByUserId.get(userId)??"e.g. AB";

function open(options){
 const renewal=options.mode==="renewal",initial=options.initialRequirements||[],previous=options.previousRequirements||[],workouts=initial.find(r=>r.type==="workouts"),steps=initial.find(r=>r.type==="steps");
 const state={step:0,busy:false,dateOpen:false,pickerOpen:false,recentOpen:false,customOpen:false,customMode:"daily",presetOpen:false,openSwipe:null,undo:null,undoTimer:null,wagerType:"punishment",wagers:{punishment:"",reward:""},requirements:[{type:"workouts",targetAmount:workouts?.targetAmount??""},...(steps?[{type:"steps",targetAmount:steps.targetAmount}]:renewal?[]:[{type:"steps",targetAmount:50000}]),...initial.filter(r=>!["workouts","steps"].includes(r.type)).map(r=>({...r}))]};
 const overlay=document.createElement("div");overlay.className="gp-weekly-wizard-overlay";
 overlay.innerHTML=`<article class="gp-weekly-wizard" role="dialog" aria-modal="true"><header><span>New weekly pact</span><span data-count></span></header><div class="gp-weekly-wizard__segments"><i></i><i></i><i></i></div><form data-weekly-flow novalidate><section data-step="0"><h2>Plan your week</h2><div class="gp-weekly-wizard__context"><button class="gp-weekly-wizard__date" type="button" data-date>${calendar}<span data-range></span>${pencil}</button><span class="gp-weekly-wizard__partner"><b data-avatar></b><span data-partner></span></span></div><div class="gp-weekly-wizard__date-fields" data-date-fields hidden><label>Starts<input type="date" data-field="start"></label><label>Ends<input type="date" data-field="end" readonly></label><button type="button" data-date-done>Done</button></div><div class="gp-weekly-wizard__section-head"><h3>Your requirements</h3><span data-requirement-count></span></div><div data-requirements></div><div class="gp-weekly-wizard__add-row"><button type="button" class="gp-weekly-wizard__add" data-add aria-expanded="false">+ Add requirement</button><button type="button" data-recent-toggle hidden aria-label="Recently used custom requirements">⌄</button></div><div class="gp-weekly-wizard__picker" data-picker hidden></div><div data-recent hidden></div></section><section data-step="1" hidden><p class="gp-weekly-wizard__eyebrow">THE WAGER</p><h2>Make it worth<br>showing up for.</h2><button type="button" class="gp-weekly-wizard__choice" data-wager="punishment">${flag}<span><strong>Consequence</strong><small>A challenge if the pact isn’t met.</small></span><i></i></button><button type="button" class="gp-weekly-wizard__choice" data-wager="reward">${gift}<span><strong>Reward</strong><small>Something to look forward to.</small></span><i></i></button><label data-wager-label>Consequence<textarea data-field="wager" rows="3" placeholder="Embarrassing Challenge"></textarea></label></section><section data-step="2" hidden><p class="gp-weekly-wizard__eyebrow">REVIEW &amp; SEND</p><h2>Your week.<br>Your commitment.</h2><div class="gp-weekly-wizard__review"><button type="button" data-edit="0">Edit</button><span data-review-dates></span><h3 data-review-partner></h3><div data-review-goals></div></div><div class="gp-weekly-wizard__review gp-weekly-wizard__review-wager"><button type="button" data-edit="1">Edit</button><span data-review-wager-type></span><p data-review-wager></p></div><label class="gp-weekly-wizard__initials-row"><span>Your initials</span><input class="gp-weekly-wizard__initials" data-field="initials" maxlength="6" autocapitalize="characters"></label><p class="gp-weekly-wizard__fine">By initialing, you agree to this pact and its wager. Your partner reviews and accepts before it becomes active.</p></section><p class="gp-weekly-wizard__error" role="alert" hidden></p><footer><button type="button" data-back>Cancel</button><button type="submit" data-next>Continue${arrow}</button></footer></form><div class="gp-weekly-wizard__undo" data-undo role="status" hidden><span data-undo-text></span><button type="button" data-undo-button>Undo</button></div>
 <dialog class="gp-custom-goal-dialog" aria-labelledby="gp-custom-goal-heading">
 <form class="gp-custom-frequency" data-custom-form novalidate>
  <button class="gp-custom-frequency-handle" type="button" data-custom-handle aria-label="Dismiss custom goal" autofocus></button>
  <h2 id="gp-custom-goal-heading">Custom Goal</h2>
  <label for="gp-custom-name">Name</label>
  <input id="gp-custom-name" data-custom-name maxlength="48" placeholder="e.g. Stretching">
  <p class="gp-custom-frequency-question">Is this a daily goal or something you’ll work on throughout the week?</p>
  <button class="gp-custom-frequency-option" type="button" data-custom-mode="daily" aria-pressed="true"><i aria-hidden="true"></i><span>Daily goal<small>Check it off once on each day you do it</small></span></button>
  <button class="gp-custom-frequency-option" type="button" data-custom-mode="weekly" aria-pressed="false"><i aria-hidden="true"></i><span>Throughout the week<small>Add amounts toward a weekly total</small></span></button>
  <label class="gp-custom-frequency-toggle" data-custom-definition-toggle><input type="checkbox" data-custom-has-amount aria-controls="gp-custom-fields"><span>Add an amount per day <span>(optional)</span></span></label>
  <div class="gp-custom-frequency-fields" id="gp-custom-fields" hidden>
   <div><label for="gp-custom-amount" data-custom-amount-label>Daily amount</label><input id="gp-custom-amount" data-custom-amount type="number" min="0" step="any" inputmode="decimal"></div>
   <div><label for="gp-custom-unit">Unit</label><input id="gp-custom-unit" data-custom-unit maxlength="24" placeholder="e.g. minutes"></div>
  </div>
  <label class="gp-custom-frequency-toggle" data-custom-pace-toggle hidden><input type="checkbox" data-custom-pace><span>Show a daily pace suggestion</span></label>
  <p class="gp-custom-frequency-summary" data-custom-summary></p>
  <p data-custom-error role="alert" hidden></p>
  <button class="gp-custom-frequency-add" type="submit" data-custom-add>Add requirement</button>
  <button class="gp-custom-frequency-cancel" type="button" data-custom-cancel>Cancel</button>
 </form></dialog></article>`;
 document.body.append(overlay);
 const root=overlay.firstElementChild,q=s=>root.querySelector(s),field=n=>q(`[data-field="${n}"]`),error=q(".gp-weekly-wizard__error"),get=t=>state.requirements.find(r=>r.type===t),prior=t=>previous.find(r=>r.type===t);
 field("initials").placeholder=initialsPlaceholder(options.viewerId);
 const setError=x=>{error.textContent=x||"";error.hidden=!x};
 const today=window.GymPactCustomGoalTotal.localDate;
 const eligibleDuration=()=>window.GymPactCustomGoalTotal.eligibleDays(field("start").value,field("end").value,today()).length;
 const definition=r=>window.GymPactCustomGoalTotal.description(r);
 const customDialog=q(".gp-custom-goal-dialog"),handle=q("[data-custom-handle]"),viewport=window.visualViewport;
 let requirementsScroll=0,customTrigger=null,drag=null,ignoreHandleClick=false,backdropPress=false;
 const customShape=r=>({id:r?.id,progressKey:r?.progressKey,type:"custom",targetAmount:r?.targetAmount??"",customName:r?.customName??"",unit:r?.unit??"",trackingMethod:r?.trackingMethod??null,dailyAmount:r?.dailyAmount??null,dailyUnit:r?.dailyUnit??null,showDailyPace:r?.showDailyPace===true});
 const customMeasures={daily:{},weekly:{}};
 function updateFrequencyExamples(){
  const label=q("[data-custom-name]").value.trim()||"Your goal", amount=Number(q("[data-custom-amount]").value), measure=q("[data-custom-unit]").value.trim();
  const daily=state.customMode==="daily",hasAmount=q("[data-custom-has-amount]").checked,showPace=q("[data-custom-pace]").checked;
  const ready=Number.isFinite(amount)&&amount>0&&measure;
  q("[data-custom-definition-toggle]").hidden=!daily;
  q("[data-custom-pace-toggle]").hidden=daily;
  q("#gp-custom-fields").hidden=daily&&!hasAmount;
  q("[data-custom-amount-label]").textContent=daily?"Daily amount":"Weekly amount";
  const summary=q("[data-custom-summary]");
  if(daily&&!hasAmount)summary.textContent="Choose how many days on the requirements list";
  else if(!ready)summary.textContent=daily?"Enter a daily amount and unit":"Enter a weekly amount and unit";
  else if(daily)summary.textContent=`${label}: ${num(amount)} ${measure} / day`;
  else if(showPace){
   const estimate=window.GymPactCustomGoalTotal.dailyEstimate(amount,field("start").value,field("end").value,today());
   summary.textContent=estimate===null?`${label}: choose eligible pact dates`:`${label}: aim for ≈ ${estimate} ${measure} / day`;
  }else summary.textContent=`${num(amount)} ${measure} over the week`;
  root.querySelectorAll("[data-custom-mode]").forEach(button=>button.setAttribute("aria-pressed",String(button.dataset.customMode===state.customMode)));
 }
 function resetCustom(){
  state.customMode="daily";
  customMeasures.daily={};customMeasures.weekly={};
  ["name","amount","unit"].forEach(fieldName=>{q(`[data-custom-${fieldName}]`).value="";});
  q("[data-custom-has-amount]").checked=false;
  q("[data-custom-pace]").checked=false;
  q("[data-custom-error]").hidden=true;
  updateFrequencyExamples();
 }
 function syncCustomViewport(){
  if(!viewport)return;
  customDialog.style.setProperty("--custom-height",`${viewport.height}px`);
  customDialog.style.setProperty("--custom-center",`${viewport.offsetTop+viewport.height/2}px`);
  const focused=document.activeElement;
  if(!focused?.matches("input")||!customDialog.contains(focused))return;
  const fieldBounds=focused.getBoundingClientRect(),cardBounds=customDialog.getBoundingClientRect();
  if(fieldBounds.bottom>cardBounds.bottom-12)customDialog.scrollTop+=fieldBounds.bottom-cardBounds.bottom+12;
  else if(fieldBounds.top<cardBounds.top+12)customDialog.scrollTop-=cardBounds.top+12-fieldBounds.top;
 }
 function openCustom(trigger){
  requirementsScroll=overlay.scrollTop;
  customTrigger=trigger;
  state.customOpen=true;
  resetCustom();
  overlay.style.setProperty("--custom-scrollbar",`${overlay.offsetWidth-overlay.clientWidth}px`);
  overlay.classList.add("has-custom-dialog");
  syncCustomViewport();
  customDialog.showModal();
  customDialog.scrollTop=0;
  viewport?.addEventListener("resize",syncCustomViewport);
  viewport?.addEventListener("scroll",syncCustomViewport);
 }
 function returnToRequirements({restoreFocus=true}={}){
  if(!state.customOpen)return;
  state.customOpen=false;
  viewport?.removeEventListener("resize",syncCustomViewport);
  viewport?.removeEventListener("scroll",syncCustomViewport);
  drag=null;ignoreHandleClick=false;backdropPress=false;
  customDialog.classList.remove("is-dragging");
  customDialog.style.removeProperty("--custom-drag");
  customDialog.close();
  overlay.classList.remove("has-custom-dialog");
  overlay.style.removeProperty("--custom-scrollbar");
  overlay.scrollTop=requirementsScroll;
  if(restoreFocus)(customTrigger?.isConnected?customTrigger:q("[data-custom-picker]")||q("[data-add]")).focus({preventScroll:true});
  customTrigger=null;
 }
 function isBackdrop(e){
  const bounds=customDialog.getBoundingClientRect();
  return e.target===customDialog&&(e.clientX<bounds.left||e.clientX>=bounds.right||e.clientY<bounds.top||e.clientY>=bounds.bottom);
 }
 customDialog.addEventListener("pointerdown",e=>{backdropPress=e.isPrimary&&e.button===0&&isBackdrop(e)});
 customDialog.addEventListener("pointercancel",()=>{backdropPress=false});
 customDialog.addEventListener("click",e=>{if(backdropPress&&isBackdrop(e))returnToRequirements();backdropPress=false});
 customDialog.addEventListener("cancel",e=>{e.preventDefault();returnToRequirements()});
 customDialog.addEventListener("keydown",e=>{
  if(e.key!=="Tab")return;
  const controls=[...customDialog.querySelectorAll("input:not(:disabled),button:not(:disabled)")].filter(control=>control.getClientRects().length);
  const first=controls[0],last=controls.at(-1);
  if(e.shiftKey&&document.activeElement===first||!e.shiftKey&&document.activeElement===last){
   e.preventDefault();(e.shiftKey?last:first).focus();
  }
 });
 handle.addEventListener("pointerdown",e=>{
  if(!e.isPrimary||e.button!==0)return;
  ignoreHandleClick=false;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,offset:0};
  handle.setPointerCapture(e.pointerId);
  customDialog.classList.add("is-dragging");
 });
 handle.addEventListener("pointermove",e=>{
  if(drag?.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(Math.hypot(dx,dy)>8)ignoreHandleClick=true;
  drag.offset=dy>Math.abs(dx)?dy:0;
  customDialog.style.setProperty("--custom-drag",`${drag.offset}px`);
 });
 function finishCustomDrag(e){
  if(drag?.id!==e.pointerId)return;
  const dismiss=e.type==="pointerup"&&drag.offset>=60;
  drag=null;
  customDialog.classList.remove("is-dragging");
  customDialog.style.removeProperty("--custom-drag");
  if(dismiss)returnToRequirements();
 }
 ["pointerup","pointercancel","lostpointercapture"].forEach(type=>handle.addEventListener(type,finishCustomDrag));
 handle.addEventListener("click",e=>{if(e.detail===0||!ignoreHandleClick)returnToRequirements();ignoreHandleClick=false});
 const hideUndo=()=>{clearTimeout(state.undoTimer);state.undoTimer=null;state.undo=null;q("[data-undo]").hidden=true};
 const showUndo=(item,index)=>{clearTimeout(state.undoTimer);state.undo={item,index};q("[data-undo-text]").textContent=`${name(item)} removed`;q("[data-undo]").hidden=false;state.undoTimer=setTimeout(hideUndo,5000)};
 const removeRequirement=r=>{const index=state.requirements.indexOf(r);if(index<0)return;state.requirements.splice(index,1);state.openSwipe=null;state.presetOpen=false;renderRequirements();showUndo(r,index)};
 const close=()=>{returnToRequirements({restoreFocus:false});clearTimeout(state.undoTimer);document.removeEventListener("keydown",key);document.removeEventListener("pointerdown",outside,true);overlay.remove();options.onClose?.()};
 field("start").value=options.startDate||"";field("end").value=field("start").value?addDays(field("start").value,7):"";field("start").min=options.startDate||"";q("[data-partner]").textContent=options.partnerName||"Your Pact partner";q("[data-avatar]").textContent=(options.partnerName||"?").trim()[0]?.toUpperCase()||"?";
 const historical=r=>{const old=r.type==="custom" ? previous.find(item=>item.type==="custom"&&((r.progressKey&&item.progressKey===r.progressKey)||(item.customName===r.customName&&item.unit===r.unit&&definition(item)===definition(r)))) : prior(r.type);const result=(options.previousResults||[]).find(p=>p.userId===options.viewerId)?.requirements?.find(x=>old&&(x.progressKey===old.progressKey||r.type!=="custom"&&x.type===r.type));return old&&result?`Last pact: ${num(result.completed??0)} / ${num(old.targetAmount)} ${unit(r)}`:""};
 function updateSteps(){const r=get("steps"),card=q("[data-steps-card]");if(!r||!card)return;const total=Number(r.targetAmount),period=days(field("start").value,field("end").value);card.querySelector("[data-target]").value=total>0?num(total):"";card.querySelector("[data-daily]").value=total>0?num(Math.ceil(total/period)):"";card.querySelector("[data-increase]").textContent=prior("steps")&&total>Number(prior("steps").targetAmount)?"You’re increasing your step goal from last week":"";card.querySelectorAll("[data-preset]").forEach(b=>b.setAttribute("aria-pressed",String(Number(b.dataset.preset)===total)))}
 function target(r,focus){const input=document.createElement("input");input.className="gp-weekly-wizard__target";input.type="text";input.inputMode=r.type==="custom"&&r.trackingMethod!=="daily"?"decimal":"numeric";input.placeholder=r.trackingMethod==="daily"?"e.g. 5":"Target";input.value=r.targetAmount===""?"":num(r.targetAmount);input.setAttribute("aria-label",`${name(r)} weekly target`);input.addEventListener("focus",()=>input.value=r.targetAmount===""?"":String(r.targetAmount));input.addEventListener("input",()=>{const raw=input.value.replaceAll(",","");r.targetAmount=raw===""?"":Number.isFinite(Number(raw))?raw:r.targetAmount;updateSteps()});input.addEventListener("blur",()=>input.value=Number(r.targetAmount)>0?num(r.targetAmount):"");if(focus)setTimeout(()=>input.focus(),0);return input}
 function attachSwipe(shell,card,r){
  const action=shell.querySelector("[data-swipe-delete]");let pointer=null;
  const show=focus=>{state.openSwipe=r;renderRequirements();if(focus)q(".is-revealed")?.closest("[data-swipe-shell]").querySelector("[data-swipe-delete]").focus()};
  card.addEventListener("keydown",e=>{if((e.key==="Delete"||e.key==="Backspace")&&!e.target.matches("input,textarea")){e.preventDefault();show(true)}});
  card.addEventListener("pointerdown",e=>{if(e.pointerType==="mouse"&&e.button!==0||e.target.closest("input,button,textarea,select,label"))return;pointer={id:e.pointerId,x:e.clientX,y:e.clientY,start:state.openSwipe===r?72:0,active:false};card.setPointerCapture?.(e.pointerId)});
  card.addEventListener("pointermove",e=>{if(!pointer||pointer.id!==e.pointerId)return;const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;if(!pointer.active){if(Math.abs(dx)<10||Math.abs(dx)<=Math.abs(dy))return;pointer.active=true}if(!pointer.active)return;e.preventDefault();const offset=Math.max(0,Math.min(72,pointer.start-dx));card.style.transform=`translateX(${-offset}px)`});
  const finish=e=>{if(!pointer||pointer.id!==e.pointerId)return;const dx=e.clientX-pointer.x,offset=Math.max(0,Math.min(72,pointer.start-dx)),active=pointer.active;pointer=null;if(!active)return;if(offset>36)show(false);else{state.openSwipe=null;renderRequirements()}};
  card.addEventListener("pointerup",finish);card.addEventListener("pointercancel",finish);
  action.addEventListener("click",()=>removeRequirement(r));
 }
 function setPresetOpen(open,restoreFocus=false){
  if(open&&state.openSwipe){state.openSwipe=null;renderRequirements()}
  const anchor=q(".gp-weekly-wizard__preset-anchor");if(!anchor)return;
  const trigger=anchor.querySelector("button"),menu=anchor.querySelector(".gp-weekly-wizard__preset-menu");
  state.presetOpen=open;menu.hidden=!open;trigger.setAttribute("aria-expanded",String(open));
  anchor.closest("[data-swipe-shell]").classList.toggle("is-preset-open",open);
  if(open){
   const {top,bottom}=trigger.getBoundingClientRect(),viewport=window.visualViewport;
   const above=top-(viewport?.offsetTop??0),below=(viewport?.offsetTop??0)+(viewport?.height??window.innerHeight)-bottom;
   menu.classList.toggle("opens-up",below<menu.offsetHeight+10&&above>below);
   if(document.activeElement!==trigger)trigger.focus({preventScroll:true});
  }else if(restoreFocus)trigger.focus({preventScroll:true});
 }
 function renderRequirements(focus){
  state.presetOpen=false;
  const out=q("[data-requirements]");out.replaceChildren();
  state.requirements.forEach(r=>{
   const card=document.createElement("section");card.className=`gp-weekly-wizard__requirement${r.type==="workouts"?" gp-weekly-wizard__mandatory-requirement":""}`;if(r.type==="steps")card.dataset.stepsCard="";
   const main=document.createElement("div");main.className="gp-weekly-wizard__requirement-main";
   const copy=document.createElement("div");copy.innerHTML='<div class="gp-weekly-wizard__requirement-name"></div><div class="gp-weekly-wizard__requirement-unit"></div>';copy.children[0].textContent=name(r);copy.children[1].textContent=`${unit(r)} / week`;
   const dailyDetail=window.GymPactCustomGoalTotal.dailyDefinition(r);if(dailyDetail){const detail=document.createElement("div");detail.className="gp-weekly-wizard__requirement-unit";detail.textContent=dailyDetail;copy.children[0].after(detail);}
   const column=document.createElement("div");column.className="gp-weekly-wizard__target-column";const weekly=target(r,r===focus);weekly.dataset.target="";column.append(weekly);
   if(r.type==="steps"){const pace=document.createElement("label");pace.className="gp-weekly-wizard__pace";pace.innerHTML='≈ <input data-daily inputmode="numeric" aria-label="Daily step average"><span>/day</span>';const daily=pace.querySelector("input");daily.addEventListener("focus",()=>daily.value=daily.value.replaceAll(",",""));daily.addEventListener("input",()=>{const n=Number(daily.value.replaceAll(",",""));if(Number.isInteger(n)&&n>0){r.targetAmount=n*days(field("start").value,field("end").value);updateSteps();daily.value=String(n)}});daily.addEventListener("blur",updateSteps);column.append(pace)}
   main.append(copy,column);card.append(main);
   const history=historical(r);if(history||r.type==="steps"){const foot=document.createElement("div");foot.className="gp-weekly-wizard__requirement-foot";const detail=document.createElement("span");detail.textContent=history;foot.append(detail);if(r.type==="steps"){const anchor=document.createElement("span");anchor.className="gp-weekly-wizard__preset-anchor";const trigger=document.createElement("button");trigger.type="button";trigger.className="gp-weekly-wizard__preset-trigger";trigger.setAttribute("aria-label","Choose step target");trigger.setAttribute("aria-expanded","false");trigger.innerHTML=chevron;const menu=document.createElement("div");menu.className="gp-weekly-wizard__preset-menu";menu.hidden=true;[35000,50000,70000].forEach(v=>{const b=document.createElement("button");b.type="button";b.dataset.preset=v;b.innerHTML=`<span>${num(v)}</span><small>${num(Math.ceil(v/days(field("start").value,field("end").value)))}/day</small>`;b.addEventListener("click",()=>{r.targetAmount=v;updateSteps();setPresetOpen(false,true)});menu.append(b)});trigger.addEventListener("click",()=>setPresetOpen(!state.presetOpen));anchor.append(trigger,menu);foot.append(anchor)}card.append(foot)}
   if(r.type==="steps"){const msg=document.createElement("p");msg.className="gp-weekly-wizard__increase";msg.dataset.increase="";card.append(msg)}
   if(r.type==="workouts")out.append(card);else{const shell=document.createElement("div");shell.className="gp-weekly-wizard__swipe-shell";shell.dataset.swipeShell="";const action=document.createElement("button");action.type="button";action.className="gp-weekly-wizard__swipe-delete";action.dataset.swipeDelete="";action.innerHTML=trash;action.setAttribute("aria-label",`Remove ${name(r)}`);action.tabIndex=state.openSwipe===r?0:-1;card.classList.toggle("is-revealed",state.openSwipe===r);card.tabIndex=0;card.setAttribute("aria-label",`${name(r)} requirement. Press Delete to reveal the remove action.`);card.setAttribute("aria-keyshortcuts","Delete Backspace");shell.append(action,card);out.append(shell);attachSwipe(shell,card,r)}
  });
  q("[data-requirement-count]").textContent=`${state.requirements.length} ${state.requirements.length===1?"goal":"goals"}`;updateSteps();renderPicker();
 }
 function add(type,custom){if(type!=="custom"&&get(type))return;const item=type==="custom"?customShape(custom):{type,targetAmount:type==="steps"?50000:""};state.requirements.push(item);state.pickerOpen=false;state.openSwipe=null;renderRequirements(item)}
 function renderPicker(){const picker=q("[data-picker]");picker.hidden=!state.pickerOpen;picker.replaceChildren();["steps","pushups","pullups","custom"].forEach(type=>{const selected=type!=="custom"&&!!get(type),b=document.createElement("button");b.type="button";if(type==="custom")b.dataset.customPicker="";b.textContent=`${type==="custom"?"Custom":meta[type][0]}${selected?"":" +"}`;b.disabled=selected;b.setAttribute("aria-pressed",String(selected));b.addEventListener("click",()=>{if(type==="custom")openCustom(b);else add(type)});picker.append(b)});const recent=options.recentCustomRequirements||[],out=q("[data-recent]");out.hidden=!state.recentOpen||!recent.length;out.replaceChildren();if(state.recentOpen&&recent.length){const label=document.createElement("p");label.className="gp-weekly-wizard__recent-label";label.textContent="RECENTLY USED";out.append(label);recent.forEach(item=>{const b=document.createElement("button");b.type="button";const copy=document.createElement("span"),details=document.createElement("small"),plus=document.createElement("b");copy.textContent=item.customName;details.textContent=`Last target: ${num(item.targetAmount)} ${item.unit}${definition(item)?` · ${definition(item)}`:""}`;plus.textContent="+";copy.append(details);b.append(copy,plus);b.addEventListener("click",()=>add("custom",item));out.append(b)})}q("[data-add]").setAttribute("aria-expanded",String(state.pickerOpen));const recentToggle=q("[data-recent-toggle]");recentToggle.hidden=!recent.length;recentToggle.textContent=state.recentOpen?"⌃":"⌄";recentToggle.setAttribute("aria-expanded",String(state.recentOpen))}
 function syncWager(){state.wagers[state.wagerType]=field("wager").value}
 function render(){root.querySelectorAll("[data-step]").forEach((s,i)=>s.hidden=i!==state.step);root.querySelectorAll(".gp-weekly-wizard__segments i").forEach((s,i)=>s.classList.toggle("is-current",i<=state.step));q("[data-count]").textContent=`${state.step+1} of 3`;q("[data-range]").textContent=range(field("start").value,field("end").value);q("[data-date-fields]").hidden=!state.dateOpen;const back=q("[data-back]"),next=q("[data-next]");back.textContent=state.step?"Back":"Cancel";back.hidden=state.busy;next.disabled=state.busy;next.innerHTML=state.step===2?(state.busy?"Sending…":`Sign & send pact${arrow}`):`Continue${arrow}`;root.querySelectorAll("[data-wager]").forEach(b=>{const yes=b.dataset.wager===state.wagerType;b.classList.toggle("is-selected",yes);b.setAttribute("aria-pressed",yes)});const reward=state.wagerType==="reward";q("[data-wager-label]").firstChild.textContent=reward?"Reward":"Consequence";field("wager").placeholder=reward?"Something worth working for":"Embarrassing Challenge";field("wager").value=state.wagers[state.wagerType];if(state.step===0)renderRequirements();if(state.step===2){q("[data-review-dates]").textContent=range(field("start").value,field("end").value);q("[data-review-partner]").textContent=`A pact with ${options.partnerName||"your Pact partner"}`;const list=q("[data-review-goals]");list.replaceChildren();state.requirements.forEach(r=>{const p=document.createElement("p");p.textContent=`${name(r)} · ${num(r.targetAmount)} ${unit(r)}${definition(r)?` · ${definition(r)}`:""}`;list.append(p)});q("[data-review-wager-type]").textContent=reward?"Reward":"Consequence";q("[data-review-wager]").textContent=state.wagers[state.wagerType]}setError("")}
 function valid(){syncWager();if(state.step===0&&(!field("start").value||field("end").value!==addDays(field("start").value,7)))return"Choose a valid start date. Your seven-day end date is set automatically.";if(state.step===0&&state.requirements.some(r=>!Number.isFinite(Number(r.targetAmount))||Number(r.targetAmount)<=0||(r.type!=="custom"&&!Number.isInteger(Number(r.targetAmount)))||(r.type==="custom"&&(!r.customName.trim()||!r.unit.trim()))))return"Add a valid target for every requirement. Custom goals also need a name and unit.";if(state.step===0&&state.customOpen)return"Finish or cancel the custom requirement first.";const duration=eligibleDuration();if(state.step===0&&state.requirements.some(r=>r.trackingMethod==="daily"&&(!Number.isInteger(Number(r.targetAmount))||Number(r.targetAmount)>duration)))return `Daily goals need a whole-number target of up to ${duration} eligible days.`;if(state.step===1&&!state.wagers[state.wagerType].trim())return`Describe this week’s ${state.wagerType==="reward"?"reward":"consequence"}.`;if(state.step===2&&!field("initials").value.trim())return"Add your initials to sign.";return""}
 const outside=e=>{if(state.customOpen)return;if(state.presetOpen&&!e.target.closest(".gp-weekly-wizard__preset-anchor"))setPresetOpen(false);if(state.openSwipe&&!e.target.closest("[data-swipe-shell]")){state.openSwipe=null;renderRequirements()}},key=e=>{if(e.key!=="Escape"||state.customOpen)return;if(state.presetOpen){e.preventDefault();setPresetOpen(false,true)}else if(state.openSwipe){state.openSwipe=null;renderRequirements()}else if(!state.busy)close()};
 q("[data-date]").addEventListener("click",()=>{state.dateOpen=!state.dateOpen;render()});q("[data-date-done]").addEventListener("click",()=>{state.dateOpen=false;render()});field("start").addEventListener("change",()=>{if(field("start").value)field("end").value=addDays(field("start").value,7);render();if(state.customOpen)updateFrequencyExamples()});q("[data-add]").addEventListener("click",()=>{state.pickerOpen=!state.pickerOpen;renderPicker()});q("[data-recent-toggle]").addEventListener("click",()=>{state.recentOpen=!state.recentOpen;renderPicker()});["name","amount","unit"].forEach(fieldName=>q(`[data-custom-${fieldName}]`).addEventListener("input",updateFrequencyExamples));
 ["has-amount","pace"].forEach(fieldName=>q(`[data-custom-${fieldName}]`).addEventListener("input",updateFrequencyExamples));
 root.querySelectorAll("[data-custom-mode]").forEach(button=>button.addEventListener("click",()=>{
  const next=button.dataset.customMode;
  if(next===state.customMode)return;
  const amount=q("[data-custom-amount]"),unit=q("[data-custom-unit]");
  customMeasures[state.customMode]={amount:amount.value,unit:unit.value};
  state.customMode=next;
  amount.value=customMeasures[next].amount??"";
  unit.value=customMeasures[next].unit??"";
  q("[data-custom-error]").hidden=true;
  updateFrequencyExamples();
 }));
 q("[data-custom-form]").addEventListener("submit",e=>{
  e.preventDefault();
  if(!state.customOpen)return;
  const customName=q("[data-custom-name]").value.trim(),customUnit=q("[data-custom-unit]").value.trim(),amount=Number(q("[data-custom-amount]").value);
  const daily=state.customMode==="daily";
  const hasAmount=!daily||q("[data-custom-has-amount]").checked;
  if(!customName||hasAmount&&(!customUnit||!Number.isFinite(amount)||amount<=0)){
   const message=q("[data-custom-error]");message.textContent=!customName?"Enter a name for the goal.":`Enter a positive ${daily?"daily":"weekly"} amount and a unit.`;message.hidden=false;return;
  }
  returnToRequirements({restoreFocus:false});
  add("custom",{customName,unit:daily?"days":customUnit,trackingMethod:state.customMode,targetAmount:daily?"":amount,dailyAmount:daily&&hasAmount?amount:null,dailyUnit:daily&&hasAmount?customUnit:null,showDailyPace:!daily&&q("[data-custom-pace]").checked});
  resetCustom();
 });
 q("[data-custom-cancel]").addEventListener("click",()=>returnToRequirements());
 q("[data-undo-button]").addEventListener("click",()=>{if(!state.undo)return;const {item,index}=state.undo;hideUndo();state.requirements.splice(Math.min(index,state.requirements.length),0,item);renderRequirements(item)});root.querySelectorAll("[data-wager]").forEach(b=>b.addEventListener("click",()=>{syncWager();state.wagerType=b.dataset.wager;render()}));root.querySelectorAll("[data-edit]").forEach(b=>b.addEventListener("click",()=>{state.step=Number(b.dataset.edit);render()}));q("[data-back]").addEventListener("click",()=>{if(!state.step)return close();syncWager();state.step--;render()});field("initials").addEventListener("input",()=>field("initials").value=field("initials").value.toUpperCase());overlay.addEventListener("click",e=>{if(e.target===overlay&&!state.busy){if(state.customOpen)returnToRequirements();else close()}});document.addEventListener("keydown",key);document.addEventListener("pointerdown",outside,true);q("[data-weekly-flow]").addEventListener("submit",async e=>{e.preventDefault();if(state.busy)return;const message=valid();if(message)return setError(message);if(state.step<2){state.step++;render();return}state.busy=true;render();try{await options.onSubmit({startDate:field("start").value,endDate:field("end").value,requirements:state.requirements.map(r=>({type:r.type,targetAmount:Number(r.targetAmount),...(r.type==="custom"?{customName:r.customName.trim(),unit:r.unit.trim(),trackingMethod:r.trackingMethod??null,dailyAmount:r.dailyAmount??null,dailyUnit:r.dailyUnit??null,showDailyPace:r.showDailyPace===true}: {})})),wagerType:state.wagerType,wagerDescription:state.wagers[state.wagerType].trim(),initials:field("initials").value.trim()});close()}catch(err){state.busy=false;render();setError(err?.message||"We couldn’t send that weekly Pact. Please try again.")}});render();return{close}}
window.GymPactWeeklyWizard={open};
})();
