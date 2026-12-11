import test from 'node:test';
import assert from 'node:assert/strict';
import {seed,MANAGER,EMPLOYEE,daysOff,evaluate,approve,decline,submit,cancel,runJobs,retryJobs,advance,phase,windowFor,balance,integrationPlan,changeBackup,zonedTime,overlaps} from '../engine.js';
const request=(s,id='REQ-101')=>s.requests.find(r=>r.id===id);
const draft=overrides=>({personId:'maya',start:'2026-12-21',end:'2026-12-21',portion:'full',backupId:'eli',type:'Vacation',provider:'Microsoft 365',audience:'all',handover:'Eli has the case notes.',reply:'Away. Contact Eli.',...overrides});

test('approval creates exactly one automation plan and can be safely repeated',()=>{
  const s=seed(),r=approve(s,'REQ-101',MANAGER);assert.equal(r.jobs.length,4);runJobs(s,r.id);const before=structuredClone(r.jobs);approve(s,r.id,MANAGER);runJobs(s,r.id);assert.deepEqual(r.jobs,before);
});
test('employee cannot approve, decline, retry, or submit for a teammate',()=>{
  const s=seed();assert.throws(()=>approve(s,'REQ-101',EMPLOYEE),/manager/);assert.throws(()=>decline(s,'REQ-101',EMPLOYEE,'No'),/manager/);assert.throws(()=>retryJobs(s,'REQ-107',EMPLOYEE),/manager/);assert.throws(()=>submit(s,draft({personId:'eli'}),EMPLOYEE),/yourself/);
});
test('unavailable backup blocks approval without creating any jobs',()=>{
  const s=seed();assert.throws(()=>approve(s,'REQ-102',MANAGER),/Sam Rivera is also away/);assert.equal(request(s,'REQ-102').status,'pending');assert.equal(request(s,'REQ-102').jobs.length,0);
});
test('staffing is re-evaluated after another manager approval',()=>{
  const s=seed();approve(s,'REQ-101',MANAGER);changeBackup(s,'REQ-102','eli',MANAGER);assert.throws(()=>approve(s,'REQ-102',MANAGER),/would have 1 available/);
});
test('an assigned handover contact cannot disappear on approved dates',()=>{
  const s=seed(),r=submit(s,draft({personId:'drew',backupId:'theo',start:'2026-12-14',end:'2026-12-14',portion:'pm'}),MANAGER);
  // The morning handover is not a conflict with an afternoon request.
  assert.equal(evaluate(s,r).warnings.length,0);
  r.portion='full';assert.ok(evaluate(s,r).warnings.some(x=>x.includes('handover contact for approved')));
});
test('vacation counts working days and half-days, excluding policy holidays',()=>{
  assert.equal(daysOff(draft({start:'2026-12-24',end:'2026-12-28'})),2);
  assert.equal(daysOff(draft({portion:'am'})),.5);
  assert.equal(daysOff(draft({start:'2026-12-31',end:'2027-01-04'})),2);
});
test('morning and afternoon requests do not overlap',()=>{
  assert.equal(overlaps(draft({portion:'am'}),draft({portion:'pm'})),false);
  assert.equal(overlaps(draft({portion:'am'}),draft()),true);
});
test('invalid ranges, weekend boundaries, and multi-date half-days are rejected',()=>{
  const s=seed();for(const input of [draft({start:'2026-12-23',end:'2026-12-21'}),draft({start:'2026-12-19',end:'2026-12-20'}),draft({end:'2026-12-22',portion:'am'}),draft({start:'2026-02-30',end:'2026-02-30'})])assert.throws(()=>submit(s,input,EMPLOYEE));
});
test('past half-day cannot be submitted in the afternoon',()=>{
  const s=seed();advance(s,'2026-12-14T19:00:00.000Z');assert.throws(()=>submit(s,draft({start:'2026-12-14',end:'2026-12-14',portion:'am'}),EMPLOYEE),/already ended/);
});
test('overlap and insufficient vacation balance prevent submission',()=>{
  const s=seed();assert.throws(()=>submit(s,draft({start:'2026-12-16',end:'2026-12-18'}),EMPLOYEE),/overlapping/);
  assert.throws(()=>submit(s,draft({start:'2027-01-04',end:'2027-01-29'}),EMPLOYEE),/balance/);
});
test('pending reservations release after decline, with a required reason',()=>{
  const s=seed(),before=balance(s,'maya').remaining;assert.throws(()=>decline(s,'REQ-101',MANAGER,''),/reason/);decline(s,'REQ-101',MANAGER,'Please pick another week.');assert.equal(balance(s,'maya').remaining,before+3);assert.equal(request(s).jobs.length,0);
});
test('cancelling an approved plan releases balance and suppresses all queued work',()=>{
  const s=seed(),before=balance(s,'maya').remaining;approve(s,'REQ-101',MANAGER);cancel(s,'REQ-101',EMPLOYEE);runJobs(s,'REQ-101');assert.ok(request(s).jobs.every(j=>j.status==='cancelled'&&j.attempts===0));assert.equal(balance(s,'maya').remaining,before+3);
});
test('one injected timeout leaves other steps intact; retry is idempotent',()=>{
  const s=seed();s.fault='email';approve(s,'REQ-101',MANAGER);runJobs(s,'REQ-101');const r=request(s),email=r.jobs.find(j=>j.kind==='email');assert.equal(email.status,'failed');assert.equal(r.jobs.find(j=>j.kind==='calendar').status,'scheduled');const receipts=r.jobs.filter(j=>j.kind!=='email').map(j=>j.receipt);retryJobs(s,r.id,MANAGER);assert.equal(email.status,'scheduled');assert.equal(email.attempts,2);assert.deepEqual(r.jobs.filter(j=>j.kind!=='email').map(j=>j.receipt),receipts);retryJobs(s,r.id,MANAGER);assert.equal(email.attempts,2);
});
test('paused connector stays failed until resumed, even after time travel',()=>{
  const s=seed();s.connections.microsoft=false;approve(s,'REQ-101',MANAGER);runJobs(s,'REQ-101');advance(s,windowFor(request(s)).start);retryJobs(s,'REQ-101',MANAGER);assert.equal(request(s).jobs.find(j=>j.kind==='email').status,'failed');s.connections.microsoft=true;retryJobs(s,'REQ-101',MANAGER);assert.equal(request(s).jobs.find(j=>j.kind==='email').status,'active');
});
test('departure activates replies and return completes the lifecycle',()=>{
  const s=seed();approve(s,'REQ-101',MANAGER);runJobs(s,'REQ-101');const r=request(s),win=windowFor(r);assert.equal(phase(r,s),'scheduled');advance(s,win.start);assert.equal(phase(r,s),'away');assert.equal(r.jobs.find(j=>j.kind==='email').status,'active');advance(s,win.end);assert.equal(phase(r,s),'completed');assert.ok(r.jobs.every(j=>j.status==='complete'));assert.throws(()=>cancel(s,r.id,EMPLOYEE),/cannot/);
});
test('DST conversion honors America/New_York in summer and winter',()=>{
  assert.equal(zonedTime('2026-12-14',9),'2026-12-14T14:00:00.000Z');assert.equal(zonedTime('2026-07-14',9),'2026-07-14T13:00:00.000Z');
});
test('API plans use scheduled windows and honor internal-only replies',()=>{
  const r={...draft({audience:'internal'}),id:'REQ-200'};const ms=integrationPlan(r);assert.equal(ms.email.body.automaticRepliesSetting.externalAudience,'none');assert.equal(ms.email.body.automaticRepliesSetting.externalReplyMessage,'');assert.equal(ms.calendar.body.showAs,'oof');const google=integrationPlan({...r,provider:'Google Workspace'});assert.equal(google.email.body.restrictToDomain,true);assert.equal(google.calendar.body.eventType,'outOfOffice');assert.ok(Number(google.email.body.endTime)>Number(google.email.body.startTime));assert.equal(JSON.stringify(ms).includes('case notes'),false);
});
test('browser persistence round-trip preserves requests, jobs, and audit entries',()=>{
  const s=seed();approve(s,'REQ-101',MANAGER);runJobs(s,'REQ-101');const restored=JSON.parse(JSON.stringify(s));assert.deepEqual(restored,s);assert.equal(phase(request(restored),restored),'scheduled');
});
