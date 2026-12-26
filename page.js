// Harsh's box from his phone (26 Dec 2026). No numbers and no key in here: it reads state.json from the private repo midas-box and starts that repo's "press" run,
// with the access key he pasted once (kept in this browser only). What on / off do: tools/midas_control.py in ai-editing-style.
'use strict';
if(top!==self)document.body.replaceChildren();
const API='https://api.github.com/repos/GrandStone8835/midas-box/',$=i=>document.getElementById(i),usd=n=>(n<-.004?'-':'')+'$'+Math.abs(n).toFixed(2),KEY='midas-box-key',sleep=s=>new Promise(r=>setTimeout(r,s*1000));
const el=(t,c,x)=>{const n=document.createElement(t);if(c)n.className=c;if(x!=null)n.textContent=x;return n};
$('make').href='https://github.com/settings/personal-access-tokens/new?name=Midas+box&description=Phone+page&target_name=GrandStone8835&expires_in=366&contents=read&actions=write';
let key=null,d=null,wait=null,msg='',force=false,looking=false,asked=0;try{key=localStorage.getItem(KEY)}catch(e){}
class Bad extends Error{}
async function gh(path,body){let r;
 try{r=await fetch(API+path,{method:body?'POST':'GET',cache:'no-store',headers:{Authorization:'Bearer '+key,Accept:path.startsWith('contents')?'application/vnd.github.raw+json':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'},body:body&&JSON.stringify(body)})}
 catch(e){throw Error('No internet, or GitHub is down.')}
 if(r.status===401)throw new Bad('GitHub refused this key. It may be old or cut off. Paste a new one.');
 if(r.status===404)throw new Bad("This key can't see midas-box. Choose that repository when you make the key.");
 if(r.status===403||r.status===429){if(r.headers.get('x-ratelimit-remaining')==='0'||r.status===429)throw Error('GitHub asks to wait a little. Try again in a few minutes.');
  throw new Bad(body?"This key can't press buttons. It needs Actions: Read and write.":"This key can't read the numbers. It needs Contents: Read-only.")}
 if(!r.ok)throw Error('GitHub gave no answer ('+r.status+'). Try again.');
 return r.status===204?null:r.json()}
function login(m){$('app').hidden=true;$('login').hidden=false;$('keyerr').textContent=m||''}
function rows(at,L){at.replaceChildren(...L.map(([a,s,b,sum])=>{const r=el('div','r'),n=el(sum?'b':'span','',a);if(s)n.append(el('small','',s));r.append(n,el(sum?'b':'span','',b));return r}))}
function ago(t){const m=Math.floor((Date.now()/1000-t)/60);return m<1?'Checked just now':m<90?'Checked '+m+' min ago':'Checked '+Math.round(m/60)+' hours ago'}
function draw(){if(!d)return;$('login').hidden=true;$('app').hidden=false;const b=d.boxes.find(x=>x.current),st=b?b.state:'none';
 $('credit').textContent=usd(d.credit);$('credit').className=d.credit<5?'low':'';
 $('days').textContent=d.hour?(d.days?(d.days<1.5?'About '+Math.max(1,Math.round(d.days*24))+' hours':'About '+Math.round(d.days)+' days')+' at ':'Costing ')+usd(d.hour*24)+' a day':'Nothing costs money right now';
 $('st').className=st;$('stt').textContent={on:'The box is on',starting:'The box is starting',off:'The box is off',none:'There is no box'}[st];
 $('gpu').textContent=b?b.gpu+' · '+usd(b.on_h)+' an hour'+(st==='off'?' when on':''):'Midas on the Mac gets one when you render.';
 const p=$('power');p.hidden=!b;p.disabled=!!wait;p.textContent=wait?({on:'Turning on…',off:'Turning off…'}[wait]):st==='off'?'Turn on':'Turn off';
 $('note').textContent=msg;$('force').hidden=!force||!!wait;
 const now=[];for(const x of d.boxes){const n=x.current?'Current box':'Old box';if(x.card_h)now.push([n+', graphics card',x.gpu,usd(x.card_h)+'/hour']);now.push([n+', storage',x.disk_gb+' GB, '+x.state,usd(x.disk_h*24)+'/day'])}
 rows($('now'),now.length?now:[['Nothing','','$0.00']]);
 const sum=x=>x.gpu+x.disk+x.net+x.other,k=[['gpu','Graphics card'],['disk','Storage'],['net','Internet']];if(Math.abs(d.month.other)>.004)k.push(['other','Other']);
 rows($('spent'),[...k.map(([i,n])=>[n+' this month','',usd(d.month[i])]),['This month','',usd(sum(d.month)),1],['Today','',usd(sum(d.today)),1]]);
 $('at').textContent=looking?'Checking…':ago(d.at);$('again').disabled=looking||!!wait}
function oops(e){if(e instanceof Bad){login(e.message)}else if(d){msg=e.message;draw()}else login(e.message)}
async function load(){d=await gh('contents/state.json');draw()}
const id=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),x=>x.toString(16).padStart(2,'0')).join('');
// start a run and wait for it -> its conclusion. The run carries our id in its name
async function run(action,job,f,each){await gh('actions/workflows/press.yml/dispatches',{ref:'main',inputs:{action,job,force:!!f}});const t0=Date.now();
 for(;;){await sleep(4);let r;
  try{r=((await gh('actions/runs?event=workflow_dispatch&per_page=20')).workflow_runs||[]).find(x=>(x.display_title||x.name||'').endsWith(' '+job));if(each)await each()}
  catch(e){if(e instanceof Bad)throw e;continue}
  if(r&&r.status==='completed')return r.conclusion;
  if(!r&&Date.now()-t0>180e3)throw Error("GitHub didn't start it in 3 minutes. Check again before you press once more.");
  if(Date.now()-t0>22*60e3)throw Error('This takes too long. Check again in a few minutes.')}}
async function press(action,f){if(wait)return;wait=action;msg='Asking GitHub. This takes a few seconds.';force=false;draw();const job=id();
 try{const mine=()=>d.job&&d.job.id===job,c=await run(action,job,f,async()=>{await load();if(mine()&&d.job.state==='working'){msg=d.job.text;draw()}});
  await load();if(mine()&&d.job.state!=='working'){msg=d.job.text;force=!!d.job.force}
  else msg=c==='cancelled'?'A newer press took over.':"That didn't work. Check the box below, then try again."}
 catch(e){wait=null;return oops(e)}wait=null;draw()}
async function look(){if(looking||wait)return;looking=true;asked=Date.now();draw();try{const c=await run('refresh',id());await load();if(c!=='success')msg="Couldn't get new numbers. These are the last ones."}catch(e){looking=false;return oops(e)}looking=false;draw()}
// opening the page: old numbers get checked again by themselves (each check takes a minute of GitHub's free time, so not more often)
async function wake(){if(!key)return login();try{if(!wait)await load()}catch(e){return oops(e)}
 const old=Date.now()/1000-d.at;if(!wait&&old>(d.boxes.some(b=>b.state!=='off')?180:600)&&Date.now()-asked>180e3)look()}
$('login').onsubmit=async e=>{e.preventDefault();const k=$('key').value.trim();if(!k){$('keyerr').textContent='Paste the key first.';return}
 $('open').disabled=true;key=k;d=null;try{await load();try{localStorage.setItem(KEY,k)}catch(x){msg="This browser can't keep the key, so you'll paste it again next time."}$('key').value='';draw();wake()}catch(x){key=null;login(x.message)}$('open').disabled=false};
$('power').onclick=()=>press($('power').textContent==='Turn on'?'on':'off');$('force').onclick=()=>press('off',true);$('again').onclick=()=>{msg='';look()};
$('forget').onclick=()=>{try{localStorage.removeItem(KEY)}catch(e){}key=null;d=null;msg='';login()};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&key)wake()});setInterval(()=>{if(!document.hidden&&key&&d)draw()},30000);wake();
