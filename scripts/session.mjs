import {readFileSync,writeFileSync,unlinkSync,existsSync,mkdirSync,statSync} from 'node:fs';import {execFileSync} from 'node:child_process';
import {join} from 'node:path';import {randomUUID} from 'node:crypto';
const lock='.hur-session.lock';const command=process.argv[2];const args=process.argv.slice(3);
function flag(name){const i=args.indexOf('--'+name);return i>=0?args[i+1]:undefined;}
function git(...a){try{return execFileSync('git',a,{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim();}catch{return 'unavailable (no Git repository or commit)';}}
function read(){return JSON.parse(readFileSync(lock,'utf8'));}
function need(v,label){if(!v||v.startsWith('--'))throw Error(`Missing --${label}`);return v;}
function clean(v){return String(v).replace(/[\r\n]/g,' ').slice(0,2000);}
try{
 if(command==='status'){console.log(existsSync(lock)?JSON.stringify(read(),null,2):'No active local session.');console.log('Git:',git('status','--short','--branch'));}
 else if(command==='start'){
  const agent=need(flag('agent'),'agent'),task=need(flag('task'),'task');if(!/^[a-zA-Z0-9_-]+$/.test(agent))throw Error('Use an alphanumeric agent label');
  const at=new Date().toISOString();const entry={id:at.replace(/[:.]/g,'-')+'-'+agent+'-'+randomUUID().slice(0,8),agent,task:clean(task),started:at,branch:git('branch','--show-current'),commit:git('rev-parse','HEAD'),status:git('status','--short'),handoffMtime:statSync('HANDOFF.md').mtimeMs};
  writeFileSync(lock,JSON.stringify(entry,null,2),{flag:'wx'});console.log('Started',entry.id,'\nRead HANDOFF.md and AGENTS.md; update handoff before ending.');
 }else if(command==='end'){
  const entry=read();const summary=need(flag('summary'),'summary'),checks=need(flag('checks'),'checks'),next=need(flag('next'),'next');if(statSync('HANDOFF.md').mtimeMs<=entry.handoffMtime)throw Error('Update HANDOFF.md before ending (even if no code changed).');
  mkdirSync('docs/sessions',{recursive:true});const path=join('docs/sessions',entry.id+'.md');const record=`# Session ${entry.id}\n\n- Agent: ${clean(entry.agent)}\n- Task: ${clean(entry.task)}\n- Started: ${entry.started}\n- Ended: ${new Date().toISOString()}\n- Starting branch: ${clean(entry.branch)}\n- Starting commit: ${clean(entry.commit)}\n- Summary: ${clean(summary)}\n- Checks: ${clean(checks)}\n- Next: ${clean(next)}\n- Handoff file updated: yes (mtime checked; content not validated)\n\n## Git status at end\n\n${git('status','--short','--branch').split('\n').map(s=>'    '+s).join('\n')}\n`;
  writeFileSync(path,record,{flag:'wx'});unlinkSync(lock);console.log('Saved',path,'— commit with related changes when approved.');
 }else if(command==='abandon'){
  if(flag('confirm')!=='yes')throw Error('Inspect other agents first; use abandon --confirm yes only if inactive.');const entry=read();const path=join('docs/sessions',entry.id+'-interrupted.md');mkdirSync('docs/sessions',{recursive:true});writeFileSync(path,`# Interrupted session\n\n- Agent: ${clean(entry.agent)}\n- Task: ${clean(entry.task)}\n- Started: ${entry.started}\n- Reconcile Git and HANDOFF.md before proceeding. No verification claimed.\n`,{flag:'wx'});unlinkSync(lock);console.log('Recorded interrupted session',path);
 }else throw Error('Use start, end, status or abandon');
}catch(e){console.error(e.code==='EEXIST'?'Active lock or existing session record; inspect session:status and coordinate.':e.message);process.exitCode=1;}
