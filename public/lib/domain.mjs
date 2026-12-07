/** Pure domain rules. No network, UI or persistence dependencies. */
export const TASK_STATES = ['pending', 'reported', 'verified'];
export function workflowStatus(workflow) {
  const required = workflow.tasks.filter(t => t.required);
  if (!required.length) return 'blocked';
  if (required.every(t => t.status === 'verified' && typeof t.evidence === 'string' && t.evidence.trim())) return 'complete';
  if (required.some(t => t.status === 'reported' || t.status === 'verified')) return 'review';
  return 'pending';
}
export function transitionTask(workflow, taskId, status, evidence = null) {
  if (!TASK_STATES.includes(status)) throw new Error('Invalid task status');
  const task = workflow.tasks.find(t => t.id === taskId);
  if (!task) throw new Error('Unknown task');
  if (status === 'verified' && (typeof evidence !== 'string' || !evidence.trim())) throw new Error('Evidence reference required');
  if (status === 'verified' && task.status !== 'reported') throw new Error('Report task before verifying');
  return {...workflow, tasks: workflow.tasks.map(t => t.id === taskId ? {...t, status, evidence: status === 'verified' ? evidence.trim() : null} : t)};
}
export function metrics(employees, workflows) {
  const teams = {};
  for (const e of employees) teams[e.team] = (teams[e.team] || 0) + 1;
  return {total:employees.length, active:employees.filter(e=>e.status==='Active').length,
    joining:employees.filter(e=>e.status==='Joining').length, leaving:employees.filter(e=>e.status==='Leaving').length,
    complete:workflows.filter(w=>workflowStatus(w)==='complete').length,
    awaiting:workflows.filter(w=>workflowStatus(w)!=='complete').length, teams};
}
const stop = new Set(['the','a','an','is','how','do','i','to','and','in','of','my','what','for','can','does','hur','jag','en','ett','och','att','på','i','vad','är','för','ska','min']);
export function tokenize(text) { return [...new Set(text.toLowerCase().normalize('NFC').match(/[\p{L}\p{N}]+/gu) || [])].filter(t=>t.length>1&&!stop.has(t)); }
export function lexicalSearch(query, policies, limit=3) {
  const terms=tokenize(query);
  if (!terms.length) return [];
  return policies.map(p=>{const tokens=new Set(tokenize(p.title+' '+p.text));return {...p,score:terms.filter(t=>tokens.has(t)).length/terms.length};})
    .filter(p=>p.score>0).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id)).slice(0,limit);
}
export function dot(a,b) { if(a.length!==b.length) throw new Error('Embedding dimension mismatch');return a.reduce((s,v,i)=>s+v*b[i],0); }
