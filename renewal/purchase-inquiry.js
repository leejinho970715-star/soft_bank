/* 구입문의(bbscode=2) Classic ASP(/board/ok_bbswrite.asp) 실제 전송 및 검증 로직 */
(()=>{
 document.addEventListener('DOMContentLoaded',()=>{
  const form=document.getElementById('inqFrm1');
  if(!form||form.hasAttribute('data-preview-form'))return;

  form.noValidate=true;
  form.method='post';
  form.enctype='multipart/form-data';
  form.target='bbsActFrame';

  let frame=document.querySelector('iframe[name="bbsActFrame"]');
  if(!frame){
   frame=document.createElement('iframe');
   frame.name='bbsActFrame';
   frame.id='bbsActFrame';
   frame.title='문의 접수 처리';
   frame.hidden=true;
   frame.setAttribute('aria-hidden','true');
   frame.tabIndex=-1;
   frame.className='disNone';
   form.after(frame);
  }

  const company=form.querySelector('input[name="company"]');
  const bizno=form.querySelector('input[name="note1"]');
  const writer=form.querySelector('input[name="writer"]');
  const phones=[...form.querySelectorAll('input[name="phone"]')];
  const emails=[...form.querySelectorAll('input[name="email"]')];
  const meetRadios=[...form.querySelectorAll('input[name="note5"][type="radio"]')];
  const meetDate=form.querySelector('#meet_date');
  const meetTime=form.querySelector('#meet_time');
  const content=form.querySelector('textarea[name="content"]');
  const privacy=form.querySelector('#privacy_check');
  const submitBtn=form.querySelector('.inqSubmitBtn');
  const statusEl=form.querySelector('.sb-submit-status');

  const todayStr=()=>{
   const now=new Date();
   return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
  };
  const isWeekend=value=>{
   if(!value)return false;
   const day=new Date(`${value}T12:00:00`).getDay();
   return day===0||day===6;
  };

  const setError=(key,container,controls,message)=>{
   const list=controls.filter(Boolean);
   const id=`sb_inq_err_${key}`;
   let note=document.getElementById(id);
   if(!message){
    note?.remove();
    list.forEach(el=>{
     el.removeAttribute('aria-invalid');
     if(el.getAttribute('aria-describedby')===id)el.removeAttribute('aria-describedby');
    });
    return true;
   }
   if(!note&&container){
    note=document.createElement('span');
    note.id=id;
    note.className='sb-field-error';
    note.setAttribute('role','alert');
    container.append(note);
   }
   if(note)note.textContent=message;
   list.forEach(el=>{
    el.setAttribute('aria-invalid','true');
    el.setAttribute('aria-describedby',id);
   });
   return false;
  };

  const containerOf=el=>el?.closest('td')||el?.closest('.clauseArea')||el?.parentElement;

  const validators={
   company:()=>{
    if(!company||!company.required)return null;
    const ok=setError('company',containerOf(company),[company],company.value.trim()?'':'상호(법인명)을(를) 입력해 주세요.');
    return ok?null:company;
   },
   note1:()=>{
    if(!bizno)return null;
    const val=bizno.value.trim();
    const ok=setError('note1',containerOf(bizno),[bizno],!val||/^\d{3}-\d{2}-\d{5}$/.test(val)?'':'사업자등록번호 10자리를 입력해 주세요. (예: 000-00-00000)');
    return ok?null:bizno;
   },
   writer:()=>{
    if(!writer)return null;
    const ok=setError('writer',containerOf(writer),[writer],writer.value.trim()?'':'담당자명을 입력해 주세요.');
    return ok?null:writer;
   },
   phone:()=>{
    if(phones.length!==3)return null;
    phones.forEach(el=>{el.value=el.value.replace(/\D/g,'').slice(0,4);});
    const empty=phones.find(el=>!el.value);
    if(empty){
     setError('phone',containerOf(phones[0]),phones,'휴대폰 번호를 모두 입력해 주세요.');
     return empty;
    }
    const rules=[/^\d{2,4}$/,/^\d{3,4}$/,/^\d{4}$/];
    const badIndex=phones.findIndex((el,idx)=>!rules[idx].test(el.value));
    if(badIndex!==-1){
     setError('phone',containerOf(phones[0]),phones,'휴대폰 번호 형식을 다시 확인해 주세요. (예: 010-1234-5678)');
     return phones[badIndex];
    }
    setError('phone',containerOf(phones[0]),phones,'');
    return null;
   },
   email:()=>{
    if(emails.length!==2)return null;
    const [idEl,domainEl]=emails;
    const idVal=idEl.value.trim();
    const domainVal=domainEl.value.trim();
    if(!idVal||!domainVal){
     setError('email',containerOf(idEl),emails,'이메일 주소를 모두 입력해 주세요.');
     return !idVal?idEl:domainEl;
    }
    if(/[\s@]/.test(idVal)||!/^[^\s@]+\.[^\s@]{2,}$/.test(domainVal)){
     setError('email',containerOf(idEl),emails,'이메일 형식을 다시 확인해 주세요. (예: name@company.co.kr)');
     return /[\s@]/.test(idVal)?idEl:domainEl;
    }
    setError('email',containerOf(idEl),emails,'');
    return null;
   },
   meetDate:()=>{
    if(!meetDate)return null;
    const active=meetRadios.some(r=>r.checked);
    if(!active){
     setError('meetDate',containerOf(meetDate),[meetDate],'');
     return null;
    }
    const val=meetDate.value;
    const min=meetDate.min||todayStr();
    let msg='';
    if(!val)msg='미팅날짜를 선택해 주세요.';
    else if(val<min)msg='미팅날짜는 오늘 이후 날짜를 선택해 주세요.';
    else if(isWeekend(val))msg='미팅날짜는 영업일(월~금)만 선택 가능합니다.';
    const ok=setError('meetDate',containerOf(meetDate),[meetDate],msg);
    return ok?null:meetDate;
   },
   meetTime:()=>{
    if(!meetTime)return null;
    const active=meetRadios.some(r=>r.checked);
    if(!active){
     setError('meetTime',containerOf(meetTime),[meetTime],'');
     return null;
    }
    const ok=setError('meetTime',containerOf(meetTime),[meetTime],meetTime.value?'':'미팅시간을 선택해 주세요.');
    return ok?null:meetTime;
   },
   content:()=>{
    if(!content)return null;
    const ok=setError('content',containerOf(content),[content],content.value.trim()?'':'문의내용을 입력해 주세요.');
    return ok?null:content;
   },
   privacy:()=>{
    if(!privacy)return null;
    const ok=setError('privacy',containerOf(privacy),[privacy],privacy.checked?'':'개인정보처리방침에 동의해 주세요.');
    return ok?null:privacy;
   }
  };

  // 붙여넣기 편의: 전체 번호·이메일을 첫 칸에 붙여넣으면 분할 칸에 자동 배치합니다.
  phones[0]?.addEventListener('paste',event=>{
   const raw=event.clipboardData?.getData('text')||'';
   const digits=raw.replace(/\D/g,'').replace(/^820?/,'0');
   const parts=digits.match(/^(02|050\d|0[1-9]\d)(\d{3,4})(\d{4})$/);
   if(!parts)return;
   event.preventDefault();
   phones[0].value=parts[1];
   phones[1].value=parts[2];
   phones[2].value=parts[3];
   validators.phone();
  });
  emails[0]?.addEventListener('paste',event=>{
   const raw=(event.clipboardData?.getData('text')||'').trim();
   const at=raw.indexOf('@');
   if(at<=0||at===raw.length-1)return;
   event.preventDefault();
   emails[0].value=raw.slice(0,at).slice(0,25);
   emails[1].value=raw.slice(at+1).slice(0,25);
   validators.email();
  });

  const bindLive=(elements,key)=>{
   elements.filter(Boolean).forEach(el=>{
    const recheck=()=>{if(el.hasAttribute('aria-invalid'))validators[key]();};
    el.addEventListener('input',recheck);
    el.addEventListener('change',recheck);
   });
  };
  bindLive([company],'company');
  bindLive([bizno],'note1');
  bindLive([writer],'writer');
  bindLive(phones,'phone');
  bindLive(emails,'email');
  bindLive([meetTime],'meetTime');
  bindLive([content],'content');
  bindLive([privacy],'privacy');

  if(meetDate){
   const checkDate=()=>{
    meetDate.min=todayStr();
    if(meetDate.value||meetDate.hasAttribute('aria-invalid'))validators.meetDate();
   };
   meetDate.addEventListener('input',checkDate);
   meetDate.addEventListener('change',checkDate);
  }
  meetRadios.forEach(radio=>radio.addEventListener('click',()=>{
   setTimeout(()=>{
    if(!meetRadios.some(r=>r.checked)){
     validators.meetDate();
     validators.meetTime();
    }
   },0);
  }));

  const trimTextFields=()=>{
   form.querySelectorAll('input[type="text"],textarea').forEach(el=>{
    if(el.name==='phone')el.value=el.value.replace(/\D/g,'').slice(0,4);
    else el.value=el.value.trim();
   });
  };

  let submitting=false;
  let unlockTimer=0;
  const setBusy=busy=>{
   submitting=busy;
   if(submitBtn){
    if(submitBtn.tagName==='BUTTON')submitBtn.disabled=busy;
    submitBtn.textContent=busy?'전송 중...':'문의하기';
   }
   if(statusEl)statusEl.textContent=busy?'문의 내용을 전송하고 있습니다...':'';
  };

  const resetMeetRows=()=>{
   meetRadios.forEach(r=>{r.checked=false;});
   [meetDate,meetTime].forEach(field=>{
    if(!field)return;
    const row=field.closest('tr');
    if(row){
     row.style.display='none';
     row.querySelector('th')?.classList.remove('sb-required-label');
    }
    field.required=false;
    field.classList.remove('reqField');
    field.value='';
    field.setCustomValidity('');
   });
  };

  frame.addEventListener('load',()=>{
   if(!submitting)return;
   clearTimeout(unlockTimer);
   setBusy(false);
   // 같은 도메인(duzon119.co.kr)이면 ASP 응답의 alert/parent.location이 그대로 실행됩니다.
   // 다른 도메인에서 테스트해 SOP로 접근이 막힌 경우에만 완료 안내를 직접 표시합니다.
   try{
    void frame.contentWindow.location.href;
   }catch{
    form.reset();
    resetMeetRows();
    if(statusEl)statusEl.textContent='문의가 접수되었습니다. 담당자가 확인 후 연락드리겠습니다.';
   }
  });

  const handleSubmit=event=>{
   event.preventDefault();
   if(submitting)return;
   trimTextFields();
   const invalid=['company','note1','writer','phone','email','meetDate','meetTime','content','privacy']
    .map(key=>validators[key]())
    .filter(Boolean);
   if(invalid.length){
    invalid[0].focus();
    invalid[0].scrollIntoView({behavior:'smooth',block:'center'});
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
   HTMLFormElement.prototype.submit.call(form);
  };

  form.addEventListener('submit',handleSubmit);
  if(submitBtn&&submitBtn.tagName!=='BUTTON'){
   submitBtn.addEventListener('click',handleSubmit);
  }
 });
})();
