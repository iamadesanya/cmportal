const CHANNELS=[
 {n:'Mobile Apps',i:'phone',c:'#3b82f6'},{n:'Internet Banking',i:'globe',c:'#14a085'},
 {n:'Leo',i:'monitor',c:'#8b45d6'},{n:'USSD',i:'hash',c:'#f59e0b'},
 {n:'UBA Website',i:'link',c:'#3b82f6'},{n:'ATM',i:'atm',c:'#4b5563'},
 {n:'BPOS',i:'terminal',c:'#14a085'},{n:'Open Banking',i:'layers',c:'#8b45d6'},
 {n:'Marketing & Comms',i:'send',c:'#f59e0b'},{n:'HR Portal',i:'users',c:'#dc2626'},
 {n:'Account Opening',i:'plus',c:'#9ca3af'}];
const COUNTRIES=[
 ['Nigeria','#d71920'],['Ghana','#3b82f6'],['Kenya','#14a085'],
 ["Côte d'Ivoire",'#8b45d6'],['Cameroon','#f59e0b'],['Mozambique','#14a085'],
 ['Senegal','#8b45d6'],['Benin','#f59e0b'],['Burkina Faso','#14a085'],
 ['Chad','#8b45d6'],['Congo (Brazzaville)','#3b82f6'],['Congo (DRC)','#d71920'],
 ['Gabon','#14a085'],['Guinea','#f59e0b'],['Liberia','#8b45d6'],
 ['Mali','#3b82f6'],['Sierra Leone','#14a085'],['Tanzania','#f59e0b'],
 ['Uganda','#d71920'],['Zambia','#8b45d6']];
