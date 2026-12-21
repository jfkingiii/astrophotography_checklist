const STORAGE = "astro-checklists-v1";
const startup = [
 ["Connect all cables","Check USB, 12V power, mount, guide camera, filter wheel, NiteCrawler and ETA connections."],
 ["Inspect cable routing","Check cable clearance through the mount's planned motion."],
 ["Check mechanical connections","Confirm equipment is secure, including counterweights."],
 ["Remove dust cap","Confirm the optical path is clear."],
 ["Extend dew shield","Extend and secure the dew shield."],
 ["Balance mount","Check balance in right ascension and declination with the imaging equipment installed."],
 ["Power on equipment","Power on the equipment required for this session."],
 ["Start iOptron Commander","Verify mount connection."],
 ["Start NINA","Start NINA, press Connect All, and verify all equipment connects."],
 ["Move EFW to an empty slot","Select an empty filter wheel slot."],
 ["Focusing","Choose whether to focus in NINA or SharpCap."],
 ["Turn on dew heater","Check power and controller settings."],
 ["Check camera cooling","Verify the target temperature is reached."],
 ["Polar Align with NINA TPPA","Run NINA Three Point Polar Alignment (TPPA) and confirm the alignment result."],
 ["Run PHD2 Calibration Assistant","Open PHD2, connect guiding equipment if needed, and run Calibration Assistant."],
 ["Run Guiding Assistant","Run PHD2 Guiding Assistant and review its results."],
 ["Run Calibration Assistant again","Run PHD2 Calibration Assistant again after Guiding Assistant. Confirm calibration completes."],
 ["Select target","Select your imaging target in NINA."],
 ["Check Framing Assistant catalog","Verify the Framing Assistant is set to Local Catalog."],
 ["Set for Framing Assistant","Select Set for Framing Assistant for the target."],
 ["Choose framing","Choose the desired framing, then select Slew, Center and Rotate."],
 ["Switch to narrowband filter if needed","If imaging in narrowband, select the desired narrowband filter. Otherwise continue."],
 ["Run Hocus Focus","Run Hocus Focus and review the tilt measurement."],
 ["Evaluate tilt","Is the measured tilt acceptable?", "tilt"],
 ["Check imaging sequence","Review exposure, filter, count and sequence settings."],
 ["Check meridian flip","Verify the planned flip and cable clearance."],
 ["Start imaging sequence","Start the approved sequence."],
 ["Inspect first exposure","Review image quality and framing."],
 ["Verify unattended operation","Confirm sequence and equipment are operating as intended."]
];
const focusPaths = {
 nina: [
  ["Slew and center a starfield","Slew to and center a suitable starfield."],
  ["Run NINA autofocus","Run NINA autofocus and inspect the result."]
 ],
 sharpcap: [
  ["Disconnect NINA","Disconnect equipment in NINA."],
  ["Start SharpCap","Start SharpCap and connect to the equipment."],
  ["Move focuser to starting position","For the reducer, use position 42470. For the flattener, use position 31460."],
  ["Slew to a bright star","Center a bright star."],
  ["Set zoom to Auto","Set SharpCap zoom to Auto."],
  ["Place Bahtinov mask","Place the Bahtinov mask over the telescope aperture."],
  ["Adjust focus manually","Adjust focus manually using the Bahtinov diffraction pattern."],
  ["Use Bahtinov Mask focus assistant","Use the SharpCap Bahtinov Mask focus assistant to refine focus."],
  ["REMOVE MASK","Remove the Bahtinov mask and confirm the telescope aperture is unobstructed."],
  ["Close SharpCap","Close SharpCap."],
  ["Reconnect NINA","Press Connect All in NINA and verify all equipment connects."]
 ]
};
const shutdown = [
 ["Stop imaging sequence","Confirm exposures and file writes have finished."],
 ["Stop guiding","Stop PHD2 guiding."],
 ["Park mount","Confirm the mount has reached its intended park position."],
 ["Warm camera","Follow your camera's warming procedure."],
 ["Disconnect equipment","Disconnect devices in the imaging software."],
 ["Turn off equipment","Power down according to your equipment procedures."],
 ["Replace dust cap","Protect optics when appropriate."],
 ["Save session notes","Record issues and observations."]
];
function steps(items){
 return items.map(([title,description,kind])=>{
  const step={title,description};
  if(kind)step.kind=kind;
  else if(title==="Focusing")step.kind="focus";
  return step;
 });
}
function defaults(){
 return {profiles:["Stellarvue","Takahashi","C8"].map(name=>({name,startup:steps(startup),shutdown:steps(shutdown)})),active:null,history:[],night:false,procedureVersion:7};
}
let state;
try{state=JSON.parse(localStorage.getItem(STORAGE)) || defaults();}
catch{state=defaults();}
function updateStartupSequence(data){
 if(data.procedureVersion>=2)return false;
 function updateList(list,isSession=false){
  const mechanicalIndex=list.findIndex(step=>step.title==="Check mechanical connections");
  if(mechanicalIndex<0)return;
  const required=["Remove dust cap","Extend dew shield","Balance mount"];
  const moved=required.map(title=>{
   const existingIndex=list.findIndex(step=>step.title===title);
   if(existingIndex>=0)return list.splice(existingIndex,1)[0];
   const [,description]=startup.find(item=>item[0]===title);
   return isSession?{title,description,completedAt:null}:{title,description};
  });
  const position=list.findIndex(step=>step.title==="Check mechanical connections");
  list.splice(position+1,0,...moved);
 }
 data.profiles.forEach(profile=>updateList(profile.startup));
 if(data.active?.procedure==="startup"){
  updateList(data.active.steps,true);
  const next=data.active.steps.findIndex(step=>!step.completedAt);
  data.active.index=next===-1?data.active.steps.length:next;
 }
 data.procedureVersion=2;
 return true;
}
function updateNinaInstruction(data){
 if(data.procedureVersion>=3)return false;
 const description=startup.find(([title])=>title==="Start NINA")[1];
 function updateList(list){
  list.filter(step=>step.title==="Start NINA").forEach(step=>{step.description=description;});
 }
 data.profiles.forEach(profile=>updateList(profile.startup));
 if(data.active?.procedure==="startup")updateList(data.active.steps);
 data.procedureVersion=3;
 return true;
}
function updateFocusingProcedure(data){
 if(data.procedureVersion>=4)return false;
 function updateList(list,isSession=false){
  if(!list.some(step=>step.title==="Start NINA"))return;
  const existingWheel=list.findIndex(step=>step.title==="Move EFW to an empty slot");
  const wheel=existingWheel>=0?list.splice(existingWheel,1)[0]:{
   title:"Move EFW to an empty slot",description:startup.find(([title])=>title==="Move EFW to an empty slot")[1]
  };
  const existingFocus=list.findIndex(step=>step.kind==="focus"||step.title==="Focusing"||step.title==="Run autofocus");
  const focus=existingFocus>=0?list.splice(existingFocus,1)[0]:{};
  Object.assign(focus,{title:"Focusing",description:"Choose whether to focus in NINA or SharpCap.",kind:"focus"});
  if(isSession){
   wheel.completedAt=wheel.completedAt||null;
   focus.completedAt=null;
  }
  list.splice(list.findIndex(step=>step.title==="Start NINA")+1,0,wheel,focus);
 }
 data.profiles.forEach(profile=>updateList(profile.startup));
 if(data.active?.procedure==="startup"){
  updateList(data.active.steps,true);
  const next=data.active.steps.findIndex(step=>!step.completedAt);
  data.active.index=next===-1?data.active.steps.length:next;
 }
 data.procedureVersion=4;
 return true;
}
function updatePolarAlignment(data){
 if(data.procedureVersion>=5)return false;
 const [title,description]=startup.find(([title])=>title==="Polar Align with NINA TPPA");
 function updateList(list){
  list.filter(step=>step.title==="Check polar alignment").forEach(step=>{step.title=title;step.description=description;});
 }
 data.profiles.forEach(profile=>updateList(profile.startup));
 if(data.active?.procedure==="startup")updateList(data.active.steps);
 data.procedureVersion=5;
 return true;
}
function updateGuidingProcedure(data){
 if(data.procedureVersion>=6)return false;
 const titles=["Run PHD2 Calibration Assistant","Run Guiding Assistant","Run Calibration Assistant again"];
 function updateList(list,isSession=false){
  if(!list.some(step=>step.title==="Polar Align with NINA TPPA"))return;
  const revised=titles.map(title=>{
   const index=list.findIndex(step=>step.title===title);
   if(index>=0)return list.splice(index,1)[0];
   const [,description]=startup.find(item=>item[0]===title);
   return isSession?{title,description,completedAt:null}:{title,description};
  });
  for(const title of ["Start PHD2","Check guiding calibration"]){
   const index=list.findIndex(step=>step.title===title);
   if(index>=0)list.splice(index,1);
  }
  const position=list.findIndex(step=>step.title==="Polar Align with NINA TPPA");
  list.splice(position+1,0,...revised);
 }
 data.profiles.forEach(profile=>updateList(profile.startup));
 if(data.active?.procedure==="startup"){
  updateList(data.active.steps,true);
  const next=data.active.steps.findIndex(step=>!step.completedAt);
  data.active.index=next===-1?data.active.steps.length:next;
 }
 data.procedureVersion=6;
 return true;
}
function updateFramingAndTilt(data){
 if(data.procedureVersion>=7)return false;
 const titles=["Select target","Check Framing Assistant catalog","Set for Framing Assistant","Choose framing","Switch to narrowband filter if needed","Run Hocus Focus","Evaluate tilt"];
 function updateList(list,isSession=false){
  if(!list.some(step=>step.title==="Run Calibration Assistant again"))return;
  const revised=titles.map(title=>{
   const index=list.findIndex(step=>step.title===title);
   if(index>=0){
    const existing=list.splice(index,1)[0];
    if(title==="Evaluate tilt")existing.kind="tilt";
    return existing;
   }
   const [step]=steps([startup.find(item=>item[0]===title)]);
   return isSession?{...step,completedAt:null}:step;
  });
  const oldIndex=list.findIndex(step=>step.title==="Check target and framing");
  if(oldIndex>=0)list.splice(oldIndex,1);
  const position=list.findIndex(step=>step.title==="Run Calibration Assistant again");
  list.splice(position+1,0,...revised);
 }
 data.profiles.forEach(profile=>updateList(profile.startup));
 if(data.active?.procedure==="startup"){
  updateList(data.active.steps,true);
  const next=data.active.steps.findIndex(step=>!step.completedAt);
  data.active.index=next===-1?data.active.steps.length:next;
 }
 data.procedureVersion=7;
 return true;
}
function migrateProcedures(data){
 const sequenceChanged=updateStartupSequence(data);
 const ninaChanged=updateNinaInstruction(data);
 const focusingChanged=updateFocusingProcedure(data);
 const polarAlignmentChanged=updatePolarAlignment(data);
 const guidingChanged=updateGuidingProcedure(data);
 const framingChanged=updateFramingAndTilt(data);
 return sequenceChanged||ninaChanged||focusingChanged||polarAlignmentChanged||guidingChanged||framingChanged;
}
if(migrateProcedures(state))save();
let view="home", profileIndex=0, procedure="startup", showList=false;
const app=document.querySelector("#app");
const escapeHtml=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function save(){
 try{localStorage.setItem(STORAGE,JSON.stringify(state));return true;}
 catch{alert("Could not save changes. Check available browser storage.");return false;}
}
function setNight(){
 document.body.classList.toggle("night",state.night);
 const button=document.querySelector("#night");
 button.setAttribute("aria-pressed",String(state.night));
 button.textContent=state.night?"Night vision on":"Night vision";
}
function date(value){return new Date(value).toLocaleString();}
function profileOptions(){return state.profiles.map((p,i)=>`<option value="${i}" ${i===profileIndex?"selected":""}>${escapeHtml(p.name)}</option>`).join("");}
function selector(){return `<div class="row"><label>Equipment profile<select id="profile">${profileOptions()}</select></label><label>Procedure<select id="procedure"><option value="startup" ${procedure==="startup"?"selected":""}>Startup</option><option value="shutdown" ${procedure==="shutdown"?"selected":""}>Shutdown</option></select></label></div>`;}
function render(){
 setNight();
 document.querySelectorAll("nav button").forEach(b=>b.setAttribute("aria-current",b.dataset.view===view?"page":"false"));
 if(view==="home") renderHome();
 if(view==="editor") renderEditor();
 if(view==="history") renderHistory();
 if(view==="settings") renderSettings();
}
function focusButtons(step){
 const choices=[["nina","Focus in NINA"],["sharpcap","Focus in SharpCap"]];
 return `<div class="stack focus-choices">${choices.map(([path,label])=>`<button class="primary big" data-action="choose-focus" data-path="${path}">${step.focusChoice===path?"&#10003; ":""}${label}</button>`).join("")}</div>`;
}
function chooseFocus(session,path){
 const choice=session.steps[session.index];
 if(choice?.kind!=="focus"||!Object.hasOwn(focusPaths,path))return false;
 if(choice.focusChoice===path){session.index++;return true;}
 const previous=session.steps.filter(step=>step.focusBranch);
 if(previous.some(step=>step.completedAt)&&!confirm("Change focusing method? Progress for the previous focusing method will be cleared."))return false;
 session.steps=session.steps.filter(step=>!step.focusBranch);
 const branch=steps(focusPaths[path]).map(step=>({...step,focusBranch:path,completedAt:null}));
 session.steps.splice(session.index+1,0,...branch);
 choice.focusChoice=path;
 choice.completedAt=new Date().toISOString();
 session.index++;
 return true;
}
function tiltButtons(step){
 if(step.completedAt){
  return `<button class="primary big" data-action="complete">Completed: ${step.tiltChoice==="repeat"?"adjust ETA and repeat":"tilt acceptable"} &mdash; Continue</button>`;
 }
 return `<div class="stack"><button class="primary big" data-action="tilt-acceptable">Tilt acceptable</button><button class="primary big" data-action="tilt-repeat">Adjust ETA and repeat Hocus Focus</button></div>`;
}
function resolveTilt(session,decision){
 const choice=session.steps[session.index];
 if(choice?.kind!=="tilt"||choice.completedAt)return false;
 if(decision==="repeat"){
  const repeat=steps([
   ["Adjust ETA","Adjust ETA based on the Hocus Focus tilt measurements."],
   ["Run Hocus Focus","Repeat Hocus Focus and review the new tilt measurement."],
   ["Evaluate tilt","Is the measured tilt acceptable?","tilt"]
  ]).map(step=>({...step,tiltLoop:true,completedAt:null}));
  session.steps.splice(session.index+1,0,...repeat);
 }
 choice.tiltChoice=decision;
 choice.completedAt=new Date().toISOString();
 session.index++;
 return true;
}
function renderHome(){
 const s=state.active;
 if(!s){
 app.innerHTML=`<div class="card stack"><h1>Start a session</h1>${selector()}<p class="muted">Choose your equipment and procedure. Review the checklist before your first session.</p><button class="primary big" data-action="start">Start checklist</button></div>`;
 return;
 }
 const count=s.steps.filter(x=>x.completedAt).length;
 const step=s.steps[s.index];
 app.innerHTML=`<div class="card"><div class="row"><strong>${escapeHtml(s.profile)} · ${escapeHtml(s.procedure)}</strong><span class="muted">${count} of ${s.steps.length} completed</span></div><progress value="${count}" max="${s.steps.length}"></progress>
 ${step?`<div class="step"><div class="muted">STEP ${s.index+1} OF ${s.steps.length}</div><h1>${escapeHtml(step.title)}</h1><p>${escapeHtml(step.description)}</p>${step.completedAt?`<p class="muted">Completed ${date(step.completedAt)}</p>`:""}</div>${step.kind==="focus"?focusButtons(step):step.kind==="tilt"?tiltButtons(step):`<button class="primary big" data-action="complete">${step.completedAt?"✓ Completed — Continue":"OK — Completed"}</button>`}<div class="row"><button data-action="back" ${s.index===0?"disabled":""}>Back</button><button data-action="toggle-list">${showList?"Hide checklist":"View checklist"}</button></div>`:`<div class="step"><h1>Checklist complete</h1><p>All steps acknowledged.</p></div><label>Session notes<textarea id="session-notes"></textarea></label><button class="primary big" data-action="finish">Save session</button><button data-action="back">Back</button>`}
 ${showList?`<ol>${s.steps.map((x,i)=>`<li class="${x.completedAt?"completed":i===s.index?"current":""}">${escapeHtml(x.title)}</li>`).join("")}</ol>`:""}</div><div class="row"><button class="quiet" data-action="restart">Start Over</button><button class="quiet" data-action="cancel">End session early</button></div><p class="muted">Progress is saved on this device after every step.</p>`;
}
function renderEditor(){
 const list=state.profiles[profileIndex][procedure];
 app.innerHTML=`<div class="card"><h1>Edit checklists</h1>${selector()}<p class="muted">Review and customize the starter procedures for each equipment profile.</p><div id="items">${list.map((s,i)=>`<div class="editor-item stack"><label>Step ${i+1}<input data-field="title" data-index="${i}" value="${escapeHtml(s.title)}"></label>${s.kind==="focus"?"<p class=\"muted\">This step lets you choose NINA or SharpCap during the session.</p>":""}<label>Instructions<textarea data-field="description" data-index="${i}">${escapeHtml(s.description)}</textarea></label><div class="row"><button data-action="up" data-index="${i}" ${i===0?"disabled":""}>↑ Move up</button><button data-action="down" data-index="${i}" ${i===list.length-1?"disabled":""}>↓ Move down</button><button data-action="remove" data-index="${i}">Delete</button></div></div>`).join("")}</div><div class="row"><button data-action="add">+ Add step</button><button class="primary" data-action="save-editor">Save changes</button></div></div>`;
}
function renderHistory(){
 app.innerHTML=`<div class="card"><h1>Session history</h1>${state.history.length?state.history.slice().reverse().map(s=>`<details class="history-item"><summary>${escapeHtml(s.profile)} · ${escapeHtml(s.procedure)} · ${date(s.endedAt)} — ${s.steps.filter(x=>x.completedAt).length}/${s.steps.length}</summary><p>${escapeHtml(s.notes||"")}</p><ol>${s.steps.map(x=>`<li>${escapeHtml(x.title)} — ${x.completedAt?date(x.completedAt):"Incomplete"}</li>`).join("")}</ol></details>`).join(""):"<p class='muted'>Completed sessions will appear here.</p>"}</div>`;
}
function renderSettings(){
 app.innerHTML=`<div class="card stack"><h1>Settings</h1><h2>Equipment profiles</h2>${state.profiles.map((p,i)=>`<div class="row"><input aria-label="Profile name" data-profile-name="${i}" value="${escapeHtml(p.name)}"><button data-action="rename" data-index="${i}">Save name</button></div>`).join("")}<button data-action="new-profile">+ Add profile</button><h2>Backup and transfer</h2><button data-action="export">Export backup</button><label>Restore backup<input type="file" id="import" accept="application/json,.json"></label><p class="muted">Backups include checklists, active progress and session history. Restore replaces this device's current data.</p></div>`;
}
function readEditor(){
 if(view!=="editor")return;
 const list=state.profiles[profileIndex][procedure];
 app.querySelectorAll("[data-field]").forEach(el=>list[Number(el.dataset.index)][el.dataset.field]=el.value);
 save();
}
function finish(notes){
 const s=state.active;
 state.history.push({...s,endedAt:new Date().toISOString(),notes});
 state.active=null;showList=false;save();render();
}
function validBackup(data){
 const validStep=x=>x&&typeof x.title==="string"&&typeof x.description==="string";
 const validSession=s=>s&&typeof s.profile==="string"&&["startup","shutdown"].includes(s.procedure)&&Array.isArray(s.steps)&&s.steps.every(validStep);
 return data&&Array.isArray(data.profiles)&&data.profiles.length>0&&data.profiles.every(p=>typeof p.name==="string"&&["startup","shutdown"].every(k=>Array.isArray(p[k])&&p[k].every(validStep)))&&Array.isArray(data.history)&&data.history.every(validSession)&&(data.active===null||validSession(data.active)&&Number.isInteger(data.active.index)&&data.active.index>=0&&data.active.index<=data.active.steps.length);
}
document.querySelector("#night").addEventListener("click",()=>{state.night=!state.night;save();setNight();});
document.querySelector("nav").addEventListener("click",e=>{const b=e.target.closest("[data-view]");if(!b)return;readEditor();view=b.dataset.view;render();});
app.addEventListener("change",async e=>{
 const t=e.target;
 if(t.id==="profile"||t.id==="procedure"){readEditor();if(t.id==="profile")profileIndex=Number(t.value);else procedure=t.value;render();}
 if(t.dataset.field)readEditor();
 if(t.id==="import"&&t.files[0]){
  try{const data=JSON.parse(await t.files[0].text());if(!validBackup(data))throw Error("Invalid backup");if(confirm("Replace current checklists and history with this backup?")){state=data;migrateProcedures(state);profileIndex=0;save();render();}}
  catch(err){alert("Could not restore backup: "+err.message);}
 }
});
app.addEventListener("click",e=>{
 const b=e.target.closest("[data-action]");if(!b)return;
 const action=b.dataset.action,i=Number(b.dataset.index);
 if(view==="editor")readEditor();
 const list=state.profiles[profileIndex][procedure];
 const s=state.active;
 switch(action){
 case "start":
  if(!list.length||list.some(x=>!x.title.trim())){alert("Add a title for every checklist step before starting.");return;}
  state.active={profile:state.profiles[profileIndex].name,procedure,startedAt:new Date().toISOString(),index:0,steps:list.map(x=>({...x,completedAt:null}))};break;
 case "choose-focus":if(!chooseFocus(s,b.dataset.path))return;break;
 case "tilt-acceptable":if(!resolveTilt(s,"acceptable"))return;break;
 case "tilt-repeat":if(!resolveTilt(s,"repeat"))return;break;
 case "complete":if(s.steps[s.index].kind==="focus"||s.steps[s.index].kind==="tilt"&&!s.steps[s.index].completedAt)return;if(!s.steps[s.index].completedAt)s.steps[s.index].completedAt=new Date().toISOString();s.index++;break;
 case "back":if(s.index>0)s.index--;break;
 case "toggle-list":showList=!showList;break;
 case "finish":finish(document.querySelector("#session-notes").value);return;
 case "restart":
  if(!confirm("Start over from step 1? Current session progress will be cleared."))return;
  s.index=0;
  s.startedAt=new Date().toISOString();
  s.steps=s.steps.filter(step=>!step.focusBranch&&!step.tiltLoop);
  s.steps.forEach(step=>{step.completedAt=null;delete step.focusChoice;delete step.tiltChoice;});
  showList=false;
  break;
 case "cancel":if(confirm("End this session and save its partial progress to history?"))finish("Session ended early.");return;
 case "add":list.push({title:"New step",description:""});break;
 case "remove":if(confirm("Delete this step?"))list.splice(i,1);break;
 case "up":if(i>0)[list[i-1],list[i]]=[list[i],list[i-1]];break;
 case "down":if(i<list.length-1)[list[i+1],list[i]]=[list[i],list[i+1]];break;
 case "save-editor":break;
 case "rename":{const name=app.querySelector(`[data-profile-name="${i}"]`).value.trim();if(!name){alert("Enter a profile name.");return;}state.profiles[i].name=name;break;}
 case "new-profile":{const name=prompt("Equipment profile name");if(!name?.trim())return;state.profiles.push({name:name.trim(),startup:steps(startup),shutdown:steps(shutdown)});break;}
 case "export":{const url=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download="astrophotography-backup.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return;}
 }
 save();render();
});
render();
if("serviceWorker" in navigator){navigator.serviceWorker.register("sw.js").catch(console.warn);}
