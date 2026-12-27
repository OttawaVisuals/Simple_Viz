"""Redraws every quiz country's outline (`shape` in public/data/countries.json) from Natural Earth's 1:50m map (public domain).

Run: python scripts/build-outlines.py     (after add-countries.py, which only draws rough outlines)
Source, kept in ignored data/raw: https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_50m_admin_0_countries.geojson
Nothing else in the data changes; maps keep the coarser `worldPath`, which matches world.svg.
"""
import json,math,pathlib,re
root=pathlib.Path(__file__).resolve().parent.parent;target=root/'public/data/countries.json'
data=json.loads(target.read_text(encoding='utf8'))
features={f['properties']['ADM0_A3']:f['geometry'] for f in json.loads((root/'data/raw/shapes-50m.geojson').read_text(encoding='utf8'))['features']}
# How far, as a share of the drawing so far, an island may lie and still be drawn. Far-off territories are left out.
REACH={'MYS':.8,'NZL':.06,'JPN':.06,'FJI':.3,'USA':0,'NOR':.1,'ECU':.1,'CHL':.05,'ESP':.25,'PRT':.05,'IND':.05,'AUS':.1,'ZAF':.05,'BRA':.05,'COL':.05,'CRI':.1}
SMALLEST=.0025 # of the main landmass; smaller islands would be specks
def area(ring):return sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(ring,ring[1:]))/2
def box(rings):xs=[p[0] for r in rings for p in r];ys=[p[1] for r in rings for p in r];return min(xs),min(ys),max(xs),max(ys)
def gap(a,b):return math.hypot(max(a[0]-b[2],b[0]-a[2],0),max(a[1]-b[3],b[1]-a[3],0))
def simplify(pts,tol):
 """Douglas-Peucker."""
 keep={0,len(pts)-1};stack=[(0,len(pts)-1)]
 while stack:
  i,j=stack.pop();(ax,ay),(bx,by)=pts[i],pts[j];length=math.hypot(bx-ax,by-ay);best,at=tol,None
  for k in range(i+1,j):
   x,y=pts[k];d=abs((bx-ax)*(ay-y)-(ax-x)*(by-ay))/length if length else math.hypot(x-ax,y-ay)
   if d>best:best,at=d,k
  if at is not None:keep.add(at);stack+=[(i,at),(at,j)]
 return [pts[k] for k in sorted(keep)]
for c in data['countries']:
 g=features[c['id']];polys=[g['coordinates']] if g['type']=='Polygon' else g['coordinates']
 main=max(polys,key=lambda q:abs(area(q[0])));centre=sum(x for x,_ in main[0])/len(main[0])
 # Fiji and Russia cross the 180° line: bring every part to the main landmass's side.
 polys=[[[(x+(360 if sum(p[0] for p in q[0])/len(q[0])<centre-180 else -360 if sum(p[0] for p in q[0])/len(q[0])>centre+180 else 0),y) for x,y,*_ in ring] for ring in q] for q in polys]
 if c['id']=='RUS':polys=[q for q in polys if not (32<sum(p[0] for p in q[0])/len(q[0])<37 and 44<sum(p[1] for p in q[0])/len(q[0])<46.5)] # Crimea: the quiz takes no position
 polys.sort(key=lambda q:-abs(area(q[0])));used,rest=[polys[0]],polys[1:];cos=math.cos(math.radians(sum(box(polys[0])[1::2])/2))
 stretch=lambda b:(b[0]*cos,b[1],b[2]*cos,b[3]);grew=True
 while grew:
  grew=False;view=stretch(box([q[0] for q in used]));reach=REACH.get(c['id'],.15)*math.hypot(view[2]-view[0],view[3]-view[1])
  for q in list(rest):
   if reach and abs(area(q[0]))>=SMALLEST*abs(area(polys[0][0])) and gap(stretch(box([q[0]])),view)<=reach:used.append(q);rest.remove(q);grew=True
 x0,y0,x1,y1=box([q[0] for q in used]);cos=math.cos(math.radians((y0+y1)/2));w,h=(x1-x0)*cos,y1-y0;scale=min(240/w,190/h);left=(300-w*scale)/2-x0*cos*scale;top=(230-h*scale)/2+y1*scale
 path=''
 for q in used:
  for n,ring in enumerate(q):
   if n and abs(area(ring))<.004*abs(area(polys[0][0])):continue # lakes and tiny enclaves
   pts=[(x*cos*scale+left,top-y*scale) for x,y in ring];half=len(pts)//2;pts=simplify(pts[:half+1],.45)[:-1]+simplify(pts[half:],.45)
   if len(pts)<4:continue
   whole=[(round(x*10),round(y*10)) for x,y in pts];part=f'M{whole[0][0]/10:g} {whole[0][1]/10:g}l';steps=[]
   for a,b in zip(whole,whole[1:-1]):
    if a!=b:steps.append(f'{(b[0]-a[0])/10:g} {(b[1]-a[1])/10:g}')
   path+=part+re.sub(r'(?<![\d.])0\.','.',' '.join(steps)).replace(' -','-')+'z'
 c['shape']=path;c['projection']={'cos':cos,'scale':scale,'left':left,'top':top}
target.write_text(json.dumps(data,ensure_ascii=False),encoding='utf8')
print('Outlines redrawn:',len(data['countries']),'countries,',sum(len(c['shape']) for c in data['countries'])//1000,'KB of paths')
