import re,json,pathlib,collections,copy,unicodedata
P=pathlib.Path
def clean(s):
 s=re.sub(r'【\d+†([^】]+)】',r'\1',s);s=s.replace('~~','').replace('**','')
 s=unicodedata.normalize('NFC',s)
 for x,y in [('c hở','chở'),('c hứng','chứng'),('t ẩy','tẩy'),('T hực','Thực'),('t rong','trong'),('đ ịnh','định'),('k hi','khi'),('t ái','tái'),('s ử','sử'),('khoản 1 5','khoản 15'),('0 8 điểm','08 điểm')]:s=s.replace(x,y)
 return re.sub(r'[ \t]+',' ',s).strip()
def articles(n):
 s=P(f'law_source/nd{n}.txt').read_text()
 a={}
 for m in re.finditer(r'^#{2,5} Điều (\d+)\.\s*([^\n]+)\n(.*?)(?=^#{2,5} Điều \d+\.|\Z)',s,re.M|re.S):
  body=m[3].split('\nMục lục')[0]
  body='\n'.join(clean(l) for l in body.splitlines() if l.strip() and not l.startswith('#'))
  a[int(m[1])]=(clean(m[2]),body)
 return a
def parse(body):
 out={}; c=None;p=None
 for l in body.splitlines():
  m=re.match(r'^(\d+[a-z]?)\.\s*(.*)',l)
  q=re.match(r'^([a-zđ](?:\d+)?)\)\s*(.*)',l)
  if m: c=m[1];p=None;out[c]={'h':m[2].strip(),'p':{}}
  elif q and c: p=q[1];out[c]['p'][p]=q[2]
  elif c:
   if p:out[c]['p'][p]+=' '+l
   else:out[c]['h']=(out[c]['h']+' '+l).strip()
 return out
A={n:{a:{'title':t,'clauses':parse(b)} for a,(t,b) in articles(n).items()} for n in ('168','336')}
raw238=articles('238'); B=A['168']; changed={}; log=[]
def mark(a,c,p,n):changed[(a,c,p)]=n
def quote(n,p,start=None):
 ls=raw238[n][1].splitlines()
 candidates=[l for l in ls if re.match(r'^"?'+re.escape(p)+r'\)\s*', l) and (not start or start in l)]
 candidates=[l for l in candidates if not re.search(r'\) (Sửa đổi|Bổ sung)',l)]
 assert len(candidates)==1,(n,p,candidates)
 return re.sub(r'^"?'+re.escape(p)+r'\)\s*','',candidates[0]).rstrip('.";'+' ').rstrip('"')+'.' if False else re.sub(r'^"?'+re.escape(p)+r'\)\s*','',candidates[0]).replace('".','').replace('";','').rstrip('"')
def pt(a,c,p,n,start=None):
 B[a]['clauses'][c]['p'][p]=quote(n,p,start);mark(a,c,p,n)
def clause(a,c,n):
 t=raw238[n][1];m=re.search(r'^"'+c+r'\.\s*(.*?)(?="\.|";)',t,re.M|re.S);assert m,(a,c,n)
 B[a]['clauses'][c]=parse(c+'. '+m[1])[c];mark(a,c,'',n)
for a,c,p,n in [(6,'3','m',2),(13,'8','b',3),(14,'3','b',4),(17,'2','a',5),(18,'4','a',6),(20,'5','đ',7),(20,'5','g',7),(20,'5','l',7),(20,'5','m',7),(20,'5','n',7),(20,'6','đ',7),(20,'10','c',7),(21,'2','b',8),(21,'3','b',8),(21,'5','c',8),(21,'8','d',8),(21,'8','đ',8),(21,'8','e',8),(26,'7','e',9),(26,'7','k',9),(26,'7','l',9),(26,'8','d',9),(26,'13','c',9),(26,'13','d',9),(32,'11','e',11),(32,'13','e',11),(32,'19','l',11),(32,'21','c',11),(41,'4','k1',12)]:
 starts={(20,'5','đ'):'hợp đồng', (20,'6','đ'):'giám sát hành trình',(21,'2','b'):'Chở hàng',(21,'3','b'):'ghi nhận hình ảnh',(26,'8','d'):'xác nhận đặt chỗ',(26,'13','d'):'buộc cung cấp',(32,'11','e'):'khoản 8a',(32,'13','e'):'khoản 8 Điều 21',(26,'7','l'):'Không thực hiện',(20,'5','l'):'Điều khiển'}
 pt(a,c,p,n,starts.get((a,c,p)))
