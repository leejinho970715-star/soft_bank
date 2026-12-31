/* 정부지원사업 상담 양식: 검증 후 Classic ASP(/board/ok_bbswrite.asp, bbscode=2) 규격(phone 3분할·email 2분할)에 맞춰 전송합니다. */
(()=>{
 const form=document.getElementById('govApplyForm');
 if(!form)return;
 const messages={
  company:{empty:'회사명을 입력해 주세요.'},
  writer:{empty:'담당자명을 입력해 주세요.'},
  phone:{empty:'휴대폰 번호를 입력해 주세요.',format:'번호를 다시 확인해 주세요. 예: 010-1234-5678'},
  email:{empty:'이메일 주소를 입력해 주세요.',format:'이메일 주소를 다시 확인해 주세요. 예: name@company.co.kr'},
  privacy_check:{empty:'동의하셔야 온라인으로 신청할 수 있습니다. 전화 상담은 동의 없이도 가능합니다.'}
 };
 const fields=Object.keys(messages).map(name=>form.elements[name]);
 const submitBtn=form.querySelector('.ga-submit button[type="submit"]');
 const statusEl=form.querySelector('.ga-submit-status');
 form.noValidate=true;

 let frame=document.querySelector('iframe[name="bbsActFrame"]');
 if(!frame){
  frame=document.createElement('iframe');
  frame.name='bbsActFrame';
  frame.id='bbsActFrame';
  frame.title='상담 신청 처리';
  frame.hidden=true;
  frame.setAttribute('aria-hidden','true');
  frame.tabIndex=-1;
  frame.className='disNone';
  form.after(frame);
 }

 // 이동은 링크(#apply-form)가 하고, 여기서는 해당 사업만 체크합니다.
 document.querySelectorAll('[data-program]').forEach(link=>link.addEventListener('click',()=>{
  const choice=[...form.querySelectorAll('[name=note4]')].find(input=>input.value===link.dataset.program);
  if(choice)choice.checked=true;
 }));

 // 기타 선택 시 지원사업명 입력 칸을 표시하고 활성화합니다.
 const otherCheck=document.getElementById('ga_program_other');
 const otherField=document.getElementById('ga_other_field');
 const otherInput=document.getElementById('ga_other_program');
 const syncOther=(shouldFocus=false)=>{
  if(!otherCheck||!otherField||!otherInput)return;
  const open=otherCheck.checked;
  otherField.hidden=!open;
  otherInput.disabled=!open;
  otherCheck.setAttribute('aria-expanded',String(open));
  if(open&&shouldFocus)otherInput.focus();
 };
 if(otherCheck){
  syncOther(false);
  otherCheck.addEventListener('change',()=>syncOther(true));
 }
 if(otherInput){
  otherInput.addEventListener('change',()=>{otherInput.value=otherInput.value.trim();});
 }

 // 점, 공백, +82로 적은 번호도 3조각(010, 0000, 0000)으로 맞춥니다.
 const splitPhone=value=>{
  const digits=value.replace(/\D/g,'').replace(/^820?/,'0');
  const parts=digits.match(/^(02|050\d|0[1-9]\d)(\d{3,4})(\d{4})$/);
  return parts?parts.slice(1):null;
 };
 const formatPhone=value=>{
  const parts=splitPhone(value);
  return parts?parts.join('-'):value.trim();
 };
 const splitEmail=value=>{
  const trimmed=value.trim();
  const at=trimmed.indexOf('@');
  if(at<=0||at===trimmed.length-1)return null;
  const id=trimmed.slice(0,at);
  const domain=trimmed.slice(at+1);
  if(/[\s@]/.test(id)||!/^[^\s@]+\.[^\s@]{2,}$/.test(domain))return null;
  return [id,domain];
 };

 const tidy=field=>{
  if(field.type==='checkbox')return;
  const value=field.name==='phone'?formatPhone(field.value):field.value.trim();
  if(value!==field.value)field.value=value;
 };
 const findError=field=>{
  const text=messages[field.name];
  if(field.type==='checkbox')return field.checked?'':text.empty;
  if(!field.value.trim())return field.required?text.empty:'';
  if(field.name==='phone')return splitPhone(field.value)?'':text.format;
  if(field.name==='email')return splitEmail(field.value)?'':text.format;
  return field.validity.typeMismatch?text.format:'';
 };
 const show=field=>{
  const message=findError(field);
  const id=`${field.id}_error`;
  let note=document.getElementById(id);
  if(!message){
   note?.remove();
   field.removeAttribute('aria-invalid');
   field.removeAttribute('aria-describedby');
   return true;
  }
  if(!note){
   note=document.createElement('span');
   note.id=id;
   note.className='ga-error';
   field.closest('p').append(note);
  }
  note.textContent=message;
  field.setAttribute('aria-invalid','true');
  field.setAttribute('aria-describedby',id);
  return false;
 };

 fields.forEach(field=>{
  field.addEventListener('input',()=>{if(field.hasAttribute('aria-invalid'))show(field);});
  field.addEventListener('change',()=>{tidy(field);if(field.value||field.hasAttribute('aria-invalid'))show(field);});
 });

 // 기존 Classic ASP 규격(multipart/form-data, phone 3분할, email 2분할)에 맞춘 숨김 전송 폼
 let transport=null;
 const appendHidden=(target,name,value)=>{
  const input=document.createElement('input');
  input.type='hidden';
  input.name=name;
  input.value=value;
  target.append(input);
 };
 const buildTransport=()=>{
  transport?.remove();
  transport=document.createElement('form');
  transport.action=form.getAttribute('action')||'/board/ok_bbswrite.asp';
  transport.method='post';
  transport.enctype='multipart/form-data';
  transport.target='bbsActFrame';
  transport.hidden=true;

  const phoneParts=splitPhone(form.elements.phone.value)||['','',''];
  const emailParts=splitEmail(form.elements.email.value)||['',''];
  const otherText=otherCheck?.checked&&otherInput?otherInput.value.trim():'';
  const checked=[...form.querySelectorAll('input[name="note4"]:checked')];
  const programs=checked.map(el=>
   el.value==='기타'&&otherText?`기타(${otherText})`:el.value
  );
  const note4Items=checked.map(el=>
   el.value==='기타'&&otherText&&otherText.length<=20?`기타(${otherText})`:el.value
  );
  const userContent=(form.elements.content?.value||'').trim();
  const contentLines=['[정부지원사업 신청 상담]'];
  if(programs.length)contentLines.push(`관심 지원사업: ${programs.join(', ')}`);
  if(userContent)contentLines.push('',userContent);

  appendHidden(transport,'editorYN','0');
  appendHidden(transport,'bbscode','2');
  appendHidden(transport,'boardsort','');
  appendHidden(transport,'company',form.elements.company.value.trim());
  appendHidden(transport,'note1','');
  appendHidden(transport,'tel','');
  appendHidden(transport,'note2','');
  appendHidden(transport,'writer',form.elements.writer.value.trim());
  appendHidden(transport,'note3','');
  phoneParts.forEach(part=>appendHidden(transport,'phone',part));
  emailParts.forEach(part=>appendHidden(transport,'email',part));
  note4Items.forEach(item=>appendHidden(transport,'note4',item));
  appendHidden(transport,'note5','');
  appendHidden(transport,'note6','');
  appendHidden(transport,'note7','');
  const contentArea=document.createElement('textarea');
  contentArea.name='content';
  contentArea.value=contentLines.join('\n');
  transport.append(contentArea);
  appendHidden(transport,'privacy_check','Y');

  document.body.append(transport);
  return transport;
 };

 let submitting=false;
 let unlockTimer=0;
 const setBusy=busy=>{
  submitting=busy;
  if(submitBtn){
   submitBtn.disabled=busy;
   submitBtn.textContent=busy?'전송 중...':'상담 신청하기';
  }
  if(statusEl)statusEl.textContent=busy?'상담 신청 내용을 전송하고 있습니다...':'';
 };

 frame.addEventListener('load',()=>{
  if(!submitting)return;
  clearTimeout(unlockTimer);
  setBusy(false);
  transport?.remove();
  transport=null;
  // 동일 도메인(duzon119.co.kr)에서는 ASP 응답의 alert/parent.location이 그대로 실행됩니다.
  // 다른 도메인에서 테스트해 SOP로 접근이 막힌 경우에만 완료 안내를 직접 표시합니다.
  try{
   void frame.contentWindow.location.href;
  }catch{
   form.reset();
   syncOther(false);
   if(statusEl)statusEl.textContent='상담 신청이 접수되었습니다. 전담 컨설턴트가 연락드리겠습니다.';
  }
 });

 form.addEventListener('submit',event=>{
  event.preventDefault();
  if(submitting)return;
  fields.forEach(tidy);
  if(otherInput&&!otherInput.disabled)otherInput.value=otherInput.value.trim();
  if(form.elements.content)form.elements.content.value=form.elements.content.value.trim();
  const invalid=fields.filter(field=>!show(field));
  if(invalid.length){
   event.stopImmediatePropagation();
   invalid[0].focus();
   return;
  }
  if(!window.confirm('해당 내용으로 신청하시겠습니까?'))return;
  setBusy(true);
  clearTimeout(unlockTimer);
  unlockTimer=window.setTimeout(()=>{
   if(!submitting)return;
   setBusy(false);
   if(statusEl)statusEl.textContent='응답이 지연되고 있습니다. 잠시 후 다시 시도하거나 전화(1877-0256)로 문의해 주세요.';
  },15000);
  HTMLFormElement.prototype.submit.call(buildTransport());
 });
})();

/* 월별 일정 리본 팝업: 닫으면 이번 방문에서만, '오늘 하루 동안 열지 않기'는 자정까지 숨깁니다. */
(()=>{
 const ribbon=document.getElementById('ga-ribbon');
 if(!ribbon)return;
 const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 const storageKey='sb-gov-schedule-hidden';
 let hidden=false;
 try{hidden=localStorage.getItem(storageKey)===today();}catch{}
 if(hidden)return;
 const fit=()=>document.body.style.setProperty('--ga-ribbon-height',`${ribbon.offsetHeight}px`);
 const close=()=>{
  ribbon.hidden=true;
  removeEventListener('resize',fit);
  document.body.classList.remove('ga-ribbon-open');
 };
 ribbon.hidden=false;
 document.body.classList.add('ga-ribbon-open');
 fit();
 addEventListener('resize',fit);
 ribbon.querySelector('[data-ribbon-close]').addEventListener('click',close);
 ribbon.querySelector('[data-ribbon-hide]').addEventListener('click',()=>{
  try{localStorage.setItem(storageKey,today());}catch{}
  close();
 });
})();
