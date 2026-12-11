// Pure domain model. Every connector in this demo is simulated; no network calls.
export const VERSION = 1;
export const ZONE = 'America/New_York';
export const TEAMS = ['Support', 'Platform', 'Customer Success'];
export const PEOPLE = [
  ['maya','Maya Chen','Support','MC','#e6e7ff','Support engineer'],
  ['eli','Eli Brooks','Support','EB','#d8e9d9','Support engineer'],
  ['sam','Sam Rivera','Support','SR','#ffe4cd','Senior support engineer'],
  ['quinn','Quinn Park','Support','QP','#d8ebef','Support engineer'],
  ['leo','Leo Martins','Platform','LM','#e5e2f3','Platform engineer'],
  ['avery','Avery Wilson','Platform','AW','#f1dfdf','Platform engineer'],
  ['alex','Alex Morgan','Platform','AM','#deead6','Site reliability engineer'],
  ['robin','Robin Shah','Platform','RS','#f4e7c9','Platform engineer'],
  ['nina','Nina Patel','Customer Success','NP','#f0def0','Customer success manager'],
  ['jordan','Jordan Lee','Customer Success','JL','#d9e8ff','Customer success manager'],
  ['theo','Theo Carter','Customer Success','TC','#e3ead1','Customer success manager'],
  ['drew','Drew Kim','Customer Success','DK','#d8ede9','Customer success manager'],
].map(([id,name,team,initials,color,title])=>({id,name,team,initials,color,title,email:`${name.toLowerCase().replace(' ','.')}@northstar.example`,allowance:20,used:6}));
export const person = id => PEOPLE.find(p=>p.id===id);
export const MANAGER = {id:'chris',name:'Chris Ramessar',role:'manager'};
export const EMPLOYEE = {id:'maya',name:'Maya Chen',role:'employee'};
export const isoDay = date => date.toISOString().slice(0,10);
export const addDays = (date,n) => isoDay(new Date(Date.parse(date+'T12:00:00Z')+n*86400000));
export function dates(start,end) {
  if(!validDate(start)||!validDate(end)||start>end) return [];
  const result=[];
  for(let d=start;d<=end&&result.length<367;d=addDays(d,1)) result.push(d);
  return result;
}
export function validDate(value) {return /^\d{4}-\d{2}-\d{2}$/.test(value||'')&&!Number.isNaN(Date.parse(value))&&isoDay(new Date(value))===value;}
export function workday(date) {const d=new Date(date+'T12:00:00Z').getUTCDay();return d!==0&&d!==6&&!['12-25','01-01'].includes(date.slice(5));}
export function slots(r) {return dates(r.start,r.end).filter(workday).flatMap(d=>(r.portion==='am'?['am']:r.portion==='pm'?['pm']:['am','pm']).map(p=>`${d}:${p}`));}
export const daysOff = r => slots(r).length/2;
export function overlaps(a,b) {const set=new Set(slots(a));return slots(b).some(s=>set.has(s));}
// Convert a civil hour in the policy's IANA zone to UTC. Iteration handles DST offsets.
export function zonedTime(day,hour) {
  const target=Date.parse(`${day}T${String(hour).padStart(2,'0')}:00:00Z`);
  let ms=target;
  const fmt=new Intl.DateTimeFormat('en-CA',{timeZone:ZONE,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  for(let i=0;i<3;i++) {const p=Object.fromEntries(fmt.formatToParts(new Date(ms)).map(v=>[v.type,v.value]));const local=Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:00Z`);ms+=target-local;}
  return new Date(ms).toISOString();
}
export function windowFor(r) {return {start:zonedTime(r.start,r.portion==='pm'?13:9),end:zonedTime(r.end,r.portion==='am'?13:17)};}
export function currentDay(state) {return new Intl.DateTimeFormat('en-CA',{timeZone:ZONE,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(state.now));}
export function phase(r,state) {
  if(r.status!=='approved')return r.status;
  const win=windowFor(r);
  return state.now<win.start?'scheduled':state.now>=win.end?'completed':'away';
}
export function teamAvailability(state,team,day,portion='am',candidate=null) {
  const members=PEOPLE.filter(p=>p.team===team), taken=new Set();
  const approved=state.requests.filter(r=>r.status==='approved'&&r.id!==candidate?.id);
  if(candidate)approved.push(candidate);
  for(const r of approved)if(slots(r).includes(`${day}:${portion}`))taken.add(r.personId);
  return members.filter(p=>!taken.has(p.id));
}
export function balance(state,personId,excludeId) {
  const p=person(personId);
  const reserved=state.requests.filter(r=>r.personId===personId&&r.id!==excludeId&&r.type==='Vacation'&&['pending','approved'].includes(r.status)).reduce((n,r)=>n+daysOff(r),0);
  return {allowance:p.allowance,used:p.used,reserved,remaining:p.allowance-p.used-reserved};
}
export function evaluate(state,r) {
  const errors=[],warnings=[],p=person(r.personId),backup=person(r.backupId);
  if(!p)return {errors:['Choose an employee.'],warnings,minAvailable:0};
  if(!validDate(r.start)||!validDate(r.end)||r.end<r.start)errors.push('Choose a valid end date on or after the start date.');
  if(dates(r.start,r.end).length>90)errors.push('Requests are limited to 90 calendar days.');
  if(!['full','am','pm'].includes(r.portion))errors.push('Choose a valid duration.');
  if(r.portion!=='full'&&r.start!==r.end)errors.push('Half-day requests must start and end on the same date.');
  if(!['Vacation','Personal','Sick leave'].includes(r.type))errors.push('Choose a valid leave type.');
  if(!slots(r).length)errors.push('Select at least one working day.');
  if(!workday(r.start)||!workday(r.end))errors.push('Start and end on a working day (Monday–Friday, excluding Dec 25 and Jan 1).');
  if(r.start<currentDay(state)&&r.status==='pending')errors.push('The start date is before the demo date.');
  if(validDate(r.start)&&validDate(r.end)&&r.status==='pending'&&windowFor(r).end<=state.now)errors.push('The requested time has already ended. Choose a future time.');
  if(!backup||backup.id===p.id||backup.team!==p.team)errors.push('Choose a different teammate as the handover contact.');
  const other=state.requests.filter(x=>x.id!==r.id&&['pending','approved'].includes(x.status));
  if(other.some(x=>x.personId===p.id&&overlaps(x,r)))errors.push('This employee already has an overlapping request.');
  if(backup&&other.some(x=>x.personId===backup.id&&x.status==='approved'&&overlaps(x,r)))warnings.push(`${backup.name} is also away during these dates. Choose an available handover contact.`);
  if(other.some(x=>x.backupId===p.id&&x.status==='approved'&&overlaps(x,r)))warnings.push(`${p.name} is the handover contact for approved time away during these dates. Reassign that handover before approving.`);
  let minAvailable=PEOPLE.filter(x=>x.team===p.team).length;
  for(const slot of slots(r)) {const [day,part]=slot.split(':');minAvailable=Math.min(minAvailable,teamAvailability(state,p.team,day,part,r).length);}
  if(minAvailable<state.policy.minCoverage)warnings.push(`${p.team} would have ${minAvailable} available; the policy requires ${state.policy.minCoverage}. Change the dates before approval.`);
  if(r.type==='Vacation'&&daysOff(r)>balance(state,p.id,r.id).remaining)errors.push('This request exceeds the employee’s available vacation balance.');
  if(!r.handover?.trim())errors.push('Add a short handover note.');
  if(!r.reply?.trim())errors.push('Add an automatic reply.');
  return {errors,warnings,minAvailable};
}
export function defaultReply(r) {
  const backup=person(r.backupId);
  return `Thanks for your message. I’m out of the office ${r.start||'[start date]'}${r.end&&r.end!==r.start?` through ${r.end}`:''}${r.portion==='am'?' until 1 pm ET':r.portion==='pm'?' from 1 pm ET':''}. I’ll respond when I’m back. For anything urgent, please contact ${backup?`${backup.name} at ${backup.email}`:'my team'}.`;
}
export function event(state,requestId,action,detail,actor='Relay automation') {
  state.audit.unshift({id:`EV-${state.nextEvent++}`,requestId,action,detail,actor,at:state.now});
}
function jobsFor(r) {return ['calendar','email','handover','return'].map(kind=>({id:`${r.id}:${kind}`,kind,status:'queued',attempts:0,receipt:null,detail:''}));}
export function seed() {
  const state={version:VERSION,now:'2026-12-14T15:00:00.000Z',nextId:108,nextEvent:1,policy:{minCoverage:2},connections:{microsoft:true,google:true},fault:null,requests:[],audit:[]};
  const rows=[
    ['REQ-101','maya','2026-12-16','2026-12-18','full','pending','eli','Vacation','Microsoft 365','Eli owns the API escalation queue. Runbooks and open cases are up to date.'],
    ['REQ-102','quinn','2026-12-17','2026-12-18','full','pending','sam','Vacation','Google Workspace','Sam will watch priority tickets and the customer callback list.'],
    ['REQ-103','jordan','2026-12-21','2026-12-23','full','pending','theo','Vacation','Microsoft 365','Theo has the renewal calendar and next steps for this week’s accounts.'],
    ['REQ-104','leo','2026-12-14','2026-12-15','full','approved','alex','Vacation','Microsoft 365','Alex owns on-call escalation. The deployment freeze is documented.'],
    ['REQ-105','nina','2026-12-14','2026-12-14','am','approved','drew','Personal','Google Workspace','Drew is covering the morning customer check-ins.'],
    ['REQ-106','sam','2026-12-17','2026-12-18','full','approved','eli','Vacation','Microsoft 365','Eli is covering the queue. No open critical incidents.'],
    ['REQ-107','avery','2026-12-21','2026-12-22','full','approved','robin','Vacation','Microsoft 365','Robin has the deployment checklist and can cover release questions.'],
  ];
  state.requests=rows.map(([id,personId,start,end,portion,status,backupId,type,provider,handover])=>{const r={id,personId,start,end,portion,status,backupId,type,provider,handover,reply:'',audience:'all',jobs:[],createdAt:'2026-12-11T15:00:00.000Z'};r.reply=defaultReply(r);if(status==='approved')r.jobs=jobsFor(r);return r;});
  for(const r of state.requests.filter(x=>x.status==='approved'))runJobs(state,r.id,true);
  const a=state.requests.find(r=>r.id==='REQ-107');
  const j=a.jobs.find(j=>j.kind==='email');j.status='failed';j.attempts=1;j.receipt=null;j.detail='Temporary provider timeout. Other steps are intact.';
  event(state,a.id,'Step needs attention','Microsoft 365 automatic reply timed out. Retry this step safely.');
  event(state,'REQ-101','Request submitted','Maya requested 3 working days. Eli is the handover contact.','Maya Chen');
  return state;
}
export function submit(state,input,actor) {
  if(actor.role!=='manager'&&actor.id!==input.personId)throw Error('You can only request time for yourself.');
  const r={...input,id:`REQ-${state.nextId}`,status:'pending',jobs:[],createdAt:state.now};
  const result=evaluate(state,r);
  if(result.errors.length)throw Error(result.errors[0]);
  state.nextId++;state.requests.unshift(r);event(state,r.id,'Request submitted',`${daysOff(r)} working day(s) requested.`,actor.name);return r;
}
export function approve(state,id,actor) {
  if(actor.role!=='manager')throw Error('A manager must approve this request.');
  const r=state.requests.find(r=>r.id===id);if(!r)throw Error('Request not found.');
  if(r.status==='approved')return r; // Idempotent: approvals never duplicate jobs.
  if(r.status!=='pending')throw Error('Only pending requests can be approved.');
  const result=evaluate(state,r);if(result.errors.length||result.warnings.length)throw Error([...result.errors,...result.warnings][0]);
  r.status='approved';r.approvedAt=state.now;r.jobs=jobsFor(r);event(state,id,'Request approved','Coverage checks passed. Four automation steps created.',actor.name);return r;
}
export function decline(state,id,actor,reason) {
  if(actor.role!=='manager')throw Error('A manager must review this request.');
  const r=state.requests.find(r=>r.id===id);if(!r||r.status!=='pending')throw Error('Only pending requests can be declined.');
  if(!reason?.trim())throw Error('Add a reason for the employee.');
  r.status='declined';r.reason=reason.trim();event(state,id,'Request declined',r.reason,actor.name);
}
export function changeBackup(state,id,backupId,actor) {
  const r=state.requests.find(r=>r.id===id);
  if(!r||r.status!=='pending')throw Error('Only pending requests can be edited.');
  if(actor.role!=='manager'&&actor.id!==r.personId)throw Error('You can only edit your own request.');
  if(!person(backupId)||backupId===r.personId||person(backupId).team!==person(r.personId).team)throw Error('Choose a different teammate.');
  r.backupId=backupId;r.reply=defaultReply(r);event(state,id,'Handover contact updated',person(backupId).name,actor.name);
}
export function runJobs(state,id,quiet=false) {
  const r=state.requests.find(r=>r.id===id);if(!r||r.status!=='approved')return;
  const connected=state.connections[r.provider==='Microsoft 365'?'microsoft':'google'];
  for(const j of r.jobs) {
    if(!['queued','failed'].includes(j.status))continue;
    j.attempts++;
    if((!connected&&['email','calendar'].includes(j.kind))||(state.fault==='email'&&j.kind==='email')) {
      j.status='failed';j.detail=connected?'Temporary provider timeout. Retry to finish this step.':'Demo connection paused. Resume it in Connections, then retry.';
      if(state.fault==='email'&&j.kind==='email')state.fault=null;
      if(!quiet)event(state,id,'Step needs attention',`${j.kind}: ${j.detail}`);
    } else {
      j.status=j.kind==='handover'?'complete':'scheduled';j.receipt=`sim-${j.id}`;j.detail='';
      if(!quiet)event(state,id,'Step scheduled',`${j.kind}: simulated receipt ${j.receipt}.`);
    }
  }
  reconcile(state,quiet);
}
export function reconcile(state,quiet=false) {
  for(const r of state.requests.filter(r=>r.status==='approved')) {
    const ph=phase(r,state);
    for(const j of r.jobs) {
      if(['failed','queued','cancelled'].includes(j.status)||j.kind==='handover')continue;
      const next=ph==='completed'?'complete':j.kind==='return'?'scheduled':ph==='away'?'active':'scheduled';
      if(next!==j.status){j.status=next;if(!quiet&&next==='complete')event(state,r.id,'Return completed',`${j.kind}: scheduled window ended; simulated settings restored.`);}
    }
  }
}
export function retryJobs(state,id,actor) {if(actor.role!=='manager')throw Error('Only a manager can retry automations.');runJobs(state,id);}
export function cancel(state,id,actor) {
  const r=state.requests.find(r=>r.id===id);if(!r)throw Error('Request not found.');
  if(actor.role!=='manager'&&actor.id!==r.personId)throw Error('You can only cancel your own request.');
  if(!['pending','approved'].includes(r.status)||phase(r,state)==='completed')throw Error('This request cannot be cancelled.');
  r.status='cancelled';for(const j of r.jobs)j.status='cancelled';
  event(state,id,'Request cancelled','Simulated calendar blocks removed, pending steps cancelled, and previous reply settings restored.',actor.name);
}
export function advance(state,newNow) {
  if(!Number.isFinite(Date.parse(newNow))||newNow<state.now)throw Error('Choose a later time. Reset the demo to go back.');
  state.now=newNow;reconcile(state);event(state,null,'Demo clock advanced',`Now ${state.now}.`,'Demo controls');
}
export function integrationPlan(r) {
  const p=person(r.personId),win=windowFor(r);
  if(r.provider==='Google Workspace')return {
    calendar:{method:'POST',endpoint:'https://www.googleapis.com/calendar/v3/calendars/primary/events',body:{summary:'Out of office',eventType:'outOfOffice',visibility:'private',start:{dateTime:win.start,timeZone:ZONE},end:{dateTime:win.end,timeZone:ZONE},outOfOfficeProperties:{autoDeclineMode:'declineNone'}}},
    email:{method:'PUT',endpoint:'https://gmail.googleapis.com/gmail/v1/users/me/settings/vacation',body:{enableAutoReply:true,responseSubject:'Out of office',responseBodyPlainText:r.reply,restrictToDomain:r.audience==='internal',restrictToContacts:false,startTime:String(Date.parse(win.start)),endTime:String(Date.parse(win.end))}},
  };
  return {
    calendar:{method:'POST',endpoint:`https://graph.microsoft.com/v1.0/users/${p.email}/events`,body:{subject:'Out of office',showAs:'oof',sensitivity:'private',start:{dateTime:win.start.replace('Z',''),timeZone:'UTC'},end:{dateTime:win.end.replace('Z',''),timeZone:'UTC'},transactionId:r.id}},
    email:{method:'PATCH',endpoint:`https://graph.microsoft.com/v1.0/users/${p.email}/mailboxSettings`,body:{automaticRepliesSetting:{status:'scheduled',externalAudience:r.audience==='internal'?'none':'all',scheduledStartDateTime:{dateTime:win.start.replace('Z',''),timeZone:'UTC'},scheduledEndDateTime:{dateTime:win.end.replace('Z',''),timeZone:'UTC'},internalReplyMessage:r.reply,externalReplyMessage:r.audience==='internal'?'':r.reply}}},
  };
}
