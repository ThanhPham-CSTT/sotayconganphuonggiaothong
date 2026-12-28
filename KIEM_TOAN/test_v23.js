const assert=require('assert'),fs=require('fs'),vm=require('vm');
const html=fs.readFileSync('v23/index.html','utf8'), DATA=JSON.parse(html.match(/<script id="data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
const els={};function elem(id){return els[id]??={id,innerHTML:'',textContent:'',value:'',parentNode:{appendChild(){}},scrollIntoView(){},classList:{add(){},remove(){}}}}
const doc={readyState:'complete',getElementById:elem,createElement:()=>elem('created'),querySelectorAll:()=>[],querySelector:()=>null,addEventListener(){}};
const ctx={DATA,document:doc,window:{},setTimeout:()=>{},clearTimeout:()=>{},console};vm.createContext(ctx);vm.runInContext(fs.readFileSync('v23/search_ttatgt_v230.js','utf8'),ctx);
const api=ctx.window.SEARCH_TTATGT_V11;
assert(api.rowCount===835);assert.equal(new Set(DATA.map(x=>x['Nghị định'].split('/')[0]+':'+x['Điều']+':'+x['Khoản']+':'+x['Điểm'])).size,835);
let n=0;
function row(a,c,p,m='168'){const r=DATA.find(x=>x['Nghị định'].startsWith(m)&&x['Điều']==a&&x['Khoản']==c&&x['Điểm']==p);assert(r,[a,c,p,m].join('.'));return r;}
for(const [a,c,p,points] of [[6,6,'c','04 điểm'],[6,9,'a','10 điểm'],[7,6,'a','04 điểm'],[7,8,'b','10 điểm'],[20,'8a','','06 điểm'],[29,'3a','a','02 điểm'],[29,'3a','b','02 điểm']]){const r=row(a,c,p);assert.equal(r['Trừ điểm GPLX'],points);assert(api.renderRecord(r).includes('TRỪ '+points.toUpperCase()));assert(r['Căn cứ trừ điểm GPLX']);n++}
for(const [a,c,p] of [[6,11,'a'],[6,11,'b'],[7,9,'d'],[7,9,'đ']]){let r=row(a,c,p);assert.equal(r['Trạng thái trừ điểm GPLX'],'revoked');assert(r['Tước GPLX/giấy phép'].includes('22 tháng đến 24 tháng'));n++}
assert.equal(row(20,5,'n')['Hiệu lực từ'],'2029-01-01');assert.equal(row(26,7,'k')['Hiệu lực từ'],'2029-01-01');assert(row(21,3,'b')['Hiệu lực áp dụng'].includes('01/01/2028'));n+=3;
assert(!DATA.some(x=>x['Điều']==32&&x['Khoản']==17&&['d','đ','e','g'].includes(x['Điểm'])));n++;
assert(row(6,5,'p')['Hành vi / nội dung'].includes('để người nằm, ngồi, đu bám'));n++;
assert(row(6,3,'h')['Hành vi / nội dung'].includes('khoản 3a Điều 29'));n++;
assert(row(32,3,'a')['Trưởng CA phường ra QĐ'].includes('k1'));n++;
assert(row(5,1,'','336')['Trưởng CA phường ra QĐ'].startsWith('Có'));n++;
const alc=api.search('nồng độ cồn','168',200);assert(alc.some(x=>x['Điều']==6&&x['Khoản']==6&&x['Điểm']=='c'));assert(alc.some(x=>x['Điều']==7&&x['Khoản']==6&&x['Điểm']=='a'));n+=2;
assert(api.search('Điều 6 khoản 6 điểm c','168',20).some(x=>x['Điểm']=='c'));n++;
assert(api.search('hàng rong','168',20).some(x=>x['Điều']==12));n++;
assert(api.search('đậu','168',20).length>0);assert(api.search('đỗ','168',20).length>0);n+=2;
assert(api.search('điều 5','336',100).length===20);n++;
assert(api.renderRecord(row(6,6,'c')).includes('Đối chiếu điều khoản bổ sung'));n++;
console.log('PASS',n,'direct assertions; row uniqueness and count validated.');console.log(api.audit());
let newTests=0;
function check(t){assert(t);newTests++}
let version=JSON.parse(fs.readFileSync('v21/version.json'));
for(const [tag,k] of [['confiscate','confiscation'],['tangvat','tangvat'],['phuongtien','phuongtien'],['hold','hold_listed'],['revoke','revoke_gplx'],['revoke_other','revoke_other'],['suspend','suspend'],['fix','remedy'],['ca','cap_listed'],['points','points']]){const arr=api.filter(tag,'all');assert.equal(arr.length,version[k],tag);newTests++}
check(!api.filter('confiscate','168').some(x=>x['Điều']=='32'&&x['Khoản']=='3'&&x['Điểm']=='b'));
check(api.filter('fix','168').some(x=>x['Điều']=='32'&&x['Khoản']=='3'&&x['Điểm']=='b'));
check(api.filter('phuongtien','168').includes(row(13,4,'a')));
check(!api.filter('tangvat','168').includes(row(13,4,'a')));
check(api.renderRecord(row(13,4,'a')).includes('CHỈ khi không chứng minh được nguồn gốc'));
check(api.renderRecord(row(6,5,'e')).includes('Hình thức bổ sung'));
check(api.filter('hold','168').includes(row(6,6,'c')));
check(!api.filter('hold','168').includes(row(6,5,'g')));
check(api.renderRecord(row(6,5,'g')).includes('đã được bỏ khỏi danh mục'));
check(api.renderRecord(row(9,4,'b')).includes('dưới 16 tuổi'));
check(api.renderRecord(row(12,10,'')).includes('người vi phạm là người điều khiển phương tiện'));
check(api.filter('tangvat','336').length===0);
check(api.filter('hold','336').length===0);
check(api.filter('hold_general','336').length===172);
check(api.search('tịch thu','all',1000).length===version.confiscation);
check(api.search('tịch thu tang vật','all',1000).length===version.tangvat);
check(api.search('tich thu phuong tien','all',1000).length===version.phuongtien);
check(api.search('tam giu','all',1000).length===version.hold_listed);
check(api.filter('revoke_other','168').includes(row(32,13,'a')));
check(!api.filter('revoke','168').includes(row(40,2,'a')));
check(row(40,2,'a')['Trạng thái trừ điểm GPLX']==='none');
check(api.filter('fix','168').includes(row(13,4,'c')));
check(api.renderRecord(row(7,11,'b')).includes('Hình thức xử phạt chính'));
check(api.renderRecord(row(7,11,'b')).includes('Tạm giữ là')===false); // no misleading automatic seizure
check(api.renderRecord(row(6,6,'c')).includes('Tạm giữ giấy tờ'));
check(api.filter('points','168','nồng độ cồn').length===4);
check(api.filter('revoke','168','nồng độ cồn').length===4);
console.log('PASS',newTests,'additional sanction and filter tests');
let authTests=0;
function ac(t){assert(t);authTests++}
let v=JSON.parse(fs.readFileSync('v23/version.json'));
for(const [filter,key] of [['ca','cap_listed'],['cap_conditional','cap_conditional'],['cap_verify','cap_verify'],['transfer','cap_outside'],['cstt','cstt_listed'],['csgt','csgt_listed'],['source_review','source_review']])ac(api.filter(filter,'all').length===v[key]);
for(const [a,k,p,cap,cstt,csgt,m] of [[7,2,'h',true,true,true,'168'],[6,6,'c',false,true,true,'168'],[7,6,'a',false,true,true,'168'],[32,3,'a',true,false,true,'168'],[5,1,'',true,false,true,'336']]){
 let r=row(a,k,p,m);ac(r['CAP danh mục']===cap);ac(r['CSTT danh mục']===cstt);ac(r['CSGT danh mục']===csgt);
}
ac(DATA.filter(r=>r['CAP trạng thái']==='verify').every(r=>r['Điều']==32&&r['Khoản']==8));
let r=DATA.find(r=>r['Nghị định'].startsWith('336')&&!r['CAP danh mục']);ac(!!r);ac(r['Thẩm quyền lập biên bản'].includes('Điều 21'));
let card=api.renderRecord(row(6,6,'c'));for(const t of ['Ma trận thẩm quyền','Ngoài danh mục Trưởng CAP','Lập biên bản','Tạm giữ','Nguồn Chính phủ'])ac(card.includes(t));
ac(api.renderRecord(row(32,8,'a')).includes('Trong danh mục — cần xác minh'));
ac(api.renderRecord(row(7,2,'h')).includes('Trong danh mục Trưởng CAP — có điều kiện'));
ac(api.filter('source_review','all')[0]['Điều']==39);
ac(v.cap_listed+v.cap_outside===v.rows);ac(v.cap_conditional+v.cap_verify===v.cap_listed);
console.log('PASS',authTests,'additional authority tests');
