const $=(s,r=document)=>r.querySelector(s), view=$('#view'), root=$('#modal-root');
let portalLocale='en';
let selectedCountry='Nigeria';
let withdrawalFile=null;
let withdrawalConfirmed=false;
let pendingEvidenceExport=null;
let evidencePickerRecords=[];
let recordStatus='All statuses';
let recordPage=1;
let recordPageSize=10;
let recordSortNewest=true;
const recordFilterState={query:'',channel:'All channels',country:'Nigeria',date:'All dates',purpose:'All purposes'};
const countrySettings={};
const marketLanguages={};
const mockUsers=[
 {name:'Adaeze Okafor',email:'adaeze.okafor@uba.example',role:'Infosec Admin',country:'Nigeria',status:'Active'},
 {name:'Grace Mutua',email:'grace.mutua@uba.example',role:'Country Admin',country:'Kenya',status:'Active'},
 {name:'Bisi Alade',email:'bisi.alade@uba.example',role:'Infosec Reviewer',country:'Nigeria',status:'Active'}
];
try{
 const savedLocale=localStorage.getItem('consent-hub-locale');
 if(['en','fr','sw','pt'].includes(savedLocale))portalLocale=savedLocale;
}catch(error){console.warn('Could not read the saved portal language.',error)}
function applyUiTranslations(scope=document.body){
 const walker=document.createTreeWalker(scope,NodeFilter.SHOW_TEXT);
 let node;
 while((node=walker.nextNode())){
  const raw=node.nodeValue, leading=raw.match(/^\s*/)[0], trailing=raw.match(/\s*$/)[0];
  const translated=translateUiText(raw,portalLocale);
  if(translated!==raw.trim())node.nodeValue=leading+translated+trailing;
 }
 scope.querySelectorAll('[placeholder],[title],[aria-label]').forEach(element=>{
  ['placeholder','title','aria-label'].forEach(attribute=>{
   if(element.hasAttribute(attribute)){
    const raw=element.getAttribute(attribute),translated=translateUiText(raw,portalLocale);
    if(translated!==raw)element.setAttribute(attribute,translated);
   }
  });
 });
 document.documentElement.lang={en:'en',fr:'fr',sw:'sw',pt:'pt'}[portalLocale];
 const languageButton=$('#portal-language-button');
 if(languageButton)languageButton.textContent=`🌐 ${portalLocale.toUpperCase()} 🔒`;
}
function toggleTheme(){
 const dark=document.documentElement.dataset.theme!=='dark';
 document.documentElement.dataset.theme=dark?'dark':'light';
 const toggle=$('#theme-toggle');
 toggle.textContent=dark?'☀️':'🌙';
 const label=translateUiText(`Switch to ${dark?'light':'dark'} mode`,portalLocale);
 toggle.setAttribute('aria-label',label);
 toggle.title=label;
}
function toggleSidebar(){
 const sidebar=$('.sidebar'), toggle=$('#sidebar-toggle');
 const collapsed=sidebar.classList.toggle('collapsed');
 toggle.setAttribute('aria-expanded',String(!collapsed));
 const label=translateUiText(collapsed?'Expand navigation':'Collapse navigation',portalLocale);
 toggle.setAttribute('aria-label',label);
 toggle.title=label;
}
(()=>{
 const sidebar=$('.sidebar'), toggle=$('#sidebar-toggle');
 const collapsed=window.innerWidth<=1000;
 sidebar.classList.toggle('collapsed',collapsed);
 toggle.setAttribute('aria-expanded',String(!collapsed));
 const label=translateUiText(collapsed?'Expand navigation':'Collapse navigation',portalLocale);
 toggle.setAttribute('aria-label',label);
 toggle.title=label;
})();
const badge=s=>`<span class="badge b-${s.toLowerCase()}">${s}</span>`;
const fmt=n=>n.toLocaleString('en-US');
const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const sel=(l,opts,id='',handler='',selected='')=>`<label>${l}<select ${id?`id="${id}"`:''} ${handler?`onchange="${handler.replace(/"/g,'&quot;')}"`:''}>${opts.map(o=>`<option value="${escapeHtml(o)}" ${o===selected?'selected':''}>${escapeHtml(o)}</option>`).join('')}</select></label>`;
function recordFilterMarkup(prefix,resetHandler){
 const searchId=`${prefix}-query`;
 const channels=['All channels',...Array.from(new Set([...CHANNELS.map(channel=>channel.n),...RECORDS.map(record=>record.ch)]))];
 const countries=['All countries',...COUNTRIES.map(country=>country[0])];
 const purposes=['All purposes',...Array.from(new Set(RECORDS.map(record=>record.pur)))];
 return `<div class="record-filter-panel"><div class="record-filter-search"><input type="search" id="${searchId}" value="${escapeHtml(recordFilterState.query)}" placeholder="Search by account number, account name, consent ref, CIF ID or employee ID" oninput="filterRecs(this)" onkeydown="if(event.key==='Enter')filterRecs(this)"><button class="btn red" type="button" onclick="filterRecs(document.getElementById('${searchId}'))">⌕ Search</button></div><div class="filters" style="margin:0">${sel('Channel',channels,`${prefix}-channel`,'setRecordFilter("channel",this.value)',recordFilterState.channel)}${sel('Country',countries,`${prefix}-country`,'setRecordFilter("country",this.value)',recordFilterState.country)}${sel('Date range',['All dates','Last 7 days','Last 30 days','Older than 30 days'],`${prefix}-date`,'setRecordFilter("date",this.value)',recordFilterState.date)}${sel('Status',['All statuses','Active','Withdrawn','Archived'],`${prefix}-status`,'setRecordFilter("status",this.value)',recordStatus)}${sel('Purpose',purposes,`${prefix}-purpose`,'setRecordFilter("purpose",this.value)',recordFilterState.purpose)}<button class="link" onclick="${resetHandler}()">↻ Reset</button></div></div>`;
}
const head=(t,s,r='')=>`<div class="page-head"><div><h1>${t}</h1>${s?`<p class="sub">${s}</p>`:''}</div>${r}</div>`;
function dashboardGreeting(date=new Date()){
 const hour=date.getHours();
 if(hour<12)return 'Good morning, Adaeze';
 if(hour<18)return 'Good afternoon, Adaeze';
 return 'Good day, Adaeze';
}
const exportBtn=`<button class="btn" onclick="startEvidenceExport()">⇩ Export evidence</button>`;
const recordExportBtn=id=>`<button class="btn" onclick="exportModal('${escapeHtml(id)}')">⇩ Export evidence</button>`;
const COUNTRY_PURPOSE_OPTIONS=['Mobile banking services','Account opening','Marketing','Transaction','Employee consent','Mobile number update','Statement API','Open Banking · Direct Debit','Event communication'];
const MOZAMBIQUE_DEFAULT_PURPOSES=['Mobile banking services','Account opening','Marketing','Transaction','Employee consent','Event communication'];
function countryLanguageLabel(language,country){
 return country==='Mozambique'&&language==='Portuguese'?'Português (pt-MZ)':language;
}
function countryConfigurationPage(country){
 const row=REGS.find(item=>item[0]===country);
 if(!row)return `${head('Country not found','Choose a country from the country register.','<a class="btn" href="#/countries">Back to countries</a>')}`;
 const saved=countrySettings[country]||{}, draft=saved.draft||{}, config={...saved,...draft};
 const isOverride=(config.retentionRule||row[2])==='Local override';
 const defaultLanguage=config.defaultLanguage||row[3];
 const secondaryLanguage=config.secondaryLanguage||row[4];
 const secondaryValue=secondaryLanguage==='—'?'None':secondaryLanguage;
 const retention=config.retention||'10 years';
 const regulationReference=config.regulationReference||(country==='Mozambique'?'Data-protection provisions under the Electronic Transactions Law':row[1]);
 const signoff=config.signoff||row[5];
 let purposes;
 if(Object.prototype.hasOwnProperty.call(config,'purposes')){
  purposes=Array.isArray(config.purposes)?config.purposes:config.purposes.split(',').map(item=>item.trim()).filter(Boolean);
 }else if(country==='Mozambique'){
  purposes=MOZAMBIQUE_DEFAULT_PURPOSES;
 }else{
  purposes=Array.from(new Set(RECORDS.filter(record=>record.co===country).map(record=>record.pur))).filter(purpose=>COUNTRY_PURPOSE_OPTIONS.includes(purpose));
 }
 const purposeButtons=COUNTRY_PURPOSE_OPTIONS.map(purpose=>`<button type="button" class="country-purpose ${purposes.includes(purpose)?'selected':''}" aria-pressed="${purposes.includes(purpose)}" data-purpose="${escapeHtml(purpose)}" onclick="toggleCountryPurpose(this)">${purposes.includes(purpose)?'✓ ':''}${escapeHtml(purpose)}</button>`).join('');
 const defaultLanguageOptions=LANGS.map(language=>`<option value="${escapeHtml(language[0])}" ${language[0]===defaultLanguage?'selected':''}>${escapeHtml(countryLanguageLabel(language[0],country))}</option>`).join('');
 const secondaryLanguageOptions=['None',...LANGS.map(language=>language[0])].map(language=>`<option value="${language==='None'?'—':escapeHtml(language)}" ${language===secondaryValue?'selected':''}>${language==='None'?'None':escapeHtml(countryLanguageLabel(language,country))}</option>`).join('');
 const statusLabel=signoff==='Approved'?'Approved':'Pending Legal sign-off';
 const policyLanguages=country==='Mozambique'?['Portuguese','English']:[];
 return `<div class="country-config-head">
  <div class="country-config-title"><a class="back" href="#/countries" aria-label="Back to countries">‹</a><div><div class="country-config-title-line"><h1>${escapeHtml(country)}</h1><span class="badge ${signoff==='Approved'?'b-active':'b-pending'}">${escapeHtml(statusLabel)}</span></div><p class="sub">UBA ${escapeHtml(country)} · country configuration · changes are audit-logged and take effect without a release</p></div></div>
  <div class="country-config-actions"><button class="btn" type="button" onclick="saveCountryConfig('draft')">Save draft</button><button class="btn red" type="button" onclick="saveCountryConfig('publish')">➤ Save configuration</button></div>
 </div>
 ${saved.draft?`<div class="note country-config-notice">Draft saved for this browser session. Active country settings are unchanged.</div>`:''}
 ${saved.lastSaved?`<div class="note country-config-notice">${escapeHtml(saved.lastSaved)}</div>`:''}
 <div id="country-config-error" class="alert" hidden></div>
 <div class="country-config-layout">
  <div>
   <section class="card country-config-card">
    <div class="country-config-card-heading"><h3>Regulation and retention</h3><small>Reference used on reports and receipts for ${escapeHtml(country)}</small></div>
    <label class="country-config-field">Regulation reference <em>*</em><input id="country-regulation" type="text" value="${escapeHtml(regulationReference)}" required></label>
    <div class="country-retention-row">
     <label>Group default retention<span class="country-readonly">10 years <span aria-hidden="true">🔒</span></span></label>
     <label class="country-override-label">Override for this country<span class="country-toggle"><input id="country-retention-override" type="checkbox" ${isOverride?'checked':''} onchange="toggleCountryRetention()"><span class="country-toggle-track"></span><span id="country-override-state">${isOverride?'On':'Off'}</span></span></label>
     <label>Country retention<select id="country-retention-period" ${isOverride?'':'disabled'}>${['3 years','5 years','7 years','10 years','15 years','20 years'].map(period=>`<option ${period===retention?'selected':''}>${period}</option>`).join('')}</select></label>
    </div>
   </section>
   <section class="card country-config-card">
    <div class="country-config-card-heading"><h3>Consent purposes enabled</h3><small>Which purposes channels may capture in ${escapeHtml(country)}</small></div>
    <div class="country-purpose-options">${purposeButtons}</div>
   </section>
  </div>
  <div>
   <section class="card country-config-card">
    <div class="country-config-card-heading"><h3>Languages</h3><small>Languages channels in ${escapeHtml(country)} may use to capture consent</small></div>
    <label class="country-config-field">Default language <em>*</em><select id="country-default-language">${defaultLanguageOptions}</select></label>
    <label class="country-config-field">Secondary language<select id="country-secondary-language">${secondaryLanguageOptions}</select></label>
    <div class="country-language-meta"><span>Receipt template · ${escapeHtml(countryLanguageLabel(defaultLanguage,country))}</span><b class="badge b-active">Ready</b></div>
    <div class="country-language-meta"><span>Fallback</span><b>English</b></div>
   </section>
   <section class="card country-config-card">
    <div class="country-config-card-heading"><h3>Privacy Policy published</h3></div>
    ${policyLanguages.length?`<div class="country-policy-list">${policyLanguages.map(language=>`<div><span>${escapeHtml(countryLanguageLabel(language,country))}</span><b>↗ v1.3 · ${escapeHtml(language)} version</b></div>`).join('')}</div>`:`<div class="empty-state country-policy-empty"><small>No published privacy policy versions are included for this country in the demo.</small></div>`}
   </section>
  </div>
 </div>`;
}
function logMockAudit(action,entity,detail,country=selectedCountry,category='Administrative'){
 const now=new Date();
 AUDIT.unshift([`${formatLocalDate(now)} ${formatLocalTime(now)}`,'Adaeze Okafor',action,entity,detail,country,'Demo only',category]);
}

