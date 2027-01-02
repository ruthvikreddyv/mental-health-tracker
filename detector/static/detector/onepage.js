/* MoodNest · a single-page, local-first reflection space.
   This script makes no network requests and sends no mood or journal data to a server. */
(() => {
  'use strict';
  const STORAGE_KEY = 'mental_health_detector_local_v1';
  const LEGACY_KEY = 'mindful_space_private_demo_v2';
  const MAX_RECORDS = 250;
  const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel('moodnest-data') : null;
  let database;
  const $ = id => document.getElementById(id);
  const blank = () => ({ version: 1, checkins: [], journals: [] });
  const moodNames = ['', 'Struggling', 'Low', 'Okay', 'Good', 'Great'];
  const moodReplies = {
    1: 'That sounds like a lot to carry. You can take this one small step at a time.',
    2: 'Thank you for noticing how you feel. You deserve a little softness today.',
    3: 'An in-between day is still worth noticing. There is no right way to feel.',
    4: 'It is good to notice your steadier moments, too.',
    5: 'That sounds lovely. Take a moment to enjoy what feels good.'
  };
  const prompts = [
    { id: 'influence', title: 'What has shaped your day?', hint: 'Choose the closest fit. You can always skip.', options: ['Work or studies','Someone in my life','Rest or sleep','Health or energy','A personal situation','Nothing in particular'] },
    { id: 'energy', title: 'How has your energy been?', hint: 'Think about the way your body and mind feel.', options: ['Running low','A little tired','Somewhere in the middle','Feeling energized'] },
    { id: 'sleep', title: 'How was your rest?', hint: 'Rest can influence how our days feel.', options: ['Not enough','Restless','It was okay','I rested well'] },
    { id: 'stress', title: 'How much pressure have you felt?', hint: 'There is no score to achieve here.', options: ['Quite a lot','Some pressure','Only a little','Not much at all'] },
    { id: 'connection', title: 'Have you felt connected to others?', hint: 'Connection can take many forms.', options: ['A little alone','Somewhat disconnected','Fairly connected','Close to people'] },
    { id: 'support', title: 'What might help you right now?', hint: 'One small thing is enough.', options: ['Some quiet time','Talking to someone','A short walk or stretch','A little structure','Doing something enjoyable','I am not sure yet'] }
  ];
  const tailored = {
    low: { id: 'personal', title: 'What feels most difficult at the moment?', hint: 'Only share what feels comfortable.', options: ['Too many responsibilities','Feeling overwhelmed','Not enough rest','A difficult interaction','Feeling uncertain','I would rather not say'] },
    neutral: { id: 'personal', title: 'What would make today feel a little easier?', hint: 'You can start with something small.', options: ['A break','A clearer plan','More connection','A change of scenery','Some encouragement','I do not know yet'] },
    high: { id: 'personal', title: 'What is helping things feel good?', hint: 'Noticing the good can be meaningful, too.', options: ['Good company','A small achievement','Time to myself','Something exciting','Rest and recovery','I am not sure'] }
  };
  let data = blank(), selectedMood = null, wizardQuestions = [], wizardIndex = 0, answers = {}, toastTimer = null;
  let breathingTimer = null, breathElapsed = 0, breathDuration = 60, breathPaused = false, savingCheckin = false, showAllEntries = false;
  const scrollToEl = id => { const el = $(id); if (el) el.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); };
  const humanDate = date => { const d = new Date(date); return Number.isFinite(d.getTime()) ? d.toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'}) : 'Earlier'; };
  const dateKey = date => { const d = new Date(date); return Number.isFinite(d.getTime()) ? `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}` : ''; };
  const id = () => (globalThis.crypto && crypto.randomUUID) ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2,10)}`;
  const notify = message => { const el = $('toast'); if (!el) return; el.textContent = message; el.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, 3000); };
  function normalize(raw) {
    const out = blank();
    if (raw && typeof raw === 'object') {
      if (Array.isArray(raw.checkins)) out.checkins = raw.checkins.filter(x=>x && Number.isInteger(Number(x.mood)) && Number(x.mood) >= 1 && Number(x.mood) <= 5 && x.at).slice(0,MAX_RECORDS).map(x=>({id: String(x.id||id()), mood: Number(x.mood), at:String(x.at), answers: x.answers && typeof x.answers==='object' && !Array.isArray(x.answers)?x.answers:{}}));
      if (Array.isArray(raw.journals)) out.journals = raw.journals.filter(x=>x && typeof x.text === 'string' && x.text.trim()).slice(0,MAX_RECORDS).map(x=>({id:String(x.id||id()), text:x.text.slice(0,2000), at:String(x.at||x.created_at||new Date().toISOString())}));
    }
    return out;
  }
  function openDatabase() {
    if (!database) {
      database = new Promise((resolve, reject) => {
        const request = indexedDB.open('moodnest-local', 1);
        request.onupgradeneeded = () => request.result.createObjectStore('private-data');
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      }).catch(error => { database = undefined; throw error; });
    }
    return database;
  }
  function readPreviousData() {
    const current = localStorage.getItem(STORAGE_KEY);
    if (current !== null) return normalize(JSON.parse(current));
    const legacy = localStorage.getItem(LEGACY_KEY);
    return legacy === null ? blank() : normalize({ journals: JSON.parse(legacy).journals });
  }
  async function updateStoredData(change) {
    const db = await openDatabase();
    const next = await new Promise((resolve, reject) => {
      // IndexedDB serializes read/write transactions for this store across tabs.
      const tx = db.transaction('private-data', 'readwrite');
      const store = tx.objectStore('private-data');
      const request = store.get('records');
      let result, cause;
      tx.oncomplete = () => resolve(result);
      tx.onabort = () => reject(cause || tx.error);
      request.onsuccess = () => {
        try {
          const current = request.result === undefined ? readPreviousData() : normalize(request.result);
          result = change ? normalize(change(current)) : current;
          if (change || request.result === undefined) store.put(result, 'records');
        } catch (error) {
          cause = error;
          tx.abort();
        }
      };
    });
    // Remove older copies only after their replacement has committed.
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(LEGACY_KEY);
    } catch {
      const status = $('save-status');
      if (status) status.textContent = 'Older browser storage could not be cleared';
    }
    return next;
  }
  async function saveChange(change) {
    try {
      data = await updateStoredData(change);
      channel?.postMessage('changed');
      return true;
    } catch {
      const status = $('save-status');
      if (status) status.textContent = 'Local saving unavailable';
      notify('Unable to save on this device. Check browser storage permissions.');
      return false;
    }
  }
  async function refreshSavedData() {
    try {
      data = await updateStoredData();
      renderEntries();
      renderInsights();
    } catch {
      const status = $('save-status');
      if (status) status.textContent = 'Unable to read saved data on this device';
    }
  }
  function refreshWeek(){
    const today=new Date();
    $('today').textContent=today.toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'});
    const strip=$('days');
    strip.replaceChildren();
    $('week-detail').textContent='Select a day to see your check-ins.';
    for(let n=6;n>=0;n--){
      const day=new Date(today);
      day.setDate(today.getDate()-n);
      const key=dateKey(day);
      const entries=data.checkins.filter(item=>dateKey(item.at)===key);
      const button=document.createElement('button');
      button.type='button';
      button.textContent=day.toLocaleDateString(undefined,{weekday:'short'});
      const badge=document.createElement('span');
      badge.textContent=day.getDate();
      button.append(badge);
      if(entries.length) badge.style.background=['','#dbcbff','#bce1ff','#d9f5b7','#ffcabd','#ffdf89'][entries[0].mood];
      if(!n) button.setAttribute('aria-current','date');
      button.setAttribute('aria-label',humanDate(day)+', '+entries.length+' check-ins');
      button.setAttribute('aria-pressed','false');
      button.onclick=()=>{
        for(const sibling of strip.children) sibling.setAttribute('aria-pressed',String(sibling===button));
        $('week-detail').textContent=dayReport(key);
      };
      strip.append(button);
    }
  }
  function dayReport(key){
    const list=data.checkins.filter(item=>dateKey(item.at)===key);
    if(!list.length)return 'No check-ins on this day.';
    return list.map(({at,mood,answers:a})=>[
      new Date(at).toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'}),
      moodNames[mood],a.feelings,a.context,a.influence,a.energy,a.support
    ].filter(x=>typeof x==='string' && x).join(' · ')).join('\n');
  }
  function collectTags(){
    for(const group of $('tag-groups').children){
      const selected=Array.from(group.querySelectorAll('[aria-pressed="true"]'),el=>el.textContent);
      if(selected.length) answers[group.dataset.name]=selected.join(', ');
    }
  }
  function offerTags(value){
    const feelings=[
      [],['Overwhelmed','Scared','Lonely','Angry','Numb'],['Tired','Sad','Worried','Frustrated','Disappointed'],
      ['Calm','Unsure','Bored','Curious','Distracted'],['Content','Hopeful','Grateful','Proud','Relaxed'],
      ['Excited','Joyful','Energised','Loved','Inspired']
    ];
    $('tag-groups').replaceChildren();
    for(const [name,label,words] of [
      ['feelings','More specifically',feelings[value]],
      ['context','What’s on your mind?',['Work','Studies','Friends','Family','Sleep','Health','Exercise','Time alone']]
    ]){
      const group=document.createElement('fieldset');
      group.dataset.name=name;
      const legend=document.createElement('legend');
      legend.textContent=label+' · optional';
      group.append(legend);
      for(const word of words){
        const tag=document.createElement('button');
        tag.type='button';tag.textContent=word;
        tag.setAttribute('aria-pressed','false');
        tag.onclick=()=>tag.setAttribute('aria-pressed',String(tag.getAttribute('aria-pressed')!=='true'));
        group.append(tag);
      }
      $('tag-groups').append(group);
    }
  }
  function moodButton(value) {
    offerTags(value);
    selectedMood = value;
    document.querySelectorAll('[data-mood]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.mood)===value)));
    $('mood-response').textContent = moodReplies[value];
    $('mood-next').classList.remove('hidden');
    $('wizard').classList.add('hidden');
    $('checkin-result').classList.add('hidden');
  }
  function begin() {
    if (!selectedMood) { notify('Choose how you feel to begin.'); return; }
    wizardQuestions = [tailored[selectedMood<=2?'low':selectedMood>=4?'high':'neutral'],...prompts];
    wizardIndex=0; answers={};
    $('mood-next').classList.add('hidden');
    $('checkin-result').classList.add('hidden');$('wizard').classList.remove('hidden'); renderQuestion();scrollToEl('wizard');
  }
  function renderQuestion() {
    const q = wizardQuestions[wizardIndex]; if(!q)return;
    $('wizard-step-label').textContent=`QUESTION ${wizardIndex+1} OF ${wizardQuestions.length}`;
    $('question-title').textContent=q.title; $('question-hint').textContent=q.hint;
    const pct=Math.round((wizardIndex/wizardQuestions.length)*100);
    $('wizard-progress').setAttribute('aria-valuenow',String(pct)); $('wizard-progress-fill').style.width=`${pct}%`;
    const holder=$('answer-options');holder.replaceChildren();
    q.options.forEach(option=>{
      const b=document.createElement('button');b.type='button';b.className='answer-option';b.setAttribute('aria-pressed',String(answers[q.id]===option));
      const label=document.createElement('span');label.textContent=option;const dot=document.createElement('span');dot.className='answer-dot';dot.setAttribute('aria-hidden','true');b.append(label,dot);
      b.addEventListener('click',()=>{answers[q.id]=option;holder.querySelectorAll('button').forEach(el=>el.setAttribute('aria-pressed',String(el===b)));});holder.append(b);
    });
    $('wizard-back').disabled=wizardIndex===0;
    $('wizard-next').textContent=wizardIndex===wizardQuestions.length-1?'Save my check-in ✓':'Next →';
  }
  async function finishCheckin() {
    if (savingCheckin) return;
    savingCheckin = true;
    collectTags();
    const entry={id:id(),mood:selectedMood,at:new Date().toISOString(),answers:{...answers}};
    const saved = await saveChange(current => ({ ...current, checkins: [entry, ...current.checkins] }));
    savingCheckin = false;
    if (!saved) return;
    $('mood-next').classList.add('hidden');
    window.dispatchEvent(new CustomEvent('mhd:checkin-complete',{detail:{mood:entry.mood,answers:entry.answers}}));
    $('wizard').classList.add('hidden');$('checkin-result').classList.remove('hidden');
    $('result-heading').textContent=entry.mood<=2?'Thank you for being here today.':entry.mood===3?'An honest moment matters.':'Hold on to this moment.';
    $('result-copy').textContent=moodReplies[entry.mood]+' Your feelings can shift; this is only a snapshot of today.';
    const holder=$('result-tags');holder.replaceChildren();
    [moodNames[entry.mood],entry.answers.feelings,entry.answers.context,entry.answers.support,entry.answers.influence].filter(Boolean).forEach(t=>{const span=document.createElement('span');span.textContent=t;holder.append(span);});
    renderInsights();notify('Your check-in was saved on this device.');scrollToEl('checkin-result');
  }
  function advance(skip=false) {
    if(!wizardQuestions.length) return;
    if(skip) delete answers[wizardQuestions[wizardIndex].id];
    if(wizardIndex<wizardQuestions.length-1){wizardIndex++;renderQuestion();}else finishCheckin();
  }
  function renderEntries() {
    const holder=$('entry-list');holder.replaceChildren();
    $('entry-count').textContent=`${data.journals.length} saved`;
    const query=($('journal-search')?.value||'').trim().toLocaleLowerCase();
    const visible=data.journals.filter(e=>e.text.toLocaleLowerCase().includes(query));
    if(!visible.length){const showButton=$('show-all-entries');if(showButton)showButton.classList.add('hidden');const p=document.createElement('p');p.className='empty-state';p.textContent=query?'No reflections match your search.':'Your reflections will appear here after you save one.';holder.append(p);return;}
    visible.slice(0,showAllEntries?MAX_RECORDS:6).forEach(entry=>{
      const card=document.createElement('article');card.className='entry';const top=document.createElement('div');top.className='entry-top';
      const time=document.createElement('time');time.dateTime=entry.at;time.textContent=humanDate(entry.at);
      const del=document.createElement('button');del.type='button';del.textContent='Delete';del.setAttribute('aria-label','Delete reflection from '+humanDate(entry.at));
      del.addEventListener('click', async () => {
        if (!window.confirm('Delete this reflection from this device?')) return;
        if (await saveChange(current => ({ ...current, journals: current.journals.filter(x => x.id !== entry.id) }))) {
          renderEntries();
          renderInsights();
          notify('Reflection deleted.');
        }
      });
      top.append(time,del);const text=document.createElement('p');text.textContent=entry.text;card.append(top,text);holder.append(card);
    });
    const showButton=$('show-all-entries');
    if(showButton){showButton.classList.toggle('hidden',visible.length<=6);showButton.textContent=showAllEntries?'Show fewer reflections ↑':'Show all reflections ↓';}
  }
  function renderInsights() {
    refreshWeek();
    $('day-detail').textContent='Choose a day to revisit your check-ins.';
    $('insights-total').textContent=String(data.checkins.length);
    const holder=$('mood-chart');holder.replaceChildren();
    const days=[];for(let offset=6;offset>=0;offset--){const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()-offset);days.push(d);}
    let activeDays=0;
    days.forEach(day=>{
      const key=dateKey(day), found=data.checkins.filter(c=>dateKey(c.at)===key).sort((a,b)=>b.at.localeCompare(a.at))[0];if(found)activeDays++;
      const col=document.createElement('button');col.type='button';col.className='chart-day';col.dataset.day=key;col.setAttribute('aria-pressed','false');col.setAttribute('aria-label',found?`${humanDate(day)}: ${moodNames[found.mood]}`:`${humanDate(day)}: no recorded check-in`);const track=document.createElement('div');track.className='chart-bar-track';const bar=document.createElement('span');bar.className='chart-bar';bar.style.height=found?`${Number(found.mood)*20}%`:'0%';track.append(bar);
      const label=document.createElement('small');label.textContent=day.toLocaleDateString(undefined,{weekday:'short'}).slice(0,2);
      col.title=found?`${day.toLocaleDateString()}: ${moodNames[Number(found.mood)]}`:`${day.toLocaleDateString()}: no check-in`;
      col.append(track,label);holder.append(col);
    });
    holder.setAttribute('aria-label',`Mood check-ins over the last seven days. ${activeDays} days have a saved mood.`);
    $('trend-caption').textContent=activeDays?`You checked in on ${activeDays} of the past 7 days.`:'Your first check-in will begin your story.';
  }
  async function writeJournal() {
    const textarea=$('journal-text'), text=textarea.value.trim();
    if(!text){$('journal-feedback').textContent='Write a word or two before saving.';textarea.focus();return;}
    const entry={id:id(),text:text.slice(0,2000),at:new Date().toISOString()};
    const button = $('save-entry');
    button.disabled = true;
    const saved = await saveChange(current => ({ ...current, journals: [entry, ...current.journals] }));
    button.disabled = false;
    if (!saved) return;
    if (textarea.value.trim() === text) {
      textarea.value = '';
      $('char-count').textContent = '0 / 2,000';
    }
    $('journal-feedback').textContent = 'Your reflection is saved on this device.';
    renderEntries();window.dispatchEvent(new Event('mhd:journal-saved'));notify('Reflection saved.');
  }
  function exportData() {
    const blob=new Blob([JSON.stringify({...data,exported_at:new Date().toISOString()},null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob), link=document.createElement('a');link.href=url;link.download='moodnest-data.json';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);notify('Your data file is ready.');
  }
  async function clearData() {
    if(!window.confirm('Delete ALL check-ins and reflections from this browser? This cannot be undone. Export a copy first if you want to keep them.'))return;
    if (!await saveChange(blank)) return;
    selectedMood=null;document.querySelectorAll('[data-mood]').forEach(b=>b.setAttribute('aria-pressed','false'));$('mood-next').classList.add('hidden');$('wizard').classList.add('hidden');$('checkin-result').classList.add('hidden');$('journal-text').value='';$('char-count').textContent='0 / 2,000';renderEntries();renderInsights();window.dispatchEvent(new Event('mhd:data-cleared'));notify('Your saved data was deleted from this browser.');
  }
  function updateBreath() {
    if(breathElapsed>=breathDuration){stopBreathing(true);return;}
    const phase=breathElapsed%10, inhale=phase<4;const circle=$('breath-circle');circle.classList.toggle('is-inhaling',inhale);
    $('breath-text').textContent=inhale?'Breathe in':'Breathe out';$('breath-counter').textContent=`${breathDuration-breathElapsed} seconds remaining`;
  }
  function stopBreathing(finished=false) {
    if(breathingTimer!==null) clearInterval(breathingTimer);breathingTimer=null;$('breath-circle').classList.remove('is-inhaling','is-paused');
    $('breath-text').textContent=finished?'Well done.':'Take a moment';$('breath-counter').textContent=finished?'You made space for yourself.':'A gentle reset';
    $('breath-toggle').classList.remove('hidden');$('breath-stop').classList.add('hidden');$('breath-pause').classList.add('hidden');breathPaused=false;
  }
  function startBreathing() {
    stopBreathing();breathElapsed=0;$('breath-toggle').classList.add('hidden');$('breath-stop').classList.remove('hidden');$('breath-pause').classList.remove('hidden');$('breath-pause').textContent='Pause';updateBreath();
    breathingTimer=setInterval(()=>{if(!breathPaused){breathElapsed++;updateBreath();}},1000);
  }
  function bind() {
    document.querySelectorAll('[data-mood]').forEach(b=>b.addEventListener('click',()=>moodButton(Number(b.dataset.mood))));
    $('begin-checkin').addEventListener('click',begin);
    $('save-mood-quick').addEventListener('click',()=>{if(!selectedMood)return;answers={};finishCheckin();});
    $('wizard-close').addEventListener('click',()=>{$('wizard').classList.add('hidden');$('mood-next').classList.remove('hidden');scrollToEl('checkin');});
    $('wizard-back').addEventListener('click',()=>{if(wizardIndex>0){wizardIndex--;renderQuestion();}});
    $('wizard-next').addEventListener('click',()=>advance());$('wizard-skip').addEventListener('click',()=>advance(true));
    $('checkin-again').addEventListener('click',()=>{selectedMood=null;$('mood-next').classList.add('hidden');$('checkin-result').classList.add('hidden');document.querySelectorAll('[data-mood]').forEach(b=>b.setAttribute('aria-pressed','false'));scrollToEl('checkin');});
    const textarea=$('journal-text');textarea.addEventListener('input',()=>{$('char-count').textContent=`${textarea.value.length.toLocaleString()} / 2,000`;$('journal-feedback').textContent='';});
    $('save-entry').addEventListener('click',writeJournal);
    $('show-all-entries').addEventListener('click',()=>{showAllEntries=!showAllEntries;renderEntries();});
    $('journal-search').addEventListener('input',()=>{showAllEntries=false;renderEntries();});
    document.querySelectorAll('[data-prompt]').forEach(b=>b.addEventListener('click',()=>{const prompt=b.dataset.prompt;textarea.value=(textarea.value.trim()?textarea.value.trim()+'\n\n':'')+prompt;textarea.dispatchEvent(new Event('input'));textarea.focus();scrollToEl('journal');}));
    $('export-data').addEventListener('click',exportData);$('clear-data').addEventListener('click',clearData);
    $('breath-toggle').addEventListener('click',startBreathing);$('breath-stop').addEventListener('click',()=>stopBreathing());
    $('breath-pause').addEventListener('click',()=>{breathPaused=!breathPaused;$('breath-pause').textContent=breathPaused?'Resume':'Pause';$('breath-circle').classList.toggle('is-paused',breathPaused);$('breath-text').textContent=breathPaused?'Paused':(breathElapsed%10<4?'Breathe in':'Breathe out');});
    document.querySelectorAll('[data-breath-length]').forEach(button=>button.addEventListener('click',()=>{breathDuration=Number(button.dataset.breathLength);document.querySelectorAll('[data-breath-length]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));if(breathingTimer!==null)startBreathing();else $('breath-counter').textContent=`A ${breathDuration}-second reset`; }));
    document.addEventListener('visibilitychange',()=>{if(document.hidden&&breathingTimer!==null)stopBreathing();});
    const view=new URLSearchParams(location.search).get('view');const oldMap={checkin:'checkin',journal:'journal',insights:'insights',overview:'checkin',support:'reset',settings:'insights'};
    if(view&&oldMap[view])setTimeout(()=>scrollToEl(oldMap[view]),100);
  }
  $('mood-chart').addEventListener('click',event=>{
    const col=event.target.closest('.chart-day');
    if(!col)return;
    for(const bar of $('mood-chart').querySelectorAll('.chart-day'))bar.setAttribute('aria-pressed',String(bar===col));
    $('day-detail').textContent=dayReport(col.dataset.day);
  });
  renderEntries();
  renderInsights();
  bind();
  void refreshSavedData();
  channel?.addEventListener('message', refreshSavedData);
  window.addEventListener('focus', refreshSavedData);
})();