"""Far shore at night: a nod to Memphis (the M-shaped bridge and the Pyramid). One wide orthographic Cycles render with alpha."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
random.seed(7); S=reset(); Wm,Hm=1300.,150.
W=int(8192*Q)//4*4; H=int(W*Hm/Wm)//4*4
def windows(name,wall,cols,dens,sx=2.7,sz=3.1,k=2.2):
    n=N(name); p=n.sep(n.pos()); fx=n.math('FRACT',n.math('DIVIDE',p[0],sx)); fz=n.math('FRACT',n.math('DIVIDE',p[2],sz)); cx=n.math('FLOOR',n.math('DIVIDE',p[0],sx)); cz=n.math('FLOOR',n.math('DIVIDE',p[2],sz))
    cb=n.node('ShaderNodeCombineXYZ'); n.t.links.new(cx,cb.inputs[0]); n.t.links.new(cz,cb.inputs[1]); wn=n.node('ShaderNodeTexWhiteNoise',{'noise_dimensions':'3D'},Vector=cb.outputs[0])
    on=n.math('LESS_THAN',wn.outputs[0],dens); a=n.math('MULTIPLY',n.math('GREATER_THAN',fx,.32),n.math('GREATER_THAN',fz,.42)); f=n.math('MULTIPLY',on,a)
    n.col(wall); n.emit(n.ramp(wn.outputs[1],[(0,cols[0]),(.5,cols[1]),(1,cols[2])]),n.math('MULTIPLY',f,k)); return n.m
WM=[((1,.55,.2),(1,.72,.38),(1,.62,.28)),((1,.7,.4),(.9,.8,.62),(1,.5,.18))]
mats=[windows('w%d'%i,(.012,.012,.014),WM[i%2],d,k=k) for i,(d,k) in enumerate([(.22,2.),(.34,1.6),(.15,2.6),(.45,1.2)])]
LAND=flat('land',(.012,.014,.010),.95); EMW=emissive('emw',(1,.62,.26),7); EMC=emissive('emc',(1,.86,.62),6); EMR=emissive('emr',(1,.08,.04),8); STEEL=flat('steel',(.05,.05,.055),.5)
hill=lambda x: 9+7*math.sin(x*.011+1)+4*math.sin(x*.031)+2.*math.sin(x*.083)
# land silhouette with tree-ish edge
v=[];f=[];K=2600
for i in range(K+1): x=-Wm/2+Wm*i/K; v+=[(x,60,-2),(x,60,hill(x)+random.random()*2.2+1.2*math.sin(x*1.3))]
for i in range(K): f.append((2*i,2*i+2,2*i+3,2*i+1))
mesh_obj('land',v,f,LAND)
# houses and small lights up the hillside
def dots(n,mat,zf,r):
    v=[];f=[]
    for _ in range(n):
        x=random.uniform(-Wm/2,Wm/2); z=zf(x); s=r*random.uniform(.5,1.3); k=len(v); v+=[(x-s,20,z-s),(x+s,20,z-s),(x+s,20,z+s),(x-s,20,z+s)]; f.append((k,k+1,k+2,k+3))
    mesh_obj('d',v,f,mat)
dots(1500,EMW,lambda x:random.random()**1.4*(hill(x)-1)+.6,.34); dots(500,EMC,lambda x:random.random()**2*(hill(x)-1)+.6,.30); dots(420,EMW,lambda x:1.6+random.random()*.4,.5); dots(60,EMR,lambda x:random.random()*hill(x),.35)
for _ in range(230):
    x=random.uniform(-Wm/2,Wm/2); w=random.uniform(7,20); h=random.uniform(5,13); box((w,10,h),(x,35,h/2),random.choice(mats))
# downtown
for _ in range(58):
    x=random.uniform(20,520)**1. if random.random()<.45 else random.gauss(190,95); w=random.uniform(13,28); h=max(14,random.gauss(38,17)*math.exp(-((x-190)/170)**2)+8); m=random.choice(mats); box((w,12,h),(x,30,h/2),m)
    if h>40: box((w*.6,8,6),(x,30,h+3),m); cyl(.35,12,(x,30,h+12),STEEL); sphere(.6,(x,26,h+18),EMR,8)
# pyramid
px,pw,ph=-85,104,58
n=N('pyr'); p=n.sep(n.pos()); g=n.math('GREATER_THAN',n.math('FRACT',n.math('DIVIDE',p[2],4.1)),.10); g2=n.math('GREATER_THAN',n.math('FRACT',n.math('DIVIDE',n.math('ADD',p[0],p[2]),5.2)),.08); n.col((.05,.06,.07)); n.emit(n.ramp(n.math('DIVIDE',p[2],ph),[(0,(.40,.24,.10)),(.4,(.13,.09,.06)),(1,(.30,.26,.2))]),n.math('ADD',.12,n.math('MULTIPLY',n.math('MULTIPLY',g,g2),.55)))
mesh_obj('pyr',[(px-pw/2,10,0),(px+pw/2,10,0),(px+pw/2-6,60,0),(px,30,ph)],[(0,1,3),(1,2,3),(2,0,3)],n.m)
for a,b in (((px-pw/2,9.5,0),(px,29,ph)),((px+pw/2,9.5,0),(px,29,ph))): tube([a,b],.42,EMC,6)
sphere(1.3,(px,28,ph+1),EMC,12)
# the M bridge
bx,sp,ah=-330,150,46; dk=17
box((520,6,2.2),(bx-70,0,dk),STEEL)
for k in range(4): box((7,8,dk),(bx-sp+k*sp*2/2-sp*.0,0,dk/2),flat('pier',(.07,.065,.06)))
arch=lambda t: dk+4*ah*t*(1-t)
for s in (0,1):
    x0=bx-sp+s*sp
    P=[(x0+sp*t/40,-3,arch(t/40)) for t in range(41)]; tube(P,1.0,STEEL,6); tube([(x,y,z+(-5.5 if 3<i<37 else -1)) for i,(x,y,z) in enumerate(P)],.55,STEEL,5)
    for i,(x,y,z) in enumerate(P):
        sphere(.85,(x,-4.6,z+.6),EMC,8)
        if 2<i<38 and i%2==0: cyl(.18,z-dk,(x,-3,(z+dk)/2),STEEL,n=5)
        if 3<i<37: tube([(x,-3,z),(P[i+1][0],-3,P[i+1][2]-5.5)],.25,STEEL,4)
for i in range(54): sphere(.55,(bx-325+i*9.6,-4,dk+3.2),EMW,6)
for i in range(26): x=random.uniform(bx-300,bx+180); box((1.6,1,.7),(x,-4.2,dk+1.8),random.choice((EMC,EMR)))
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.16,.10,.075,1); w.node_tree.nodes['Background'].inputs[1].default_value=.5
c=bpy.data.objects.new('c',bpy.data.cameras.new('c')); link(c); c.data.type='ORTHO'; c.data.ortho_scale=Wm; c.location=(0,-300,Hm/2); c.rotation_euler=(math.pi/2,0,0); c.data.clip_end=1000; S.camera=c
if len(sys.argv)>2 and sys.argv[1]=='save': S.camera=c; save(sys.argv[2]); sys.exit()
S.render.film_transparent=True; S.render.resolution_x=W; S.render.resolution_y=H; S.cycles.samples=max(8,SPP//4); S.cycles.use_denoising=False
S.render.image_settings.file_format='OPEN_EXR'; S.render.image_settings.color_mode='RGBA'; S.render.filepath=OUT+'/_sky.exr'; bpy.ops.render.render(write_still=True)
i=bpy.data.images.load(OUT+'/_sky.exr'); a=np.empty(W*H*4,np.float32); i.pixels.foreach_get(a); a=a.reshape(H,W,4)[::-1]
from PIL import Image
rgb=encode(a[...,:3]/np.maximum(a[...,3:],1e-3)*(a[...,3:]>.01)); Image.fromarray((np.concatenate([rgb,np.clip(a[...,3:],0,1)],-1)*255+.5).astype(np.uint8)).save(OUT+'/skyline.png'); print('SKYLINE',W,H)
