(function(){
  'use strict';
  var RELEASE='TTATGT-V2.3-AUTHORITY';
  var currentModule='all',currentFilter='all',currentMode='current',currentVehicle='all',timer=null, pageSize=30;
  function el(id){return document.getElementById(id)}
  function value(r,k){return r&&r[k]!=null?String(r[k]):''}
  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  // Chỉ mục có dấu giữ nghĩa của từ ngắn; chỉ mục gấp dấu dùng cho câu dài/không dấu.
  function accent(s){return String(s||'').toLowerCase().normalize('NFC').replace(/đ/g,'đ').replace(/[^0-9a-zà-ỹđ]+/giu,' ').replace(/\s+/g,' ').trim()}
  function fold(s){var v=String(s||'').toLowerCase();try{v=v.normalize('NFD')}catch(e){}return v.replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/[^a-z0-9]+/g,' ').replace(/\s+/g,' ').trim()}
  function words(s){return accent(s).split(' ').filter(Boolean)}
  function hasWord(text,w){return (' '+text+' ').indexOf(' '+w+' ')>=0}
  function hasFoldWord(text,w){return (' '+text+' ').indexOf(' '+w+' ')>=0}
  function is168(r){return /168\/2024|238\/2026|NĐ168|ND168|NĐ 168|ND 168/i.test(value(r,'Nghị định')+' '+value(r,'Module chuẩn V3.6'))}
  function is336(r){return /336\/2025|NĐ336|ND336|NĐ 336|ND 336/i.test(value(r,'Nghị định')+' '+value(r,'Module chuẩn V3.6'))}
  function isPccc(r){var t=[value(r,'Nghị định'),value(r,'Module chuẩn V3.6'),value(r,'Tên điều')].join(' ');return !is168(r)&&!is336(r)&&/106\/2025|69\/2026|PCCC|CNCH|phòng cháy|chữa cháy/i.test(t)}
  function moduleOf(r){return is168(r)?'168':is336(r)?'336':isPccc(r)?'pccc':'other'}
  function vehicleOf(r){var title=accent(value(r,'Tên điều')),a=accent(value(r,'Hành vi / nội dung')),art=value(r,'Điều');
    if(!is168(r))return 'general';
    if(/người đi bộ/u.test(title))return 'pedestrian';
    if(/vật nuôi|xe vật nuôi kéo/u.test(title))return 'animal';
    if(/xe đạp|xe đạp máy|xe thô sơ/u.test(title))return 'bicycle';
    if(/xe máy chuyên dùng/u.test(title))return 'special';
    if(/xe mô tô|xe gắn máy/u.test(title)&&!/xe ô tô/u.test(title))return 'moto';
    if(/xe ô tô/u.test(title)&&!/xe mô tô|xe gắn máy/u.test(title))return 'car';
    if(/xe mô tô|xe gắn máy/u.test(a)&&!/xe ô tô/u.test(a))return 'moto';
    if(/xe ô tô/u.test(a)&&!/xe mô tô|xe gắn máy/u.test(a))return 'car';
    if(art==='6'||art==='13'||art==='17')return 'car';
    if(art==='7'||art==='14')return 'moto';
    if(art==='8'||art==='16')return 'special';
    if(art==='9'||art==='15')return 'bicycle';
    if(art==='10')return 'pedestrian';if(art==='11')return 'animal';return 'mixed'}
  function vehicleLabel(v){return {car:'🚗 Ô tô và xe tương tự',moto:'🏍️ Mô tô/xe gắn máy',special:'🚜 Xe máy chuyên dùng',bicycle:'🚲 Xe đạp/xe thô sơ',pedestrian:'🚶 Người đi bộ',animal:'🐂 Vật nuôi/xe súc vật kéo',mixed:'🚦 Nhiều nhóm đối tượng',general:'📌 Không phân loại theo xe'}[v]||'📌 Không phân loại theo xe'}
  function legal(r){return !!(value(r,'Điều')&&value(r,'Hành vi / nội dung')&&value(r,'Mức phạt / hình thức theo khoản')&&!/checklist|tình huống|thực chiến|gợi ý/i.test(value(r,'Loại dữ liệu')+' '+value(r,'Nghị định')))}
  function isFuture(r){var d=value(r,'Hiệu lực từ');if(!/^\d{4}-\d{2}-\d{2}$/.test(d))return false;return d>new Date().toISOString().slice(0,10)}
  function parkingText(s){return /(?:^|\s)(?:dừng|đỗ) xe(?:\s|$)|cấm dừng|cấm đỗ|đậu xe|để xe (?:ở|trên) (?:lòng đường|vỉa hè|hè phố)|bãi đỗ xe|điểm dừng xe|nơi đỗ xe/u.test(s)}
  function familyFor(r,a){var f=[];
    if(parkingText(a))f.push('parking');
    if(/vỉa hè|hè phố|lòng đường|chiếm dụng|lấn chiếm/u.test(a))f.push('sidewalk');
    if(/rác|phế thải|xà bần|chất thải/u.test(a))f.push('waste');
    if(/mũ bảo hiểm/u.test(a))f.push('helmet');
    if(/lùi xe/u.test(a))f.push('reverse');
    if(/nồng độ cồn|rượu bia/u.test(a))f.push('alcohol');
    if(/không chấp hành hiệu lệnh của đèn tín hiệu giao thông/u.test(a))f.push('trafficlight');
    if(/đi ngược chiều|đường một chiều|cấm đi ngược chiều/u.test(a))f.push('wrongway');
    if(/bán hàng rong|bán hàng hóa nhỏ lẻ/u.test(a))f.push('hawker');
    if(/bình chữa cháy|phương tiện chữa cháy/u.test(a))f.push('extinguisher');
    return f}
  function aliasesFor(r,a){var x=value(r,'Từ khóa tìm kiếm thêm'),f=familyFor(r,a);
    if(f.indexOf('parking')>=0)x+='; đậu; đậu xe; đỗ; đỗ xe; dừng; dừng xe; dừng đỗ; cấm dừng; cấm đỗ; để xe';
    if(f.indexOf('sidewalk')>=0)x+='; hè; vỉa hè; hè phố; lòng đường; lề đường; lấn chiếm; chiếm dụng';
    if(f.indexOf('waste')>=0)x+='; rác; đổ rác; xả rác; xà bần; phế thải';
    if(f.indexOf('helmet')>=0)x+='; mũ; nón bảo hiểm; không đội mũ';
    if(f.indexOf('reverse')>=0)x+='; lùi; de xe; lùi xe';
    if(f.indexOf('alcohol')>=0)x+='; cồn; bia rượu; rượu bia';
    return x}
  var ROWS=(typeof DATA!=='undefined'?DATA:[]).filter(legal).map(function(r){var a=accent(value(r,'Hành vi / nội dung')),alias=aliasesFor(r,a),title=value(r,'Tên điều');return {r:r,module:moduleOf(r),vehicle:vehicleOf(r),a:a,af:fold(a),alias:accent(alias),aliasf:fold(alias),title:accent(title),titlef:fold(title),family:familyFor(r,a),future:isFuture(r)}});
  function queryInfo(q){var raw=accent(q),f=fold(q),ws=words(q),family='';
    if(/^(đậu|đỗ|dừng)( xe)?$/u.test(raw)||/^(dau|do|dung)( xe)?$/.test(f)||/cấm (dừng|đỗ)|dừng đỗ|đậu xe|đỗ xe/u.test(raw))family='parking';
    else if(/^(hè|via he|vỉa hè|lòng đường|long duong|lấn chiếm|chiếm dụng)$/u.test(raw)||/via he|long duong|lan chiem|chiem dung/.test(f))family='sidewalk';
    else if(/^(rác|rac|xà bần|xa ban)$/.test(raw)||/do rac|xa rac|phe thai|xa ban/.test(f))family='waste';
    else if(/^(mũ|mu|nón|non)$/.test(raw)||/mu bao hiem|non bao hiem/.test(f))family='helmet';
    else if(/^(lùi|lui|de)$/.test(raw)||/lui xe|de xe/.test(f))family='reverse';
    else if(/^(cồn|con)$/.test(raw)||/nong do con|ruou bia|bia ruou|su dung con|uong ruou|uong bia|vi pham con/.test(f))family='alcohol';
    else if(/đèn đỏ|vượt đèn đỏ|không chấp hành đèn tín hiệu/u.test(raw)||/den do|vuot den do|khong chap hanh den tin hieu/.test(f))family='trafficlight';
    else if(/ngược chiều|đi ngược chiều/u.test(raw)||/nguoc chieu|di nguoc chieu/.test(f))family='wrongway';
    else if(/hang rong|ban rong|ban hang le duong/.test(f))family='hawker';
    else if(/binh chua chay|binh het han|mat ap/.test(f))family='extinguisher';
    var vehicle='';if(/xe máy chuyên dùng|xe may chuyen dung/u.test(raw+' '+f))vehicle='special';else if(/(?:^|\s)(ô tô|oto|xe hơi|xe hoi|xe con|xe tải|xe tai)(?:\s|$)/u.test(raw+' '+f))vehicle='car';else if(/(?:^|\s)(mô tô|mo to|xe máy|xe may|xe gắn máy|xe gan may)(?:\s|$)/u.test(raw+' '+f))vehicle='moto';else if(/xe đạp|xe dap|xe thô sơ|xe tho so/u.test(raw+' '+f))vehicle='bicycle';
    var md=raw.match(/điều\s*(\d+[a-z]?)/u),mk=raw.match(/khoản\s*(\d+[a-z]?)/u),mp=raw.match(/điểm\s*([a-zđ])/u);if(!md)md=f.match(/dieu\s*(\d+[a-z]?)/);if(!mk)mk=f.match(/khoan\s*(\d+[a-z]?)/);if(!mp)mp=f.match(/diem\s*([a-z])/);return {raw:raw,fold:f,words:ws,foldWords:f.split(' ').filter(Boolean),family:family,vehicle:vehicle,short:ws.length===1||f.length<=4,article:md?md[1]:'',clause:mk?mk[1]:'',point:mp?mp[1]:''}}
  function vehicleFits(x,v){return !v||x.vehicle===v||x.vehicle==='mixed'}
  function matches(x,q){if(!vehicleFits(x,q.vehicle))return false;if(q.article&&value(x.r,'Điều').toLowerCase()!==q.article)return false;if(q.clause&&value(x.r,'Khoản').toLowerCase()!==q.clause)return false;if(q.point&&value(x.r,'Điểm').toLowerCase()!==q.point)return false;if(q.article||q.clause||q.point)return true;if(!q.raw)return true;if(/^tich thu /.test(q.fold)&&fold(value(x.r,'Tịch thu phương tiện/tang vật')).includes(q.fold))return true;if(q.family)return x.family.indexOf(q.family)>=0;
    if(q.short){var aw=q.words[0]||'',fw=q.foldWords[0]||'';return hasWord(x.a,aw)||hasWord(x.alias,aw)||(aw===fw&&(hasFoldWord(x.af,fw)||hasFoldWord(x.aliasf,fw)));}
    if(x.a.indexOf(q.raw)>=0||x.alias.indexOf(q.raw)>=0)return true;
    if(x.af.indexOf(q.fold)>=0||x.aliasf.indexOf(q.fold)>=0)return true;
    return q.foldWords.every(function(w){return hasFoldWord(x.af,w)||hasFoldWord(x.aliasf,w)||hasFoldWord(x.titlef,w)})}
  function score(x,q){var s=500;if(q.article)s+=9000;if(q.clause)s+=6000;if(q.point)s+=4000;if(q.vehicle&&x.vehicle===q.vehicle)s+=8000;if(q.family&&x.family.indexOf(q.family)>=0)s+=6000;if(x.a===q.raw)s+=5000;if(x.a.indexOf(q.raw)>=0)s+=1800;if(x.alias.indexOf(q.raw)>=0)s+=1100;if(x.af.indexOf(q.fold)>=0&&q.fold.length>4)s+=700;q.words.forEach(function(w){if(hasWord(x.a,w))s+=180;if(hasWord(x.alias,w))s+=90});if(/^buộc /u.test(x.a))s-=3500;if(x.future)s-=4500;if(value(x.r,'Trạng thái trừ điểm GPLX')==='reference')s-=9000;return s}
  function authority(r){return value(r,'Trưởng CA phường ra QĐ')||value(r,'Hướng xử lý')||'Phải đối chiếu thẩm quyền theo hồ sơ thực tế.'}
  function line(r){return 'Điều '+value(r,'Điều')+(value(r,'Khoản')?', khoản '+value(r,'Khoản'):'')+(value(r,'Điểm')?', điểm '+value(r,'Điểm'):'')}
  function pointsMarkup(r){
    var status=value(r,'Trạng thái trừ điểm GPLX'),points=value(r,'Trừ điểm GPLX'),can=value(r,'Căn cứ trừ điểm GPLX'),revoke=value(r,'Tước GPLX');
    var label=status==='points'?('TRỪ '+points.toUpperCase()):status==='revoked'?'CÓ TƯỚC GPLX THEO ĐIỀU KHOẢN':status==='none'?'KHÔNG TÌM THẤY QUY ĐỊNH TRỪ ĐIỂM TƯƠNG ỨNG':status==='reference'?'ĐIỀU KHOẢN THAM CHIẾU':'CẦN ĐỐI CHIẾU — CHƯA XÁC NHẬN';
    if(status==='unknown'&&points)label+=': '+points;
    return '<div class="gplx-box '+(status==='points'?'gplx-positive':status==='revoked'?'gplx-revoke':status==='unknown'?'gplx-unknown':'gplx-neutral')+'"><div class="gplx-label">'+esc(label)+'</div>'+(can?'<div class="gplx-ref">'+esc(can)+'</div>':'')+(status==='revoked'&&revoke?'<div class="gplx-ref">'+esc(revoke)+'</div>':'')+'</div>';
  }
  function authorityMarkup(r){
    var state=value(r,'CAP trạng thái'),title=state==='conditional'?'Trong danh mục Trưởng CAP — có điều kiện':state==='verify'?'Trong danh mục — cần xác minh':'Ngoài danh mục Trưởng CAP';
    var out='<div class="fieldbox authbox auth-v22"><div class="label">Ma trận thẩm quyền (tham khảo)</div><strong class="authority-state '+esc(state)+'">'+esc(title)+'</strong><div>'+esc(value(r,'CAP căn cứ'))+'</div><div class="condition-note">'+esc(value(r,'Mức tối đa khung'))+'</div><div>'+esc(value(r,'Hướng xử lý'))+'</div><details><summary>Chi tiết từng thẩm quyền và căn cứ</summary><dl class="auth-dl">';
    var fields=[['CAP phạm vi','Phạm vi Trưởng CAP'],['CSTT phạm vi','Cảnh sát trật tự'],['CSGT phạm vi','Cảnh sát giao thông'],['Lực lượng khác','Lực lượng khác'],['Thẩm quyền lập biên bản','Lập biên bản'],['Thẩm quyền tiền phạt','Phạt tiền'],['Thẩm quyền tước/đình chỉ','Tước, đình chỉ'],['Thẩm quyền tịch thu','Tịch thu'],['Thẩm quyền khắc phục','Khắc phục'],['Thẩm quyền tạm giữ','Tạm giữ'],['Thẩm quyền trừ điểm','Trừ điểm'],['Cảnh báo nhiều hành vi','Vụ việc có nhiều hành vi'],['Trạng thái kiểm tra','Kiểm toán nguồn']];
    fields.forEach(function(a){var x=value(r,a[0]);if(x)out+='<dt>'+esc(a[1])+'</dt><dd>'+esc(x)+'</dd>'});
    return out+'</dl></details></div>';
  }
  function card(x){var r=x.r,m=x.module,extra=[value(r,'Hình thức xử phạt bổ sung')].filter(Boolean).join(' | '),deduct=value(r,'Trừ điểm GPLX'),revoke=value(r,'Tước GPLX/giấy phép'),confiscate=value(r,'Tịch thu phương tiện/tang vật'),hold=value(r,'Tạm giữ phương tiện'),eff=value(r,'Hiệu lực áp dụng')||(value(r,'Hiệu lực từ')?'Áp dụng từ ngày '+value(r,'Hiệu lực từ').split('-').reverse().join('/'):'Đang áp dụng theo văn bản hiện hành');return '<article class="card module-'+m+'"><button class="case-add" type="button" data-case-add="'+DATA.indexOf(r)+'">＋ Thêm vào vụ việc</button><div class="row"><span class="badge">'+esc(m==='pccc'?'PCCC':'NĐ'+m)+'</span><span class="badge vehicle-badge">'+esc(vehicleLabel(x.vehicle))+'</span><span class="badge">'+esc(line(r))+'</span>'+(x.future?'<span class="badge danger">Chưa có hiệu lực</span>':'<span class="badge current">Xem điều kiện áp dụng</span>')+'</div><div class="title">'+esc(value(r,'Hành vi / nội dung'))+'</div><div class="grid"><div class="k">Đối tượng áp dụng</div><div><b>'+esc(vehicleLabel(x.vehicle))+'</b></div><div class="k">Căn cứ pháp lý</div><div><b>'+esc(line(r))+' — '+esc(value(r,'Nghị định'))+'</b></div><div class="k">Mức phạt/hình thức</div><div class="fine">'+esc(value(r,'Mức phạt / hình thức theo khoản'))+'</div><div class="k">Trừ điểm GPLX</div><div>'+pointsMarkup(r)+'</div><div class="k">Tước GPLX</div><div class="sanction-detail">'+esc(value(r,'Tước GPLX')||'Chưa thấy căn cứ tương ứng')+'</div><div class="k">Tước giấy phép/phù hiệu khác</div><div class="sanction-detail">'+esc(value(r,'Tước giấy phép khác')||'Chưa thấy căn cứ tương ứng')+'</div><div class="k">Đình chỉ hoạt động</div><div class="sanction-detail">'+esc(value(r,'Đình chỉ hoạt động')||'Chưa thấy căn cứ tương ứng')+'</div><div class="k">Tịch thu tang vật/phương tiện</div><div class="sanction-detail">'+(confiscate?'<strong class="sanction-alert">'+esc(value(r,'Hình thức tịch thu'))+'</strong><div class="condition-note">'+esc(value(r,'Điều kiện tịch thu'))+'</div>'+esc(confiscate):'Chưa thấy căn cứ tịch thu tương ứng trong điều này')+'</div><div class="k">Hình thức bổ sung khác</div><div>'+esc(extra||'Không có nội dung khác trong dòng này')+'</div><div class="k">Tạm giữ phương tiện</div><div class="sanction-detail">'+(value(r,'Nhóm tạm giữ')==='danhmuc'?'<strong class="hold-alert">Có trong danh mục — không mặc định tạm giữ</strong>':'')+esc(hold)+'</div><div class="k">Tạm giữ giấy tờ</div><div>'+esc(value(r,'Tạm giữ giấy tờ'))+'</div><div class="k">Hiệu lực</div><div>'+esc(eff)+authorityMarkup(r)+(value(r,'Biện pháp khắc phục hậu quả hiển thị')||value(r,'Biện pháp khắc phục hậu quả')?'<div class="fieldbox remedy"><div class="label">Biện pháp khắc phục</div><div>'+esc(value(r,'Biện pháp khắc phục hậu quả hiển thị')||value(r,'Biện pháp khắc phục hậu quả'))+'</div></div>':'')+'<details><summary>Từ khóa/biến thể và ghi chú nghiệp vụ</summary><div class="grid"><div class="k">Từ khóa</div><div>'+esc(aliasesFor(r,x.a))+'</div><div class="k">Ghi chú</div><div>'+esc(value(r,'Ghi chú nghiệp vụ'))+'</div></div></details><details><summary>Đối chiếu điều khoản bổ sung, bản đầy đủ</summary><div style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(value(r,'Điều khoản liên quan')||'Xem nguồn văn bản.')+'</div></details><div class="small"><a href="'+esc(value(r,'Nguồn chính thức')||value(r,'Nguồn'))+'" target="_blank" rel="noopener">Nguồn Chính phủ</a>'+(value(r,'Nguồn sửa đổi')?' · <a href="'+esc(value(r,'Nguồn sửa đổi'))+'" target="_blank" rel="noopener">NĐ238 sửa đổi</a>':'')+'</div></article>'}
  function sanctionMatch(r,f){
    var tags=r['Nhóm tịch thu']||[];
    switch(f){
      case 'points':return value(r,'Trạng thái trừ điểm GPLX')==='points';
      case 'revoke':return !!value(r,'Tước GPLX');
      case 'revoke_other':return !!value(r,'Tước giấy phép khác');
      case 'suspend':return !!value(r,'Đình chỉ hoạt động');
      case 'confiscate':return !!value(r,'Tịch thu phương tiện/tang vật');
      case 'tangvat':case 'phuongtien':return tags.indexOf(f)>=0;
      case 'hold':return value(r,'Nhóm tạm giữ')==='danhmuc';
      case 'hold_general':return value(r,'Nhóm tạm giữ')==='tinhhuong';
      case 'fix':return !!(value(r,'Biện pháp khắc phục hậu quả')||value(r,'Biện pháp khắc phục hậu quả hiển thị'));
      case 'ca':return r['CAP danh mục']===true;
      case 'cap_conditional':return r['CAP trạng thái']==='conditional';
      case 'cap_verify':return r['CAP trạng thái']==='verify';
      case 'cstt':return r['CSTT danh mục']===true;
      case 'csgt':return r['CSGT danh mục']===true;
      case 'source_review':return !value(r,'Kiểm toán nguồn').startsWith('Khớp');
      case 'transfer':return r['CAP danh mục']===false;
      default:return true;
    }
  }
  function allowedByFilter(x){return sanctionMatch(x.r,currentFilter)&&!(currentMode==='current'&&x.future)}
  function specialQuery(s){s=fold(s);var aliases={'tich thu':'confiscate','tich thu tang vat':'tangvat','tich thu phuong tien':'phuongtien','tam giu':'hold','tam giu phuong tien':'hold','tuoc gplx':'revoke','tuoc giay phep lai xe':'revoke','tuoc giay phep':'revoke_other','dinh chi':'suspend','khac phuc hau qua':'fix','tru diem':'points','tru diem gplx':'points','tham quyen cap':'ca','truong cong an phuong':'ca','canh sat trat tu':'cstt','canh sat giao thong':'csgt'};return aliases[s]||''}
  function search(qText,limit){var special=specialQuery(qText),q=queryInfo(special?'':qText),out=ROWS.filter(function(x){return (currentModule==='all'||currentModule==='auth'||x.module===currentModule)&&(currentVehicle==='all'||x.vehicle===currentVehicle||x.vehicle==='mixed')&&(currentModule!=='auth'||x.r['CAP danh mục']===true)&&allowedByFilter(x)&&(!special||sanctionMatch(x.r,special))&&matches(x,q)}).map(function(x){return {x:x,s:score(x,q)}}).sort(function(a,b){return b.s-a.s});return out.slice(0,limit||10000)}
  function render(){var q=el('q')?el('q').value:'',out=search(q,10000),stats=el('stats'),results=el('results');if(stats)stats.innerHTML='Hiển thị <b>'+Math.min(pageSize,out.length)+'/'+out.length+'</b> kết quả phù hợp V2.3'+(q?' cho “'+esc(q)+'”':'')+'.';if(results){results.innerHTML=out.length?out.slice(0,pageSize).map(function(o){return card(o.x)}).join('')+(out.length>pageSize?'<button id="showMore" type="button">Xem thêm 30 kết quả</button>':''):'<div class="empty">Không tìm thấy hành vi phù hợp. Thử từ khóa khác hoặc chọn đúng loại xe.</div>';var b=el('showMore');if(b)b.onclick=function(){pageSize+=30;render()}}}
  function revealResults(){var panel=el('resultsPanel')||el('results');if(!panel)return;setTimeout(function(){try{panel.scrollIntoView({behavior:'smooth',block:'start'})}catch(e){panel.scrollIntoView(true)}},30)}
  function audit(){var tests=[['đậu','parking'],['đỗ','parking'],['dừng','parking'],['đậu xe','parking'],['đỗ xe','parking'],['rác','waste'],['hè','sidewalk'],['mũ','helmet'],['lùi','reverse'],['cồn','alcohol']],lines=['V2.3 KIỂM TRA TỪ KHÓA — '+new Date().toLocaleString('vi-VN')],ok=0;tests.forEach(function(t){var old=currentModule,pass;currentModule='all';var r=search(t[0],1)[0];currentModule=old;pass=!!r&&r.x.family.indexOf(t[1])>=0;if(pass)ok++;lines.push((pass?'✅ ':'❌ ')+t[0]+' → '+(r?r.x.module+' | '+line(r.x.r)+' | '+value(r.x.r,'Hành vi / nội dung'):'không có kết quả'))});lines.push('');lines.push('Kết quả: '+ok+'/'+tests.length+' ca từ khóa ngắn đúng nhóm nghĩa.');var cases=[['Tịch thu (không tính ngoại lệ)', 'confiscate',36],['Tịch thu tang vật','tangvat',12],['Tịch thu phương tiện','phuongtien',26],['Tạm giữ theo danh mục','hold',95],['Tước GPLX','revoke',22],['Tước giấy phép khác','revoke_other',51],['Đình chỉ','suspend',7],['Khắc phục hậu quả','fix',146]],pass=0;lines.push('','Kiểm tra nhóm xử lý trên toàn bộ ngân hàng:');cases.forEach(function(t){var count=ROWS.filter(function(x){return sanctionMatch(x.r,t[1])}).length,yes=count===t[2];if(yes)pass++;lines.push((yes?'✅ ':'❌ ')+t[0]+': '+count+'/'+t[2])});lines.push('Kết quả nhóm xử lý: '+pass+'/'+cases.length);var aa=[['ca',181],['cap_conditional',178],['cap_verify',3],['transfer',654],['cstt',204],['csgt',688],['source_review',1]],ap=0;aa.forEach(function(t){var k=ROWS.filter(function(x){return sanctionMatch(x.r,t[0])}).length;if(k===t[1])ap++;lines.push((k===t[1]?'✅ ':'❌ ')+t[0]+': '+k+'/'+t[1])});lines.push('Kiểm tra ma trận: '+ap+'/'+aa.length);return lines.join('\n')}
  function bind(){var dash=el('dashboard');if(dash)dash.innerHTML='<div class="tile"><b>835</b><span>Dòng pháp lý</span></div><div class="tile"><b>208</b><span>Có trừ điểm GPLX</span></div><div class="tile"><b>181</b><span>Danh mục Trưởng CAP (không phải kết luận QĐ)</span></div><div class="tile"><b>28/12/2026</b><span>Mốc rà soát</span></div>';var q=el('q'),sb=el('searchBtn'),cl=el('clear'),filter=el('filter'),ab=el('runAuditTests'),filters=filter&&filter.parentNode,vehicle=document.createElement('select');vehicle.id='vehicleFilter';vehicle.innerHTML='<option value="all">Tất cả đối tượng</option><option value="car">🚗 Ô tô và xe tương tự</option><option value="moto">🏍️ Mô tô/xe gắn máy</option><option value="special">🚜 Xe máy chuyên dùng</option><option value="bicycle">🚲 Xe đạp/xe thô sơ</option><option value="pedestrian">🚶 Người đi bộ</option>';if(filters)filters.appendChild(vehicle);vehicle.onchange=function(){currentVehicle=vehicle.value;pageSize=30;render()};if(q){q.oninput=function(){clearTimeout(timer);pageSize=30;timer=setTimeout(render,80)};q.onkeydown=function(e){if((e.key||'')==='Enter'||e.keyCode===13){render();revealResults();return false}}}if(sb)sb.onclick=function(){render();revealResults();return false};if(cl)cl.onclick=function(){if(q)q.value='';currentFilter='all';if(filter)filter.value='all';pageSize=30;render();return false};if(filter)filter.onchange=function(){currentFilter=filter.value;pageSize=30;render()};document.querySelectorAll('[data-module]').forEach(function(b){b.onclick=function(){document.querySelectorAll('[data-module]').forEach(function(x){x.classList.remove('active')});b.classList.add('active');currentModule=b.getAttribute('data-module')||'all';currentFilter='all';pageSize=30;if(filter)filter.value='all';render()}});document.querySelectorAll('[data-mode]').forEach(function(b){b.onclick=function(){document.querySelectorAll('[data-mode]').forEach(function(x){x.classList.remove('active')});b.classList.add('active');currentMode=b.getAttribute('data-mode')||'all';render()}});document.querySelectorAll('[data-q],[data-vq]').forEach(function(b){b.onclick=function(){if(q)q.value=b.getAttribute('data-q')||b.getAttribute('data-vq')||'';render();revealResults();return false}});document.querySelectorAll('[data-sanction]').forEach(function(b){b.onclick=function(){if(q)q.value='';currentModule='all';currentFilter=b.getAttribute('data-sanction');if(filter)filter.value=currentFilter;pageSize=30;document.querySelectorAll('[data-module]').forEach(function(x){x.classList.toggle('active',x.getAttribute('data-module')==='all')});render();revealResults()}});document.querySelectorAll('[data-authority]').forEach(function(b){b.onclick=function(){if(q)q.value='';currentModule='auth';pageSize=30;render();revealResults()}});if(ab)ab.onclick=function(){var o=el('auditTestResult');if(o)o.textContent=audit();return false};render();window.SEARCH_TTATGT_V11={release:RELEASE,search:function(q,m,n){var old=currentModule;currentModule=m||'all';var out=search(q,n||20).map(function(o){return o.x.r});currentModule=old;return out},filter:function(f,m,q,n){var om=currentModule,of=currentFilter,od=currentMode,ov=currentVehicle;currentModule=m||'all';currentFilter=f||'all';currentMode='all';currentVehicle='all';var out=search(q||'',n||10000).map(function(o){return o.x.r});currentModule=om;currentFilter=of;currentMode=od;currentVehicle=ov;return out},audit:audit,rowCount:ROWS.length,renderRecord:function(r){var x=ROWS.filter(function(x){return x.r===r})[0];return x?card(x):''}}}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind);else bind();
}());

;document.addEventListener('DOMContentLoaded',function(){document.title='Sổ tay TTATGT – Trật tự đô thị V2.3';var h=document.querySelector('.appbar h1');if(h)h.textContent='🚔 Sổ tay TTATGT – Trật tự đô thị V2.3';var t=document.querySelector('#officialRelease .section-title');if(t)t.textContent='✅ TTATGT – Trật tự đô thị V2.3 - Trạng thái phát hành';});
