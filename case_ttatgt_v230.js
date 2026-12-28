(function(root){
'use strict';
const AUDIT='2026-12-28';
const val=(r,k)=>r[k]||'';
const key=r=>[r['Nghị định'],r['Điều'],r['Khoản'],r['Điểm']].join('|');
const ref=r=>r['Nghị định']+' · Điều '+r['Điều']+', khoản '+r['Khoản']+(r['Điểm']?', điểm '+r['Điểm']:'');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number(n).toLocaleString('vi-VN')+' đ';
const range=(a,b)=>a===b?fmt(a):fmt(a)+' – '+fmt(b);
const future=r=>!r['Hiệu lực từ']||r['Hiệu lực từ']>AUDIT;
function frame(r,subject){
 const f=r['Khung tiền kiểm tra']||{},a=f.amounts||[],h=val(r,'Mức phạt / hình thức theo khoản');
 if(!['cn','tc'].includes(subject))return {why:'Chưa chọn chủ thể'};
 if(future(r))return {why:'Chưa có hiệu lực tại ngày kiểm toán / thiếu ngày hiệu lực'};
 if(!val(r,'Kiểm toán nguồn').startsWith('Khớp'))return {why:'Điều khoản dẫn chiếu / nguồn cần xác minh'};
 if(f.type==='nonmoney'&&/^(Phạt cảnh cáo|Tịch thu)/i.test(h))return {lo:0,hi:0,nonmoney:true};
 let nums;
 if(f.type==='dual'&&a.length===4)nums=subject==='cn'?a.slice(0,2):a.slice(2);
 else if(f.type==='organization'&&subject==='tc'&&a.length===2)nums=a;
 else if(f.type==='single'&&subject==='cn'&&a.length===2)nums=a;
 else return {why:'Khung tiền/chủ thể cần đối chiếu thủ công; không tự nhân đôi hoặc ước tính'};
 if(!nums.every(n=>Number.isSafeInteger(n)&&n>=0)||nums[0]>nums[1])return {why:'Khung chưa xác định'};
 return {lo:nums[0],hi:nums[1]};
}
const sanctions=[['Tịch thu phương tiện/tang vật','Tịch thu'],['Điều kiện tịch thu','Điều kiện tịch thu'],['Tước GPLX','Tước GPLX'],['Tước giấy phép khác','Tước giấy phép khác'],['Đình chỉ hoạt động','Đình chỉ'],['Biện pháp khắc phục hậu quả','Khắc phục hậu quả'],['Tạm giữ phương tiện','Tạm giữ (kiểm tra điều kiện riêng)'],['Tạm giữ giấy tờ','Tạm giữ giấy tờ (kiểm tra điều kiện riêng)'],['Hình thức xử phạt bổ sung','Hình thức bổ sung']];
function summarize(rows,opt={}){
 const seen=new Set(),items=[];
 rows.forEach(r=>{if(!r||seen.has(key(r)))return;seen.add(key(r));const f=frame(r,opt.subject),pt=r['Trạng thái trừ điểm GPLX']==='points'?Number((val(r,'Trừ điểm GPLX').match(/^\d+/)||[])[0]):0;items.push({r,f,pt});});
 const known=items.filter(x=>!x.f.why),unknown=items.length-known.length;
 const low=known.reduce((s,x)=>s+x.f.lo,0),high=known.reduce((s,x)=>s+x.f.hi,0);
 const alcohol=items.filter(x=>/^168/.test(x.r['Nghị định'])&&['6','7','8'].includes(String(x.r['Điều']))&&/nồng độ cồn|kiểm tra về nồng độ cồn/i.test(x.r['Hành vi / nội dung']));
 const conflict=alcohol.length>1?'Có nhiều dòng về nồng độ cồn/từ chối kiểm tra: xác định các hành vi độc lập hay các khung thay thế; tách vụ việc hoặc bỏ dòng không áp dụng.':'';
 const ready=!!opt.confirm&&items.length>0&&['cn','tc'].includes(opt.subject)&&!conflict;
 const outside=items.filter(x=>x.r['CAP danh mục']!==true);
 const over=known.filter(x=>x.f.hi>(opt.subject==='tc'?75000000:37500000));
 const review=items.filter(x=>x.r['CAP trạng thái']!=='conditional'||x.f.why||future(x.r)||sanctions.slice(0,6).some(([k])=>!!x.r[k]));
 // Never infer that a case is within authority simply from total money.
 let auth=!items.length?'Chưa chọn hành vi':outside.length||over.length?'Có hành vi ngoài danh mục hoặc vượt khung thẩm quyền Trưởng CAP — kiểm tra chuyển cả vụ việc đúng chức danh.':review.length?'Trong danh mục, nhưng còn điều kiện phải xác minh trước khi đề xuất ra quyết định.':'Trong danh mục, qua sàng lọc sơ bộ; chưa kết luận đủ thẩm quyền.';
 const max=items.reduce((s,x)=>Math.max(s,Number.isFinite(x.pt)?x.pt:0),0);
 let deduction=null,pointNote='Chưa xác định; không cộng điểm giữa các GPLX.';
 const uncertain=items.some(x=>future(x.r)||x.r['Trạng thái trừ điểm GPLX']==='reference'||x.r['Trạng thái trừ điểm GPLX']==='unknown'||(x.r['Trạng thái trừ điểm GPLX']==='points'&&!Number.isFinite(x.pt)));
 const revoke=items.some(x=>!!x.r['Tước GPLX']||x.r['Trạng thái trừ điểm GPLX']==='revoked');
 const balance=typeof opt.balance==='number'&&Number.isInteger(opt.balance)&&opt.balance>=0&&opt.balance<=12?opt.balance:null;
 if(ready&&opt.subject==='cn'&&!uncertain){
   if(!max){pointNote='Không có dòng trừ điểm tương ứng trong danh sách; kiểm tra văn bản gốc.';}
   else if(revoke){pointNote='Có cả tước GPLX: phải xác minh trình tự và GPLX liên quan; không tự chốt số điểm.';}
   else if(opt.license==='suspended'){deduction=0;pointNote='Không trừ khi cùng GPLX đang trong thời hạn bị tước (điểm đ khoản 1 Điều 50).';}
   else if(opt.license==='valid'){deduction=balance===null?null:Math.min(max,balance);pointNote=balance===null?'Mức cao nhất '+max+' điểm; cần tra cứu số điểm còn lại.':'Dự kiến trừ '+deduction+' điểm, còn '+(balance-deduction)+' điểm; chỉ thực hiện sau khi QĐ có hiệu lực.';}
 }
 if(opt.subject==='tc')pointNote='Không áp dụng trừ điểm GPLX cho tổ chức; cá nhân liên quan phải lập danh sách riêng.';
 return {items,known:known.length,unknown,low,high,ready,complete:ready&&!unknown,conflict,auth,outside:outside.length,over:over.length,review:review.length,max,deduction,pointNote};
}
function draft(s,opt){
 const a=['PHIẾU TỔNG HỢP THAM KHẢO – SỔ TAY TTATGT V2.3','Dữ liệu rà soát 28/12/2026 – không phải biên bản hoặc quyết định xử phạt.','Chủ thể: '+(opt.subject==='cn'?'Cá nhân':opt.subject==='tc'?'Tổ chức':'Chưa chọn'),s.complete?'Cộng khung tiền (giả định áp dụng độc lập): '+range(s.low,s.high):'Chưa xác định tổng đầy đủ.',s.conflict?'Cảnh báo: '+s.conflict:'Kiểm tra hành vi độc lập trước khi áp dụng.','GPLX: '+s.pointNote,'Thẩm quyền: '+s.auth];
 s.items.forEach(({r,f,pt},i)=>{a.push('\n'+(i+1)+'. '+ref(r),val(r,'Hành vi / nội dung'),'Nguyên khoản: '+val(r,'Mức phạt / hình thức theo khoản'),'Khung tham khảo: '+(f.why||range(f.lo,f.hi)),'Trừ điểm từng hành vi: '+(pt?pt+' điểm':val(r,'Trạng thái trừ điểm GPLX')),val(r,'Căn cứ trừ điểm GPLX'),val(r,'CAP phạm vi'),val(r,'Thẩm quyền lập biên bản'),'Hiệu lực: '+val(r,'Hiệu lực áp dụng'),val(r,'Điều khoản liên quan'),val(r,'Ghi chú nghiệp vụ'));sanctions.forEach(([k,label])=>{if(r[k])a.push(label+': '+r[k]);});if(r['Nguồn chính thức'])a.push('Nguồn: '+r['Nguồn chính thức']);if(r['Nguồn sửa đổi'])a.push('Nguồn sửa đổi: '+r['Nguồn sửa đổi']);});
 return a.join('\n');
}
root.TTATGT_CASE_V23={frame,summarize,draft,key,ref};
if(typeof document==='undefined')return;
function init(){
 const el=id=>document.getElementById(id),panel=el('casePanel');if(!panel)return;
 const selected=new Set();
 const options=()=>{const raw=el('caseBalance').value;return {subject:el('caseSubject').value,license:el('caseLicense').value,balance:raw===''?null:Number(raw),confirm:el('caseConfirm').checked};};
 const get=()=>summarize(Array.from(selected).map(i=>DATA[i]),options());
 const setStatus=t=>{el('caseStatus').textContent=t;};
 const invalidate=()=>{el('caseConfirm').checked=false;};
 function render(){
 const s=get(),o=options();el('caseSummary').innerHTML='<div class="case-metrics"><div><small>Hành vi đã chọn</small><strong>'+s.items.length+'</strong></div><div><small>Cộng khung tiền tham khảo</small><strong>'+esc(s.complete?range(s.low,s.high):'Chưa đủ điều kiện')+'</strong></div><div><small>Mức trừ cao nhất trong các dòng</small><strong>'+ (s.max?s.max+' điểm':'—')+'</strong></div></div>'+
 (s.conflict?'<p class="case-alert">'+esc(s.conflict)+'</p>':'')+(s.ready&&s.unknown?'<p class="case-alert">Chưa tính được '+s.unknown+' dòng. Phần '+s.known+' dòng đã tách khung: '+(s.known?esc(range(s.low,s.high)):'—')+'. Không phải tổng vụ việc.</p>':'')+
 (s.items.length?'<p class="case-alert">'+esc(s.auth)+'</p><p class="case-note">'+esc(s.pointNote)+'</p><p class="small">Không cộng thời hạn tước, tự quyết định tạm giữ/tịch thu hay chọn mức tiền cụ thể. Kiểm tra quan hệ giữa các hành vi, tình tiết, chứng cứ và thẩm quyền từng hình thức.</p>':'');
 const flags=[['Tịch thu phương tiện/tang vật','Tịch thu'],['Tước GPLX','Tước GPLX'],['Tước giấy phép khác','Tước giấy phép khác'],['Đình chỉ hoạt động','Đình chỉ'],['Biện pháp khắc phục hậu quả','Khắc phục']];
 if(s.items.length)el('caseSummary').innerHTML+='<div class="case-tags">'+flags.map(([k,l])=>{const n=s.items.filter(x=>!!x.r[k]).length;return n?'<span>'+esc(l)+': '+n+' dòng</span>':'';}).join('')+(s.items.some(x=>x.r['Nhóm tạm giữ']==='danhmuc')?'<span>Có dòng thuộc danh mục tạm giữ</span>':'')+'</div>';
 el('caseList').innerHTML=s.items.map(({r,f,pt},i)=>'<article class="case-item"><div class="case-item-head"><b>'+esc(ref(r))+'</b><button type="button" data-case-remove="'+DATA.indexOf(r)+'">Bỏ</button></div><p>'+esc(r['Hành vi / nội dung'])+'</p><div class="case-fine">'+esc(f.why||range(f.lo,f.hi)+(f.nonmoney?' (không phạt tiền theo khoản)':''))+ '</div><div class="case-tags">'+(pt?'<span>Trừ '+pt+' điểm</span>':'')+flags.filter(([k])=>r[k]).map(([k,l])=>'<span>'+esc(l)+'</span>').join('')+(r['Nhóm tạm giữ']==='danhmuc'?'<span>Danh mục tạm giữ</span>':'')+'</div><details><summary>Nguyên khoản, hình thức xử lý và thẩm quyền</summary><p>'+esc(r['Mức phạt / hình thức theo khoản'])+'</p>'+ (pt?'<p>Trừ '+pt+' điểm — '+esc(r['Căn cứ trừ điểm GPLX'])+'</p>':'')+sanctions.filter(([k])=>r[k]).map(([k,l])=>'<p><b>'+esc(l)+':</b> '+esc(r[k])+'</p>').join('')+'<p>'+esc(r['CAP phạm vi'])+'</p><p>'+esc(r['Thẩm quyền lập biên bản'])+'</p><p>'+esc(r['Hướng xử lý'])+'</p></details><button type="button" data-case-copy-one="'+DATA.indexOf(r)+'">Sao chép hành vi và căn cứ</button></article>').join('');
 el('caseCopy').disabled=!s.items.length;el('caseClear').disabled=!s.items.length;
 }
 async function copy(text){try{if(navigator.clipboard&&navigator.clipboard.writeText){await navigator.clipboard.writeText(text);setStatus('Đã sao chép nội dung tham khảo.');return;}}catch(e){} const prev=el('caseCopyFallback');if(prev)prev.remove();const a=document.createElement('textarea');a.id='caseCopyFallback';a.setAttribute('aria-label','Nội dung tham khảo để sao chép');a.value=text;a.setAttribute('readonly','');panel.appendChild(a);a.focus();a.select();a.setSelectionRange(0,a.value.length);try{if(document.execCommand('copy')){a.remove();setStatus('Đã sao chép nội dung tham khảo.');return;}}catch(e){} setStatus('Không thể sao chép tự động. Hãy chọn và sao chép nội dung trong ô bên dưới.');}
 document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-case-add],[data-case-remove],[data-case-copy-one]');if(!b)return;
 if(b.hasAttribute('data-case-add')){const i=Number(b.dataset.caseAdd);if(!DATA[i])return;if(selected.has(i)){setStatus('Hành vi đã có trong vụ việc.');}else{selected.add(i);invalidate();setStatus('Đã thêm '+ref(DATA[i])+'.');render();}panel.scrollIntoView({behavior:'smooth',block:'start'});}
 else if(b.hasAttribute('data-case-remove')){selected.delete(Number(b.dataset.caseRemove));invalidate();render();setStatus('Đã bỏ hành vi.');}
 else {const r=DATA[Number(b.dataset.caseCopyOne)];if(r)copy(draft(summarize([r],options()),options()));}
 });
 ['caseSubject','caseLicense','caseBalance','caseConfirm'].forEach(id=>el(id).addEventListener('change',()=>{if(id==='caseSubject')invalidate();render();}));
 el('caseClear').onclick=()=>{if(!selected.size||!window.confirm('Xóa toàn bộ hành vi đã chọn?'))return;selected.clear();invalidate();el('caseSubject').value='';el('caseLicense').value='unknown';el('caseBalance').value='';render();setStatus('Đã xóa vụ việc.');};
 el('caseCopy').onclick=()=>copy(draft(get(),options()));
 render();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})(typeof window==='undefined'?globalThis:window);