function table(cols,rows,cls=''){return `<div class="tbl ${cls}"><table><thead><tr>${cols.map(c=>`<th>${c}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`}
function recRow(r){return `<tr><td><input type="checkbox" class="record-select" value="${r.id}" aria-label="Select ${r.id}"></td><td class="mono"><b>${r.id}</b>${r.of?`<br><small>of ${r.of}</small>`:''}</td><td class="mono">${r.acct}</td><td><b>${r.name}</b></td><td><span class="chip">${r.ch}</span></td><td>${r.pur}</td><td>${r.co}</td><td><b>${r.dt}</b><br><small>${r.tm}</small></td><td>${badge(r.st)}</td><td><a class="link" href="#/record/${r.id}">View ›</a></td></tr>`}
const recCols=['','CONSENT REF','ACCOUNT NO.','ACCOUNT NAME','CHANNEL','PURPOSE','COUNTRY','CAPTURED','STATUS',''];
const pagination=(total,page,pages)=>`<div class="pagi"><span><span>Showing</span> ${total?((page-1)*recordPageSize+1):0}–${Math.min(page*recordPageSize,total)} of ${total} <span>consent records</span></span><span><span>Rows per page</span> <select aria-label="Rows per page" onchange="setRecordPageSize(this.value)">${[10,25,50].map(n=>`<option value="${n}" ${n===recordPageSize?'selected':''}>${n}</option>`).join('')}</select><button ${page<=1?'disabled':''} onclick="changeRecordPage(-1)" aria-label="Previous page">‹</button><button class="on">${page}</button><button ${page>=pages?'disabled':''} onclick="changeRecordPage(1)" aria-label="Next page">›</button></span></div>`;

function sourceConsent(record){
 return record.of?RECORDS.find(item=>item.id===record.of)||record:record;
}
function versionHistoryFor(record){
 const source=sourceConsent(record);
 const versions=CONSENT_VERSION_HISTORY.filter(version=>version.recordId===source.id);
 return versions.length?versions:[{version:'v1',consentRef:source.id,policyVersion:source.policyVersion||'—',captured:source.dt,status:source.st}];
}
function relatedWithdrawalsFor(record){
 const source=sourceConsent(record);
 return WITHDRAWALS.filter(withdrawal=>withdrawal[1]===source.id);
}
function recordMetadataRows(record){
 return [['Consent reference ID',`<span class=mono>${escapeHtml(record.id)}</span>`],...(record.of?[['Original consent reference',`<span class=mono>${escapeHtml(record.of)}</span>`]]:[]),['Customer / account name',escapeHtml(record.name)],['Account number',escapeHtml(record.acct)],['CIF ID',escapeHtml(record.cif||'Not included in this sample')],['Employee ID',escapeHtml(record.employeeId||'Not included in this sample')],['SOL ID','Not included in this sample'],['Account opening date',escapeHtml(record.dt)],['Phone number','Not included in this sample'],['Address','Not included in this sample'],['Country',escapeHtml(record.co)],['Channel',`<span class=chip>${escapeHtml(record.ch)}</span>`],['Product / service',escapeHtml(record.ch)],['Purpose',escapeHtml(record.pur)],['Date created · timestamp',`${escapeHtml(record.dt)}<br>${escapeHtml(record.tm)}`],['Language presented',escapeHtml(record.language||'Not included in this sample')]];
}
function recordDetailsContent(record){
 const withdrawn=record.st==='Withdrawn',archived=record.st==='Archived';
 const rows=recordMetadataRows(record);
 return `${archived?`<div class="alert warn"><b>Archived · older than the 10-year threshold</b><br>This consent was moved to the archive. It is still retrievable, and the customer can still withdraw it.</div>`:''}${withdrawn?`<div class="alert"><b>Consent withdrawn · ${escapeHtml(record.withdrawalDate||record.dt)} ${escapeHtml(record.withdrawalTime||'')}</b>${record.of?` This is a separate withdrawal record. Original consent: ${escapeHtml(record.of)}. The original remains unchanged.`:' A linked withdrawal entry is retained separately; this consent record remains unchanged.'}</div>`:''}<div class="detail-grid"><div><div class="card"><h3>Consent request metadata</h3><small>As received from the originating channel at the point of consent</small><div class="kv" style="margin-top:14px">${rows.map(row=>`<div><span>${row[0]}</span><b>${row[1]}</b></div>`).join('')}</div></div>
 <div class="card"><h3>Accepted Privacy Policy</h3><small>Stored as a reference to the exact version and language shown to the customer · not a copy</small><div class="policy" style="margin-top:14px"><div><b>UBA ${escapeHtml(record.co)} Privacy Policy · ${escapeHtml(record.policyVersion||'version not supplied')} · ${escapeHtml(record.language||'language not supplied')}</b><br><span class="mono" style="color:var(--blue)">Policy URL not included in this sample data.</span></div><button class="btn" disabled>🔗 Open policy</button></div><div class="policy-versions"><div><span>Version</span><b>${escapeHtml(record.policyVersion||'Not included in this sample')}</b></div><div><span>Language</span><b>${escapeHtml(record.language||'Not included in this sample')}</b></div><div><span>Current version today</span><b>Not available in the sample data</b></div></div></div></div>
 <div><div class="card"><h3>Consent lifecycle</h3><small>From capture on the channel to storage</small><ul class="life" style="padding:0;margin-top:14px">${['Consent prompt shown','Customer accepted explicitly','Received from channel and validated','Record stored'].map(step=>`<li><i>✓</i><div><b>${step}</b><small>${escapeHtml(record.dt)} ${escapeHtml(record.tm)} · ${escapeHtml(record.ch)}</small></div></li>`).join('')}<li><i style="color:var(--mute)">◷</i><div><b>No expiry</b><small>A withdrawal can be logged at the customer's request</small></div></li></ul></div>
 ${withdrawn?`<div class="note">👁 Your view of this record was logged · ${escapeHtml(record.withdrawalDate||record.dt)} ${escapeHtml(record.withdrawalTime||record.tm)} · uba\\adaeze.okafor</div>`:''}</div></div>`;
}
function versionHistoryContent(record){
 const rows=versionHistoryFor(record).map((version,index)=>`<tr class="${index===0?'hl':''}"><td><b>${escapeHtml(version.version)}</b></td><td class="mono">${escapeHtml(version.consentRef)}</td><td>${escapeHtml(version.policyVersion)}</td><td>${escapeHtml(version.captured)}</td><td>${version.status==='Earlier version'?'<span class="badge b-earlier">Earlier version</span>':badge(escapeHtml(version.status))}</td></tr>`);
 return `<div class="card record-history-panel"><h3>Version history</h3><small>Earlier versions of this consent, newest first</small><br><br>${table(['VERSION','CONSENT REF','PRIVACY POLICY','CAPTURED','STATUS'],rows,'record-history-table')}<div class="note record-history-note">ⓘ <span>A new version is created when the customer accepts a revised Privacy Policy on the same channel. Each version keeps a link to the exact policy it accepted.</span></div></div>`;
}
function relatedRecordsContent(record){
 const source=sourceConsent(record),withdrawals=relatedWithdrawalsFor(record);
 const description='New records that reference this consent, created when the customer asked for a withdrawal. Newest first. The latest record by date reflects the customer’s current position.';
 if(!withdrawals.length)return `<div class="card related-records-panel"><h3>Related records</h3><small>${description}</small><div class="empty-state"><h3>No related records</h3><small>No withdrawal records are linked to this consent yet.</small></div></div>`;
 const latest=withdrawals[0],latestMeta=RELATED_RECORD_DETAILS[latest[0]]||{};
 const withdrawalRows=withdrawals.map(withdrawal=>{
  const details=RELATED_RECORD_DETAILS[withdrawal[0]]||{},dateTime=details.dateTime||`${withdrawal[5]} ${withdrawal[6]}`,dateParts=dateTime.split(' ');
  return `<tr><td class="mono"><b>${escapeHtml(withdrawal[0])}</b></td><td><span class="related-withdrawal">Withdrawal</span></td><td><span>Consent for</span> ${escapeHtml(withdrawal[3])} <span>withdrawn</span> · <span>status</span> <span>Withdrawn</span></td><td><b class="mono">${escapeHtml(withdrawal[4])}</b><br><small>${escapeHtml(details.loggedByRole||'Infosec Admin · Group')}</small></td><td><b>${escapeHtml(dateParts.shift())}</b><br><small>${escapeHtml(dateParts.join(' '))}</small></td><td>${withdrawal[7]?`<button type="button" class="link" onclick="documentModal('${escapeHtml(withdrawal[0])}')">👁 View</button>`:'—'}</td></tr>`;
 });
 const originalDetails=RELATED_RECORD_DETAILS[source.id]||{},originalDate=(originalDetails.dateTime||`${source.dt} ${source.tm}`).split(' ');
 const originalRow=`<tr><td class="mono"><b>${escapeHtml(source.id)}</b></td><td>Original</td><td><span>Consent captured on</span> ${escapeHtml(source.ch)} · <span>this record</span></td><td><b class="mono">${escapeHtml(originalDetails.loggedBy||'—')}</b><br><small>${escapeHtml(originalDetails.loggedByRole||'Channel')}</small></td><td><b>${escapeHtml(originalDate.shift())}</b><br><small>${escapeHtml(originalDate.join(' '))}</small></td><td>—</td></tr>`;
 const bannerTime=latestMeta.bannerTime||latestMeta.dateTime||`${latest[5]} ${latest[6]}`;
 return `<div class="card related-records-panel"><h3>Related records</h3><small>${description}</small><div class="alert related-alert"><span class="related-alert-icon">ⓘ</span> <span>Withdrawal</span> · <b class="mono">${escapeHtml(latest[0])}</b> · ${escapeHtml(bannerTime)}. <span>This original record is kept unchanged.</span></div>${table(['RECORD ID','ACTION','CHANGE','LOGGED BY','DATE & TIME','DOCUMENT'],[...withdrawalRows,originalRow],'related-record-table')}</div>`;
}
function recordTab(button,id,tab){
 const record=RECORDS.find(item=>item.id===id),content=$('#record-tab-content');
 if(!record||!content){console.error('Could not render the selected consent record tab.');return}
 button.closest('.tabs').querySelectorAll('button').forEach(item=>item.classList.remove('on'));
 button.classList.add('on');
 content.innerHTML=tab==='details'?recordDetailsContent(record):tab==='history'?versionHistoryContent(record):relatedRecordsContent(record);
 applyUiTranslations(content);
}

const channelIconPaths={
 phone:'<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
 globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
 monitor:'<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4"/>',
 hash:'<path d="M4 9h16M3 15h16M10 3 8 21m8-18-2 18"/>',
 link:'<path d="M10 13a5 5 0 0 0 7.07 0l3-3A5 5 0 0 0 13 2.93l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.07 0l-3 3A5 5 0 0 0 11 21.07l1.71-1.71"/>',
 atm:'<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M12 4v16"/>',
 terminal:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M7 14h4m-4 3h7"/>',
 layers:'<path d="m12 2 9 5-9 5-9-5 9-5zM3 12l9 5 9-5M3 17l9 5 9-5"/>',
 send:'<path d="m22 2-7 20-4-9-9-4 20-7zM22 2 11 13"/>',
 users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 all:'<path d="m12 2 9 5-9 5-9-5 9-5zM3 12l9 5 9-5M3 17l9 5 9-5"/>'
};
const channelIconSvg=name=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${channelIconPaths[name]}</svg>`;

const pages={
dashboard(){
 const countryRecords=getCountryRecords(selectedCountry),totalRecords=countryRecords.length;
 const countStatus=(records,status)=>records.filter(record=>record.st===status).length;
 const recordShare=count=>totalRecords?`${(count/totalRecords*100).toFixed(1)}%`:'0%';
 const mobileAppRecords=countryRecords.filter(record=>matchesRecordChannel(record,'Mobile Apps'));
 const internetBankingRecords=countryRecords.filter(record=>record.ch==='Internet Banking');
 const otherChannelRecords=countryRecords.filter(record=>!matchesRecordChannel(record,'Mobile Apps')&&record.ch!=='Internet Banking');
 const withdrawalCountFor=records=>WITHDRAWALS.filter(withdrawal=>records.some(record=>record.id===withdrawal[1])).length;
 const countryWithdrawals=WITHDRAWALS.filter(withdrawal=>countryRecords.some(record=>record.id===withdrawal[1]));
 const tiles=CHANNELS.map(channel=>{
  const channelCount=countryRecords.filter(record=>matchesRecordChannel(record,channel.n)).length;
  const share=totalRecords?(channelCount/totalRecords*100).toFixed(1):'0.0';
  return `<a class="tile channel-tile-link" href="#/records" onclick="openChannelRecords('${escapeHtml(channel.n)}');return false;" aria-label="View consent records for ${escapeHtml(channel.n)}"><div class="tile-head"><span class="channel-icon" style="--channel-color:${channel.c};background:${channel.c}1a">${channelIconSvg(channel.i)}</span><span class="channel-share" style="color:${channel.c}">${share}%</span></div><div class="channel-name">${channel.n}</div><b>${fmt(channelCount)}</b> <em>consents</em><div class="bar"><i style="width:${share}%;background:${channel.c}"></i></div></a>`;
 }).join('')+`<a class="tile dark channel-tile-link" href="#/records" onclick="openChannelRecords('All channels');return false;" aria-label="View consent records for all channels"><div class="tile-head"><span class="channel-icon" style="--channel-color:#60636f;background:#60636f1a">${channelIconSvg('all')}</span><span class="channel-share">${totalRecords?'100.0':'0.0'}%</span></div><div class="channel-name">All channels</div><b>${fmt(totalRecords)}</b> <em>consents</em><div class="bar"><i style="width:${totalRecords?'100':'0'}%;background:#161826"></i></div></a>`;
 const countryRows=COUNTRIES.map(([name,color])=>({name,count:getCountryRecords(name).length,color}));
 const maxCountryCount=Math.max(1,...countryRows.map(country=>country.count));
 const otherCountries=countryRows.slice(7);
 const visibleCountryRows=[...countryRows.slice(0,7),{name:`${otherCountries.length} other countries`,count:otherCountries.reduce((total,country)=>total+country.count,0),color:'#60636f'}];
 const cs=visibleCountryRows.map(country=>`<div class="country-row"><div><span>${country.name}</span><span style="color:${country.color}">${fmt(country.count)}</span></div><div class="bar"><i style="width:${Math.min(100,country.count/maxCountryCount*100)}%;background:${country.color}"></i></div></div>`).join('');
 const activeCount=countStatus(countryRecords,'Active'),withdrawnCount=countStatus(countryRecords,'Withdrawn'),archivedCount=countStatus(countryRecords,'Archived');
 const summaryRows=[
  ['Mobile Apps',mobileAppRecords],['Internet Banking',internetBankingRecords],['Other channels',otherChannelRecords]
 ].map(([label,records])=>[label,fmt(records.length),fmt(withdrawalCountFor(records))]);
 summaryRows.push(['All channels',fmt(totalRecords),fmt(countryWithdrawals.length)]);
 const statusRows=[['Active',activeCount],['Withdrawn',withdrawnCount],['Archived',archivedCount]]
  .map(([status,count])=>[status,fmt(count),recordShare(count)]);
 statusRows.push(['All records',fmt(totalRecords),recordShare(totalRecords)]);
 const policyCount=countryRecords.filter(record=>record.policyVersion).length;
 const languageCount=countryRecords.filter(record=>record.language).length;
 const documentCount=countryWithdrawals.filter(withdrawal=>withdrawal[7]).length;
 const regulation=REGS.find(row=>row[0]===selectedCountry);
 const complianceRows=[
  ['Policy version recorded',policyCount,recordShare(policyCount)],
  ['Language recorded',languageCount,recordShare(languageCount)],
  ['Withdrawals recorded',countryWithdrawals.length,recordShare(countryWithdrawals.length)],
  ['Withdrawal documents',documentCount,recordShare(documentCount)]
 ].map(([measure,count,share])=>[measure,fmt(count),share]);
 const reports=[
  ['Consent Summary',`By channel · ${selectedCountry}`,['CHANNEL','RECORDS','WITHDRAWN'],summaryRows],
  ['Consent Status',`By status · ${selectedCountry}`,['STATUS','RECORDS','SHARE'],statusRows],
  ['Regulatory Compliance',`Against ${regulation?regulation[1]:'country regulation'} · ${selectedCountry}`,['MEASURE','RECORDS','SHARE'],complianceRows]
 ];
 return `${head(dashboardGreeting(),'Consents recorded from 11 integrated channels. Withdrawals are logged at the customer\'s request.')}
 ${recordFilterMarkup('dashboard','resetDashboardFilters')}
 <div class="kpis">${[['Total consent records',totalRecords,`All channels · ${selectedCountry}`,'#/records'],['Active',activeCount,'Currently applicable','#/records/status/Active'],['Withdrawn',withdrawnCount,`${withdrawnCount} withdrawal records`,'#/records/status/Withdrawn'],['Archived',archivedCount,'Per country retention rules','#/records/status/Archived']].map(k=>`<a class="kpi" href="${k[3]}"><span>${k[0]}</span><b>${fmt(k[1])}</b><small>${k[2]}</small></a>`).join('')}</div>
 <div class="actions3"><a class="action" href="#/records"><i>⌕</i><div><b>Find a consent record</b><small>Search by account number, name, CIF, channel or country</small></div></a><button type="button" class="action" onclick="startWithdrawalRequest()"><i>⊗</i><div><b>Log withdrawal</b><small>Choose a consent record to continue</small></div></button><button type="button" class="action" onclick="startEvidenceExport()"><i>⇩</i><div><b>Export evidence</b><small>Prepare evidence for a regulator or auditor</small></div></button></div>
 <h3 style="font-size:18px">Reports</h3><p class="sub" style="margin-bottom:12px">Based on consent records currently on file for the selected country</p>
 <div class="grid3 reports-grid">${reports.map(report=>`<div class="card"><div class="card-head"><div><h3>${report[0]}</h3><small>${report[1]}</small></div><button class="btn" onclick="exportReportCsv('${report[0]}')">⇩ Export</button></div><div class="tbl"><table><thead><tr>${report[2].map((heading,index)=>`<th class="${index?'num':''}">${heading}</th>`).join('')}</tr></thead><tbody>${report[3].map((row,index)=>`<tr class="${index===3?'total':''}">${row.map((cell,column)=>`<td class="${column?'num':''}">${cell}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>`).join('')}</div>
 <div class="card"><div class="card-head"><div><h3>Channel hub</h3><small>Where consent came from · ${selectedCountry} · ${fmt(totalRecords)} records</small></div><a class="link" href="#/channel-records">View all records ›</a></div><div class="channel-grid"><div class="tiles">${tiles}</div><div class="card" style="margin:0"><h3>By country</h3>${cs}</div></div></div>
 <div class="card"><div class="card-head"><div><h3>Latest consent events</h3><small id="dashboard-record-count"></small></div><a class="link" href="#/records">Open Consent Records ›</a></div><div id="dashboard-event-table"></div></div>`},
records(){
 return `${head('Consent records','Every consent record received from integrated channels · newest first.',exportBtn)}
 <div class="card"><h3>Find a consent record</h3><small>Search or filter by any category · channel, date, account number, account name, country, status or purpose</small><br><br>${recordFilterMarkup('records','resetRecordFilters')}</div>
 <div class="card"><div class="card-head"><div><h3>Records</h3><small>Most recent first · select a status tab to narrow the list</small></div><button class="btn" onclick="toggleRecordSort()">⇅ <span id="sort-label">Captured · newest</span></button></div>
 <div class="status-tabs" id="record-status-tabs"></div>
 <div id="rec-table"></div><div id="rec-pagination"></div></div>`},
'channel-records'(){
 const total=RECORDS.length;
 const rows=COUNTRIES.map(([name])=>{
  const count=getCountryRecords(name).length;
  return `<tr><td><b>${escapeHtml(name)}</b></td><td class="num">${fmt(count)}</td><td class="num">${total?(count/total*100).toFixed(1):'0.0'}%</td></tr>`;
 });
 return `${head('Country records','Record totals across all 20 countries.','<a class="btn" href="#/dashboard">‹ Back to dashboard</a>')}
 <div class="card"><h3>Records by country</h3><small>Full country totals from the Channel Hub</small><br><br>${table(['COUNTRY','RECORDS','SHARE'],rows,'country-records-table')}</div>`},
channels(id){return renderChannelGroup(id)},
users(){return renderUsers()},
record(id){
 const r=RECORDS.find(x=>x.id===id);
 if(!r)return `${head('Sample record not found','This record is not in the current sample dataset.','<a class="btn" href="#/records">Back to sample records</a>')}`;
 const w=r.st==='Withdrawn';
 const withdrawal=WITHDRAWALS.find(item=>item[0]===r.id||item[1]===r.id);
 const historyCount=versionHistoryFor(r).length,relatedCount=relatedWithdrawalsFor(r).length;
 const lastAction=w?`Withdrawal recorded · ${r.withdrawalDate||withdrawal?.[5]||r.dt} ${r.withdrawalTime||withdrawal?.[6]||r.tm}`:`Captured · ${r.dt} ${r.tm}`;
 return `<div class="page-head"><div class="title-row"><button class="back" onclick="history.back()">‹</button><div><h1 style="font-size:20px">${r.name} · ${r.pur} ${badge(r.st)}</h1><small>${r.ch} · ${r.co} · ${r.language||'Language not supplied'}<br>Last action: <b>${lastAction}</b></small></div></div><div>${w?'':`<button class="btn outline-red" onclick="logModal('${r.id}')">✎ Log withdrawal</button> `}${recordExportBtn(r.id)}</div></div>
 <div class="tabs"><button class="on" onclick="recordTab(this,'${r.id}','details')">Consent details</button><button onclick="recordTab(this,'${r.id}','history')"><span>Version history</span> · ${historyCount}</button><button onclick="recordTab(this,'${r.id}','related')"><span>Related records</span> · ${relatedCount}</button></div>
 <div id="record-tab-content" class="record-tab-content">${recordDetailsContent(r)}</div>`},
withdrawals(){
 const countryRecords=getCountryRecords(selectedCountry);
 const countryWithdrawals=WITHDRAWALS.filter(withdrawal=>countryRecords.some(record=>record.id===withdrawal[1]));
 const withdrawnRecords=countryRecords.filter(record=>record.st==='Withdrawn');
 return `${head('Withdrawals','Every withdrawal logged at a customer\'s request · each is a new record referencing the original, which is retained unchanged.',exportBtn)}
 <div class="grid3" style="grid-template-columns:1fr 1fr 2fr"><div class="kpi"><span>Withdrawal records</span><b>${fmt(countryWithdrawals.length)}</b><small>Logged for ${selectedCountry} consent records</small></div><div class="kpi"><span>Withdrawn consent records</span><b>${fmt(withdrawnRecords.length)}</b><small>Recorded in the consent register</small></div></div>
 <div class="filters" style="margin-top:18px"><input type="search" id="withdrawal-query" placeholder="Search withdrawal ref, original consent ref, account number or name" style="flex:2;margin:0" oninput="filterWithdrawals()">${sel('Country',['All countries',...COUNTRIES.map(c=>c[0])],'withdrawal-country','filterWithdrawals()',selectedCountry)}${sel('Purpose',['All purposes',...Array.from(new Set(RECORDS.map(r=>r.pur)))],'withdrawal-purpose','filterWithdrawals()')}${sel('Channel',['All channels',...Array.from(new Set(RECORDS.map(r=>r.ch)))],'withdrawal-channel','filterWithdrawals()')}</div>
<div class="card"><h3>Withdrawal records</h3><small>Newest first · each row is a new record; the original consent is retained unchanged</small><br><br><div id="withdrawal-table"></div></div>`},
countries(countryArg){
if(countryArg)return countryConfigurationPage(decodeURIComponent(countryArg));
return `${head('Countries & regulation','Per-country regulation reference, retention period, languages and purposes. Regulation references are validated by Group and in-country Legal before go-live.','<button class="btn" onclick="exportTableModal()">⇩ Export table</button>')}
<div class="card"><h3>Country register</h3><small>Retention overrides replace the Group default where local law requires it</small><br><br>${table(['COUNTRY','REGULATION REFERENCE','RETENTION','DEFAULT LANGUAGE','SECONDARY','LEGAL SIGN-OFF',''],REGS.map(r=>`<tr class="${r[0]==='Mozambique'?'hl':''}"><td><b>${escapeHtml(r[0])}</b></td><td>${escapeHtml(r[1])}</td><td>${r[2]==='Local override'?`<span class="chip p">Local override</span><br><small>${escapeHtml(countrySettings[r[0]]?.retention||'10 years')}</small>`:'<span class="chip">Group default</span>'}</td><td>${escapeHtml(r[3])}</td><td>${r[4]==='—'?'—':`<span class="chip g">${escapeHtml(r[4])}</span>`}</td><td>${r[5]==='Approved'?'<span class="badge b-active">Approved</span>':'<span class="badge b-pending">Pending sign-off</span>'}</td><td><a class="link" href="#/countries/${encodeURIComponent(r[0])}">Configure ›</a></td></tr>`))}</div>`},
languages(){
return `${head('Languages','Consent languages on record per country. Each consent stores the language the customer was shown on the channel.','<button class="btn red" onclick="addLanguageModal()">+ Add language</button>')}
<div class="lang-cards">${LANGS.map(l=>`<div class="kpi ${l[2]==='Not in use'?'lang-unused':''}"><span class="chip">${escapeHtml(l[1])}</span> <span class="chip ${l[2]==='In use'?'g':'p'}" style="float:right">${escapeHtml(l[2])}</span><b>${escapeHtml(l[0])}</b><small>${escapeHtml(l[3])}</small></div>`).join('')}</div>
<div class="card"><h3>Language by country</h3><small>20 countries · the language a customer sees is recorded on every consent record</small><br><br>${table(['COUNTRY','DEFAULT LANGUAGE','SECONDARY LANGUAGE','RECEIPT LANGUAGE','UPDATED',''],LANG_ROWS.map(r=>`<tr><td><b>${escapeHtml(r[0])}</b></td><td>${escapeHtml(r[1])}</td><td>${r[2]==='—'?'—':`<span class="chip ${r[2]==='English'?'g':'a'}">${escapeHtml(r[2])}</span>`}</td><td>${escapeHtml(r[3])}</td><td>${escapeHtml(r[4])}</td><td><a class="link" onclick="editLanguage('${r[0]}')">Edit ✎</a></td></tr>`))}</div>`},
audit(){
 return `${head('Audit logs','','<button class="btn" onclick="exportAuditCsv()">⇩ Export CSV</button>')}
 <div class="filters"><input type="search" id="audit-query" placeholder="Search user name, consent reference, record ID or entity" style="flex:3;margin:0" oninput="auditTab(null,auditCategory)">${sel('Actor type',['All actors'])}${sel('Action',['All actions'])}${sel('Country',['All countries'])}${sel('Date',['Last 7 days'])}</div>
 <div class="card"><h3>Activity</h3><br><br><div class="tabs">${['All','Consent activity','User activity','Administrative'].map((t,i)=>`<button class="${i?'':'on'}" onclick="auditTab(this,'${t}')">${t}</button>`).join('')}</div><div id="audit-t"></div></div>`}
};

let auditCategory='All';
function auditTab(btn,t){
 if(btn){btn.parentNode.querySelectorAll('button').forEach(b=>b.classList.remove('on'));btn.classList.add('on')}
 auditCategory=t;
 const query=($('#audit-query')?.value||'').trim().toLowerCase();
 const rows=AUDIT.filter(a=>(t==='All'||a[7]===t)&&(!query||a.join(' ').toLowerCase().includes(query))).map(a=>`<tr class="audit-entry-row ${a[2]==='Withdrawal recorded'?'hl':''}" tabindex="0" aria-label="View audit entry details" onclick="auditEntryDetails(${AUDIT.indexOf(a)})" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();auditEntryDetails(${AUDIT.indexOf(a)})}"><td><b>${escapeHtml(a[0].split(' ')[0])}</b><br><small>${escapeHtml(a[0].split(' ').slice(1).join(' '))}</small></td><td>${escapeHtml(a[1])}</td><td><span class="chip p">${escapeHtml(a[2])}</span></td><td>${escapeHtml(a[3])}</td><td>${escapeHtml(a[4])}</td><td>${escapeHtml(a[5])}</td><td>${escapeHtml(a[6])}</td></tr>`);
 $('#audit-t').innerHTML=rows.length?table(['TIMESTAMP','USER','ACTION','ENTITY','PREVIOUS / UPDATED VALUE','COUNTRY','DOCUMENT'],rows):`<div class="empty-state"><h3>No matching sample activity</h3><small>Try another search or activity category.</small></div>`;
 applyUiTranslations($('#audit-t'))
}
function auditEntryModel(index){
 const entry=AUDIT[index];
 if(!entry)return null;
 const ids=String(entry[3]).split(' + ').map(value=>value.trim());
 const withdrawal=WITHDRAWALS.find(item=>ids.includes(item[0])||ids.includes(item[1]));
 const withdrawalId=withdrawal?.[0]||ids.find(id=>id.startsWith('WDR-'))||'';
 const originalId=withdrawal?.[1]||ids.find(id=>id.startsWith('CNS-'))||'';
 const original=RECORDS.find(record=>record.id===originalId);
 const supplemental=AUDIT_DETAILS[withdrawalId]||{};
 const timestamp=entry[0].match(/^(\d{2})\/(\d{2})\/(\d{4})\s+(\d{2}):(\d{2}):(\d{2})\s+(AM|PM)$/);
 let auditId=supplemental.id||'';
 if(!auditId&&timestamp){
  let hour=Number(timestamp[4])%12;
  if(timestamp[7]==='PM')hour+=12;
  auditId=`AUD-${timestamp[3]}-${timestamp[2]}-${timestamp[1]}-${String(hour).padStart(2,'0')}${timestamp[5]}${timestamp[6]}`;
 }
 const documentName=withdrawal?.[7]||(entry[2].toLowerCase().includes('document')?entry[3]:'');
 const previousStatus=entry[4].includes('→')?entry[4].split('→')[0].trim():(original?.st==='Withdrawn'?'Active':original?.st||'');
 const related=supplemental.relatedEntries||AUDIT.filter(candidate=>candidate===entry||ids.some(id=>candidate[3].includes(id))).map(candidate=>[candidate[0].split(' ').slice(1).join(' '),candidate[2],candidate[1]]);
 const country=original?.co||entry[5];
 return{
  entry,auditId,withdrawal,withdrawalId,originalId,original,documentName,country,
  actor:withdrawal&&entry[1]==='CMP system'?`${entry[1]} · logged by ${supplemental.loggedBy||withdrawal[4]}`:entry[1],
  action:supplemental.action||entry[2],
  purpose:withdrawal?.[3]||original?.pur||'',
  timestamp:country==='Nigeria'?`${entry[0]} WAT`:entry[0],
  previousValue:withdrawal?`status: ${previousStatus||'—'}\nrecord: ${originalId||'—'}`:entry[4].includes('→')?entry[4].split('→')[0].trim():entry[4],
  updatedValue:withdrawal?`new record: ${withdrawalId}\nstatus: Withdrawn\noriginal: unchanged`:entry[4].includes('→')?entry[4].split('→').slice(1).join('→').trim():entry[4],
  supportingDocument:documentName?`${documentName}${supplemental.uploadedAt?` · uploaded ${supplemental.uploadedAt}`:''}${supplemental.documentViews?` · viewed ${supplemental.documentViews} times`:''}`:'—',
  related
 };
}
function auditEntryDetails(index){
 const details=auditEntryModel(index);
 if(!details){modal(`<h2>Audit entry not found</h2><p class="sub">Return to the activity list and choose another entry.</p><div class="foot"><button class="btn" type="button" onclick="closeModal()">Close</button></div>`);return}
 const {entry,withdrawalId,originalId}=details;
 const title=details.withdrawal?`Withdrawal recorded · ${withdrawalId}`:`${entry[2]} · ${entry[3]}`;
 const detailRows=[
  ['User / system ID',details.actor],
  ['Action performed',details.action],
  ...(details.withdrawal?[
   ['New record',`${withdrawalId} · Withdrawn`],
   ['Original record',`${originalId} · retained unchanged`],
   ['Purpose',details.purpose],
   ['Supporting document',details.supportingDocument]
  ]:[
   ['Entity',entry[3]],
   ['Previous / updated value',entry[4]],
   ...(details.documentName?[['Supporting document',details.supportingDocument]]:[])
  ]),
  ['Country',details.country],
  ['Timestamp',details.timestamp]
 ];
 const relatedRows=details.related.map(item=>`<div>${escapeHtml(item[0])} ${escapeHtml(item[1])} · ${escapeHtml(item[2])}</div>`).join('');
 root.innerHTML=`<div class="audit-entry-overlay" onclick="if(event.target===this)closeModal()"><aside class="audit-entry-panel" role="dialog" aria-modal="true" aria-labelledby="audit-entry-title">
  <div class="audit-entry-header"><span class="audit-entry-icon">∿</span><div><h2 id="audit-entry-title">${escapeHtml(title)}</h2><small>Audit entry ${escapeHtml(details.auditId)} · ${escapeHtml(details.timestamp)}</small></div><button class="evidence-close" type="button" aria-label="Close dialog" onclick="closeModal()">×</button></div>
  <div class="audit-entry-fields">${detailRows.map(row=>`<div><span>${escapeHtml(row[0])}</span><b>${escapeHtml(row[1])}</b></div>`).join('')}</div>
  <section class="audit-entry-value audit-entry-previous"><h3>Previous value</h3><pre>${escapeHtml(details.previousValue||'—')}</pre></section>
  <section class="audit-entry-value audit-entry-updated"><h3>Updated value</h3><pre>${escapeHtml(details.updatedValue||'—')}</pre></section>
  <section class="audit-entry-related"><h3>Related entries</h3>${relatedRows||'<p>No other related entries are included in this sample.</p>'}</section>
  <footer class="audit-entry-footer">${details.withdrawal?`<button class="btn" type="button" onclick="documentModal('${escapeHtml(withdrawalId)}')">◎ View document</button>`:''}<button class="btn" type="button" onclick="closeModal()">‹ Back to log</button><button class="btn red" type="button" onclick="exportAuditEntry(${index})">⇩ Export entry</button></footer>
 </aside></div>`;
 applyUiTranslations(root);
}
function exportAuditEntry(index){
 const details=auditEntryModel(index);
 if(!details){modal(`<h2>Audit entry not found</h2><p class="sub">Choose an entry from the activity list and try again.</p><div class="foot"><button class="btn" type="button" onclick="closeModal()">Close</button></div>`);return}
 const related=details.related.map(item=>item.join(' · ')).join(' | ');
 downloadCsv(['Audit entry','Timestamp','User / system ID','Action performed','Entity','Previous value','Updated value','Purpose','Supporting document','Country','Related entries'],[[
  details.auditId,details.timestamp,details.actor,details.action,details.entry[3],details.previousValue,details.updatedValue,details.purpose,details.supportingDocument,details.country,related
 ]],`${details.auditId.toLowerCase()}.csv`);
 logMockAudit('Audit entry exported',details.entry[3],details.auditId,details.country);
}
function parseRecordDate(value){
 const [day,month,year]=value.split('/').map(Number);
 return new Date(year,month-1,day).getTime();
}
function latestSampleTimestamp(){
 const sourceRecords=RECORDS.filter(record=>!record.of);
 return Math.max(...sourceRecords.map(r=>parseRecordDate(r.dt)));
}
function matchesRecordSearch(record,query){
 const normalizedQuery=query.trim().toLowerCase();
 if(!normalizedQuery)return true;
 const searchFields=[record.id,record.of,record.acct,record.cif,record.employeeId,record.name,record.ch,record.pur,record.co,record.language,record.policyVersion].filter(Boolean).join(' ').toLowerCase();
 return searchFields.includes(normalizedQuery);
}
function matchesDateFilter(record,range){
 if(range==='All dates')return true;
 const ageDays=(latestSampleTimestamp()-parseRecordDate(record.dt))/86400000;
 if(range==='Older than 30 days')return ageDays>30;
 return ageDays>=0&&ageDays<=Number(range.match(/\d+/)[0]);
}
function getFilteredRecords(includeStatus=true){
 const query=recordFilterState.query;
 return RECORDS.filter(r=>{
  return matchesRecordSearch(r,query)&&
   matchesRecordChannel(r,recordFilterState.channel)&&
   (recordFilterState.country==='All countries'||r.co===recordFilterState.country)&&
   (recordFilterState.date==='All dates'||matchesDateFilter(r,recordFilterState.date))&&
   (recordFilterState.purpose==='All purposes'||r.pur===recordFilterState.purpose)&&
   (!includeStatus||recordStatus==='All statuses'||r.st===recordStatus);
 }).sort((a,b)=>(parseRecordDate(a.dt)-parseRecordDate(b.dt))*(recordSortNewest?-1:1));
}
const CHANNEL_TILE_GROUPS={'Mobile Apps':'mobile-apps','Account Opening':'account-opening'};
function matchesRecordChannel(record,channel){
 if(channel==='All channels')return true;
 const groupId=CHANNEL_TILE_GROUPS[channel],group=groupId&&CHANNEL_GROUPS.find(item=>item.id===groupId);
 return group?group.channels.includes(record.ch):record.ch===channel;
}
function getCountryRecords(country){
 return RECORDS.filter(record=>record.co===country);
}
function renderRecordResults(){
 const allFiltered=getFilteredRecords(false), results=getFilteredRecords();
 const pages=Math.max(1,Math.ceil(results.length/recordPageSize));
 recordPage=Math.min(recordPage,pages);
 const pageRows=results.slice((recordPage-1)*recordPageSize,recordPage*recordPageSize);
 const tabStatuses=['All statuses','Active','Withdrawn','Archived'];
 $('#record-status-tabs').innerHTML=tabStatuses.map(status=>{
  const count=status==='All statuses'?allFiltered.length:allFiltered.filter(r=>r.st===status).length;
  return `<button class="${recordStatus===status?'on':''}" onclick="setRecordStatus('${status}')"><span>${status==='All statuses'?'All':status}</span> · ${count}</button>`;
 }).join('');
 $('#rec-table').innerHTML=pageRows.length?table(recCols,pageRows.map(recRow)):`<div class="empty-state"><h3>No matching consent records</h3><small>Try a different search or reset the filters.</small></div>`;
 $('#rec-pagination').innerHTML=pagination(results.length,recordPage,pages);
 const sortLabel=$('#sort-label');
 if(sortLabel)sortLabel.textContent=translateUiText(`Captured · ${recordSortNewest?'newest':'oldest'}`,portalLocale);
 applyUiTranslations($('#view'));
}
function filterRecs(search){
 if(search)recordFilterState.query=search.value;
 recordPage=1;
 renderActiveConsentRecords();
}
function setRecordFilter(key,value){
 if(key==='status')recordStatus=value;
 else recordFilterState[key]=value;
 recordPage=1;
 renderActiveConsentRecords();
}
function setRecordStatus(status){
 recordStatus=status;
 const select=$('#records-status');
 if(select)select.value=status;
 recordPage=1;
 renderActiveConsentRecords();
}
function renderActiveConsentRecords(){
 const [,page]=location.hash.split('/');
 if(page==='dashboard')renderDashboardEvents();
 else renderRecordResults();
}
function clearRecordFilters(){
 recordFilterState.query='';
 recordFilterState.channel='All channels';
 recordFilterState.country=selectedCountry;
 recordFilterState.date='All dates';
 recordFilterState.purpose='All purposes';
 recordStatus='All statuses';
 recordPage=1;
}
function resetRecordFilters(){
 clearRecordFilters();
 if(location.hash!=='#/records'){location.hash='#/records';return}
 route();
}
function openChannelRecords(channel){
 recordFilterState.query='';
 recordFilterState.channel=channel;
 recordFilterState.country='All countries';
 recordFilterState.date='All dates';
 recordFilterState.purpose='All purposes';
 recordStatus='All statuses';
 recordPage=1;
 if(location.hash!=='#/records'){location.hash='#/records';return}
 route();
}
function toggleRecordSort(){recordSortNewest=!recordSortNewest;recordPage=1;renderRecordResults()}
function changeRecordPage(delta){
 const pageCount=Math.max(1,Math.ceil(getFilteredRecords().length/recordPageSize));
 recordPage=Math.max(1,Math.min(pageCount,recordPage+delta));
 renderRecordResults();
}
function setRecordPageSize(value){recordPageSize=Number(value);recordPage=1;renderRecordResults()}
function getVisibleSampleRecords(){
 const selectedIds=Array.from($('#view').querySelectorAll('.record-select:checked')).map(input=>input.value);
 if(selectedIds.length)return RECORDS.filter(record=>selectedIds.includes(record.id));
 const [,page,arg]=location.hash.split('/');
 if(page==='record')return RECORDS.filter(record=>record.id===arg);
 if(page==='channels'){
  const group=CHANNEL_GROUPS.find(item=>item.id===arg);
  return group?RECORDS.filter(record=>group.channels.includes(record.ch)&&record.co===selectedCountry):[];
 }
 if(page==='records')return getFilteredRecords();
 if(page==='dashboard')return getFilteredRecords();
 return RECORDS.filter(record=>record.co===selectedCountry);
}
function csvCell(value){
 let text=String(value??'');
 if(/^[\s]*[=+\-@]/.test(text))text="'"+text;
 return `"${text.replace(/"/g,'""')}"`;
}
function downloadCsv(headers,rows,filename){
 const csv='\uFEFF'+[headers,...rows].map(row=>row.map(csvCell).join(',')).join('\r\n');
 const blob=new Blob([csv],{type:'text/csv;charset=utf-8'});
 const url=URL.createObjectURL(blob),link=document.createElement('a');
 link.href=url;link.download=filename;document.body.appendChild(link);link.click();link.remove();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function maskedAccount(value){
 const text=String(value||'');
 return text.length<=4?'•'.repeat(text.length):`${'•'.repeat(Math.min(8,text.length-4))}${text.slice(-4)}`;
}
function maskedName(value){return String(value||'').split(/\s+/).map(part=>part?`${part[0]}•••`:part).join(' ')}
function evidenceFileName(record){
 const reference=(record.id.match(/-(?:20\d{2})-(\d+)$/)||[])[1];
 const suffix=record.id==='CNS-NG-2026-4812207'?'000918':reference||(record.id.match(/\d+$/)||['000001'])[0].slice(-6);
 const year=(record.id.match(/-(20\d{2})-/)||[])[1]||new Date().getFullYear();
 return `RCPT-${record.id.split('-')[1]||'XX'}-${year}-${suffix}.xlsx`;
}
function evidenceDataFor(record){
 const source=sourceConsent(record),withdrawal=relatedWithdrawalsFor(record)[0]||null;
 const withdrawalDetails=withdrawal?RELATED_RECORD_DETAILS[withdrawal[0]]||{}:{};
 const sourceDetails=RELATED_RECORD_DETAILS[source.id]||{};
 const captureParts=(sourceDetails.dateTime||'').match(/^(\d{2}\/\d{2}\/\d{4}) (\d{2}):(\d{2}):(\d{2})(?: WAT)?$/);
 const captureHour=captureParts?Number(captureParts[2]):0;
 const captured=captureParts
  ?`${captureParts[1]} ${captureHour%12||12}:${captureParts[3]}:${captureParts[4]} ${captureHour>=12?'PM':'AM'} WAT`
  :`${source.dt} ${source.tm} WAT`;
 const withdrawn=record.st==='Withdrawn'
  ?(withdrawalDetails.bannerTime||`${record.withdrawalDate||withdrawal?.[5]||'—'} ${record.withdrawalTime||withdrawal?.[6]||''}`)
  :`— (${record.st}) · shown with timestamp when withdrawn`;
 const regulation=REGS.find(row=>row[0]===record.co);
 return {source,withdrawal,captured,withdrawn,regulation:regulation?regulation[1]:'Not included in this sample'};
}
function localizedWithdrawalSummary(record,details,locale){
 return record.st==='Withdrawn'
  ?details.withdrawn
  :`— (${translateUiText(record.st,locale)}) · ${translateUiText('shown with timestamp when withdrawn',locale)}`;
}
function startEvidenceExport(){
 const records=getVisibleSampleRecords();
 if(!records.length){
  modal(`<div class="evidence-status"><div class="evidence-status-icon">!</div><h2>No records to export</h2><p>We couldn’t find a matching consent record.</p><div class="foot"><button class="btn red" onclick="closeModal()">Close</button></div></div>`,'evidence-status-modal');
  return;
 }
 evidencePickerRecords=records;
 modal(`<div class="evidence-modal-header"><span class="evidence-icon">⇩</span><div><h2>Select a consent record</h2><small>Choose the record to use for this evidence export.</small></div><button class="evidence-close" type="button" aria-label="Close dialog" onclick="closeModal()">×</button></div>
 <input type="search" id="evidence-record-query" placeholder="Search by consent ref, account number, customer, CIF or channel" oninput="filterEvidenceRecordPicker(this.value)" style="margin-top:12px">
 <div class="evidence-record-list" id="evidence-record-options"></div>
 <div id="evidence-select-error" class="alert" hidden>Please select a consent record.</div><div class="foot"><button class="btn" onclick="closeModal()">Cancel</button><button class="btn red" onclick="continueEvidenceExport()">Continue</button></div>`,'evidence-select-modal');
 filterEvidenceRecordPicker('');
}
function filterEvidenceRecordPicker(query){
 const list=$('#evidence-record-options',root);
 if(!list)return;
 const records=evidencePickerRecords.filter(record=>matchesRecordSearch(record,query));
 const currentSelection=$('input[name="evidence-record"]:checked',root)?.value;
 const selectedId=records.some(record=>record.id===currentSelection)?currentSelection:records[0]?.id;
 list.innerHTML=records.length?records.map(record=>`<label class="radio ${record.id===selectedId?'on':''}"><input type="radio" name="evidence-record" value="${escapeHtml(record.id)}" ${record.id===selectedId?'checked':''} onchange="this.closest('.evidence-record-list').querySelectorAll('.radio').forEach(item=>item.classList.remove('on'));this.closest('.radio').classList.add('on')"><span><b>${escapeHtml(record.name)}</b><br><small>${escapeHtml(record.id)} · ${escapeHtml(record.co)} · ${escapeHtml(record.st)}</small></span></label>`).join(''):`<div class="empty-state"><h3>No matching consent records</h3><small>Try another search term.</small></div>`;
 const error=$('#evidence-select-error',root);
 if(error)error.hidden=true;
 applyUiTranslations(list);
}
function continueEvidenceExport(){
 const selected=$('input[name="evidence-record"]:checked',root);
 if(!selected){const error=$('#evidence-select-error');error.hidden=false;return}
 const recordId=selected.value;
 evidencePickerRecords=[];
 exportModal(recordId);
}
function exportModal(recordId){
 const record=RECORDS.find(item=>item.id===recordId);
 if(!record){
  modal(`<div class="evidence-status"><div class="evidence-status-icon">!</div><h2>We couldn’t find a matching consent record</h2><p>Check the reference, or search by account number, CIF ID or channel.</p><div class="foot"><button class="btn red" onclick="closeModal()">Close</button></div></div>`,'evidence-status-modal');
  return;
 }
 const details=evidenceDataFor(record),versions=versionHistoryFor(record);
 const documentName=details.withdrawal&&details.withdrawal[7]?details.withdrawal[7]:'';
 const fileName=evidenceFileName(record);
 const language=record.language||'English';
 const withdrawnPreview=localizedWithdrawalSummary(record,details,portalLocale);
 modal(`<div class="evidence-modal-header"><span class="evidence-icon">⇩</span><div><h2>Export regulatory evidence</h2><small>Excel workbook for a regulator or external auditor</small></div><button class="evidence-close" type="button" aria-label="Close dialog" onclick="closeModal()">×</button></div>
 <div class="evidence-fields">
  <label class="evidence-field">Requested for *<select id="evidence-requested-for"><option value="Regulator request · NDPC">Regulator request · NDPC</option><option value="External auditor">External auditor</option></select></label>
  <label class="evidence-field">Request reference *<input id="evidence-request-reference" type="text" value="NDPC/INV/2026/0412" required></label>
  <label class="evidence-field">Label language<select id="evidence-language"><option value="${escapeHtml(language)}">${escapeHtml(language)} (record language)</option>${language!=='English'?'<option value="English">English fallback</option>':''}<option value="French">French</option><option value="Swahili">Swahili</option><option value="Portuguese">Portuguese</option></select></label>
  <label class="evidence-field">Format<select id="evidence-format" disabled><option value="xlsx">Excel workbook (.xlsx)</option></select></label>
 </div>
 <div class="evidence-include"><b>Include</b>
  <label class="evidence-option"><input id="evidence-metadata" type="checkbox" checked><span>Consent request metadata (PII masked)</span></label>
  <label class="evidence-option"><input id="evidence-policy" type="checkbox" checked><span>Exact Privacy Policy version <small>· ${escapeHtml(record.policyVersion||'not supplied')} · ${escapeHtml(language)} · <span>${record.policyUrl?'hyperlink':'URL not included in this sample'}</span></small></span></label>
  <label class="evidence-option"><input id="evidence-history" type="checkbox" checked><span>Status and version history <small>(<span>${versions.length}</span> <span>${versions.length===1?'version':'versions'}</span>)</small></span></label>
  <label class="evidence-option"><input id="evidence-related" type="checkbox" checked><span>Related withdrawal records</span></label>
  <label class="evidence-option ${documentName?'':'is-disabled'}"><input id="evidence-document" type="checkbox" ${documentName?'checked':'disabled'}><span>Withdrawal record and supporting document <small>· ${documentName?escapeHtml(documentName):'<span>none for this record</span>'}</small></span></label>
 </div>
 <p class="evidence-note">Generated in the record’s language with English fallback. Your export is recorded in the audit trail.</p>
 <div class="evidence-preview-card"><div class="evidence-preview-head"><span class="evidence-bank-mark">◢</span><div><b>UBA · ${escapeHtml(record.co)}</b><small>Consent proof · Excel</small></div><span class="evidence-preview-file">${escapeHtml(fileName)}</span></div>
  <div class="evidence-preview-grid">
   <span>Consent ref</span><b class="mono">${escapeHtml(record.id)}</b>
   <span>Data subject</span><b>${escapeHtml(record.name)} · ${escapeHtml(maskedAccount(record.acct))}</b>
   <span>Captured</span><b>${escapeHtml(details.captured)}</b>
   <span>Status</span><b>${escapeHtml(translateUiText(record.st,portalLocale))}</b>
   <span>Withdrawn</span><b>${escapeHtml(withdrawnPreview)}</b>
   <span>Policy</span><b>${escapeHtml(record.policyVersion||'Not included in this sample')} · ${escapeHtml(language)}</b>
   <span>Regulation</span><b>${escapeHtml(details.regulation)}</b>
   <span>File</span><b>${escapeHtml(fileName)}</b>
  </div>
  <div class="evidence-preview-footer">Generated ${escapeHtml(formatLocalDate(new Date()))} · uba\\adaeze.okafor · ${escapeHtml(record.id)}</div>
 </div>
 <div id="evidence-error" class="alert" role="alert" hidden></div>
 <div class="foot"><button class="btn" onclick="closeModal()">Cancel</button><button class="btn red" onclick="generateEvidenceExport('${escapeHtml(record.id)}')">Generate export</button></div>`,'evidence-export-modal');
}
function xmlEscape(value){
 return String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[char]));
}
function zipCrc32(bytes){
 let crc=0xffffffff;
 for(const byte of bytes){
  crc^=byte;
  for(let bit=0;bit<8;bit++)crc=(crc>>>1)^(crc&1?0xedb88320:0);
 }
 return (crc^0xffffffff)>>>0;
}
function createStoredZip(files){
 const encoder=new TextEncoder(),now=new Date(),date=Math.max(1980,now.getFullYear());
 const dosTime=(now.getHours()<<11)|(now.getMinutes()<<5)|(now.getSeconds()>>1);
 const dosDate=((date-1980)<<9)|((now.getMonth()+1)<<5)|now.getDate();
 const localParts=[],centralParts=[];
 let offset=0,centralSize=0;
 for(const file of files){
  const name=encoder.encode(file.name),content=encoder.encode(file.content),crc=zipCrc32(content);
  const local=new Uint8Array(30+name.length+content.length),localView=new DataView(local.buffer);
  localView.setUint32(0,0x04034b50,true);localView.setUint16(4,20,true);localView.setUint16(6,0,true);
  localView.setUint16(8,0,true);localView.setUint16(10,dosTime,true);localView.setUint16(12,dosDate,true);
  localView.setUint32(14,crc,true);localView.setUint32(18,content.length,true);localView.setUint32(22,content.length,true);
  localView.setUint16(26,name.length,true);localView.setUint16(28,0,true);local.set(name,30);local.set(content,30+name.length);
  const central=new Uint8Array(46+name.length),centralView=new DataView(central.buffer);
  centralView.setUint32(0,0x02014b50,true);centralView.setUint16(4,20,true);centralView.setUint16(6,20,true);
  centralView.setUint16(8,0,true);centralView.setUint16(10,0,true);centralView.setUint16(12,dosTime,true);
  centralView.setUint16(14,dosDate,true);centralView.setUint32(16,crc,true);centralView.setUint32(20,content.length,true);
  centralView.setUint32(24,content.length,true);centralView.setUint16(28,name.length,true);centralView.setUint16(30,0,true);
  centralView.setUint16(32,0,true);centralView.setUint16(34,0,true);centralView.setUint16(36,0,true);
  centralView.setUint32(38,0,true);centralView.setUint32(42,offset,true);central.set(name,46);
  localParts.push(local);centralParts.push(central);offset+=local.length;centralSize+=central.length;
 }
 const end=new Uint8Array(22),endView=new DataView(end.buffer);
 endView.setUint32(0,0x06054b50,true);endView.setUint16(4,0,true);endView.setUint16(6,0,true);
 endView.setUint16(8,files.length,true);endView.setUint16(10,files.length,true);
 endView.setUint32(12,centralSize,true);endView.setUint32(16,offset,true);endView.setUint16(20,0,true);
 return new Blob([...localParts,...centralParts,end],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
function spreadsheetColumn(index){
 let name='';
 while(index>0){index--;name=String.fromCharCode(65+(index%26))+name;index=Math.floor(index/26)}
 return name;
}
function createEvidenceWorkbook(record,options,requestRef,requestedFor,labelLanguage){
 const details=evidenceDataFor(record),source=details.source;
 const locale={English:'en',French:'fr',Swahili:'sw',Portuguese:'pt'}[labelLanguage]||'en';
 const tr=text=>translateUiText(text,locale);
 const rows=[
  ['UBA Consent Evidence',tr('Consent proof · Excel')],[],
  [tr('Requested for'),tr(requestedFor)],[tr('Request reference'),requestRef],[tr('Label language'),tr(labelLanguage)],
  [tr('Evidence file'),evidenceFileName(record)]
 ];
 if(options.metadata)rows.push([], [tr('Consent request metadata (PII masked)')], [tr('Consent reference'),record.id], [tr('Original consent reference'),record.of||'—'], [tr('Data subject'),record.name], [tr('Account number (masked)'),maskedAccount(record.acct)], [tr('CIF ID'),record.cif||'Not included in this sample'], [tr('Employee ID'),record.employeeId||'Not included in this sample'], [tr('Channel'),record.ch], [tr('Purpose'),record.pur], [tr('Country'),record.co], [tr('Captured'),details.captured]);
 if(options.policy)rows.push([], [tr('Exact Privacy Policy version')], [tr('Policy version'),record.policyVersion||'Not included in this sample'], [tr('Language'),tr(record.language||'Not included in this sample')], [tr('Policy URL'),record.policyUrl||'Not included in this sample']);
 if(options.history)rows.push([], [tr('Status and version history')], [tr('Status'),tr(record.st)], [tr('Withdrawn'),localizedWithdrawalSummary(record,details,locale)], [tr('Version'),tr('Consent reference'),tr('Policy version'),tr('Captured'),tr('Status')], ...versionHistoryFor(record).map(version=>[version.version,version.consentRef,version.policyVersion,version.captured,tr(version.status)]));
 if(options.related)rows.push([], [tr('Related withdrawal records')], [tr('Withdrawal reference'),tr('Original consent'),tr('Customer'),tr('Purpose'),tr('Logged by'),tr('Date'),tr('Time'),tr('Supporting document')], ...relatedWithdrawalsFor(record).map(item=>[item[0],item[1],item[2],item[3],item[4],item[5],item[6],options.document?item[7]||tr('No document'):'' ]));
 if(options.document&&details.withdrawal&&details.withdrawal[7])rows.push([], [tr('Supporting document')], [tr('Filename'),details.withdrawal[7]], [tr('Withdrawal reference'),details.withdrawal[0]]);
 const now=new Date();
 rows.push([], [tr('Generated'),`${formatLocalDate(now)} ${formatLocalTime(now)} WAT`], [tr('Generated by'),'uba\\adaeze.okafor'], [tr('Regulation'),details.regulation], [tr('Source record'),source.id]);
 const sheet=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${rows.map((row,rowIndex)=>`<row r="${rowIndex+1}">${row.map((value,columnIndex)=>`<c r="${spreadsheetColumn(columnIndex+1)}${rowIndex+1}" t="inlineStr"><is><t xml:space="preserve">${xmlEscape(value)}</t></is></c>`).join('')}</row>`).join('')}</sheetData></worksheet>`;
 const workbook=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Consent Evidence" sheetId="1" r:id="rId1"/></sheets></workbook>`;
 const workbookRels=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`;
 const rootRels=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`;
 const contentTypes=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`;
 return createStoredZip([
  {name:'[Content_Types].xml',content:contentTypes},
  {name:'_rels/.rels',content:rootRels},
  {name:'xl/workbook.xml',content:workbook},
  {name:'xl/_rels/workbook.xml.rels',content:workbookRels},
  {name:'xl/worksheets/sheet1.xml',content:sheet}
 ]);
}
function generateEvidenceExport(recordId){
 const record=RECORDS.find(item=>item.id===recordId),error=$('#evidence-error');
 const requestRef=$('#evidence-request-reference').value.trim();
 const options={metadata:$('#evidence-metadata').checked,policy:$('#evidence-policy').checked,history:$('#evidence-history').checked,related:$('#evidence-related').checked,document:$('#evidence-document').checked};
 if(!requestRef){error.textContent='Enter the request reference.';error.hidden=false;$('#evidence-request-reference').focus();return}
 if(!Object.values(options).some(Boolean)){error.textContent='Select at least one data category to include.';error.hidden=false;return}
 if(!record){error.textContent='The consent record was not found. Close this dialog and select a record again.';error.hidden=false;return}
 const requestedFor=$('#evidence-requested-for').value,labelLanguage=$('#evidence-language').value,fileName=evidenceFileName(record);
 let blob;
 try{blob=createEvidenceWorkbook(record,options,requestRef,requestedFor,labelLanguage)}
 catch(buildError){
  console.error('Evidence workbook generation failed.',buildError);
  error.textContent=translateUiText('The workbook could not be generated. Try again.',portalLocale);
  error.hidden=false;return;
 }
 pendingEvidenceExport={blob,fileName};
 logMockAudit('Regulatory evidence export generated',fileName,`Request ${requestRef} · ${record.id}`,record.co,'Consent activity');
 modal(`<div class="evidence-status"><div class="evidence-status-icon">✓</div><h2>Export ready</h2><p>${escapeHtml(fileName)}</p><small>The workbook has been prepared and the export is recorded in the audit trail.</small><div class="foot"><button class="btn" onclick="discardPendingEvidenceExport()">Close</button><button class="btn red" onclick="downloadEvidenceExport()">⇩ <span>Download Excel</span></button></div></div>`,'evidence-status-modal');
}
function discardPendingEvidenceExport(){pendingEvidenceExport=null;closeModal()}
function downloadEvidenceExport(){
 if(!pendingEvidenceExport){
  modal(`<div class="evidence-status"><div class="evidence-status-icon">!</div><h2>Export not available</h2><p>Generate the workbook again before downloading it.</p><div class="foot"><button class="btn red" onclick="closeModal()">Close</button></div></div>`,'evidence-status-modal');
  return;
 }
 const link=document.createElement('a'),url=URL.createObjectURL(pendingEvidenceExport.blob);
 link.href=url;link.download=pendingEvidenceExport.fileName;document.body.appendChild(link);link.click();link.remove();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
 pendingEvidenceExport=null;
 closeModal();
}
function exportReportCsv(title){
 const records=getVisibleSampleRecords();
 if(!records.length){alert('There are no matching sample records to export.');return}
 downloadCsv(['Report','Consent reference','Customer name (masked)','Account number (masked)','Channel','Purpose','Country','Captured date','Status'],records.map(r=>[title,r.id,maskedName(r.name),maskedAccount(r.acct),r.ch,r.pur,r.co,r.dt,r.st]),`${title.toLowerCase().replace(/[^a-z0-9]+/g,'-')}-sample.csv`);
 logMockAudit('Sample report exported',title,`${records.length} matching demo records`,'Demo','Administrative');
}
function exportCountryCsv(){
 downloadCsv(['Country','Regulation reference','Retention rule','Retention duration','Default language','Secondary language','Local sign-off','Configured purposes'],REGS.map(row=>[...row.slice(0,2),row[2],countrySettings[row[0]]?.retention||'',row[3],row[4],row[5],countrySettings[row[0]]?.purposes||'']), 'country-register-sample.csv');
 logMockAudit('Country register exported','Country register','CSV sample export','Group','Administrative');
 closeModal();
}
function exportAuditCsv(){
 downloadCsv(['Timestamp','Actor','Action','Entity','Previous / updated value','Country','Document','Category'],AUDIT,'audit-sample.csv');
 logMockAudit('Audit sample exported','Audit logs','CSV sample export','Group','Administrative');
}
function applyDashboardFilters(){
 renderDashboardEvents();
}
function renderDashboardEvents(){
 const filtered=getFilteredRecords();
 $('#dashboard-record-count').textContent=`${filtered.length} matching consent record${filtered.length===1?'':'s'} · ${recordFilterState.channel} · ${recordFilterState.country}`;
 $('#dashboard-event-table').innerHTML=filtered.length?table(recCols,filtered.map(recRow)):`<div class="empty-state"><h3>No matching consent records</h3><small>Change one or more dashboard filters.</small></div>`;
 applyUiTranslations($('#view'));
}
function resetDashboardFilters(){
 clearRecordFilters();
 route();
}
function renderChannelGroup(id){
 const group=CHANNEL_GROUPS.find(item=>item.id===id);
 if(!group)return `${head('Channel group not found','Choose one of the channel groups in the navigation.','<a class="btn" href="#/dashboard">Back to dashboard</a>')}`;
 const grouped=RECORDS.filter(r=>group.channels.includes(r.ch)&&r.co===selectedCountry);
 return `${head(group.name,`Consent records from ${group.name.toLowerCase()} · ${selectedCountry}`,exportBtn)}
 <div class="card"><div class="card-head"><div><h3>Channels in this group</h3><small>${group.channels.join(' · ')}</small></div><span class="chip">${grouped.length} consent records</span></div>
 ${grouped.length?table(recCols,grouped.map(recRow)):`<div class="empty-state"><h3>No consent records for this channel group</h3><small>Available channel names: ${group.channels.join(', ')}</small></div>`}</div>`;
}
function withdrawalCountry(row){
 const original=RECORDS.find(record=>record.id===row[1]);
 if(original)return original.co;
 const code=row[0].split('-')[1];
 const countries={NG:'Nigeria',GH:'Ghana',KE:'Kenya',ZM:'Mozambique',UG:'Uganda'};
 return countries[code]||'';
}
function filterWithdrawals(){
 const query=($('#withdrawal-query')?.value||'').trim().toLowerCase();
 const country=$('#withdrawal-country')?.value||selectedCountry;
 const purpose=$('#withdrawal-purpose')?.value||'All purposes';
 const channel=$('#withdrawal-channel')?.value||'All channels';
 const rows=WITHDRAWALS.filter(row=>{
  const original=RECORDS.find(record=>record.id===row[1]);
  const withdrawalRecord=RECORDS.find(record=>record.id===row[0]);
  if(original?.st!=='Withdrawn'&&withdrawalRecord?.st!=='Withdrawn')return false;
  const searchable=[row[0],row[1],row[2],row[3],row[4],original?.acct,original?.cif].filter(Boolean).join(' ').toLowerCase();
  return (!query||searchable.includes(query))&&(country==='All countries'||withdrawalCountry(row)===country)&&
   (purpose==='All purposes'||row[3]===purpose)&&(channel==='All channels'||(original&&original.ch===channel));
 }).map(row=>`<tr><td class="mono"><b>${row[0]}</b></td><td class="mono">${row[1]}</td><td><b>${row[2]}</b></td><td><span style="color:var(--red);font-weight:600">Withdrawal</span><br><small>${row[3]}</small></td><td class="mono">${row[4]}</td><td>${row[7]?`<a class="link" style="color:var(--blue)" onclick="documentModal('${row[0]}')">👁 View</a>`:'—'}</td><td><b>${row[5]}</b><br><small>${row[6]}</small></td><td>${row[7]?`<a class="link" onclick="documentModal('${row[0]}')">View ›</a>`:'—'}</td></tr>`);
 const container=$('#withdrawal-table');
 if(container)container.innerHTML=rows.length?table(['RECORD ID','ORIGINAL CONSENT','CUSTOMER','ACTION','LOGGED BY','DOCUMENT','DATE & TIME',''],rows):`<div class="empty-state"><h3>No matching withdrawal records</h3><small>Change the filters or clear the search.</small></div>`;
}
function renderUsers(){
 return `${head('User access','','<button class="btn red" onclick="userModal()">+ Add user</button>')}
 <div class="card"><h3>Portal users</h3><br>${table(['USER','ROLE','COUNTRY','STATUS',''],mockUsers.map((user,index)=>`<tr><td><b>${escapeHtml(user.name)}</b><br><small>${escapeHtml(user.email)}</small></td><td>${escapeHtml(user.role)}</td><td>${escapeHtml(user.country)}</td><td>${badge(user.status)}</td><td><button class="link" onclick="toggleMockUser(${index})">${user.status==='Active'?'Deactivate':'Activate'}</button></td></tr>`))}</div>`;
}
function userModal(){
 modal(`<h2>Add demo user</h2><br><br><label>Name<input id="mock-user-name" type="text" required></label><label>Email<input id="mock-user-email" type="email" required></label>${sel('Role',['Country Admin','Infosec Reviewer','Infosec Admin'],'mock-user-role')}${sel('Country',COUNTRIES.map(c=>c[0]),'mock-user-country')}<div id="user-error" class="alert" hidden></div><div class="foot"><button class="btn" onclick="closeModal()">Cancel</button><button class="btn red" onclick="addMockUser()">Add demo user</button></div>`);
}
function addMockUser(){
 const name=$('#mock-user-name').value.trim(),email=$('#mock-user-email').value.trim();
 const error=$('#user-error');
 if(!name||!email||!$('#mock-user-email').checkValidity()){error.textContent='Enter a name and a valid email address.';error.hidden=false;return}
 mockUsers.push({name,email,role:$('#mock-user-role').value,country:$('#mock-user-country').value,status:'Active'});
 logMockAudit('Demo user added',email,'Temporary browser-only user entry',$('#mock-user-country').value,'User activity');
 closeModal();route();
}
function toggleMockUser(index){
 mockUsers[index].status=mockUsers[index].status==='Active'?'Inactive':'Active';
 logMockAudit('Demo user status changed',mockUsers[index].email,mockUsers[index].status,mockUsers[index].country,'User activity');
 route();
}

/* Modals */
function closeModal(){root.innerHTML='';evidencePickerRecords=[]}
function modal(h,className=''){root.innerHTML=`<div class="overlay" onclick="if(event.target===this)closeModal()"><div class="modal ${className}">${h}</div></div>`;applyUiTranslations(root)}
function startWithdrawalRequest(){
 const eligible=RECORDS.filter(record=>record.co===selectedCountry&&record.st!=='Withdrawn');
 if(!eligible.length){modal(`<h2>No eligible consent records</h2><p class="sub">No unwithdrawn consent records are available for this country.</p><div class="foot"><button class="btn" onclick="closeModal()">Close</button></div>`);return}
 modal(`<h2>Select a consent record</h2><small>Choose the consent the customer asked to withdraw.</small><input type="search" id="withdrawal-record-query" placeholder="Search by consent ref, account number, customer, CIF or channel" oninput="filterWithdrawalRecordPicker(this.value)" style="margin-top:12px"><div class="evidence-record-list" id="withdrawal-record-options"></div><div id="withdrawal-record-error" class="alert" hidden>Please select a consent record.</div><div class="foot"><button class="btn" onclick="closeModal()">Cancel</button><button class="btn red" onclick="continueWithdrawalRequest()">Continue</button></div>`);
 filterWithdrawalRecordPicker('');
}
function filterWithdrawalRecordPicker(query){
 const options=$('#withdrawal-record-options',root);
 if(!options)return;
 const eligible=RECORDS.filter(record=>record.co===selectedCountry&&record.st!=='Withdrawn'&&matchesRecordSearch(record,query));
 const currentSelection=$('input[name="withdrawal-record"]:checked',root)?.value;
 const selectedId=eligible.some(record=>record.id===currentSelection)?currentSelection:eligible[0]?.id;
 options.innerHTML=eligible.length?eligible.map(record=>`<label class="radio ${record.id===selectedId?'on':''}"><input type="radio" name="withdrawal-record" value="${escapeHtml(record.id)}" ${record.id===selectedId?'checked':''} onchange="this.closest('.evidence-record-list').querySelectorAll('input[name=withdrawal-record]').forEach(option=>option.closest('.radio').classList.toggle('on',option===this))"><div><b>${escapeHtml(record.name)} · ${escapeHtml(record.pur)}</b><br><small>${escapeHtml(record.id)} · ${escapeHtml(record.ch)} · ${escapeHtml(record.co)} · ${escapeHtml(record.st)}</small></div></label>`).join(''):`<div class="empty-state"><h3>No matching consent records</h3><small>Try another search term.</small></div>`;
 const error=$('#withdrawal-record-error',root);
 if(error)error.hidden=true;
 applyUiTranslations(options);
}
function continueWithdrawalRequest(){
 const selected=$('input[name="withdrawal-record"]:checked',root);
 const record=RECORDS.find(item=>item.id===selected?.value&&item.co===selectedCountry&&item.st!=='Withdrawn');
 if(!record){const error=$('#withdrawal-record-error',root);if(error){error.textContent='Select an eligible consent record to continue.';error.hidden=false;return}modal(`<h2>Consent record unavailable</h2><p class="sub">Choose an unwithdrawn consent record for the selected country.</p><div class="foot"><button class="btn" onclick="closeModal()">Close</button></div>`);return}
 logModal(record.id);
}
function logModal(id,preserve=false){
 const r=RECORDS.find(x=>x.id===id);
 if(!r){modal(`<h2>Sample record not found</h2><p class="sub">Choose a record from the current sample dataset.</p><div class="foot"><button class="btn" onclick="closeModal()">Close</button></div>`);return}
 if(!preserve){withdrawalFile=null;withdrawalConfirmed=false}
 if(r.st==='Withdrawn'){modal(`<h2>Already withdrawn</h2><p class="sub">This sample record already has a withdrawal. The original record cannot be withdrawn twice.</p><div class="foot"><button class="btn" onclick="closeModal()">Close</button></div>`);return}
 modal(`<h2>⊗ Log customer request</h2><small>${r.id} · ${r.name} · ${r.pur}</small>${r.st==='Archived'?`<div class="alert" style="margin-top:12px">This consent is archived. A withdrawal can still be logged at the customer’s request; the archived record remains unchanged.</div>`:''}<br><br><b>Purpose the customer withdrew *</b>
 <label class="radio on"><input type="radio" name="p" value="${r.pur}" checked><div><b>${r.pur} · ${r.ch}</b><br><small>${r.id} · <span>this record</span> · ${r.st}</small></div></label>
 <small>Only the selected purpose is recorded as withdrawn. The customer’s other consents are unchanged.</small><br><br><b>Supporting document (optional)</b>
 <div class="drop" id="withdrawal-drop" ondragover="event.preventDefault()" ondrop="event.preventDefault();handleWithdrawalFile(event.dataTransfer.files[0])"><label for="withdrawal-file" class="btn">Browse for a file</label><input id="withdrawal-file" type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" onchange="handleWithdrawalFile(this.files[0])"><p id="withdrawal-file-name">${withdrawalFile?withdrawalFile.name:'Select or drop a PDF, JPEG, or PNG supporting document.'}</p></div>
 <div id="withdrawal-file-error" class="alert" hidden></div>
 <div class="foot"><button class="btn" onclick="closeModal()">Cancel</button><button id="withdrawal-continue" class="btn red" onclick="reviewModal('${r.id}')">Continue to review</button></div>`);
}
function handleWithdrawalFile(file){
 const error=$('#withdrawal-file-error');
 if(!file)return;
 const allowed=/\.(pdf|jpe?g|png)$/i.test(file.name)&&(!file.type||['application/pdf','image/jpeg','image/png'].includes(file.type));
 if(!allowed){
  withdrawalFile=null;
  $('#withdrawal-file').value='';
  error.textContent='Choose a PDF, JPEG, or PNG file.';
  error.hidden=false;
 }else{
  withdrawalFile=file;
  error.hidden=true;
  $('#withdrawal-file-name').textContent=`Selected: ${file.name} (${Math.ceil(file.size/1024)} KB)`;
 }
}
function reviewModal(id){
 const r=RECORDS.find(x=>x.id===id);
 if(!r){modal(`<h2>Sample record not found</h2><p class="sub">Choose a record from the current sample dataset.</p><div class="foot"><button class="btn" onclick="closeModal()">Close</button></div>`);return}
 withdrawalConfirmed=false;
 modal(`<h2>⊗ Review and log</h2><small>${r.id} · ${r.name}</small><div class="kv" style="margin:14px 0">${[['Request type','Withdrawal'],['Consent reference',r.id],['Customer',`${r.name} · acct ${r.acct}`],['Purpose withdrawn',r.pur],['Channel · country',`${r.ch} · ${r.co}`],['Supporting document',escapeHtml(withdrawalFile?.name||'Not provided')],['Logged by','Adaeze Okafor · Infosec Admin · demo'],['Date & time','Generated locally when confirmed']].map(k=>`<div><span>${k[0]}</span><b>${k[1]}</b></div>`).join('')}</div>
 <label class="alert" style="display:block"><input id="withdrawal-confirm" type="checkbox" style="accent-color:var(--red)" onchange="confirmWithdrawal(this.checked)"> I confirm the customer withdrew consent for the purpose above only.</label>
 <div id="withdrawal-confirm-error" class="alert" hidden></div>
 <div class="foot"><button class="btn" onclick="logModal('${id}',true)">Back</button><button id="withdrawal-submit" class="btn red" onclick="recordWithdrawal('${id}')" disabled>Log withdrawal</button></div>`);
}
function confirmWithdrawal(checked){
 withdrawalConfirmed=checked;
 $('#withdrawal-submit').disabled=!checked;
}
function formatLocalDate(date){
 return `${String(date.getDate()).padStart(2,'0')}/${String(date.getMonth()+1).padStart(2,'0')}/${date.getFullYear()}`;
}
function formatLocalTime(date){
 return date.toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit',hour12:true});
}
function recordWithdrawal(id){
 const original=RECORDS.find(record=>record.id===id);
 const error=$('#withdrawal-confirm-error');
 if(!original){
  if(error){error.textContent='Consent record was not found.';error.hidden=false}
  return;
 }
 if(!withdrawalConfirmed){
  if(error){error.textContent='Confirm the customer’s request before continuing.';error.hidden=false}
  return;
 }
 if(original.st==='Withdrawn'){
  if(error){error.textContent='This record already has a withdrawal.';error.hidden=false}
  return;
 }
 const now=new Date(),date=formatLocalDate(now),time=formatLocalTime(now);
 const countryCode=original.id.split('-')[1];
 const withdrawalId=`WDR-${countryCode}-DEMO-${Date.now()}`;
 const fileName=withdrawalFile?.name||'';
 const withdrawal={id:withdrawalId,of:original.id,acct:original.acct,cif:original.cif,employeeId:original.employeeId,name:original.name,ch:original.ch,pur:original.pur,co:original.co,dt:date,tm:time,st:'Withdrawn',withdrawalDate:date,withdrawalTime:time,documentName:fileName,language:original.language,policyVersion:original.policyVersion,policyUrl:original.policyUrl};
 RECORDS.push(withdrawal);
 WITHDRAWALS.unshift([withdrawalId,original.id,original.name,original.pur,'Adaeze Okafor',date,time,fileName]);
 AUDIT.unshift([`${date} ${time}`,'Adaeze Okafor','Withdrawal recorded',`${withdrawalId} + ${original.id}`,'New withdrawal record · original unchanged',countryCode,fileName?`Supporting file · ${fileName}`:'—','Consent activity']);
 withdrawalFile=null;withdrawalConfirmed=false;
 closeModal();
 location.hash=`#/record/${withdrawalId}`;
}
function countryModal(){
 modal(`<div class="switch-country"><h2>Switch country</h2>
 <input type="search" id="country-search" placeholder="Search country" oninput="countryFilter(this.value)">
 <div id="country-options">${COUNTRIES.map(c=>`<button class="country-option ${selectedCountry===c[0]?'selected':''}" onclick="selectCountry('${c[0].replace(/'/g,"&#39;")}')"><span class="country-code">${c[0].slice(0,2).toUpperCase()}</span><b>${c[0]}</b><span>${fmt(getCountryRecords(c[0]).length)}</span>${selectedCountry===c[0]?'✓':''}</button>`).join('')}</div>
 <div class="country-foot">ⓘ <span>Pages, filters and exports switch to the selected country.</span></div></div>`);
}
function countryFilter(q){
 const box=$('#country-options');
 const matches=COUNTRIES.filter(c=>c[0].toLowerCase().includes(q.toLowerCase()));
 box.innerHTML=matches.length?matches.map(c=>`<button class="country-option ${selectedCountry===c[0]?'selected':''}" onclick="selectCountry('${c[0].replace(/'/g,"&#39;")}')"><span class="country-code">${c[0].slice(0,2).toUpperCase()}</span><b>${c[0]}</b><span>${fmt(getCountryRecords(c[0]).length)}</span>${selectedCountry===c[0]?'✓':''}</button>`).join(''):`<div class="empty-state"><h3>No matching countries</h3></div>`;
 applyUiTranslations(box);
}
function selectCountry(name){
 selectedCountry=name;
 recordFilterState.country=name;
 recordPage=1;
 const btn=$('#country-button');
 if(btn) btn.innerHTML=`🌐 ${name} ⌄`;
 closeModal();
 route();
}
function topLanguageModal(){
 modal(`<h2>Portal language</h2><small>Select the language used by this administration portal.</small><div class="language-options">${[['English','EN','Approved'],['French','FR','Approved'],['Swahili','SW','Secondary'],['Portuguese','PT','Approved']].map(l=>`<label class="radio ${l[1].toLowerCase()===portalLocale?'on':''}"><input type="radio" name="portal-lang" value="${l[1].toLowerCase()}" ${l[1].toLowerCase()===portalLocale?'checked':''}><b>${l[0]} · ${l[1]}</b><small style="margin-left:auto">${l[2]}</small></label>`).join('')}</div><div class="foot"><button class="btn" onclick="closeModal()">Cancel</button><button class="btn red" onclick="savePortalLanguage()">Save</button></div>`);
}
function savePortalLanguage(){
 const selected=$('input[name="portal-lang"]:checked',root);
 if(!selected)return;
 portalLocale=selected.value;
 try{localStorage.setItem('consent-hub-locale',portalLocale)}catch(error){console.warn('Could not save the portal language.',error)}
 closeModal();
 route();
}
function notificationModal(){
 modal(`<h2>Notifications</h2><small>Latest items requiring attention</small><div class="notification-list"><div><b>5 withdrawals awaiting validation</b><small>Review withdrawal records that have not yet been recorded</small></div><div><b>1 local sign-off pending</b><small>Mozambique country configuration</small></div><div><b>Lingala added</b><small>By Tunde Bakare · 30/10/2026</small></div></div><div class="foot"><button class="btn" onclick="closeModal()">Close</button></div>`);
}
function countryConfigurationRoute(){
 const [,page,country='']=location.hash.split('/');
 if(page!=='countries'||!country)return '';
 try{return decodeURIComponent(country)}catch(error){console.warn('Could not read the country configuration route.',error);return ''}
}
function toggleCountryRetention(){
 const toggle=$('#country-retention-override'),period=$('#country-retention-period'),state=$('#country-override-state');
 if(!toggle||!period||!state)return;
 period.disabled=!toggle.checked;
 state.textContent=toggle.checked?'On':'Off';
}
function toggleCountryPurpose(button){
 const selected=button.getAttribute('aria-pressed')!=='true';
 button.setAttribute('aria-pressed',String(selected));
 button.classList.toggle('selected',selected);
 button.textContent=`${selected?'✓ ':''}${button.dataset.purpose}`;
}
function saveCountryConfig(mode){
 const country=countryConfigurationRoute(),row=REGS.find(item=>item[0]===country),error=$('#country-config-error');
 if(!row){
  if(error){error.textContent='Country configuration was not found. Return to the country register and try again.';error.hidden=false}
  else location.hash='#/countries';
  return;
 }
 const regulationReference=$('#country-regulation').value.trim(),override=$('#country-retention-override').checked;
 if(!regulationReference){error.textContent='Enter the regulation reference before saving.';error.hidden=false;return}
 const config={
  regulationReference,
  retentionRule:override?'Local override':'Group default',
  retention:override?$('#country-retention-period').value:'',
  defaultLanguage:$('#country-default-language').value,
  secondaryLanguage:$('#country-secondary-language').value,
  signoff:row[5],
  purposes:Array.from(view.querySelectorAll('.country-purpose.selected'),button=>button.dataset.purpose).join(', ')
 };
 if(mode==='draft'){
  const saved={...countrySettings[country],draft:config};
  delete saved.lastSaved;
  countrySettings[country]=saved;
  logMockAudit('Country configuration draft saved',country,'Draft stored in this browser session',country);
  route();
  return;
 }
 row[1]=config.regulationReference;
 row[2]=config.retentionRule;
 row[3]=config.defaultLanguage;
 row[4]=config.secondaryLanguage;
 countrySettings[country]={...countrySettings[country],...config,lastSaved:'Configuration saved for this browser session.'};
 delete countrySettings[country].draft;
 logMockAudit('Country demo configuration changed',country,'Temporary in-memory configuration',country);
 route();
}
function addLanguageModal(){
 modal(`<h2>Add language</h2><br><br>
 <label>Language name<input id="new-language-name" type="text" placeholder="e.g. Lingala"></label><label>Language code<input id="new-language-code" type="text" maxlength="3" placeholder="e.g. LN"></label>
 <label>Reason for adding<textarea id="new-language-reason" rows="2" required>Requested by UBA Congo (DRC) Compliance for consent capture on USSD</textarea></label>
 ${sel('Status',['Not in use','In use'],'new-language-status')}
 <label>Countries<select id="new-language-countries" multiple>${COUNTRIES.map(c=>`<option>${c[0]}</option>`).join('')}</select><small>Use Ctrl or Command to select more than one country.</small></label>
 <div id="language-error" class="alert" hidden></div><div class="foot"><button class="btn" onclick="closeModal()">Cancel</button><button class="btn red" onclick="saveNewLanguage()">Add language</button></div>`);
}
function saveNewLanguage(){
 const name=$('#new-language-name').value.trim(),code=$('#new-language-code').value.trim().toUpperCase(),error=$('#language-error');
 const reason=$('#new-language-reason').value.trim();
 const countries=Array.from($('#new-language-countries').selectedOptions).map(option=>option.value);
 if(!name||!/^[A-Z]{2,3}$/.test(code)){error.textContent='Enter a language name and a 2–3 letter code.';error.hidden=false;return}
 if(!reason){error.textContent='Enter a reason for adding this language.';error.hidden=false;return}
 if(LANGS.some(row=>row[0].toLowerCase()===name.toLowerCase()||row[1].toUpperCase()===code)){error.textContent='That language name or code already exists.';error.hidden=false;return}
 const status=$('#new-language-status').value;
 LANGS.push([name,code,status,countries.length?`Selected for ${countries.length} demo countr${countries.length===1?'y':'ies'}`:'Not assigned to a country']);
 countries.forEach(country=>{
  marketLanguages[country]=marketLanguages[country]||[];
  if(!marketLanguages[country].includes(name))marketLanguages[country].push(name);
 });
 const assignment=countries.length?`Assigned to ${countries.length} demo countr${countries.length===1?'y':'ies'}`:'No countries selected';
 logMockAudit('Demo language added',`${name} (${code})`,`Reason: ${reason} · ${assignment}`,selectedCountry);
 closeModal();route();
}
function languageEditLabel(language,country){
 return country==='Kenya'?`${language} (${language==='English'?'en':'sw'}-KE)`:language;
}
function refreshLanguageEditPreview(country){
 const defaultSelect=$('#edit-default-language'),secondarySelect=$('#edit-secondary-language');
 if(!defaultSelect||!secondarySelect)return;
 const languages=country==='Kenya'?['English','Swahili']:LANGS.map(row=>row[0]);
 const previousSecondary=secondarySelect.value;
 const secondaryOptions=['—',...languages.filter(language=>language!==defaultSelect.value)];
 secondarySelect.innerHTML=secondaryOptions.map(language=>`<option value="${escapeHtml(language)}">${language==='—'?'None':escapeHtml(languageEditLabel(language,country))}</option>`).join('');
 secondarySelect.value=secondaryOptions.includes(previousSecondary)?previousSecondary:'—';
 const receiptLanguages=[defaultSelect.value,...(secondarySelect.value==='—'?[]:[secondarySelect.value])];
 $('#language-edit-status-list').innerHTML=receiptLanguages.map((language,index)=>`<div><span>${escapeHtml(languageEditLabel(language,country))}</span><b class="badge ${index?'b-pending':'b-active'}">${index?'English fallback':'Template ready'}</b></div>`).join('');
 $('#language-edit-policy-list').innerHTML=country==='Kenya'?receiptLanguages.map(language=>`<div><span>${escapeHtml(languageEditLabel(language,country))}</span><b>↗ v3.1 · ${escapeHtml(language)} version</b></div>`).join(''):'<div class="language-edit-empty">No linked privacy policy versions are included for this country in the demo.</div>';
 applyUiTranslations(root);
}
function editLanguage(country){
 const r=LANG_ROWS.find(x=>x[0]===country);
 if(!r){modal(`<h2>Country language settings not found</h2><p class="sub">Choose a country from the language table.</p><div class="foot"><button class="btn" onclick="closeModal()">Close</button></div>`);return}
 const languages=country==='Kenya'?['English','Swahili']:LANGS.map(row=>row[0]);
 const secondary=r[2]==='—'?'—':r[2].split(', ')[0];
 const defaultOptions=languages.map(language=>`<option value="${escapeHtml(language)}" ${language===r[1]?'selected':''}>${escapeHtml(languageEditLabel(language,country))}</option>`).join('');
 const secondaryOptions=['—',...languages.filter(language=>language!==r[1])].map(language=>`<option value="${escapeHtml(language)}" ${language===secondary?'selected':''}>${language==='—'?'None':escapeHtml(languageEditLabel(language,country))}</option>`).join('');
 const reason=country==='Kenya'?'Swahili approved by UBA Kenya Legal for consent capture on Vericash and USSD':'';
 root.innerHTML=`<div class="language-edit-overlay" onclick="if(event.target===this)closeModal()"><aside class="language-edit-panel" role="dialog" aria-modal="true" aria-labelledby="language-edit-title">
  <div class="language-edit-header"><span class="language-edit-icon">◎</span><div><h2 id="language-edit-title">${escapeHtml(country)} · consent languages</h2><small>Languages the channels in ${escapeHtml(country)} may use to capture consent</small></div><button class="evidence-close" type="button" aria-label="Close dialog" onclick="closeModal()">×</button></div>
  <label class="language-edit-field">Default language <em>*</em><select id="edit-default-language" onchange="refreshLanguageEditPreview('${escapeHtml(country)}')">${defaultOptions}</select></label>
  <label class="language-edit-field">Secondary language<select id="edit-secondary-language" onchange="refreshLanguageEditPreview('${escapeHtml(country)}')">${secondaryOptions}</select></label>
  <div class="language-edit-section"><span>Receipt language</span><div id="language-edit-status-list" class="language-edit-status-list"></div></div>
  <div class="language-edit-section"><span>Privacy Policy linked on consent</span><div id="language-edit-policy-list" class="language-edit-policy-list"></div></div>
  <div class="language-edit-info">ⓘ Applies to new consents only. Existing records keep the language they were captured in. The change is audit-logged.</div>
  <label class="language-edit-field">Reason for change<textarea id="edit-language-reason" rows="2" required>${escapeHtml(reason)}</textarea></label>
  <div id="language-edit-error" class="alert" hidden></div>
  <div class="language-edit-footer"><button class="btn" type="button" onclick="closeModal()">Cancel</button><button class="btn red" type="button" onclick="saveLanguageConfig('${escapeHtml(country)}')">✓ Save changes</button></div>
 </aside></div>`;
 applyUiTranslations(root);
 refreshLanguageEditPreview(country);
}
function saveLanguageConfig(country){
 const row=LANG_ROWS.find(item=>item[0]===country),reason=$('#edit-language-reason')?.value.trim(),error=$('#language-edit-error');
 if(!row){modal(`<h2>Country language settings not found</h2><p class="sub">Choose a country from the language table.</p><div class="foot"><button class="btn" onclick="closeModal()">Close</button></div>`);return}
 if(!reason){error.textContent='Enter a reason for changing the country language settings.';error.hidden=false;return}
 row[1]=$('#edit-default-language').value;
 row[2]=$('#edit-secondary-language').value;
 row[3]=row[2]==='—'?row[1]:`${row[1]} · ${row[2]}`;
 row[4]=formatLocalDate(new Date());
 logMockAudit('Country language settings changed',country,`Reason: ${reason} · ${row[1]} · ${row[2]}`,country);
 closeModal();route();
}
function exportTableModal(){
 modal(`<h2>⇩ Export country register</h2><div class="foot"><button class="btn" onclick="closeModal()">Cancel</button><button class="btn red" onclick="exportCountryCsv()">⇩ Download CSV</button></div>`);
}
function documentModal(id){
 const withdrawal=WITHDRAWALS.find(row=>row[0]===id);
 if(!withdrawal){modal(`<h2>Sample document not found</h2><p class="sub">No document reference exists for this withdrawal in the current sample data.</p><div class="foot"><button class="btn" onclick="closeModal()">Close</button></div>`);return}
 if(withdrawal[7]){
  AUDIT.unshift([`${formatLocalDate(new Date())} ${formatLocalTime(new Date())}`,'Adaeze Okafor','Supporting filename viewed',id,'Demo metadata only','Demo',withdrawal[7],'Consent activity']);
 modal(`<div class="document-modal"><div class="document-title"><span>▧</span><div><b>${escapeHtml(withdrawal[7])}</b></div><button class="icon-btn" onclick="closeModal()">×</button></div></div>`);
  return;
 }
 AUDIT.unshift([`${formatLocalDate(new Date())} ${formatLocalTime(new Date())}`,'Adaeze Okafor','Sample document previewed',id,'Illustrative sample document','Demo','—','Consent activity']);
 modal(`<div class="document-modal"><div class="document-title"><span>▧</span><div><b>withdrawal_request.pdf</b></div><button class="icon-btn" onclick="closeModal()">×</button></div><div class="document-paper"><div class="document-letter"><b>Withdrawal request</b><br><br><b>Example: customer request to withdraw a consent purpose</b></div></div></div>`);
}

/* Router */
function route(){const [,p='dashboard',arg,recordStatusArg]=location.hash.split('/');
 if(p==='records'&&arg==='status')recordStatus=['Active','Withdrawn','Archived'].includes(recordStatusArg)?recordStatusArg:'All statuses';
 const key=p==='record'?'records':p;
 document.querySelectorAll('#nav a').forEach(a=>a.classList.toggle('active',a.dataset.r===key&&(!a.dataset.channel||a.dataset.channel===arg)));
 if(p==='record'&&arg){
  const record=RECORDS.find(item=>item.id===arg);
  if(record)logMockAudit('Sample record viewed',arg,'Read-only demo view',record.co,'User activity');
 }
 view.innerHTML=(pages[p]||pages.dashboard)(arg);
 const countryButton=$('#country-button');
 if(countryButton)countryButton.innerHTML=`🌐 ${selectedCountry} ⌄`;
 window.scrollTo(0,0);
 if(p==='records')filterRecs();
 if(p==='dashboard')applyDashboardFilters();
 if(p==='withdrawals')filterWithdrawals();
 if(p==='audit')auditTab(null,'All');
 applyUiTranslations(document.body)}
window.addEventListener('hashchange',route);route();
