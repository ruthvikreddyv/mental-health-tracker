/* Additional interactions for Mental Health Detector.
   Everything below is local to this browser; no network calls, trackers or sign-in. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const DATA_KEY = 'mental_health_detector_local_v1';
  const DRAFT_KEY = 'mental_health_detector_journal_draft_v1';
  const moodNames = ['', 'Struggling', 'A bit low', 'Somewhere between', 'Pretty good', 'Really good'];
  const ideas = {
    low: [
      'Take two slow breaths and notice where you feel most supported.',
      'Choose one small task you can postpone or make easier today.',
      'If it feels right, reach out to someone you trust for a little company.',
      'Give yourself permission to rest without needing to earn it.'
    ],
    neutral: [
      'Find one simple thing you would enjoy doing for five minutes.',
      'Step away from your screen and notice a small detail around you.',
      'Write down one thing that helped today feel manageable.',
      'Take a short stretch or water break, if that is comfortable.'
    ],
    high: [
      'Note what supported this good moment so you can remember it later.',
      'Consider sharing a kind message with someone, if you would like.',
      'Enjoy a few quiet minutes without rushing to the next task.',
      'Capture one detail about today in your journal.'
    ]
  };
  const supportIdeas = {
    'Some quiet time': 'Make a little space for quiet, even if it is only two minutes.',
    'Talking to someone': 'If you feel comfortable, consider reaching out to a trusted person.',
    'A short walk or stretch': 'Try a short, comfortable stretch or a few steps outdoors.',
    'A little structure': 'Write down just one gentle, achievable next step.',
    'Doing something enjoyable': 'Choose a small enjoyable activity without needing to be productive.'
  };
  const journalPrompts = [
    'A feeling I have noticed lately is…',
    'If today had a color or a season, it would be… because…',
    'Something I want to give myself permission to do is…',
    'One thing that made today harder or easier was…',
    'If I could speak kindly to myself right now, I would say…',
    'A moment I want to remember is…',
    'Something I need more of this week is…',
    'A small boundary that might help me is…'
  ];
  const grounding = [
    { title:'Notice five things you can see.', hint:'Look around slowly. Nothing needs to be written down.' },
    { title:'Notice four things you can feel.', hint:'Your feet on the floor, the chair, your clothes, or another texture.' },
    { title:'Notice three things you can hear.', hint:'Near or far, loud or quiet. Any sound is okay.' },
    { title:'Notice two things you can smell.', hint:'If you cannot notice a scent, imagine two familiar comforting scents.' },
    { title:'Notice one thing you can taste.', hint:'A sip of water, a lingering taste, or simply notice your breathing.' }
  ];
  let draftTimer, groundingIndex = 0, ideaIndex = 0, currentIdeas = [], lastCheckin = null;
  function readData() {
    try {
      const value = JSON.parse(localStorage.getItem(DATA_KEY) || '{}');
      return { checkins: Array.isArray(value.checkins) ? value.checkins : [], journals: Array.isArray(value.journals) ? value.journals : [] };
    } catch (_) { return { checkins: [], journals: [] }; }
  }
  function validDate(value) {
    const d = new Date(value); return Number.isFinite(d.getTime()) ? d : null;
  }
  function dateKey(value) {
    const d = validDate(value);
    return d ? `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}` : '';
  }
  function updateDaily() {
    const hour = new Date().getHours();
    const greeting = hour < 12 ? 'Good morning — how is your day beginning?' : hour < 17 ? 'Good afternoon — a moment to check in.' : 'Good evening — you can unwind here.';
    $('daily-greeting').textContent = greeting;
    const recent = readData().checkins.slice().filter(c => Number(c.mood) >= 1 && Number(c.mood) <= 5).sort((a,b) => String(b.at).localeCompare(String(a.at)))[0];
    const d = recent && validDate(recent.at);
    if(d) {
      const when = dateKey(d) === dateKey(new Date()) ? 'today' : d.toLocaleDateString(undefined,{month:'short',day:'numeric'});
      $('daily-subtext').textContent = `Your last check-in was ${when}: ${moodNames[Number(recent.mood)]}. You can check in again whenever you want.`;
    } else $('daily-subtext').textContent = 'Start with one mood, or take your time exploring the page.';
  }
  function updateStory() {
    const entries = readData().checkins;
    const since = new Date();since.setDate(since.getDate()-6);since.setHours(0,0,0,0);
    const recent = entries.filter(c => validDate(c.at) && validDate(c.at)>=since && +c.mood>=1 && +c.mood<=5).sort((a,b) => String(b.at).localeCompare(String(a.at)));
    const byDay = new Map();recent.forEach(c=>{const k=dateKey(c.at);if(!byDay.has(k))byDay.set(k,c);});
    const moods = [...byDay.values()].map(c=>Number(c.mood));
    let story='Your first mood note is a good place to begin. There is no target to meet.';
    if(moods.length===1) story='You have one mood note this week. The check-in is a snapshot, not a verdict on your day.';
    if(moods.length>=2) {
      const count = moods.reduce((m,v)=>(m[v]=(m[v]||0)+1,m),{});
      const max = Object.entries(count).sort((a,b)=>b[1]-a[1])[0];
      story = `You checked in on ${moods.length} different days this week. The most often selected mood was “${moodNames[Number(max[0])]}”. Every day can feel different.`;
    }
    $('pattern-story-text').textContent=story;
  }
  function initChartDetails() {
    const chart=$('mood-chart');
    if(!chart) return;
    chart.addEventListener('click',event=>{
      const col=event.target.closest('.chart-day');if(!col)return;
      chart.querySelectorAll('.chart-day').forEach(b=>b.setAttribute('aria-pressed',String(b===col)));
      const day=col.dataset.day;
      const found=readData().checkins.filter(c=>dateKey(c.at)===day).sort((a,b)=>String(b.at).localeCompare(String(a.at)))[0];
      if(!found){$('day-detail').textContent=`${day}: No saved check-in on this day.`;return;}
      const parts=[`${day}: ${moodNames[Number(found.mood)] || 'Mood noted'}`];
      if(found.answers && typeof found.answers==='object') {
        if(typeof found.answers.influence==='string') parts.push(`Daily influence: ${found.answers.influence.slice(0,70)}`);
        if(typeof found.answers.support==='string') parts.push(`Potential support: ${found.answers.support.slice(0,70)}`);
      }
      $('day-detail').textContent=parts.join(' · ');
    });
  }
  function showIdea(mood, answers) {
    const key=mood<=2?'low':mood>=4?'high':'neutral';
    currentIdeas=[...(supportIdeas[answers?.support]?[supportIdeas[answers.support]]:[]),...ideas[key]];
    ideaIndex=0;displayIdea();
  }
  function displayIdea() {
    if(!currentIdeas.length)return;
    $('next-step').classList.remove('hidden');
    $('next-step-text').textContent=currentIdeas[ideaIndex % currentIdeas.length];
  }
  function setupDraft() {
    const area=$('journal-text'),status=$('draft-status');
    try{
      const saved=localStorage.getItem(DRAFT_KEY);
      if(saved && !area.value) { area.value=saved.slice(0,2000);area.dispatchEvent(new Event('input'));status.textContent='Your unfinished draft was restored on this device.'; }
    }catch(_){status.textContent='Draft saving is unavailable in this browser.';}
    area.addEventListener('input',()=>{
      status.textContent='Saving draft on this device…';clearTimeout(draftTimer);
      draftTimer=setTimeout(()=>{
        try{if(area.value.trim())localStorage.setItem(DRAFT_KEY,area.value.slice(0,2000));else localStorage.removeItem(DRAFT_KEY);status.textContent=area.value.trim()?'Draft saved on this device':'Draft stays in this browser';}
        catch(_){status.textContent='Draft not saved: browser storage unavailable';}
      },350);
    });
    area.addEventListener('keydown',e=>{
      if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){
        e.preventDefault();$('save-entry').click();
      }
    });
    window.addEventListener('mhd:journal-saved',()=>{
      clearTimeout(draftTimer);try{localStorage.removeItem(DRAFT_KEY)}catch(_){}status.textContent='Saved entry — draft cleared';updateDaily();
    });
  }
  function addRandomPrompt() {
    const area=$('journal-text');
    const previous=area.dataset.lastPrompt;
    const options=journalPrompts.filter(p=>p!==previous);
    const choice=options[Math.floor(Math.random()*options.length)];
    area.dataset.lastPrompt=choice;
    const remaining=2000-area.value.length;
    if(remaining<choice.length+3){$('journal-feedback').textContent='Your reflection is nearly full. Save it before adding another prompt.';return;}
    area.value=(area.value.trim()?area.value.trim()+'\n\n':'')+choice;
    area.dispatchEvent(new Event('input'));area.focus();
  }
  function renderGrounding(){
    const active=groundingIndex>=grounding.length;
    $('grounding-count').textContent=active?'COMPLETE':`${groundingIndex+1} / ${grounding.length}`;
    $('grounding-prompt').textContent=active?'You took a moment to notice your surroundings.':grounding[groundingIndex].title;
    $('grounding-hint').textContent=active?'You can return to your day whenever you feel ready.':grounding[groundingIndex].hint;
    [...$('grounding-progress').children].forEach((el,i)=>el.classList.toggle('done',i<=groundingIndex));
    $('grounding-back').disabled=groundingIndex===0;
    $('grounding-next').textContent=active?'Start again ↻':groundingIndex===grounding.length-1?'Finish ✓':'Next prompt →';
  }
  function setupGrounding(){
    $('grounding-start').addEventListener('click',()=>{
      groundingIndex=0;$('grounding-play').classList.remove('hidden');$('grounding-start').classList.add('hidden');renderGrounding();
      $('grounding-play').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'nearest'});
    });
    $('grounding-back').addEventListener('click',()=>{if(groundingIndex>0){groundingIndex--;renderGrounding();}});
    $('grounding-next').addEventListener('click',()=>{groundingIndex=groundingIndex>=grounding.length?0:groundingIndex+1;renderGrounding();});
    $('grounding-exit').addEventListener('click',()=>{$('grounding-play').classList.add('hidden');$('grounding-start').classList.remove('hidden');});
  }
  function boot(){
    updateDaily();updateStory();initChartDetails();setupDraft();setupGrounding();
    $('surprise-prompt').addEventListener('click',addRandomPrompt);
    $('next-step-other').addEventListener('click',()=>{ideaIndex++;displayIdea();});
    $('next-step-journal').addEventListener('click',()=>{location.hash='journal';$('journal-text').focus();});
    window.addEventListener('mhd:checkin-complete',ev=>{showIdea(ev.detail.mood,ev.detail.answers);updateDaily();updateStory();});
    window.addEventListener('mhd:data-cleared',()=>{
      clearTimeout(draftTimer);try{localStorage.removeItem(DRAFT_KEY)}catch(_){}
      $('journal-search').value='';$('day-detail').textContent='Choose any bar to revisit a check-in.';$('next-step').classList.add('hidden');$('draft-status').textContent='Draft stays in this browser';updateDaily();updateStory();
    });
    document.querySelectorAll('[data-mood]').forEach(button=>button.addEventListener('click',()=>{
      $('checkin').dataset.mood=button.dataset.mood;
      $('next-step').classList.add('hidden');
    }));
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();