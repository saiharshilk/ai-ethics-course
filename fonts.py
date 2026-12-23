"""EMS Delight (OFL, derived from Delius) → compact JSON of centre-line strokes."""
import json,sys
from xml.etree import ElementTree as ET
t=ET.parse(sys.argv[1]).getroot(); out={}
f=[x for x in t.iter() if x.tag.endswith('}font')][0]; d=float(f.get('horiz-adv-x'))
for g in t.iter():
    if g.tag.endswith('}glyph') and g.get('unicode') and len(g.get('unicode'))==1 and (31<ord(g.get('unicode'))<127 or g.get('unicode') in '“”‘’·–—×→'):
        out[g.get('unicode')]=[float(g.get('horiz-adv-x') or d),g.get('d') or '']
json.dump(out,open(sys.argv[2],'w'),ensure_ascii=False,separators=(',',':')); print(len(out),sorted(out))
print({c:out[c] for c in 'ai?' })
