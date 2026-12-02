// Browser-only learning records. Content identity keeps old/custom IDs portable.
const PROGRESS_KEY='sentence-studio-progress-v1';
let progressEntries=[],progressPaused=true,resetTarget=null;
function deckSignature(d){return JSON.stringify({title:d.title,questions:d.questions.map(q=>({chunks:q.chunks,meaning:q.meaning,easyChunks:q.easyChunks||null}))})}
function progressChunks(d,level,index){const q=d.questions[index];return level==='hard'?q.chunks.join(' ').trim().split(/\s+/):level==='easy'?q.easyChunks:q.chunks}
function validProgress(raw,d){
  if(!raw||raw.signature!==deckSignature(d)||!['easy','medium','hard'].includes(raw.level)||(!hasLevels(d)&&raw.level!=='medium'))return null;
  const n=d.questions.length,integer=(x,max)=>Number.isInteger(x)&&x>=0&&x<max;
  const indices=(a,max)=>Array.isArray(a)&&a.length<=max&&new Set(a).size===a.length&&a.every(x=>integer(x,max));
  if(!Array.isArray(raw.states)||raw.states.length!==n||!raw.states.every(s=>s&&typeof s.done==='boolean'&&typeof s.wrong==='boolean'&&integer(s.hints,1e9)&&integer(s.grammarHints??0,1e9)))return null;
  if(typeof raw.reviewing!=='boolean'||typeof raw.summary!=='boolean'||!indices(raw.order,n)||!raw.order.length||!integer(raw.position,raw.order.length))return null;
  if(!raw.reviewing&&raw.order.some((v,i)=>v!==i)||!raw.reviewing&&raw.order.length!==n)return null;
  const chunks=progressChunks(d,raw.level,raw.order[raw.position]);
  if(!indices(raw.selected,chunks.length)||!indices(raw.shuffled,chunks.length)||raw.shuffled.length!==chunks.length)return null;
  const correct=raw.selected.length===chunks.length&&raw.selected.every((id,i)=>chunks[id]===chunks[i]);
  const feedback=['correct','wrong',''].includes(raw.feedback)?raw.feedback:'';
  return {signature:raw.signature,level:raw.level,states:raw.states.map(s=>({done:s.done,wrong:s.wrong,hints:s.hints,grammarHints:s.grammarHints||0})),order:[...raw.order],position:raw.position,selected:[...raw.selected],shuffled:[...raw.shuffled],reviewing:raw.reviewing,summary:raw.summary,feedback:feedback==='correct'&&(!correct||!raw.states[raw.order[raw.position]].done)?'':feedback};
}
function saveProgress(){
  if(progressPaused||!order.length)return;
  const signature=deckSignature(deck);
  const entry={signature,level:difficulty,states:states.map(s=>({...s})),order:[...order],position,selected:[...selected],shuffled:[...shuffled],reviewing,summary:!$('summary').hidden,feedback:$('feedback').className==='feedback success'?'correct':$('feedback').className==='feedback error'?'wrong':''};
  progressEntries=progressEntries.filter(p=>!(p.signature===signature&&p.level===difficulty));progressEntries.push(entry);
  try{localStorage.setItem(PROGRESS_KEY,JSON.stringify({version:1,last:{signature,level:difficulty},entries:progressEntries}));$('saveStatus').textContent='이 브라우저에 저장됐어요';$('saveStatus').className='save-status';}
  catch{$('saveStatus').textContent='저장하지 못했어요. 현재 화면에서는 계속 풀 수 있지만, 새로고침하면 최근 기록이 사라질 수 있어요.';$('saveStatus').className='save-status save-error';}
}
function restoreProgress(entry){
  const previousPause=progressPaused;progressPaused=true;
  difficulty=entry.level;states=levelStates[difficulty]=entry.states.map(s=>({...s}));order=[...entry.order];position=entry.position;reviewing=entry.reviewing;
  renderSelect();updateDifficulty();loadQuestion();selected=[...entry.selected];shuffled=[...entry.shuffled];draw();
  if(entry.feedback==='correct'){
    $('feedback').className='feedback success';$('feedback').textContent='이전에 완성한 문장이에요. 다음 문장으로 이어가세요.';
    $('checkBtn').hidden=true;$('nextBtn').hidden=false;$('nextBtn').textContent=position===order.length-1?'학습 결과 보기':'다음 문장';$('hintBtn').disabled=true;
  }else if(entry.feedback==='wrong'){$('feedback').className='feedback error';$('feedback').textContent='이어서 순서를 살펴보세요. 주어와 동사부터 찾아볼까요?';}
  if(entry.summary)showSummary();
  progressPaused=previousPause;
}
function switchDeck(d){
  if(!d||d===deck)return;
  saveProgress();deck=d;levelStates={};
  const entry=progressEntries.findLast(p=>p.signature===deckSignature(d));
  if(entry)restoreProgress(entry);else{difficulty=hasLevels(d)?difficulty:'medium';states=levelStates[difficulty]=newStates();order=d.questions.map((_,i)=>i);position=0;reviewing=false;renderSelect();updateDifficulty();loadQuestion();}
  $('resumeNote').textContent=entry?'이 활동의 마지막 기록을 이어서 열었어요.':'';saveProgress();
}
function switchLevel(next){
  if(!hasLevels(deck)||!Object.hasOwn(levelNames,next)||next===difficulty)return;
  saveProgress();const questionIndex=order[position];const entry=progressEntries.find(p=>p.signature===deckSignature(deck)&&p.level===next);
  if(entry)restoreProgress(entry);else{difficulty=next;states=levelStates[next]=newStates();order=deck.questions.map((_,i)=>i);position=questionIndex;reviewing=false;updateDifficulty();loadQuestion();}
  $('resumeNote').textContent=entry?'이 난이도의 마지막 기록을 이어서 열었어요.':'';saveProgress();
}
function requestReset(){
  resetTarget=deckSignature(deck);$('resetMessage').textContent='「'+deck.title+'」의 모든 난이도에서 완료·오답·힌트·조립 기록을 지우고 처음부터 시작할까요? 다른 활동과 교사가 만든 문장 원본은 유지됩니다.';
  $('resetConfirm').hidden=false;$('cancelReset').focus?.();
}
function cancelReset(){resetTarget=null;$('resetConfirm').hidden=true;}
function confirmReset(){if(resetTarget!==deckSignature(deck)){cancelReset();return;}cancelReset();start(deck);$('resumeNote').textContent='이 활동의 기록을 초기화했어요.';saveProgress();}
function bootProgress(){
  let last=null,notice='';
  try{
    const text=localStorage.getItem(PROGRESS_KEY);
    if(text){const data=JSON.parse(text);if(data.version!==1||!Array.isArray(data.entries))throw Error('format');
      for(const raw of data.entries){const d=decks.find(d=>raw&&deckSignature(d)===raw.signature);const entry=d&&validProgress(raw,d);if(entry){progressEntries=progressEntries.filter(p=>p.signature!==entry.signature||p.level!==entry.level);progressEntries.push(entry);}else notice='내용이 달라졌거나 읽을 수 없는 일부 기록은 복원하지 않았어요.';}
      last=data.last;
    }
  }catch{notice='저장 기록을 읽지 못해 새 화면으로 시작했어요.';}
  const entry=progressEntries.find(p=>last&&p.signature===last.signature&&p.level===last.level)||progressEntries.at(-1);
  if(entry){deck=decks.find(d=>deckSignature(d)===entry.signature);restoreProgress(entry);}else start(demo);
  progressPaused=false;mode(false);saveProgress();
  $('resumeNote').textContent=notice||(entry?'마지막 학습 기록을 불러왔어요. 이어서 풀어 보세요.':'');
  $('resetProgressBtn').onclick=requestReset;$('cancelReset').onclick=cancelReset;$('confirmReset').onclick=confirmReset;
}
