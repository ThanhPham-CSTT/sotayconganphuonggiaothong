const fs=require('fs'),vm=require('vm'),assert=require('assert');
const data=JSON.parse(fs.readFileSync('v23/index.html','utf8').match(/<script id="data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
const els={},handlers={};let copied='';
function get(id){return els[id]??={id,value:'',checked:false,innerHTML:'',textContent:'',disabled:false,addEventListener(n,f){this[n]=f},scrollIntoView(){},appendChild(){}};}
get('caseLicense').value='unknown';
const context={DATA:data,document:{readyState:'complete',getElementById:get,addEventListener(n,f){handlers[n]=f}},navigator:{clipboard:{async writeText(t){copied=t}}},window:{confirm:()=>true}};
vm.createContext(context);vm.runInContext(fs.readFileSync('v23/case_ttatgt_v230.js','utf8'),context);
function click(name,id){const map={'data-case-add':'caseAdd','data-case-remove':'caseRemove','data-case-copy-one':'caseCopyOne'};const b={dataset:{[map[name]]:String(id)},hasAttribute(x){return x===name}};handlers.click({target:{closest:()=>b}})}
(async()=>{
assert(get('caseCopy').disabled);
const a=data.findIndex(r=>r['Điều']==7&&r['Khoản']==8&&r['Điểm']==='b'),b=data.findIndex(r=>r['Điều']==7&&r['Khoản']==7&&r['Điểm']==='c');
click('data-case-add',a);assert(get('caseList').innerHTML.includes('Trừ 10 điểm'));assert(!get('caseCopy').disabled);
click('data-case-add',a);assert(get('caseStatus').textContent.includes('đã có'));
click('data-case-add',b);get('caseSubject').value='cn';get('caseSubject').change();get('caseLicense').value='valid';get('caseLicense').change();get('caseBalance').value='12';get('caseBalance').change();get('caseConfirm').checked=true;get('caseConfirm').change();
assert(get('caseSummary').innerHTML.includes('Dự kiến trừ 10 điểm'));assert(!get('caseSummary').innerHTML.includes('Chưa đủ điều kiện'));
await get('caseCopy').onclick();assert(copied.includes('Cộng khung tiền'));assert(copied.includes('Dự kiến trừ 10 điểm'));
click('data-case-remove',a);assert(!get('caseConfirm').checked);assert(get('caseSummary').innerHTML.includes('Chưa đủ điều kiện'));
get('caseClear').onclick();assert(get('caseCopy').disabled);assert(!get('caseList').innerHTML);assert(get('caseSubject').value==='');
console.log('PASS: 13 DOM interaction assertions (mock, not Safari).');
})().catch(e=>{console.error(e);process.exit(1)});
