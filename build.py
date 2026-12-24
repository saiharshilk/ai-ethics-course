"""Bundle the baked Blender output + engine into one offline HTML file.
usage: build.py <bake dir | finished .html to reuse its scenes> <node_modules parent> <out.html> [webp quality]"""
import sys,os,json,base64,gzip,re,subprocess,glob,io
here=os.path.dirname(os.path.abspath(__file__)); bake,nm,out=sys.argv[1:4]; Q=int(sys.argv[4]) if len(sys.argv)>4 else 84
src=here+'/src'; over=os.environ.get('LESSON') # LESSON=lesson-2 swaps in that folder's src/ files
if over:
    import shutil,tempfile; src=tempfile.mkdtemp()+'/src'; shutil.copytree(here+'/src',src); shutil.copytree(f'{here}/{over}/src',src,dirs_exist_ok=True)
slides=json.load(open(src+'/slides.json',encoding='utf-8')); cfg=json.load(open(src+'/lesson.json',encoding='utf-8')) if os.path.exists(src+'/lesson.json') else {}
ZONE=lambda n: 'yard' if n in('yard','yprops','yard_foliage') else 'river' if n in('dock','rprops','boat','river_foliage','river_lamps') else 'street' if n.startswith(('fac','ground','wall','walks','bprops','street_')) else 'room'
reuse=bake.endswith('.html')
if reuse: # words or code changed, scenes did not: take the baked scenes back out of a finished page
    old=open(bake,encoding='utf-8').read(); man=json.loads(re.search(r'window\.__MANIFEST__=(\[.*?\])</script>',old,re.S).group(1)); sizes={}
    data=[(k,base64.b64decode(v)) for k,v in re.findall(r'<script type="text/plain" id="a:([^"]+)">([^<]*)</script>',old)]
else:
    man=[];data=[]
    def webp(n):
        from PIL import Image; Image.MAX_IMAGE_PIXELS=None
        im=Image.open(f'{bake}/{n}.png'); b=io.BytesIO()
        if n in('trim','desks') and im.width>3072: im=im.resize((3072,3072),Image.LANCZOS)
        im.save(b,'WEBP',quality=Q,method=5,alpha_quality=90,exact=True); return b.getvalue()
    sizes={}
    for j in sorted(glob.glob(bake+'/*.json')):
        m=json.load(open(j)); n=m['name']
        if n in('foliage','lamps','cars','occl'): continue
        m['zone']=ZONE(n); m['tex']=bool(m['tex']); man.append(m)
        if m['tex']: t=webp(n); sizes['t:'+n]=len(t); data.append((f't:{n}',t))
        z=gzip.compress(open(f'{bake}/{n}.bin','rb').read(),9); sizes['g:'+n]=len(z); data.append((f'g:{n}',z))
    t=webp('skyline'); sizes['t:skyline']=len(t); data.append(('t:skyline',t)); man.append(dict(name='skyline',tex=True,only=True,zone='river'))
js=subprocess.run([nm+'/node_modules/.bin/esbuild',src+'/main.js','--bundle','--minify','--format=esm','--target=es2022','--legal-comments=inline','--charset=utf8'],env={**os.environ,'NODE_PATH':nm+'/node_modules'},capture_output=True,text=True)
if js.returncode: sys.exit(js.stderr)
E=lambda o: json.dumps(o,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
d=''.join(f'<script type="text/plain" id="a:{k}">{base64.b64encode(v).decode()}</script>\n' for k,v in data)
d+=f'<script>window.__LESSON__={E(cfg)};window.__SLIDES__={E(slides)};window.__MANIFEST__={E(man)}</script>\n<script type="module">'+js.stdout.replace('</script','<\\/script')+'</script>'
h=open(src+'/shell.html',encoding='utf-8').read()
if cfg.get('title'): h=re.sub(r'<title>.*?</title>',f"<title>{cfg['title']}</title>",h)
h=h.replace('<!--DATA-->',d); open(out,'w',encoding='utf-8').write(h)
print(f'{out} {len(h)/1e6:.1f} MB'); print(sorted(((v//1000,k) for k,v in sizes.items()),reverse=True)[:12])
