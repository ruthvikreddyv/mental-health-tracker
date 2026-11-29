/* Mental Health Detector — personal, non-diagnostic mood check-in. */
(() => {
  "use strict";
  const bridge = window.MHDMoodBridge, root = document.getElementById("mhd-mood-survey");
  if (!bridge || !root) return;
  const $ = id => document.getElementById(id);
  const state = {mode:"quick",step:0,answers:{},safety:null,saving:false};
  const bank = {
    mood:["How would you describe your mood right now?","Choose the closest description.","scale",["Very low","A little low","In between","Quite good","Very good"]],
    feelings:["Which feelings are closest to yours?","Choose up to four, or skip.","multi",["Calm","Content","Hopeful","Excited","Tired","Sad","Anxious","Overwhelmed","Frustrated","Lonely","Uncertain","Grateful"]],
    energy:["How much energy do you have?","Energy and mood can be different.","scale",["Very little","Low","In between","Quite a bit","Lots of energy"]],
    sleep:["How was your most recent sleep?","The closest answer is enough.","single",["Restful","Mostly okay","Interrupted","Too little","More than usual"]],
    stress:["How much pressure are you feeling?","There is no right or wrong rating.","scale",["Very little","A little","Moderate","Quite a lot","A great deal"]],
    connection:["How connected do you feel to other people?","That could mean anyone important to you.","scale",["Not at all","A little","In between","Mostly","Very connected"]],
    focus:["How easy has it been to concentrate?","Think about everyday things, not productivity.","scale",["Very hard","Hard","Mixed","Mostly okay","Easy"]],
    motivation:["How easy has it been to get started?","Starting can take extra effort some days.","scale",["Very hard","Hard","Mixed","Mostly okay","Easy"]],
    body:["Have you noticed any physical signs?","Optional. Choose up to four.","multi",["Muscle tension","Restlessness","Headache","Feeling relaxed","Appetite changes","Physical fatigue","Comfortable","No change"]],
    factors:["What might be influencing today?","You may choose more than one.","multi",["Work or study","Family","Friendships","Health or sleep","Money worries","Daily routines","Something positive","Not sure"]],
    perspective:["What stood out most today?","Your mood helps select this question.","single",[]],
    need:["What would help you right now?","Choose up to four. You know your needs best.","multi",["A little rest","Go outside","Talk to someone","Quiet time","Food or water","A small task","Music or creativity","Professional support","Nothing specific"]],
    something_good:["Was there a moment worth remembering?","A small moment counts. Optional.","text",[]],
    tomorrow:["What would you welcome more of tomorrow?","No need to commit to anything.","single",["Rest","Connection","Structure","Enjoyment","Time alone","Not sure yet"]],
    safety:["Do you feel safe right now?","Optional. Your answer is never saved.","safety",["Yes","Not sure","No","Prefer not to say"]],
    note:["Anything else you would like to remember?","Optional, up to 500 characters.","text",[]]
  };
  const quick = ["mood","feelings","energy","sleep","stress","factors","perspective","need","note"];
  const deep = ["mood","feelings","energy","sleep","stress","connection","focus","motivation","body","factors","perspective","need","something_good","tomorrow","safety","note"];
  const steps = () => state.mode === "quick" ? quick : deep;
  const current = () => steps()[state.step];
  const error = message => {$("mhd-save-error").textContent = message; $("mhd-save-error").classList.remove("hidden");};
  const clearError = () => $("mhd-save-error").classList.add("hidden");
  function question(key) {
    if (key !== "perspective") return bank[key];
    if (state.answers.mood <= 2) return ["What has felt hardest today?","You can notice it without solving it.","single",["Too much to do","Uncertainty","Feeling alone","Feeling misunderstood","Something else","Hard to say"]];
    if (state.answers.mood >= 4) return ["What contributed to this positive feeling?","What would you like to remember?","single",["Time with people","Progress","Rest","Something enjoyable","Being outdoors","Not sure"]];
    return ["What has stood out today?","Mixed feelings are welcome here too.","single",["A difficult moment","A pleasant moment","An unexpected change","Uncertainty","A mix of things","Not sure"]];
  }
  function draw() {
    clearError();
    const id = current(), [title,subtitle,type,choices] = question(id), answer = state.answers[id];
    $("mhd-step-label").textContent = "Question " + (state.step + 1) + " of " + steps().length;
    $("mhd-completion").textContent = state.mode === "quick" ? "Quick check-in · optional prompts can be skipped" : "Explore more · optional prompts can be skipped";
    $("mhd-progress-fill").style.width = Math.round(100 * (state.step + 1) / steps().length) + "%";
    $("mhd-step-kicker").textContent = id === "safety" ? "OPTIONAL SAFETY CHECK" : id === "perspective" ? "PERSONALIZED FOR YOU" : "YOUR MOOD, YOUR WAY";
    $("mhd-step-title").textContent = title;
    $("mhd-step-description").textContent = subtitle;
    const options = $("mhd-step-options"); options.replaceChildren();
    $("mhd-step-text").classList.toggle("hidden",type !== "text");
    if (type === "text") {
      $("mhd-step-text").value = answer || "";
      $("mhd-step-text").placeholder = id === "note" ? "I want to remember…" : "A small moment was…";
    } else choices.forEach((label,i) => {
      const value = type === "scale" ? i+1 : label;
      const selected = type === "multi" ? (Array.isArray(answer) && answer.includes(value)) : answer === value;
      const button = document.createElement("button");button.type="button";button.className="mhd-answer";
      button.setAttribute("aria-pressed",String(selected));
      const mark = document.createElement("span");mark.className="mhd-answer-mark";mark.textContent=selected?"✓":type==="scale"?String(i+1):"+";
      const text = document.createElement("span");text.textContent=label;button.append(mark,text);
      button.addEventListener("click",()=>{
        if(type==="multi") {
          const arr=Array.isArray(state.answers[id])?[...state.answers[id]]:[];
          if(arr.includes(value)) state.answers[id]=arr.filter(v=>v!==value);
          else if(arr.length===4) {bridge.notify("You can select up to four options.");return;}
          else {arr.push(value);state.answers[id]=arr;}
        } else state.answers[id]=value;
        if(id==="mood") delete state.answers.perspective;
        if(id==="safety") state.safety=value;
        draw();
      });options.append(button);
    });
    $("mhd-safety-resources").classList.toggle("hidden",!(id==="safety" && ["No","Not sure"].includes(state.safety)));
    $("mhd-prev").classList.toggle("hidden",state.step===0);
    $("mhd-skip").classList.toggle("hidden",id==="mood" || state.step===steps().length-1);
    $("mhd-next").classList.toggle("hidden",state.step===steps().length-1);
    $("mhd-save").classList.toggle("hidden",state.step!==steps().length-1);
    document.querySelectorAll("[data-mhd-depth]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.mhdDepth===state.mode)));
  }
  function forward() {
    const key=current();
    if (key==="mood" && !Number.isInteger(state.answers.mood)) {error("Choose your overall mood before continuing.");return;}
    if (question(key)[2]==="text") state.answers[key]=$("mhd-step-text").value.trim().slice(0,500);
    if (state.step<steps().length-1) {state.step++;draw();}
  }
  document.querySelectorAll("[data-mhd-depth]").forEach(btn=>btn.addEventListener("click",()=>{if(state.saving)return;state.mode=btn.dataset.mhdDepth;state.step=0;draw();}));
  $("mhd-prev").addEventListener("click",()=>{
    if(!state.step)return;const key=current();if(question(key)[2]==="text")state.answers[key]=$("mhd-step-text").value.trim().slice(0,500);
    state.step--;draw();
  });
  $("mhd-skip").addEventListener("click",()=>{if(current()!=="mood")delete state.answers[current()];forward();});
  $("mhd-next").addEventListener("click",forward);
  $("mhd-step-text").addEventListener("input",()=>{state.answers[current()]=$("mhd-step-text").value.slice(0,500);});
  function insight(mood,a) {
    let message=mood<=2?"You described a difficult day. It is okay to take things one step at a time.":mood===3?"You described mixed or neutral feelings. You don't need a perfect label.":"You described a more positive day. Notice what may have contributed.";
    if(a.stress>=4)message+=" You mentioned high pressure; a pause or trusted conversation might be helpful.";
    if(a.energy<=2)message+=" You mentioned low energy; rest may help if it is available.";
    if(a.need?.length)message+=" You selected "+a.need.slice(0,2).join(" and ")+".";
    return message+" This reflects your answers only, not a diagnosis.";
  }
  $("mhd-save").addEventListener("click",async()=>{
    if(state.saving)return;
    const id=current();if(question(id)[2]==="text")state.answers[id]=$("mhd-step-text").value.trim().slice(0,500);
    const mood=state.answers.mood;
    if(!Number.isInteger(mood)||mood<1||mood>5){error("Choose your mood to save your check-in.");return;}
    const answers={version:2,mode:state.mode};
    for(const key of steps()) {
      if(key==="mood"||key==="safety")continue;
      const val=state.answers[key];if(val!==undefined&&val!==null&&val!==""&&(!Array.isArray(val)||val.length))answers[key]=val;
    }
    state.saving=true;$("mhd-save").disabled=true;clearError();
    try{
      await bridge.save(mood,answers);
      const result=$("mhd-result");result.replaceChildren();
      const heading=document.createElement("h3");heading.textContent="Your mood check-in is saved.";
      const text=document.createElement("p");text.textContent=insight(mood,answers);
      const mode=document.createElement("p");mode.className="muted";mode.textContent=bridge.isAccount()?"Saved to your private account.":"Saved in this browser only (not encrypted).";
      const action=document.createElement("button");action.className="btn btn-primary";action.type="button";action.textContent="View my mood history →";action.addEventListener("click",()=>bridge.showView("insights"));
      result.append(heading,text,mode);
      if(["No","Not sure"].includes(state.safety)){const warning=document.createElement("p");warning.className="notice urgent";warning.textContent="If you may be in immediate danger, contact local emergency services or go to the nearest emergency department. Consider asking someone trusted to stay with you.";result.append(warning);}
      result.append(action);result.classList.remove("hidden");
      state.step=0;state.answers={};state.safety=null;draw();result.scrollIntoView({behavior:"smooth",block:"nearest"});
      bridge.notify("Mood check-in saved.");
    }catch(e){error(e?.message||"Unable to save this check-in.");}
    finally{state.saving=false;$("mhd-save").disabled=false;}
  });
  const displayDate=item=>new Date(item.at||item.created_at).toLocaleDateString(undefined,{month:"short",day:"numeric"});
  function updateHistory() {
    const items=bridge.getRecords(),chart=$("mhd-mood-chart"),history=$("mhd-mood-recent"),tip=$("mhd-personal-tip");
    chart.replaceChildren();history.replaceChildren();
    if(!items.length){const text=document.createElement("p");text.className="muted";text.textContent="Your saved mood check-ins will appear here.";chart.append(text);return;}
    for(const item of items.slice(0,12).reverse()){
      const container=document.createElement("div");container.className="mhd-chart-day";
      const bar=document.createElement("div");bar.className="mhd-chart-bar";bar.style.height=(Number(item.mood)*20)+"%";bar.setAttribute("aria-label",displayDate(item)+": mood "+item.mood+"/5");
      const label=document.createElement("span");label.textContent=displayDate(item);container.append(bar,label);chart.append(container);
    }
    for(const item of items.slice(0,6)){
      const row=document.createElement("div");row.className="mhd-history-row";
      const content=document.createElement("div"),title=document.createElement("strong"),subtitle=document.createElement("small");
      title.textContent=displayDate(item)+" · Mood "+item.mood+"/5";
      const a=item.answers||{};subtitle.textContent=[a.feelings?.slice(0,2).join(", "),a.stress?"Pressure "+a.stress+"/5":null,a.energy?"Energy "+a.energy+"/5":null].filter(Boolean).join(" · ")||"Personal reflection";
      content.append(title,subtitle);
      const remove=document.createElement("button");remove.type="button";remove.className="mhd-delete";remove.textContent="Delete";
      remove.addEventListener("click",async()=>{if(!confirm("Delete this mood check-in permanently?"))return;remove.disabled=true;try{await bridge.remove(item.id);bridge.notify("Mood check-in deleted.");}catch(e){bridge.notify(e.message||"Unable to delete.");remove.disabled=false;}});
      row.append(content,remove);history.append(row);
    }
    if(tip)tip.textContent=insight(items[0].mood,items[0].answers||{});
  }
  document.addEventListener("mhd:moods-updated",updateHistory);
  draw();updateHistory();
})();
