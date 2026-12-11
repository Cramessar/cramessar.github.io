import {VERSION,ZONE,TEAMS,PEOPLE,MANAGER,EMPLOYEE,person,addDays,dates,seed,daysOff,balance,evaluate,phase,currentDay,teamAvailability,defaultReply,windowFor,submit,approve,decline,cancel,changeBackup,runJobs,retryJobs,reconcile,advance,integrationPlan,event} from './engine.js';

const STORAGE='relay-demo-v1';
let state;
try {const loaded=JSON.parse(localStorage.getItem(STORAGE));state=loaded?.version===VERSION&&Array.isArray(loaded.requests)&&Array.isArray(loaded.audit)&&loaded.connections&&loaded.policy?loaded:seed();} catch{state=seed();}
let actor=MANAGER, route='overview', requestFilter='all', search='', teamFilter='all', week='2026-12-14', modal=null, toastTimer, busy=false, returnFocus=null, generation=0;
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const paths={
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  calendar:'M4 5h16v16H4zM16 3v4M8 3v4M4 10h16M8 14h2m4 0h2m-8 4h2',
  requests:'M8 3h8v4H8zM8 5H5v16h14V5h-3M8 12h8m-8 4h5',
  people:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M16 3a4 4 0 0 1 0 8m6 10v-2a4 4 0 0 0-3-3.8M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  bolt:'m13 2-9 12h7l-1 8 10-13h-7l0-7Z',
  link:'m10 13 4-4M8 16l-2 2a4 4 0 0 1-6-6l5-5a4 4 0 0 1 6 0m2 1 2-2a4 4 0 0 1 6 6l-5 5a4 4 0 0 1-6 0',
  clock:'M12 8v4l3 2M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z',
  settings:'m9 3-1 3-3 1-2 4 2 3 1 3 3 1 3 3 3-3 3-1 1-3 2-3-2-4-3-1-1-3H9ZM16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  mail:'M3 5h18v14H3zM3 5l9 7 9-7',check:'m5 12 4 4L19 6',plus:'M12 5v14M5 12h14',
  close:'m6 6 12 12M6 18 18 6',left:'m14 6-6 6 6 6',right:'m10 6 6 6-6 6',
  shield:'m12 2 9 4v6c0 5-9 10-9 10S3 17 3 12V6l9-4Zm-4 10 3 3 5-6',
  alert:'m12 3 10 18H2L12 3Zm0 6v5m0 3v1',
  leaf:'M5 19C0 7 12 4 21 3c0 11-4 18-12 16M3 22 16 9',
  search:'m21 21-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z',
  activity:'M2 12h5l3-8 4 16 3-8h5',
  sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  refresh:'M20 11a8 8 0 0 0-14-5L3 9m0-6v6h6M4 13a8 8 0 0 0 14 5l3-3m0 6v-6h-6',
  book:'M12 5v16M12 5C7 2 3 3 3 3v16s4-1 9 2c5-3 9-2 9-2V3s-4-1-9 2Z',
  download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',menu:'M4 6h16M4 12h16M4 18h16',
  lock:'M5 10h14v11H5zM8 10V6a4 4 0 0 1 8 0v4',spark:'m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5L12 2Z',
};
const icon=name=>`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name]||paths.grid}"/></svg>`;
const mark=()=>'<svg class="brand-mark" viewBox="0 0 40 40" aria-hidden="true"><path d="M7 10h11a8 8 0 0 1 0 16H7V10Zm15 4h11v16H22a8 8 0 0 1 0-16Z"/></svg>';
const avatar=(p,size='')=>`<span class="avatar ${size}" style="background:${p?.color||'#e5eadf'}" aria-hidden="true">${p?.initials||'CR'}</span>`;
const personEl=(p,sub='')=>`<div class="person">${avatar(p)}<div><strong>${esc(p.name)}</strong>${sub?`<span class="muted">${esc(sub)}</span>`:''}</div></div>`;
const dateFmt=(date,opts={month:'short',day:'numeric'})=>new Date(date+'T12:00:00Z').toLocaleDateString('en-US',{timeZone:'UTC',...opts});
const dateRange=r=>r.start===r.end?dateFmt(r.start):r.start.slice(0,7)===r.end.slice(0,7)?`${dateFmt(r.start)}–${Number(r.end.slice(-2))}`:`${dateFmt(r.start)}–${dateFmt(r.end)}`;
const duration=r=>`${daysOff(r)} ${daysOff(r)===1?'day':'days'}${r.portion==='am'?' · morning':r.portion==='pm'?' · afternoon':''}`;
const stamp=time=>new Date(time).toLocaleString('en-US',{timeZone:ZONE,month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
const phaseText={pending:'Pending',scheduled:'Scheduled',away:'Away now',completed:'Completed',cancelled:'Cancelled',declined:'Declined',approved:'Approved',attention:'Needs attention',queued:'Preparing',failed:'Needs retry',active:'Active',complete:'Complete'};
const badge=(key,label)=>`<span class="badge ${key}">${esc(label||phaseText[key]||key)}</span>`;
const visibleRequests=()=>state.requests.filter(r=>actor.role==='manager'||r.personId===actor.id);
const routeTitles={overview:'Overview',requests:'Requests',coverage:'Team calendar',automations:'Automations',connections:'Connections',activity:'Activity log',settings:'Workspace policy'};
function persist(){try{localStorage.setItem(STORAGE,JSON.stringify(state));}catch{toast('Browser storage is unavailable. Changes will last for this session.');}}
function toast(message){const el=document.getElementById('toast');el.textContent=message;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),4500);}
function navItem(key,label,ico,count){return `<a href="#${key}" class="${route===key?'active':''}" ${route===key?'aria-current="page"':''}>${icon(ico)}<span>${label}</span>${count?`<span class="nav-count">${count}</span>`:''}</a>`;}
function render(){
  const pending=visibleRequests().filter(r=>r.status==='pending').length;
  const manager=actor.role==='manager';
  if(!manager&&['connections','settings','activity','automations'].includes(route)){route='overview';history.replaceState(null,'','#overview');}
  document.title=`${routeTitles[route]} · Relay`;
  document.getElementById('app').innerHTML=`
  <aside class="sidebar" aria-label="Workspace navigation"><a class="brand" href="#overview">${mark()}relay<span class="sr-only"> home</span></a><button class="icon-button nav-close" data-action="menu" aria-label="Close navigation">${icon('close')}</button>
    <div class="workspace-name"><span class="workspace-icon">✳</span><div>Northstar Labs<span class="muted micro" style="display:block;font-weight:400">Demo workspace</span></div></div>
    <p class="section-label">Workspace</p><nav class="nav">${navItem('overview','Overview','grid')}${navItem('requests',manager?'Requests':'My requests','requests',pending)}${navItem('coverage','Team calendar','calendar')}${manager?navItem('automations','Automations','bolt'):''}</nav>
    ${manager?`<p class="section-label" style="margin-top:30px">Manage</p><nav class="nav">${navItem('connections','Connections','link')}${navItem('activity','Activity log','activity')}${navItem('settings','Workspace policy','settings')}</nav>`:''}
    <div class="sidebar-spacer"></div><div class="sidebar-note"><div class="note-icon">${icon('leaf')}</div><p>Good time off starts<br>with a good handover.</p><button data-action="tour">Take the 2-minute tour</button></div>
    <div class="sidebar-profile">${manager?avatar({initials:'CR',color:'#e4ebdd'}):avatar(person('maya'))}<div><strong>${actor.name}</strong><div class="micro">${manager?'Workspace manager':'Support engineer'}</div></div></div>
  </aside>
  <div class="shell"><header class="topbar"><button class="icon-button menu-toggle" data-action="menu" aria-label="Toggle navigation">${icon('menu')}</button><div class="mobile-brand">${mark()}relay</div><div class="breadcrumb">Workspace <span>/</span><strong>${routeTitles[route]}</strong></div><div class="topbar-controls"><span class="demo-pill">${icon('spark')}Interactive demo</span><label class="sr-only" for="role-select">Demo role</label><select class="role-select" id="role-select"><option value="manager" ${manager?'selected':''}>Manager · Chris</option><option value="employee" ${!manager?'selected':''}>Employee · Maya</option></select><button class="icon-button" data-action="tour" aria-label="About this demo">${icon('book')}</button>${avatar({initials:manager?'CR':'MC',color:manager?'#e4ebdd':'#e6e7ff'})}</div></header>
    <div class="demo-bar"><span>Demo workspace · Fictional team. Calendar and email actions are simulated.</span><button data-action="demo-clock">${stamp(state.now)} ET</button></div>
    <main id="main" tabindex="-1">${({overview:overviewPage,requests:requestsPage,coverage:coveragePage,automations:automationsPage,connections:connectionsPage,activity:activityPage,settings:settingsPage}[route]||overviewPage)()}
    <footer class="footer-note"><span>Built by <a href="https://cramessar.github.io" target="_blank" rel="noopener noreferrer">Christopher Ramessar</a> · Thoughtful tools for real teams.</span><span>All times Eastern · Changes saved in this browser</span></footer></main></div>`;
}
function heading(title,subtitle,actions='',eyebrow=''){return `<div class="page-heading"><div>${eyebrow?`<div class="eyebrow">${eyebrow}</div>`:''}<h1>${title}</h1><p>${subtitle}</p></div><div class="heading-actions row">${actions}</div></div>`;}
const requestButton=()=>`<button class="btn primary" data-action="new-request">${icon('plus')}Request time off</button>`;
function stat(label,value,unit,detail,ico,attention=false){return `<div class="stat"><div class="stat-top">${label}<span class="stat-icon">${icon(ico)}</span></div><div class="stat-value">${value}${unit?`<span>${unit}</span>`:''}</div><div class="stat-bottom ${attention?'attention':''}">${detail}</div></div>`;}
function overviewPage(){
  const manager=actor.role==='manager', all=visibleRequests(), pending=all.filter(r=>r.status==='pending');
  const away=state.requests.filter(r=>phase(r,state)==='away'), issues=all.filter(r=>r.status==='approved'&&r.jobs.some(j=>j.status==='failed'));
  const availability=PEOPLE.length-away.length, bal=balance(state,'maya');
  return heading(manager?'Time away. Everything covered.':'Make room for time away.',manager?'A clear view of who’s away, who’s covering, and what’s taken care of.':'Plan your time off. We’ll help get the handover right.',requestButton(),`${dateFmt(currentDay(state),{weekday:'long',month:'long',day:'numeric'})} · Your workspace at a glance`)+`
  <div class="stats">${manager?stat('Away right now',away.length,'people','With a handover contact','sun'):stat('Vacation available',bal.remaining,'days','After pending and approved time','sun')}${stat(manager?'Awaiting approval':'Pending requests',pending.length,'',pending.length?'Ready for a thoughtful review':'You’re all caught up','requests')}${stat('Team available',Math.round(availability/PEOPLE.length*100)+'%','',`${availability} of ${PEOPLE.length} people available`,'people')}${stat('Automation alerts',issues.length,'',issues.length?'A quick retry is needed':'Everything is taken care of','bolt',issues.length>0)}</div>
  <div class="dashboard-grid"><div class="stack"><section class="panel"><div class="panel-head"><div><h2>This week’s coverage</h2><p>A little visibility goes a long way.</p></div>${weekControls()}</div>${timeline(false)}<div class="panel-foot"><div class="legend"><span><i></i>Approved</span><span><i class="pending"></i>Pending</span></div><a href="#coverage" class="link-button">View team calendar</a></div></section>
    <section class="panel"><div class="panel-head"><h2>${manager?'A few things to review':'Your upcoming requests'} <span class="badge pending" style="margin-left:7px">${pending.length}</span></h2><a class="link-button" href="#requests">View all</a></div><div class="request-list">${pending.length?pending.slice(0,3).map(requestRow).join(''):empty('All caught up','New requests will appear here.','check')}</div></section>
    ${issues.length?`<div class="attention-banner">${icon('alert')}<span>${person(issues[0].personId).name.split(' ')[0]}’s automatic reply needs a retry.</span><span class="spacer"></span><button data-action="detail" data-id="${issues[0].id}">Take a look</button></div>`:''}
  </div><div class="stack dashboard-side"><section class="automation-card"><div class="eyebrow">The Relay effect</div><h2>One approval.<br> All the loose ends, tied.</h2><p>A break should feel like a break.<br>Let the handover happen.</p><ol class="automation-steps"><li><span class="step-icon first">${icon('check')}</span><div class="step-copy"><strong>Time off approved</strong><small>Coverage checked. Team protected.</small></div></li><li><span class="step-icon">${icon('calendar')}</span><div class="step-copy"><strong>Calendar blocked</strong><small>Everyone knows when you’re away.</small></div></li><li><span class="step-icon">${icon('mail')}</span><div class="step-copy"><strong>Replies taken care of</strong><small>A helpful answer, even while away.</small></div></li><li><span class="step-icon">${icon('refresh')}</span><div class="step-copy"><strong>A smooth return</strong><small>Settings restored when you’re back.</small></div></li></ol><button class="btn lime" data-action="detail" data-id="REQ-101">See it in action</button><div class="automation-foot">${icon('lock')}Safe to explore. No real emails sent.</div></section>
    <section class="mini-panel"><div class="row between" style="margin-bottom:17px"><h3 style="margin:0">Recent activity</h3>${icon('activity')}</div><ol class="activity-list">${state.audit.filter(e=>manager||all.some(r=>r.id===e.requestId)).slice(0,3).map(e=>`<li><strong>${esc(e.action)}</strong><small>${e.requestId?esc(person(state.requests.find(r=>r.id===e.requestId)?.personId)?.name||''):''} · ${stamp(e.at)}</small></li>`).join('')}</ol>${manager?'<a class="link-button" href="#activity" style="display:block;margin-top:18px">View activity log</a>':''}</section></div></div>`;
}
function weekControls(){return `<div class="timeline-controls"><button class="icon-button" data-action="prev-week" aria-label="Previous week">${icon('left')}</button><span>${dateFmt(week)}–${Number(addDays(week,4).slice(-2))}</span><button class="icon-button" data-action="next-week" aria-label="Next week">${icon('right')}</button></div>`;}
function timeline(full){
  const weekDays=dates(week,addDays(week,4));
  const members=PEOPLE.filter(p=>teamFilter==='all'||p.team===teamFilter);
  const shown=full?members:members.filter(p=>state.requests.some(r=>r.personId===p.id&&['approved','pending'].includes(r.status)&&r.end>=week&&r.start<=weekDays.at(-1))).slice(0,6);
  return `<div class="timeline-scroll"><div class="timeline"><div class="timeline-head"><div>TEAM MEMBER</div>${weekDays.map(day=>`<div class="${day===currentDay(state)?'today':''}">${dateFmt(day,{weekday:'short'})}<br><b>${Number(day.slice(-2))}</b></div>`).join('')}</div>${shown.map(p=>`<div class="timeline-row"><div class="timeline-person">${personEl(p)}</div>${weekDays.map((day,i)=>`<div class="timeline-cell ${day===currentDay(state)?'current':''}" style="grid-column:${i+2}"></div>`).join('')}${state.requests.filter(r=>r.personId===p.id&&['pending','approved'].includes(r.status)&&r.end>=week&&r.start<=weekDays.at(-1)).map(r=>{const start=Math.max(0,weekDays.findIndex(d=>d>=r.start));const count=weekDays.filter(d=>d>=r.start&&d<=r.end).length;if(!count)return '';return `<button class="bar ${r.status==='pending'?'pending':''} ${r.portion}" style="grid-column:${start+2}/span ${count}" data-action="detail" data-id="${r.id}" aria-label="${esc(p.name)}: ${esc(dateRange(r))}, ${r.status}">${count>1?icon(r.status==='pending'?'clock':'sun'):''}${count>1?`${r.status==='pending'?'Requested':'Away'} · ${duration(r)}`:r.portion==='am'?'AM':r.portion==='pm'?'PM':'Away'}</button>`;}).join('')}</div>`).join('')}</div></div>${!shown.length?empty('A clear week','No time away on this week’s calendar.','calendar'):''}`;
}
function requestRow(r){const check=evaluate(state,r);return `<div class="request-row">${personEl(person(r.personId),person(r.personId).team)}<div class="request-date">${dateRange(r)}<small>${duration(r)}</small></div>${check.errors.length||check.warnings.length?badge('attention','Check coverage'):badge('approved','Coverage ready')}<button class="btn small" data-action="detail" data-id="${r.id}">${actor.role==='manager'?'Review':'View'}</button></div>`;}
function empty(title,description,ico='calendar'){return `<div class="empty">${icon(ico)}<h3>${title}</h3><p>${description}</p></div>`;}
function requestsPage(){
  const all=visibleRequests(), items=all.filter(r=>(requestFilter==='all'||r.status===requestFilter)&&(teamFilter==='all'||person(r.personId).team===teamFilter)&&`${person(r.personId).name} ${r.id}`.toLowerCase().includes(search.toLowerCase()));
  return heading(actor.role==='manager'?'Time off, thoughtfully managed.':'Your next well-earned break.',actor.role==='manager'?'Review the plan, check the handover, then make it official.':'Your requests, handover contacts, and what happens next.',requestButton())+`
    <div class="toolbar"><div class="tabs" role="group" aria-label="Request status">${['all','pending','approved','declined','cancelled'].map(key=>`<button data-action="filter-requests" data-value="${key}" class="${requestFilter===key?'active':''}" aria-pressed="${requestFilter===key}">${key==='all'?'All requests':phaseText[key]}<span>${all.filter(r=>key==='all'||r.status===key).length}</span></button>`).join('')}</div></div><div class="toolbar"><div class="search-box">${icon('search')}<label class="sr-only" for="request-search">Search requests</label><input id="request-search" placeholder="Search people or request ID" value="${esc(search)}"></div>${teamSelect()}</div>
    <section class="panel"><div class="table-scroll"><table class="data-table"><thead><tr><th scope="col">Employee</th><th scope="col">Time away</th><th scope="col">Handover</th><th scope="col">Status</th><th scope="col"><span class="sr-only">Actions</span></th></tr></thead><tbody>${items.map(r=>`<tr><td>${personEl(person(r.personId),person(r.personId).team)}</td><td>${dateRange(r)}<span class="muted micro" style="display:block;margin-top:4px">${duration(r)} · ${r.type}</span></td><td>${esc(person(r.backupId).name)}</td><td>${badge(phase(r,state))}</td><td><button class="btn small" data-action="detail" data-id="${r.id}">${r.status==='pending'&&actor.role==='manager'?'Review':'View'}</button></td></tr>`).join('')}</tbody></table></div>${!items.length?empty('No requests here','Try another filter, or request some time away.','search'):''}<div class="panel-foot">${items.length} ${items.length===1?'request':'requests'} · ${actor.role==='manager'?'All team requests':'Only your requests'}</div></section>`;
}
function teamSelect(){return `<label class="sr-only" for="team-filter">Filter by team</label><select class="filter-select" id="team-filter"><option value="all">All teams</option>${TEAMS.map(t=>`<option ${teamFilter===t?'selected':''}>${t}</option>`).join('')}</select>`;}
function coveragePage(){
  const today=currentDay(state);
  return heading('A team view, without the guesswork.','Plan ahead with approved absences and pending requests side by side.',requestButton())+`
    <div class="coverage-cards">${TEAMS.map(team=>{const available=Math.min(teamAvailability(state,team,today,'am').length,teamAvailability(state,team,today,'pm').length);return `<section class="coverage-card"><div class="row between"><h3>${team}</h3>${badge(available<state.policy.minCoverage?'attention':'approved',available<state.policy.minCoverage?'Below minimum':'Covered')}</div><div class="team-number">${available}<small> / 4 available today</small></div><div class="meter ${available<state.policy.minCoverage?'warning':''}"><span style="width:${available*25}%"></span></div><p class="micro muted" style="margin-top:11px">${state.policy.minCoverage} required · lowest half-day staffing</p></section>`;}).join('')}</div>
    <div class="toolbar">${teamSelect()}<button class="btn small" data-action="current-week">This demo week</button></div><section class="panel"><div class="panel-head"><div><h2>Team calendar</h2><p>Click any absence to see the handover.</p></div>${weekControls()}</div>${timeline(true)}<div class="panel-foot"><div class="legend"><span><i></i>Approved</span><span><i class="pending"></i>Pending</span></div><span>Monday–Friday · Eastern time</span></div></section>`;
}
const jobNames={calendar:'Calendar blocked',email:'Automatic replies',handover:'Handover notification',return:'Restore on return'};
const jobIcons={calendar:'calendar',email:'mail',handover:'people',return:'refresh'};
function automationsPage(){
  const runs=state.requests.filter(r=>r.jobs.length&&r.status==='approved'), failed=runs.filter(r=>r.jobs.some(j=>j.status==='failed'));
  return heading('The follow-through is built in.','Every approval creates a trackable plan. Failed steps can be retried on their own.',`<button class="btn" data-action="demo-clock">${icon('clock')}Demo clock</button>`)+`
    <div class="stats">${stat('Automation plans',runs.length,'','One plan per approval','bolt')}${stat('Steps completed',runs.flatMap(r=>r.jobs).filter(j=>j.status==='complete').length,'','Including handover notifications','check')}${stat('Scheduled or active',runs.flatMap(r=>r.jobs).filter(j=>['scheduled','active'].includes(j.status)).length,'','Ready for departure and return','clock')}${stat('Needs attention',failed.length,'',failed.length?'Retry only the affected step':'No failed steps','alert',failed.length>0)}</div>
    <section class="panel"><div class="panel-head"><div><h2>Time-away automation</h2><p>Calendar · Replies · Handover · Return</p></div>${badge('scheduled','Simulated connections')}</div>${runs.map(r=>`<div class="automation-row">${personEl(person(r.personId),`${dateRange(r)} · ${r.provider}`)}<div class="automation-mini">${r.jobs.map(j=>`<span class="${j.status}" title="${jobNames[j.kind]}: ${phaseText[j.status]||j.status}">${icon(jobIcons[j.kind])}</span>`).join('')}</div>${badge(r.jobs.some(j=>j.status==='failed')?'attention':phase(r,state),r.jobs.some(j=>j.status==='failed')?'Needs attention':phase(r,state)==='away'?'Active':phaseText[phase(r,state)])}<button class="btn small" data-action="detail" data-id="${r.id}">Inspect</button></div>`).join('')}${!runs.length?empty('Ready when you are','Approve a request to create its automation plan.','bolt'):''}</section><div class="callout" style="margin-top:22px">${icon('shield')}<div><strong>Approval and automation have separate statuses.</strong><p>A provider timeout never silently turns a pending request into a successful automation. Retry the failed step while keeping completed work intact.</p></div></div>`;
}
function connectionsPage(){return heading('Works where your team works.','Explore the connection behavior without touching a real account.')+`
  <div class="connection-grid">${[['microsoft','Microsoft 365','Outlook calendar and mailbox replies.'],['google','Google Workspace','Google Calendar and Gmail vacation replies.']].map(([key,name,desc])=>`<section class="panel connection-card"><div class="row between"><div class="provider-logo">${key==='microsoft'?'<span class="ms-mark"><i></i><i></i><i></i><i></i></span>':'<span class="google-mark">G</span>'}</div>${badge(state.connections[key]?'approved':'attention',state.connections[key]?'Demo ready':'Demo paused')}</div><h2>${name}</h2><p>${desc} Approval prepares a calendar block and a scheduled automatic reply.</p><ul class="capabilities"><li>${icon('check')}Calendar availability</li><li>${icon('check')}Scheduled automatic replies</li><li>${icon('check')}Request-scoped activity history</li></ul><div class="bottom"><span class="small muted">Simulated · no account linked</span><button class="btn small" data-action="toggle-connection" data-value="${key}">${state.connections[key]?'Pause demo':'Resume demo'}</button></div></section>`).join('')}</div>
  <section class="panel" style="margin-top:24px"><div class="panel-head"><div><h2>Try the unhappy path</h2><p>Reliable systems make recovery visible, too.</p></div>${icon('bolt')}</div><div class="panel-body"><div class="row between wrap"><p class="small muted" style="max-width:570px">Make the next email automation time out. Approve a new request, inspect the partial result, then retry the failed step.</p><button class="btn" data-action="inject-failure" ${state.fault?'disabled':''}>${icon('alert')}${state.fault?'Next email will fail':'Fail next email step'}</button></div></div></section>
  <div class="callout" style="margin-top:22px">${icon('lock')}<div><strong>A demo of the workflow, with a clear path to production.</strong><p>Real connections need an organization’s OAuth consent, secure token storage, a durable scheduler, and server-enforced access. No sign-in or mailbox access is requested here.</p></div></div>`;}