for a,c,n in [(6,'1a',2),(20,'8a',7),(29,'3a',10),(29,'4',10),(32,'9a',11)]:clause(a,c,n)
def edit(a,c,p,old,new,n=19):
 o=B[a]['clauses'][c];s=o['p'][p] if p else o['h']
 # handle OCR word splits for targeted known phrase
 if old.lower() not in s.lower():
  ss=re.sub(r'(?<=\b\w) (?=\w{2,}\b)','',s)
  log.append(f'KHÔNG KHỚP: {a}.{c}.{p} {old}');return
 val=re.sub(re.escape(old),lambda m:new,s,count=1,flags=re.I)
 if p:o['p'][p]=val
 else:o['h']=val
 mark(a,c,p,n)
def add(a,c,p,old,new):edit(a,c,p,old,old+new)
add(6,'3','h','xe được kéo khi kéo nhau',', trừ hành vi vi phạm quy định tại điểm b khoản 3a Điều 29 của Nghị định này')
for a,c,p in [(6,'2','a'),(6,'5','g'),(7,'1','e'),(8,'6','h')]:add(a,c,p,'chỉ được phép chuyển sang một làn đường liền kề',' hoặc chuyển làn đường không bảo đảm khoảng cách an toàn với xe phía trước, xe phía sau, xe hai bên')
for a,c,p in [(6,'5','i'),(7,'6','b'),(8,'6','d')]:add(a,c,p,'đối với loại phương tiện đang điều khiển',' hoặc có quy định cấm của cấp có thẩm quyền đối với loại phương tiện đang điều khiển')
for a,c,p in [(6,'7','c'),(8,'6','b')]:add(a,c,p,'làn dừng xe khẩn cấp',' hoặc dải dừng xe khẩn cấp')
edit(14,'6','a','điểm đ','khoản 1; điểm d, điểm đ')
for a,c,p in [(20,'6','d'),(21,'5','b')]:add(a,c,p,'xe ô tô kinh doanh vận tải',', xe vận tải nội bộ')
add(26,'11','','điểm h',', điểm l')
edit(6,'5','p','chở người trên nóc xe; để người đu bám ở cửa xe, bên ngoài thành xe khi xe đang chạy','để người nằm, ngồi, đu bám bên ngoài xe khi xe đang chạy')
for a,c,p in [(13,'3','d'),(13,'4','b'),(18,'3','c'),(21,'2','a'),(21,'2','d'),(21,'5','a'),(21,'5','d'),(21,'6','a'),(21,'6','b'),(21,'7','a'),(21,'7','b'),(21,'8','a'),(21,'8','b'),(26,'1','a'),(26,'3',''),(26,'5',''),(32,'1','b'),(32,'11','d'),(32,'14','h'),(32,'18','c'),(32,'18','d'),(32,'19','đ'),(32,'19','g'),(32,'20',''),(40,'4','a')]:
 edit(a,c,p,'giấy chứng nhận kiểm định','chứng nhận kiểm định')
for p in ('b','d'):edit(32,'7',p,'giấy chứng nhận kiểm định an toàn kỹ thuật và bảo vệ môi trường','')
edit(32,'18','đ','điểm e, điểm g khoản 7;','')
for p in ('d','đ','e','g'):del B[32]['clauses']['17']['p'][p]
# Print parse diagnostics.
for n,arts in A.items():
 for a in range(6 if n=='168' else 5,41 if n=='168' else 16):
  for c,o in arts[a]['clauses'].items():
   if not re.match(r'^(Phạt|Tịch thu|Ngoài|Người|Cá nhân|Tổ chức|Đối với|Trường hợp)',o['h'],re.I):print(n,a,c,o['h'][:130])
print('EDIT LOG',*log,sep='\n')
# Map local citations, retaining exact complete conditions and citation.
def refs(s):
 s=s.lower()
 # Strip parenthetical condition (not legal reference). Preserve source text in result.
 s=re.sub(r'\([^)]*\)',' ',s)
 s=re.sub(r'\b(?:và|hoặc)\s+',' , ',s)
 ans=set();prev=0
 for m in re.finditer(r'\bkhoản\s+(\d+[a-z]?)(?P<more>(?:\s*,\s*\d+[a-z]?\b)*)',s):
  lead=s[prev:m.start()]
  point=re.search(r'\bđiểm\s+([a-zđ](?:\s*,\s*(?:điểm\s+)?[a-zđ])*)\s*$',lead)
  ps=re.findall(r'(?<!\w)[a-zđ](?!\w)',point[1]) if point else ['*']
  for c in [m[1]]+re.findall(r'\d+[a-z]?',m['more']):
   for p in ps:ans.add((c,p))
  prev=m.end()
 return ans
