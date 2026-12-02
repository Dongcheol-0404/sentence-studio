const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const key='sentence-studio-progress-v1',storage=new Map();
function open(options={}){
  class Element{constructor(){this.children=[];this.style={};this.classList={toggle(){}}}append(...e){this.children.push(...e)}replaceChildren(...e){this.children=e}setAttribute(){}}
  const elements=new Map();
  const ctx=vm.createContext({document:{getElementById:id=>{if(!elements.has(id))elements.set(id,new Element());return elements.get(id)},createElement:()=>new Element()},localStorage:{getItem:k=>{if(options.failRead)throw Error('denied');return storage.get(k)},setItem:(k,v)=>{if(options.failWrite)throw Error('quota');storage.set(k,v)}},console,setTimeout,Blob,URL});
  for(const file of ['grammar.js','lessons.js','progress.js','app.js'])vm.runInContext(fs.readFileSync('dist/'+file,'utf8'),ctx);
  return s=>vm.runInContext(s,ctx);
}
let run=open();
// A completed first question, wrong answer + both hints + unfinished draft on second.
run('selected=[0,1,2];$("checkBtn").onclick();$("nextBtn").onclick();selected=[2,1,0];$("checkBtn").onclick();$("clearBtn").onclick();$("hintBtn").onclick();$("grammarBtn").onclick()');
const savedShuffle=run('JSON.stringify(shuffled)');
run=open();
assert.equal(run('deck.id'),'sample');assert.equal(run('position'),1);
assert.equal(run('states[0].done'),true);assert.equal(run('status().wrong'),true);
assert.equal(run('status().hints'),1);assert.equal(run('status().grammarHints'),1);
assert.equal(run('JSON.stringify(selected)'),'[0]');assert.equal(run('JSON.stringify(shuffled)'),savedShuffle);
assert.match(run('$("resumeNote").textContent'),/最後|마지막/);
// Per-level last locations and drafts, without erasing the other level.
run('switchLevel("hard");position=2;loadQuestion();$("hintBtn").onclick()');
run('switchLevel("medium")');assert.equal(run('position'),1);assert.equal(run('status().grammarHints'),1);
run('switchDeck(BUILTIN_DECKS[1]);$("hintBtn").onclick();switchDeck(demo)');
assert.equal(run('position'),1);assert.equal(run('difficulty'),'medium');
run('switchLevel("hard")');assert.equal(run('position'),2);assert.equal(run('selected.length'),1);
run=open();assert.equal(run('difficulty'),'hard');assert.equal(run('position'),2);
// Reset requires confirmation, only clears current activity, and survives reopening.
run('requestReset();cancelReset()');assert.equal(run('selected.length'),1);
run('requestReset();confirmReset()');assert.equal(run('position'),0);assert.equal(run('states.some(s=>s.done||s.wrong||s.hints)'),false);
run('switchLevel("medium")');assert.equal(run('states[0].done'),false);
run('switchDeck(BUILTIN_DECKS[1])');assert.equal(run('status().hints'),1);
run=open();assert.equal(run('deck.id'),'school');assert.equal(run('status().hints'),1);
// Successful grading restores the next button; result page survives reload too.
run('selected=current().chunks.map((_,i)=>i);$("checkBtn").onclick()');
run=open();assert.equal(run('$("nextBtn").hidden'),false);assert.equal(run('status().done'),true);
run('position=4;loadQuestion();selected=current().chunks.map((_,i)=>i);$("checkBtn").onclick();showSummary()');
run=open();assert.equal(run('$("summary").hidden'),false);assert.equal(run('summaryData().done'),2);
assert.equal(run('summaryData().pending.length'),3);
// Review scope and reset counts survive a refresh in the middle of review.
run('position=1;order=deck.questions.map((_,i)=>i);loadQuestion();selected=current().chunks.map((_,i)=>i).reverse();$("checkBtn").onclick();review();$("hintBtn").onclick()');
run=open();assert.equal(run('reviewing'),true);assert.equal(run('JSON.stringify(order)'),'[1]');assert.equal(run('status().hints'),1);
// Custom activity identifiers change on reload; content identity still restores it.
run('$("deckTitle").value="저장 검증 활동";$("sentences").value="We / learn / together. | 우리는 함께 배운다.";$("teacherForm").onsubmit({preventDefault(){}});$("hintBtn").onclick()');
run=open();assert.equal(run('deck.title'),'저장 검증 활동');assert.equal(run('status().hints'),1);
assert.equal(run('selected.length'),1);assert.equal(run('difficulty'),'medium');
// Storage failure is visible and does not prevent solving the current session.
const before=storage.get(key);run=open({failWrite:true});
assert.match(run('$("saveStatus").textContent'),/저장하지 못/);
run('selected=[0,1,2];$("checkBtn").onclick()');assert.equal(run('status().done'),true);assert.equal(storage.get(key),before);
run=open({failRead:true,failWrite:true});assert.equal(run('deck.id'),'sample');assert.match(run('$("saveStatus").textContent'),/저장하지 못/);
// Discard corrupt state safely, preserve valid records of other activities.
let data=JSON.parse(before);const bad=data.entries.find(p=>p.signature===data.last.signature);bad.position=9999;
storage.set(key,JSON.stringify(data));run=open();assert.notEqual(run('deck.title'),'저장 검증 활동');assert.match(run('$("resumeNote").textContent'),/일부 기록/);
for(const mutate of [p=>p.order=[999],p=>p.selected=[0,0],p=>p.shuffled=[],p=>p.states[0].hints=-1,p=>p.level='impossible',p=>p.signature='changed content']){
  data=JSON.parse(before);mutate(data.entries.find(p=>p.signature===data.last.signature));storage.set(key,JSON.stringify(data));run=open();assert.notEqual(run('deck.title'),'저장 검증 활동');
}
storage.set(key,'{not json');run=open();assert.equal(run('deck.id'),'sample');assert.match(run('$("resumeNote").textContent'),/읽지 못/);
storage.set(key,JSON.stringify({version:99,entries:[]}));run=open();assert.equal(run('position'),0);
console.log('PASS: reload restores completion, errors, both hints, drafts, shuffled tokens, levels, topics, grading, summary, review and custom activities; cancel/confirm reset, corrupt data, schema mismatch and storage failures handled.');