function activityPage(){return heading('Every step leaves a trail.','See who made the decision, what ran, and what needs a closer look.',`<button class="btn" data-action="export-audit">${icon('download')}Export activity</button>`)+`<section class="panel"><div class="table-scroll"><table class="data-table activity-table"><thead><tr><th scope="col">When</th><th scope="col">Event</th><th scope="col">Details</th><th scope="col">By</th></tr></thead><tbody>${state.audit.map(e=>`<tr><td>${stamp(e.at)}<small>Eastern time</small></td><td><strong style="font-weight:500">${esc(e.action)}</strong>${e.requestId?`<small><button class="link-button" data-action="detail" data-id="${e.requestId}">${e.requestId}</button></small>`:''}</td><td>${esc(e.detail)}</td><td>${esc(e.actor)}</td></tr>`).join('')}</tbody></table></div></section>`;}
function settingsPage(){return heading('A few clear rules. A healthier team.','The demo policy makes approval decisions consistent and explainable.')+`<div class="settings-grid"><section class="panel"><div class="panel-head"><h2>Northstar’s demo policy</h2>${icon('shield')}</div><div class="panel-body"><dl>${[['Working hours','Monday–Friday, 9 am–5 pm'],['Timezone','America/New_York'],['Minimum staffing','2 available people per team, each half-day'],['Vacation allowance','20 days · 6 already used per person'],['Handover','An available teammate in the same team'],['Non-working days','Weekends, December 25, January 1'],['Partial days','Morning: 9 am–1 pm · Afternoon: 1–5 pm'],['Coverage conflicts','Block approval until resolved']].map(([k,v])=>`<div class="definition"><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></div></section><div class="stack"><section class="panel"><div class="panel-head"><h2>Thoughtful defaults</h2>${icon('leaf')}</div><div class="panel-body"><ul class="check-list"><li>Reply templates omit leave reasons and private handover notes.</li><li>Pending and approved vacation both reserve balance.</li><li>Declined and cancelled requests release their reservation.</li><li>Failed integrations stay visible until retried.</li><li>The return step ends the scheduled absence.</li></ul></div></section><div class="callout">${icon('book')}<div><strong>A focused demonstration</strong><p>This version uses one timezone and one policy. Real organizations need local holidays, regional leave rules, varying shifts, and secure approval delegation.</p></div></div><button class="btn" data-action="reset-confirm">${icon('refresh')}Reset demo workspace</button></div></div>`;}

function showModal(content,drawer=false){
  const already=document.querySelector('dialog');
  if(!already)returnFocus=document.activeElement;
  document.getElementById('modal-root').innerHTML=`<dialog ${drawer?'class="drawer"':''} aria-labelledby="dialog-title">${content}</dialog>`;
  const dialog=document.querySelector('dialog');
  dialog.showModal();
  dialog.addEventListener('cancel',()=>{modal=null;});
  dialog.addEventListener('click',e=>{if(e.target===dialog){const rect=dialog.getBoundingClientRect();if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)closeModal();}});
}
function closeModal(){document.querySelector('dialog')?.close();document.getElementById('modal-root').innerHTML='';modal=null;returnFocus?.isConnected&&returnFocus.focus();}
const dialogHead=(title,subtitle)=>`<div class="dialog-head"><div><h2 id="dialog-title">${title}</h2><p>${subtitle}</p></div><button class="icon-button close-button" data-action="close-modal" aria-label="Close dialog">${icon('close')}</button></div>`;
function newRequest(){
  modal={kind:'new'};
  const start=addDays(currentDay(state),7); // Choose the next working Monday or nearest working date.
  let day=start;while([0,6].includes(new Date(day+'T12:00:00Z').getUTCDay())||['12-25','01-01'].includes(day.slice(5)))day=addDays(day,1);
  const r={personId:'maya',start:day,end:day,portion:'full',backupId:'eli',type:'Vacation',provider:'Microsoft 365'};
  showModal(`${dialogHead('A little time away. A clear plan.','Set the dates. Pick your handover. We’ll handle the follow-through.')}<form id="request-form"><div class="dialog-body"><div class="form-grid">
    <div class="field"><label for="personId">Employee</label><select id="personId" name="personId">${PEOPLE.filter(p=>actor.role==='manager'||p.id===actor.id).map(p=>`<option value="${p.id}">${p.name} · ${p.team}</option>`).join('')}</select></div>
    <div class="field"><label for="type">Time-off type</label><select id="type" name="type"><option>Vacation</option><option>Personal</option><option>Sick leave</option></select></div>
    <div class="field"><label for="start">First day away</label><input type="date" id="start" name="start" required min="${currentDay(state)}" value="${day}"></div>
    <div class="field"><label for="end">Last day away</label><input type="date" id="end" name="end" required min="${day}" value="${day}"></div>
    <div class="field"><label for="portion">Duration</label><select id="portion" name="portion"><option value="full">Full day(s)</option><option value="am">Morning · 9 am–1 pm</option><option value="pm">Afternoon · 1 pm–5 pm</option></select></div>
    <div class="field"><label for="backupId">Handover contact</label><select id="backupId" name="backupId">${PEOPLE.filter(p=>p.team==='Support'&&p.id!=='maya').map(p=>`<option value="${p.id}">${p.name}</option>`).join('')}</select></div>
    <div class="summary-strip full" id="request-summary"></div><div class="full" id="coverage-check"></div>
    <div class="field full"><label for="handover">What should your handover contact know?</label><textarea id="handover" name="handover" required maxlength="1500" placeholder="Open work, important contacts, and where to find the runbook…"></textarea><p class="hint">Internal only. This note never appears in the automatic reply.</p></div>
    <div class="full form-divider"><h3 class="form-section-title">Your away plan</h3></div>
    <div class="field"><label for="provider">Calendar &amp; email</label><select id="provider" name="provider"><option>Microsoft 365</option><option>Google Workspace</option></select></div>
    <div class="field"><label for="audience">Reply audience</label><select id="audience" name="audience"><option value="all">Internal and external senders</option><option value="internal">Internal senders only</option></select></div>
    <div class="field full"><div class="row between"><label for="reply">Automatic reply</label><button type="button" class="link-button" data-action="regenerate-reply">Reset template</button></div><textarea id="reply" name="reply" required maxlength="2500" style="min-height:120px">${esc(defaultReply(r))}</textarea><p class="hint">Dates are inclusive. Scheduled hours and all previews use Eastern time.</p></div>
    <div class="callout full" style="margin:0">${icon('bolt')}<div><strong>Once approved, your away plan is prepared.</strong><p>Calendar block, scheduled email reply, handover notification, and automatic return. All four steps are simulated in this demo.</p></div></div>
  </div><p id="form-error" class="error-text" role="alert"></p></div><div class="dialog-foot"><span class="small muted spacer">A manager reviews every request.</span><button type="button" class="btn" data-action="close-modal">Cancel</button><button class="btn primary" type="submit">Submit request</button></div></form>`);
  updateRequestPreview();
}
function readForm(){return Object.fromEntries(new FormData(document.getElementById('request-form')).entries());}
function updateRequestPreview(){
  const form=document.getElementById('request-form');if(!form)return;
  const r={...readForm(),id:'draft',status:'pending'};
  const check=evaluate(state,{...r,handover:r.handover||'draft',reply:r.reply||'draft'});
  const remaining=balance(state,r.personId).remaining;
  document.getElementById('request-summary').innerHTML=`<span><strong>${duration(r)}</strong> requested</span><span><strong>${remaining}</strong> vacation days available</span>`;
  document.getElementById('coverage-check').innerHTML=check.errors.length||check.warnings.length?`<div class="callout warning" style="margin:0">${icon('alert')}<div><strong>${check.errors.length?'Check these details':'Needs attention before approval'}</strong><p>${esc([...check.errors,...check.warnings].join(' '))}</p></div></div>`:`<div class="row small" style="color:#64864a">${icon('shield')}Coverage looks good · at least ${check.minAvailable} teammates remain available.</div>`;
}
function detail(id,message=''){
  const r=state.requests.find(r=>r.id===id);if(!r){toast('Request not found.');return;}
  const p=person(r.personId), manager=actor.role==='manager',own=actor.id===r.personId,canView=manager||own;
  modal={kind:'detail',id};
  if(!canView){showModal(`${dialogHead('Time away','Shared team calendar')}<div class="dialog-body">${personEl(p,p.team)}<dl class="detail-meta"><div><dt>Dates</dt><dd>${dateRange(r)}</dd></div><div><dt>Status</dt><dd>${badge(phase(r,state))}</dd></div><div><dt>Duration</dt><dd>${duration(r)}</dd></div><div><dt>Handover contact</dt><dd>${esc(person(r.backupId).name)}</dd></div></dl><p class="small muted" style="margin-top:20px">Handover notes and reply settings are visible to the employee and manager.</p></div>`,true);return;}
  const check=evaluate(state,r),blocked=check.errors.length||check.warnings.length,failed=r.jobs.some(j=>j.status==='failed');
  showModal(`${dialogHead(r.status==='pending'?'A quick review. A better handover.':'Time-away plan',`${r.id} · ${r.provider}`)}<div class="dialog-body"><div class="row between">${personEl(p,p.team)}${badge(phase(r,state))}</div>
    <dl class="detail-meta"><div><dt>Time away</dt><dd>${dateRange(r)}, ${r.start.slice(0,4)}</dd></div><div><dt>Duration</dt><dd>${duration(r)}</dd></div><div><dt>Type</dt><dd>${r.type}</dd></div><div><dt>Scheduled hours</dt><dd>${r.portion==='am'?'9 am–1 pm':r.portion==='pm'?'1–5 pm':'9 am first day–5 pm last day'} ET</dd></div></dl>
    ${r.status==='pending'?`<div class="callout ${blocked?'warning':''}">${icon(blocked?'alert':'shield')}<div><strong>${blocked?'Resolve before approving':'Coverage is ready'}</strong><p>${blocked?esc([...check.errors,...check.warnings].join(' ')):`${check.minAvailable} ${p.team} teammates remain available. The policy requires ${state.policy.minCoverage}.`}</p></div></div>`:''}
    ${r.status==='declined'?`<div class="callout warning">${icon('requests')}<div><strong>Manager’s note</strong><p>${esc(r.reason)}</p></div></div>`:''}
    ${r.status==='cancelled'?`<div class="callout">${icon('refresh')}<div><strong>Cancelled and cleaned up</strong><p>Demo calendar blocks and queued actions have been removed. The balance reservation has been released.</p></div></div>`:''}
    <section class="detail-block"><h3>Handover contact</h3>${r.status==='pending'?`<div class="row"><div class="field spacer"><label class="sr-only" for="detail-backup">Handover contact</label><select id="detail-backup">${PEOPLE.filter(b=>b.team===p.team&&b.id!==p.id).map(b=>`<option value="${b.id}" ${b.id===r.backupId?'selected':''}>${b.name}</option>`).join('')}</select></div><button class="btn small" data-action="save-backup" data-id="${id}">Update</button></div>`:personEl(person(r.backupId),person(r.backupId).title)}<p style="margin-top:13px">${esc(r.handover)}</p></section>
    <section class="detail-block"><div class="row between" style="margin-bottom:12px"><h3 style="margin:0">Automatic reply</h3><span class="micro muted">${r.audience==='internal'?'Internal only':'Internal + external'}</span></div><div class="preview-email"><div class="email-head">${icon('mail')}Subject: Out of office</div><div class="email-body">${esc(r.reply)}</div></div></section>
    ${r.jobs.length?`<section class="detail-block"><div class="row between"><h3 style="margin:0">Automation plan</h3>${badge('scheduled','Simulated')}</div><ul class="job-list">${r.jobs.map(j=>`<li class="job-item ${j.status}"><span class="job-symbol">${icon(jobIcons[j.kind])}</span><div><div class="job-head"><strong>${jobNames[j.kind]}</strong>${badge(j.status)}</div><p>${esc(j.detail||(j.kind==='handover'?'Internal handover notice prepared for the demo contact.':j.kind==='return'?'Previous settings restored when the scheduled window ends.':j.kind==='email'?'Automatic reply applies during the approved absence.':'Private “Out of office” block for the approved dates.'))}</p>${j.attempts?`<p class="micro">${j.attempts} ${j.attempts===1?'attempt':'attempts'}${j.receipt?' · Receipt recorded':''}</p>`:''}</div></li>`).join('')}</ul></section>`:r.status==='pending'?`<div class="callout">${icon('bolt')}<div><strong>Four steps follow approval.</strong><p>Calendar block, automatic replies, handover notification, and restore on return.</p></div></div>`:''}
    ${r.status==='approved'&&manager?`<div class="row wrap" style="margin-top:15px">${phase(r,state)==='scheduled'?`<button class="btn small" data-action="jump-start" data-id="${id}">${icon('sun')}Simulate departure</button>`:''}${['scheduled','away'].includes(phase(r,state))?`<button class="btn small" data-action="jump-end" data-id="${id}">${icon('refresh')}Simulate return</button>`:''}</div>`:''}
    <details class="code-details"><summary>Under the hood: integration plan</summary><p class="code-intro">Illustrative API payloads. Nothing is sent. Google’s out-of-office event requires an eligible primary calendar. The demo uses one reply for the selected audience.</p><pre>${esc(JSON.stringify(integrationPlan(r),null,2))}</pre></details>
    <div id="detail-error" class="error-text" role="alert">${esc(message)}</div>
  </div><div class="dialog-foot">${['pending','approved'].includes(r.status)&&phase(r,state)!=='completed'?`<button class="btn ghost" data-action="cancel-confirm" data-id="${id}">Cancel request</button>`:''}<span class="spacer"></span>${r.status==='pending'&&manager?`<button class="btn" data-action="decline-form" data-id="${id}">Decline</button><button class="btn primary" data-action="approve" data-id="${id}" ${blocked||busy?'disabled':''}>${icon('check')}Approve &amp; prepare</button>`:failed&&manager?`<button class="btn primary" data-action="retry" data-id="${id}">${icon('refresh')}Retry failed steps</button>`:`<button class="btn" data-action="close-modal">Done</button>`}</div>`,true);
}
function showTour(){modal={kind:'tour'};showModal(`${dialogHead('Time away, taken care of.','A working product demo by Christopher Ramessar.')}<div class="dialog-body"><p style="font-size:1.05rem;color:#53634a">The approval is only the beginning. Relay takes care of what happens next.</p>${[
  ['requests','Request and review','Switch to Employee · Maya to submit a request, then Manager · Chris to review it. Try a half-day or a conflicting date.'],
  ['shield','Protect the handover','Maya’s seeded request is ready to approve. Quinn’s handover contact is away, so approval is blocked until coverage is resolved.'],
  ['bolt','Watch the follow-through','Approve Maya, inspect the calendar and email plan, then simulate departure and return. Avery’s seeded email timeout shows a recoverable failure.'],
  ['lock','Explore freely','All people and activity are fictional. Everything runs in this browser. The demo role switch is a presentation control, not authentication.'],
  ].map(([ico,title,description])=>`<div class="tour-step"><span>${icon(ico)}</span><div><h3>${title}</h3><p>${description}</p></div></div>`).join('')}<p class="small muted">The demo clock starts on December 14, 2026. Reset the workspace at any time to replay the scenarios.</p></div><div class="dialog-foot"><button class="btn" data-action="close-modal">Explore on my own</button><button class="btn primary" data-action="tour-start">Review Maya’s request</button></div>`);}
function showClock(){modal={kind:'clock'};const tomorrow=addDays(currentDay(state),1);showModal(`${dialogHead('A whole lifecycle, in a few clicks.','Move the demo clock forward to see scheduled actions change.')}<div class="dialog-body"><div class="demo-clock"><span class="small muted">Current demo time</span><strong>${stamp(state.now)} Eastern</strong><p class="small muted">Time is simulated. It only moves when you change it.</p></div><div class="row wrap"><button class="btn" data-action="advance-day" data-value="${tomorrow}">${icon('sun')}Next day, 10 am</button><button class="btn" data-action="reset-confirm">${icon('refresh')}Reset everything</button></div><p class="small muted" style="margin-top:20px">For an exact departure or return, open an approved request and use its simulation controls. A failed step remains failed until retried.</p></div><div class="dialog-foot"><button class="btn primary" data-action="close-modal">Done</button></div>`);}
function confirmCancel(id){modal={kind:'cancel',id};showModal(`${dialogHead('Cancel this time away?','The employee’s plan will be unwound in the demo.')}<div class="dialog-body"><p class="muted">This releases the vacation reservation, removes the simulated calendar block, and stops queued automation steps.</p></div><div class="dialog-foot"><button class="btn" data-action="detail" data-id="${id}">Keep request</button><button class="btn danger" data-action="confirm-cancel" data-id="${id}">Cancel request</button></div>`);}
function declineForm(id){modal={kind:'decline',id};showModal(`${dialogHead('Give the employee a clear next step.','A short reason is required.')}<form id="decline-form" data-id="${id}"><div class="dialog-body"><div class="field"><label for="decline-reason">Reason for declining</label><textarea id="decline-reason" name="reason" required maxlength="1000" placeholder="Explain what needs to change, or suggest alternative dates."></textarea></div><p id="decline-error" class="error-text" role="alert"></p></div><div class="dialog-foot"><button type="button" class="btn" data-action="detail" data-id="${id}">Back to request</button><button class="btn danger" type="submit">Decline request</button></div></form>`);}
function resetConfirm(){modal={kind:'reset'};showModal(`${dialogHead('Start with a fresh demo?','Restore the original team, requests, and demo clock.')}<div class="dialog-body"><p class="muted">Your changes in this browser will be cleared. The original sample scenarios will return, including the request awaiting approval and the email retry.</p></div><div class="dialog-foot"><button class="btn" data-action="close-modal">Keep exploring</button><button class="btn primary" data-action="reset">Reset workspace</button></div>`);}
function managerOnly(){if(actor.role!=='manager')throw Error('Switch to the manager role for this action.');}

document.addEventListener('click',async e=>{
  const button=e.target.closest('[data-action]');if(!button)return;
  const {action,id,value}=button.dataset;
  try{
    switch(action){
      case 'menu':document.querySelector('.sidebar').classList.toggle('open');break;
      case 'new-request':newRequest();break;
      case 'close-modal':closeModal();break;
      case 'tour':showTour();break;
      case 'tour-start':actor=MANAGER;render();detail('REQ-101');break;
      case 'demo-clock':showClock();break;
      case 'detail':detail(id);break;
      case 'prev-week':week=addDays(week,-7);render();break;
      case 'next-week':week=addDays(week,7);render();break;
      case 'current-week':{const d=new Date(currentDay(state)+'T12:00:00Z').getUTCDay();week=addDays(currentDay(state),d===0?-6:1-d);render();break;}
      case 'filter-requests':requestFilter=value;render();break;
      case 'regenerate-reply':{const field=document.getElementById('reply');field.value=defaultReply(readForm());delete field.dataset.edited;updateRequestPreview();break;}
      case 'save-backup':changeBackup(state,id,document.getElementById('detail-backup').value,actor);persist();render();detail(id);toast('Handover contact and reply template updated.');break;
      case 'approve':{
        if(busy)break;
        approve(state,id,actor);busy=true;const approvalGeneration=generation;persist();render();detail(id);toast('Approved. Preparing the away plan…');
        setTimeout(()=>{if(generation!==approvalGeneration)return;busy=false;if(state.requests.find(r=>r.id===id)?.status!=='approved')return;runJobs(state,id);persist();render();if(modal?.id===id)detail(id);toast(state.requests.find(r=>r.id===id).jobs.some(j=>j.status==='failed')?'Approved. One automation step needs attention.':'Away plan prepared. Calendar, replies, and return are scheduled.');},650);break;
      }
      case 'retry':retryJobs(state,id,actor);persist();render();detail(id);toast(state.requests.find(r=>r.id===id).jobs.some(j=>j.status==='failed')?'Connection still paused. Resume it in Connections, then retry.':'Failed steps recovered. Completed steps were preserved.');break;
      case 'cancel-confirm':confirmCancel(id);break;
      case 'confirm-cancel':cancel(state,id,actor);persist();render();detail(id);toast('Request cancelled and demo settings restored.');break;
      case 'decline-form':declineForm(id);break;
      case 'jump-start':case 'jump-end':{
        managerOnly();const r=state.requests.find(r=>r.id===id),win=windowFor(r);advance(state,action==='jump-start'?win.start:win.end);persist();render();detail(id);toast(action==='jump-start'?'Demo clock moved to departure.':'Demo clock moved to return.');break;
      }
      case 'advance-day':{
        // Policy timezone conversion remains in the domain model; derive 10 am from its 9 am boundary.
        const time=new Date(Date.parse(windowFor({start:value,end:value,portion:'full'}).start)+3600000).toISOString();advance(state,time);persist();render();showClock();break;
      }
      case 'toggle-connection':managerOnly();state.connections[value]=!state.connections[value];event(state,null,'Demo connection changed',`${value}: ${state.connections[value]?'ready':'paused'}.`,actor.name);persist();render();toast(state.connections[value]?'Demo connection resumed. Retry affected steps in Automations.':'Demo connection paused. New steps will show a recoverable error.');break;
      case 'inject-failure':managerOnly();state.fault='email';persist();render();toast('The next email step will fail once. A retry will recover it.');break;
      case 'reset-confirm':resetConfirm();break;
      case 'reset':generation++;state=seed();busy=false;requestFilter='all';search='';teamFilter='all';week='2026-12-14';persist();closeModal();render();toast('Fresh workspace, ready to explore.');break;
      case 'export-audit':{
        managerOnly();const blob=new Blob([JSON.stringify({workspace:'Northstar Labs — simulated demo',exportedAt:new Date().toISOString(),demoTime:state.now,events:state.audit},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='relay-demo-activity.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Activity exported as JSON.');break;
      }
    }
  }catch(error){const target=document.getElementById('detail-error');if(target)target.textContent=error.message;else toast(error.message);}
});
document.addEventListener('change',e=>{
  if(e.target.id==='role-select'){actor=e.target.value==='manager'?MANAGER:EMPLOYEE;teamFilter='all';requestFilter='all';search='';closeModal();render();toast(`Exploring as ${actor.name}.`);}
  if(e.target.id==='team-filter'){teamFilter=e.target.value;render();}
  if(e.target.closest('#request-form')){
    if(e.target.id==='personId'){
      const p=person(e.target.value);document.getElementById('backupId').innerHTML=PEOPLE.filter(x=>x.team===p.team&&x.id!==p.id).map(x=>`<option value="${x.id}">${x.name}</option>`).join('');
    }
    if(e.target.id==='start'){
      const end=document.getElementById('end');end.min=e.target.value;if(end.value<e.target.value||document.getElementById('portion').value!=='full')end.value=e.target.value;
    }
    if(e.target.id==='portion'&&e.target.value!=='full')document.getElementById('end').value=document.getElementById('start').value;
    const reply=document.getElementById('reply');if(['personId','backupId','start','end','portion'].includes(e.target.id)&&!reply.dataset.edited)reply.value=defaultReply(readForm());
    updateRequestPreview();
  }
});
document.addEventListener('input',e=>{
  if(e.target.id==='reply')e.target.dataset.edited='true';
  if(e.target.id==='request-search'){
    search=e.target.value;const cursor=e.target.selectionStart;render();const el=document.getElementById('request-search');el.focus();el.setSelectionRange(cursor,cursor);
  }
});
document.addEventListener('submit',e=>{
  if(e.target.id==='request-form'){
    e.preventDefault();try{const r=submit(state,readForm(),actor);persist();render();detail(r.id);toast('Request submitted. A manager can now review the handover.');}catch(err){document.getElementById('form-error').textContent=err.message;}
  }
  if(e.target.id==='decline-form'){
    e.preventDefault();try{const id=e.target.dataset.id;decline(state,id,actor,document.getElementById('decline-reason').value);persist();render();detail(id);toast('Request declined with a note for the employee.');}catch(err){document.getElementById('decline-error').textContent=err.message;}
  }
});
function navigate(){const target=location.hash.slice(1);route=Object.hasOwn(routeTitles,target)?target:'overview';render();window.scrollTo(0,0);}
window.addEventListener('hashchange',()=>{closeModal();navigate();});
for(const r of state.requests.filter(r=>r.status==='approved'&&r.jobs.some(j=>j.status==='queued')))runJobs(state,r.id);
reconcile(state,true);persist();navigate();