const RECORDS=[
 {id:'CNS-NG-2026-4812207',acct:'20456781',cif:'CIF-NG-10001',name:'Chinedu Eze',ch:'Vericash',pur:'Mobile banking services',co:'Nigeria',dt:'09/10/2026',tm:'11:02 AM',st:'Withdrawn',withdrawalDate:'21/10/2026',withdrawalTime:'02:32 PM',language:'English',policyVersion:'v4.2'},
 {id:'CNS-NG-2026-4812208',acct:'20456782',cif:'CIF-NG-10002',name:'Ada Nwosu',ch:'RedApp',pur:'Marketing',co:'Nigeria',dt:'10/10/2026',tm:'09:16 AM',st:'Withdrawn',withdrawalDate:'22/10/2026',withdrawalTime:'10:14 AM',language:'English',policyVersion:'v4.2'},
 {id:'CNS-NG-2026-4812209',acct:'20456783',cif:'CIF-NG-10003',name:'Musa Bello',ch:'USSD',pur:'Account opening',co:'Nigeria',dt:'10/10/2026',tm:'10:21 AM',st:'Withdrawn',withdrawalDate:'23/10/2026',withdrawalTime:'01:05 PM',language:'English',policyVersion:'v4.2'},
 {id:'CNS-NG-2026-4812210',acct:'20456784',cif:'CIF-NG-10004',name:'Ifeoma Okeke',ch:'Unistar',pur:'Account opening',co:'Nigeria',dt:'11/10/2026',tm:'12:42 PM',st:'Withdrawn',withdrawalDate:'24/10/2026',withdrawalTime:'03:27 PM',language:'English',policyVersion:'v4.2'},
 {id:'CNS-NG-2026-4812211',acct:'20456785',cif:'CIF-NG-10005',name:'Tunde Akinyemi',ch:'Internet Banking',pur:'Marketing',co:'Nigeria',dt:'11/10/2026',tm:'02:18 PM',st:'Withdrawn',withdrawalDate:'25/10/2026',withdrawalTime:'04:41 PM',language:'English',policyVersion:'v4.2'},
 {id:'CNS-NG-2026-4812212',acct:'20456786',cif:'CIF-NG-10006',name:'Aisha Balogun',ch:'RedPay',pur:'Mobile banking services',co:'Nigeria',dt:'18/11/2026',tm:'08:15 AM',st:'Active',language:'English',policyVersion:'v4.2'},
 {id:'CNS-NG-2026-4812213',acct:'20456787',cif:'CIF-NG-10007',name:'Emeka Obi',ch:'Leo',pur:'Account opening',co:'Nigeria',dt:'18/11/2026',tm:'09:32 AM',st:'Active',language:'English',policyVersion:'v4.2'},
 {id:'CNS-NG-2026-4812214',acct:'20456788',cif:'CIF-NG-10008',name:'Zainab Yusuf',ch:'UBA Website',pur:'Digital banking services',co:'Nigeria',dt:'18/11/2026',tm:'10:47 AM',st:'Active',language:'English',policyVersion:'v4.2'},
 {id:'CNS-NG-2026-4812215',acct:'20456789',cif:'CIF-NG-10009',name:'Kemi Adeyemi',ch:'ATM',pur:'Transaction notifications',co:'Nigeria',dt:'19/11/2026',tm:'08:06 AM',st:'Active',language:'English',policyVersion:'v4.2'},
 {id:'CNS-NG-2026-4812216',acct:'20456790',cif:'CIF-NG-10010',name:'Folarin Ojo',ch:'BPOS',pur:'Card services',co:'Nigeria',dt:'19/11/2026',tm:'09:22 AM',st:'Active',language:'English',policyVersion:'v4.2'},
 {id:'CNS-NG-2026-4812217',acct:'20456791',cif:'CIF-NG-10011',name:'Chioma Okafor',ch:'Open Banking',pur:'Statement API',co:'Nigeria',dt:'19/11/2026',tm:'10:39 AM',st:'Active',language:'English',policyVersion:'v4.2'},
 {id:'CNS-NG-2026-4812218',acct:'20456792',cif:'CIF-NG-10012',name:'Sani Ibrahim',ch:'Marketing & Comms',pur:'Marketing',co:'Nigeria',dt:'20/11/2026',tm:'08:24 AM',st:'Active',language:'English',policyVersion:'v4.2'},
 {id:'CNS-NG-2026-4812219',acct:'20456793',cif:'CIF-NG-10013',employeeId:'EMP-NG-10013',name:'Bisi Adeola',ch:'HR Portal',pur:'Employee consent',co:'Nigeria',dt:'20/11/2026',tm:'09:51 AM',st:'Active',language:'English',policyVersion:'v4.2'},
 {id:'CNS-NG-2026-4812220',acct:'20456794',cif:'CIF-NG-10014',name:'Uche Nnamdi',ch:'RedPay',pur:'Bill payments',co:'Nigeria',dt:'20/11/2026',tm:'11:03 AM',st:'Active',language:'English',policyVersion:'v4.2'},
 {id:'CNS-NG-2026-4812221',acct:'20456795',cif:'CIF-NG-10015',name:'Nneka Eze',ch:'Leo',pur:'Account opening',co:'Nigeria',dt:'20/11/2026',tm:'01:16 PM',st:'Active',language:'English',policyVersion:'v4.2'},
 {id:'CNS-NG-2026-4812222',acct:'20456796',cif:'CIF-NG-10016',name:'Tola Adebayo',ch:'UBA Website',pur:'Privacy notice updates',co:'Nigeria',dt:'21/11/2026',tm:'08:41 AM',st:'Active',language:'English',policyVersion:'v4.2'},
 {id:'CNS-NG-2026-4812223',acct:'20456797',cif:'CIF-NG-10017',name:'Amina Sule',ch:'ATM',pur:'Transactions',co:'Nigeria',dt:'21/11/2026',tm:'10:08 AM',st:'Active',language:'English',policyVersion:'v4.2'},
 {id:'CNS-NG-2026-4812224',acct:'20456798',cif:'CIF-NG-10018',name:'Ngozi Okeke',ch:'BPOS',pur:'Card services',co:'Nigeria',dt:'21/11/2026',tm:'11:37 AM',st:'Active',language:'English',policyVersion:'v4.2'},
 {id:'CNS-NG-2026-4812225',acct:'20456799',cif:'CIF-NG-10019',name:'Ibrahim Musa',ch:'Open Banking',pur:'Account data sharing',co:'Nigeria',dt:'22/11/2026',tm:'08:55 AM',st:'Active',language:'English',policyVersion:'v4.2'},
 {id:'CNS-NG-2026-4812226',acct:'20456800',cif:'CIF-NG-10020',name:'Kola Ajayi',ch:'Marketing & Comms',pur:'Product updates',co:'Nigeria',dt:'22/11/2026',tm:'10:12 AM',st:'Active',language:'English',policyVersion:'v4.2'},
 {id:'CNS-NG-2015-6000001',acct:'20456801',cif:'CIF-NG-10021',name:'Halima Bello',ch:'Vericash',pur:'Mobile banking services',co:'Nigeria',dt:'14/03/2015',tm:'10:06 AM',st:'Archived',language:'English',policyVersion:'v1.0'},
 {id:'CNS-NG-2015-6000002',acct:'20456802',cif:'CIF-NG-10022',name:'Nkem Okoro',ch:'RedApp',pur:'Marketing',co:'Nigeria',dt:'16/04/2015',tm:'11:24 AM',st:'Archived',language:'English',policyVersion:'v1.0'},
 {id:'CNS-NG-2015-6000003',acct:'20456803',cif:'CIF-NG-10023',name:'Seyi Oladipo',ch:'USSD',pur:'Account opening',co:'Nigeria',dt:'18/05/2015',tm:'01:32 PM',st:'Archived',language:'English',policyVersion:'v1.0'},
 {id:'CNS-NG-2015-6000004',acct:'20456804',cif:'CIF-NG-10024',name:'Fatima Abdullahi',ch:'Unistar',pur:'Account opening',co:'Nigeria',dt:'20/06/2015',tm:'02:48 PM',st:'Archived',language:'English',policyVersion:'v1.0'},
 {id:'CNS-NG-2015-6000005',acct:'20456805',cif:'CIF-NG-10025',name:'Efe Ekanem',ch:'Internet Banking',pur:'Marketing',co:'Nigeria',dt:'22/07/2015',tm:'04:17 PM',st:'Archived',language:'English',policyVersion:'v1.0'}];
