"""Pack BGS 1:625,000 GeoJSON into small delta-coded files.  python3 tools/pack.py <dir with bed/sup/dyke/fault.json>
Output: {"a": attribute rows, "f": [[attribute row, kind, [parts of [rings of [x0,y0,dx,dy,...]]]]]}, degrees * 10000. kind 0 = polygons, 1 = line."""
import json,sys
KEYS=['lex_d','rcs_d','rock_d','max_period','min_period','max_system','min_system','gp_eq_d','feature_d','fltname_d']
def ring(c):
    out=[];px=py=0;last=None
    for x,y,*_ in c:
        q=(round(x*1e4),round(y*1e4))
        if q==last: continue
        out+= [q[0]-px,q[1]-py];px,py=last=q
    return out
for n in ['bed','sup','dyke','fault']:
    A={};F=[]
    for f in json.load(open(f'{sys.argv[1]}/{n}.json')):
        g=f['geometry']
        if not g: continue
        p=f['properties'];row=json.dumps([(p.get(k) or '').strip() if isinstance(p.get(k),str) else '' for k in KEYS]);i=A.setdefault(row,len(A))
        t,c=g['type'],g['coordinates']
        polys=c if t=='MultiPolygon' else [c] if t in('Polygon','MultiLineString') else [[c]]
        F.append([i,int('Line' in t),[[r for r in (ring(x) for x in pl) if len(r)>=(4 if 'Line' in t else 8)] for pl in polys]])
    json.dump({'k':KEYS,'a':[json.loads(r) for r in A],'f':F},open(f'data/{n}.json','w'),separators=(',',':'),ensure_ascii=False)