def applies(ref,c,p):return (c,p) in ref or (c,'*') in ref
def keyname(a,c,p):return f'Điều {a}, khoản {c}'+(f', điểm {p}' if p else '')
def full(o):return o['h']+'\n'+'\n'.join(p+') '+v for p,v in o['p'].items())
def authority(n,a,c,p):
 matrix=A[n][41 if n=='168' else 16]['clauses']['4']['p']
 for k,t in matrix.items():
  for m in re.finditer(r'([^;]*?(?:;[^;]*?)*?)\bĐiều\s+(\d+)\b',t,re.I):
   if int(m[2])!=a:continue
   if not m[1].strip(' ,;') or applies(refs(m[1]),c,p):
    return f'Có trong danh mục điểm {k} khoản 4 Điều {41 if n=="168" else 16}; phải kiểm tra chức năng, nhiệm vụ được giao, mức tối đa và các hình thức xử phạt theo '+('khoản 4 Điều 43 (Điều 14 NĐ 238/2026: mức phạt tiền đến 37.500.000 đồng)' if n=='168' else 'khoản 4 Điều 18 NĐ 336/2025')+'.'
 return f'Không tìm thấy trong danh mục khoản 4 Điều {41 if n=="168" else 16}; đối chiếu thẩm quyền, chuyển cấp nếu vượt thẩm quyền. Không suy ra thẩm quyền chỉ từ mức tiền.'