const CHANNEL_GROUPS=[
 {id:'account-opening',name:'Account Opening Channels',channels:['Leo','Unistar','USSD']},
 {id:'mobile-apps',name:'Mobile App Channels',channels:['Leo','RedApp','RedPay','Vericash']}
];
const WITHDRAWALS=[
 ['WDR-NG-2026-0004417','CNS-NG-2026-4812207','Chinedu Eze','Mobile banking services','uba\\adaeze.okafor','21/10/2026','02:32 PM','withdrawal_request_CE_20102026.pdf'],
 ['WDR-NG-2026-0004418','CNS-NG-2026-4812208','Ada Nwosu','Marketing','uba\\adaeze.okafor','22/10/2026','10:14 AM'],
 ['WDR-NG-2026-0004419','CNS-NG-2026-4812209','Musa Bello','Account opening','uba\\bisi.alade','23/10/2026','01:05 PM'],
 ['WDR-NG-2026-0004420','CNS-NG-2026-4812210','Ifeoma Okeke','Account opening','uba\\adaeze.okafor','24/10/2026','03:27 PM'],
 ['WDR-NG-2026-0004421','CNS-NG-2026-4812211','Tunde Akinyemi','Marketing','uba\\bisi.alade','25/10/2026','04:41 PM']];
const CONSENT_VERSION_HISTORY=[
 {recordId:'CNS-NG-2026-4812207',version:'v3',consentRef:'CNS-NG-2026-4812207',policyVersion:'v4.2',captured:'09/10/2026',status:'Withdrawn'},
 {recordId:'CNS-NG-2026-4812207',version:'v2',consentRef:'CNS-NG-2025-6611830',policyVersion:'v4.0',captured:'02/09/2025',status:'Earlier version'},
 {recordId:'CNS-NG-2026-4812207',version:'v1',consentRef:'CNS-NG-2024-1940027',policyVersion:'v3.6',captured:'18/01/2024',status:'Earlier version'}
];
const RELATED_RECORD_DETAILS={
 'WDR-NG-2026-0004417':{loggedByRole:'Infosec Admin · Group',dateTime:'21/10/2026 14:32:15 WAT',bannerTime:'21/10/2026 02:32:15 PM WAT'},
 'CNS-NG-2026-4812207':{loggedBy:'mobile-app-svc',loggedByRole:'Channel',dateTime:'09/10/2026 11:02:14 WAT'}
};
const REGS=[
 ['Nigeria','NDPA 2023','Group default','English','—','Approved'],
 ['Benin','Digital Code of Benin','Group default','French','—','Approved'],
 ['Burkina Faso','Personal Data Protection Law','Group default','French','—','Approved'],
 ['Cameroon','Cybersecurity & Personal Data Law','Group default','French','English','Approved'],
 ['Chad','Digital/Telecom Framework','Group default','French','Arabic','Pending sign-off'],
 ['Congo (Brazzaville)','Personal Data Protection Law','Group default','French','—','Approved'],
 ['Congo (DRC)','Digital Economy / Data Protection Law','Group default','French','—','Approved'],
 ['Côte d’Ivoire','Personal Data Protection Law (ARTCI)','Local override','French','—','Approved'],
 ['Gabon','Personal Data Protection Law (CNPD PCPD)','Group default','French','—','Approved'],
 ['Ghana','Data Protection Act 2012 (Act 843)','Group default','English','—','Approved'],
 ['Guinea','Digital economy framework','Group default','French','—','Pending sign-off'],
 ['Kenya','Data Protection Act 2019','Local override','English','Swahili','Approved'],
 ['Liberia','Communications / consumer framework','Group default','English','—','Pending sign-off'],
 ['Mali','Personal Data Protection Law','Group default','French','—','Approved'],
 ['Mozambique','Electronic Transactions Law','Local override','Portuguese','English','Pending sign-off'],
 ['Senegal','Data Protection Act (framework)','Group default','French','—','Approved'],
 ['Sierra Leone','Data Protection Act framework','Group default','English','—','Pending sign-off'],
 ['Tanzania','Data Protection and Privacy Act 2022','Group default','English','Swahili','Approved'],
 ['Uganda','Data Protection and Privacy Act 2019','Group default','English','—','Approved'],
 ['Zambia','Data Protection Act 2021','Group default','English','—','Approved']];