URL={'168':'https://xaydungchinhsach.chinhphu.vn/toan-van-nghi-dinh-168-2024-nd-cp-quy-dinh-xu-phat-vi-pham-hanh-chinh-ve-trat-tu-atgt-duong-bo-119241231164556785.htm','238':'https://vanban.org/van-ban/nghi-dinh-238-2026-nd-cp-sua-doi-168-2024-nd-cp-quy-dinh-xu-phat','336':'https://vanban.org/van-ban/nghi-dinh-336-2025-nd-cp-xu-phat-vi-pham-hanh-chinh-hoat-dong-duong-bo'}
rows=[];unmapped=[];counts=collections.Counter()
for n,arts in A.items():
 for a in range(6 if n=='168' else 5,41 if n=='168' else 16):
  art=arts[a]; cs=art['clauses']
  sanctions={c:o for c,o in cs.items() if re.match(r'^(Phạt|Tịch thu|Cảnh cáo)',o['h'],re.I)}
  others={c:o for c,o in cs.items() if c not in sanctions}
  mapped=collections.defaultdict(list)
  for c,o in others.items():
   for p,t in (o['p'].items() if o['p'] else [('',o['h'])]):
    if 'Điều này' not in t and 'điều này' not in t.lower():
     if re.search(r'trừ điểm|tước quyền|buộc |tịch thu',t,re.I):unmapped.append((n,a,c,p,t))
     continue
    lead=re.split(r'\bĐiều này\b',t,flags=re.I)[0];rr=refs(lead)
    if not rr:unmapped.append((n,a,c,p,t));continue
    found=0
    for sc,so in sanctions.items():
     for sp in (so['p'] or {'':''}):
      if applies(rr,sc,sp):
       mapped[(sc,sp)].append((c,p,t));found+=1
    if not found:unmapped.append((n,a,c,p,t))
  for c,o in sanctions.items():
   for p,t in (o['p'].items() if o['p'] else [('',o['h'])]):
    m=mapped[(c,p)];point=[];rev=[];conf=[];rem=[];other=[];pointvals=set()
    for cc,pp,v in m:
     ref=keyname(a,cc,pp);s=ref+': '+v
     if re.search(r'trừ điểm giấy phép lái xe',v,re.I):
      nums=re.findall(r'\b(\d{1,2})\s*điểm\b',v)
      if nums:pointvals.update(nums);point.append(s)
      else:point.append(s)
     if re.search(r'tước quyền sử dụng|đình chỉ hoạt động',v,re.I):rev.append(s)
     if re.search(r'tịch thu',v,re.I):conf.append(s)
     if re.search(r'\bbuộc\b|khắc phục',v,re.I):rem.append(s)
     if not re.search(r'trừ điểm|tước quyền sử dụng|đình chỉ hoạt động|tịch thu|\bbuộc\b|khắc phục',v,re.I):other.append(s)
    if o['h'].lower().startswith('tịch thu'):conf.append(keyname(a,c,p)+': '+o['h'])
    # Some articles specify tước via other clauses; do not infer it always excludes future point deduction.
    status='points' if pointvals else 'unknown' if point else 'revoked' if any('giấy phép lái xe' in x.lower() for x in rev) else 'none'
    if status=='none' and any(x[0]==n and x[1]==a and 'trừ điểm' in x[4] for x in unmapped):status='unknown'
    eff='2025-01-01' if n=='168' else '2026-03-01'
    amendment=changed.get((a,c,p)) or changed.get((a,c,'')) if n=='168' else None
    note=''
    if amendment:eff='2026-08-15';note=f'Đã cập nhật Điều {amendment} NĐ 238/2026. '
    if n=='168' and (a,c,p) in [(20,'5','n'),(26,'7','k'),(26,'7','l')]:eff='2029-01-01';note+='Điều 18 NĐ 238/2026: từ 01/01/2029 và theo pháp luật về thiết bị ghi nhận hình ảnh khoang chở khách. '
    if n=='168' and (a,c,p) in [(20,'5','l'),(21,'3','b'),(32,'9a','b')]:note+='Điều 18 NĐ 238/2026: riêng xe khách dưới 08 chỗ (không kể người lái), xe hàng trừ đầu kéo và xe nội bộ áp dụng từ 01/01/2028; phải xem đúng loại xe. '
    if n=='168' and (a,c,p) in [(26,'4','e'),(27,'1','b')]:eff='2026-01-01';note+='Đối chiếu khoản 2 Điều 53. '
    if n=='168' and (a,c,p)==(32,'1','b'):note+='Hiệu lực theo pháp luật bảo vệ môi trường về kiểm định khí thải xe mô tô, xe gắn máy (khoản 2 Điều 53). Không mặc định áp dụng. '
    r={'Nghị định':('168/2024/NĐ-CP'+(' (sửa đổi NĐ 238/2026/NĐ-CP)' if amendment else '') if n=='168' else '336/2025/NĐ-CP'),'Điều':str(a),'Khoản':c,'Điểm':p,'Tên điều':art['title'],'Loại dữ liệu':'Dòng pháp lý gốc','Hành vi / nội dung':t,'Mức phạt / hình thức theo khoản':o['h'],'Trạng thái trừ điểm GPLX':status,'Trừ điểm GPLX':' hoặc '.join(f'{int(v):02d} điểm' for v in sorted(pointvals,key=int)), 'Căn cứ trừ điểm GPLX':'\n'.join(point) or ('Không tìm thấy quy định trừ điểm tương ứng trong điều này; đối chiếu văn bản gốc.' if status=='none' else ''),'Tước GPLX/giấy phép':'\n'.join(rev),'Tịch thu phương tiện/tang vật':'\n'.join(conf),'Biện pháp khắc phục hậu quả':'\n'.join(rem),'Hình thức xử phạt bổ sung':'\n'.join(other),'Tạm giữ phương tiện':('Đối chiếu Điều 48 NĐ 168 và Điều 19 NĐ 238; không tự động tạm giữ.' if n=='168' else 'Đối chiếu Điều 24 NĐ 336; không tự động tạm giữ.'),'Trưởng CA phường ra QĐ':authority(n,a,c,p),'Hiệu lực từ':eff,'Hiệu lực áp dụng':note or 'Áp dụng theo ngày hiệu lực của nghị định; kiểm tra điều khoản chuyển tiếp.','Ghi chú nghiệp vụ':'Đọc đúng đối tượng, tình tiết và điều khoản đầy đủ. Trừ điểm chỉ khi đáp ứng điều kiện của quy định; khoản 1 Điều 50 NĐ 168 (sửa đổi NĐ 238).','Nguồn':URL[n],'Nguồn sửa đổi':URL['238'] if n=='168' else '', 'Điều khoản liên quan':'\n\n'.join(keyname(a,cc,'')+': '+full(oo) for cc,oo in others.items()),'Ngân hàng':n}
    rows.append(r);counts[(n,status)]+=1
 # reference-only clause teacher, no manufactured fine
 if n=='168':
  a=39;c='8';o=A[n][a]['clauses'][c]
  rows.append({'Nghị định':'168/2024/NĐ-CP','Điều':'39','Khoản':'8','Điểm':'','Tên điều':A[n][a]['title'],'Hành vi / nội dung':o['h'],'Mức phạt / hình thức theo khoản':'Áp dụng theo hành vi cụ thể tại Điều 6; tra cứu điều khoản tương ứng.','Trạng thái trừ điểm GPLX':'reference','Nguồn':URL[n],'Nguồn sửa đổi':URL['238'],'Trưởng CA phường ra QĐ':'Đối chiếu Điều 41 và Điều 43.','Hiệu lực từ':'2025-01-01','Ghi chú nghiệp vụ':'Điều khoản dẫn chiếu, không tự tính mức phạt.'})
print('COUNTS',counts,'TOTAL',len(rows))
print('UNMAPPED',len(unmapped))
for n,a,c,p,t in unmapped:print(n,a,c,p,t[:200])
print('AMENDMENT FAILED',log)
P('rows_v2.json').write_text(json.dumps(rows,ensure_ascii=False))
P('audit_unmapped.json').write_text(json.dumps(unmapped,ensure_ascii=False,indent=2))