const LANGS=[
 ['English','EN','In use','Default in 8 countries'],
 ['French','FR','In use','Default in 11 countries'],
 ['Portuguese','PT','In use','Default in Mozambique'],
 ['Swahili','SW','In use','Secondary in 2 countries'],
 ['Arabic','AR','In use','Secondary in Chad'],
 ['Lingala','LN','Not in use','Available in 2 countries']];
const LANG_ROWS=[
 ['Nigeria','English','—','English','02/10/2026'],
 ['Benin','French','—','French','14/09/2026'],
 ['Burkina Faso','French','—','French','14/09/2026'],
 ['Cameroon','French','English','French · English','21/09/2026'],
 ['Chad','French','Arabic','French · Arabic + English fallback','28/09/2026'],
 ['Congo (Brazzaville)','French','—','French','14/09/2026'],
 ['Congo (DRC)','French','—','French','14/09/2026'],
 ['Côte d’Ivoire','French','—','French','14/09/2026'],
 ['Gabon','French','—','French','14/09/2026'],
 ['Ghana','English','—','English','02/10/2026'],
 ['Guinea','French','—','French','14/09/2026'],
 ['Kenya','English','Swahili','English · Swahili + English fallback','09/10/2026'],
 ['Liberia','English','—','English','02/10/2026'],
 ['Mali','French','—','French','14/09/2026'],
 ['Mozambique','Portuguese','—','Portuguese','21/09/2026'],
 ['Senegal','French','—','French','14/09/2026'],
 ['Sierra Leone','English','—','English','02/10/2026'],
 ['Tanzania','English','Swahili','English · Swahili + English fallback','09/10/2026'],
 ['Uganda','English','—','English','02/10/2026'],
 ['Zambia','English','—','English','02/10/2026']];
const AUDIT=[
 ['30/10/2026 10:42:18 AM','Tunde Bakare','Language added','Language · Lingala (ln)','—','Congo (DRC)','GRP','Administrative'],
 ['30/10/2026 09:12:44 AM','Adaeze Okafor','Document view','withdrawal_request_BO_271020.pdf','Viewed · WDR-UG-2026-0000318','UG','👁','Consent activity'],
 ['28/10/2026 11:24:04 AM','CMP system','Withdrawal recorded','WDR-UG-2026-0000318 + CNS-UG-2015-0022458','Archived → Withdrawn','UG','👁','Consent activity'],
 ['21/10/2026 02:32:15 PM','CMP system','Withdrawal recorded','WDR-NG-2026-0004417 + CNS-NG-2026-4812207','Active → Withdrawn','NG','👁','Consent activity'],
 ['30/10/2026 10:41:02 AM','Tunde Bakare','Sign-in','Portal · Infosec Admin','—','MFA verified','GRP','User activity'],
 ['29/10/2026 04:49:20 PM','Grace Mutua','Record view','CNS-KE-2026-0142901','—','Opened · audit trail','KE','User activity']];
const AUDIT_DETAILS={
 'WDR-NG-2026-0004417':{
  id:'AUD-2026-10-21-0448120',
  action:'Withdrawal logged (customer request)',
  uploadedAt:'14:29:40',
  documentViews:2,
  relatedEntries:[
   ['14:29:40','Document uploaded','uba\\adaeze.okafor'],
   ['14:32:08','Withdrawal logged','uba\\adaeze.okafor'],
   ['14:32:15','Withdrawal recorded','CMP system']
  ]
 }
};
