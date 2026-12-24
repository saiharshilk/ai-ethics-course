"""The classroom: modelled, lit at golden hour, baked with Cycles."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
from mathutils import noise
random.seed(4)
S=reset()
W,Dp,H=5.,9.,3.4           # half width, depth, height;  blender y = -three z
BX,B0,B1=2.6,.95,2.85      # board half width, bottom, top
WINS=[(2.7,4.1),(4.8,6.2),(6.9,8.3)]; WZ0,WZ1=.98,2.95

# materials
def paint(name,low,high,split=2.55):
    n=N(name); p=n.pos(); z=n.sep(p)[2]
    big=n.noise(1.1,8,.6); fine=n.noise(38,4,.6); streak=n.noise(1.,7,.65,n.pos((9,9,.5)))
    g=n.mix([c*.62 for c in low],[c*1.25 for c in low],n.ramp(big,[(.28,0.),(.72,1.)]))
    g=n.mix(g,[c*.55 for c in low],n.ramp(streak,[(.56,0.),(.78,.55)]))
    cr=n.mix([c*.8 for c in high],high,n.ramp(big,[(.3,0.),(.7,1.)])); cr=n.mix(cr,[c*.72 for c in high],n.ramp(streak,[(.6,0.),(.85,.4)]))
    wob=n.math('ADD',z,n.math('MULTIPLY',n.noise(14,2),.008)); f=n.ramp(n.math('SUBTRACT',wob,split-.5),[(.500,0.),(.507,1.)])
    chips=n.ramp(n.noise(7,9,.72),[(.70,0.),(.715,1.)]); c=n.mix(g,cr,f); c=n.mix(c,(.42,.40,.33),n.math('MULTIPLY',chips,.5))
    n.col(c); n.bump(n.math('ADD',fine,n.math('MULTIPLY',big,3.)),.22,.006); return n.rough(.6).m
GREEN=paint('paint',(.085,.155,.095),(.50,.47,.38)); CEIL=flat('ceil',(.55,.52,.45),.9,.1,2.)
OAK=wood('oak',(.13,.052,.018),(.36,.17,.065),'X'); OAKZ=wood('oakz',(.13,.052,.018),(.36,.17,.065),'Z'); OAKY=wood('oaky',(.13,.052,.018),(.36,.17,.065),'Y')
DESK=wood('desk',(.20,.085,.03),(.50,.26,.105),'X',.8,.35); WAL=wood('walnut',(.022,.012,.007),(.075,.038,.02),'X',.9,.4)
WHITE=flat('white',(.62,.60,.54),.5,.1,6); IRON=flat('iron',(.035,.037,.036),.5); BRASS=flat('brass',(.45,.27,.08),.35); CHALK=flat('chalk',(.85,.84,.80),.95,.05,40)
FELT=flat('felt',(.05,.05,.055),.95); BLACK=flat('black',(.012,.012,.013),.4); PAPER=flat('paper',(.78,.74,.64),.9,.05); RED=flat('red',(.42,.03,.02),.35); LEAF=flat('leaf',(.05,.13,.03),.7); TERRA=flat('terra',(.42,.17,.08),.85)
def floor_mat():
    n=N('floor'); b=n.node('ShaderNodeTexBrick',{'offset':.37,'squash':1.},Vector=n.pos(),Scale=1.,Mortar_Size=.004,Brick_Width=1.9,Row_Height=.115,Bias=0.)
    b.inputs['Color1'].default_value=(.10,.052,.026,1); b.inputs['Color2'].default_value=(.23,.128,.065,1); b.inputs['Mortar'].default_value=(.012,.008,.005,1)
    g=n.noise(3,8,.65,n.pos((1.2,16,1)),1.2); c=n.mix(b.outputs[0],n.ramp(g,[(.3,.5),(.7,1.15)]),.8,'MULTIPLY'); c=n.mix(c,(.27,.24,.2),n.ramp(n.noise(1.2,8,.7),[(.5,0.),(.8,.35)]))
    n.col(c); n.bump(b.outputs[1],-.3,.004); return n.rough(.4).m
FLOOR=floor_mat()

groups={}
def G(g,*o):
    for x in o: groups.setdefault(g,[]).extend(x if isinstance(x,list) else [x])

# shell (each big surface has its own planar map)
front=quad((-W,0,0),(W,0,0),(W,0,H),(-W,0,H),GREEN,'front')
right=quad((W,0,0),(W,-Dp,0),(W,-Dp,H),(W,0,H),GREEN,'right')
backw=quad((W,-Dp,0),(-W,-Dp,0),(-W,-Dp,H),(W,-Dp,H),GREEN,'back')
floor=quad((-W,-Dp,0),(W,-Dp,0),(W,0,0),(-W,0,0),FLOOR,'floor')
ceil=quad((-W,0,H),(W,0,H),(W,-Dp,H),(-W,-Dp,H),CEIL,'ceil')
def left_wall():                                   # with three window openings, uv = (1 - y/D, z/H)
    ys=[0]+[v for w in WINS for v in w]+[Dp]; v=[];f=[]
    def add(y0,y1,z0,z1): k=len(v); v.extend([(-W,-y1,z0),(-W,-y0,z0),(-W,-y0,z1),(-W,-y1,z1)]); f.append((k,k+1,k+2,k+3))
    for i in range(len(ys)-1):
        a,b=ys[i],ys[i+1]
        if (a,b) in WINS: add(a,b,0,WZ0); add(a,b,WZ1,H)
        else: add(a,b,0,H)
    o=mesh_obj('left',v,f,GREEN); l=o.data.uv_layers.new(name='bake')
    for p in o.data.polygons:
        for li in p.loop_indices: c=o.data.vertices[o.data.loops[li].vertex_index].co; l.data[li].uv=(1+c.y/Dp,c.z/H)
    return o
left=left_wall()

# chalkboard
board=quad((-BX,-.03,B0),(BX,-.03,B0),(BX,-.03,B1),(-BX,-.03,B1),flat('slate',(.03,.04,.033)),'board')
f=.085
G('trim',box((2*BX+2*f,.06,f),(0,-.035,B1+f/2),OAK,.008),box((2*BX+2*f,.06,f),(0,-.035,B0-f/2),OAK,.008),
  box((f,.06,B1-B0),(-BX-f/2,-.035,(B0+B1)/2),OAKZ,.008),box((f,.06,B1-B0),(BX+f/2,-.035,(B0+B1)/2),OAKZ,.008),
  box((2*BX+.3,.13,.022),(0,-.115,B0-f-.005),OAK,.006),box((2*BX+.3,.016,.035),(0,-.178,B0-f+.005),OAK,.005))
for x,l,c in ((-1.62,.075,CHALK),(-1.5,.05,CHALK),(-1.41,.028,CHALK),(.55,.08,CHALK),(.68,.036,TERRA),(1.95,.06,CHALK)): G('trim',cyl(.0055,l,(x,-.10+random.random()*.03,B0-f+.013),c,(0,math.pi/2,random.random()*.6),12))
G('trim',box((.15,.05,.035),(1.25,-.11,B0-f+.024),FELT,.006),box((.15,.05,.018),(1.25,-.11,B0-f+.05),OAK,.005))
# baseboards, picture rail
for a in (box((2*W,.025,.13),(0,-.012,.065),OAK,.006),box((.025,Dp,.13),(W-.012,-Dp/2,.065),OAKY,.006),box((.025,Dp,.13),(-W+.012,-Dp/2,.065),OAKY,.006),
          box((2*W,.02,.035),(0,-.01,3.12),OAK,.005),box((.02,Dp,.035),(W-.01,-Dp/2,3.12),OAKY,.005),box((.02,Dp,.035),(-W+.01,-Dp/2,3.12),OAKY,.005)): G('trim',a)
# windows
def sash(y0,y1,z0,z1,x,rails=(.5,),mull=1):
    o=[];t=.055;d=.045
    o+= [box((d,y1-y0,t),(x,-(y0+y1)/2,z0+t/2),WHITE,.006),box((d,y1-y0,t),(x,-(y0+y1)/2,z1-t/2),WHITE,.006),box((d,t,z1-z0),(x,-y0-t/2,(z0+z1)/2),WHITE,.006),box((d,t,z1-z0),(x,-y1+t/2,(z0+z1)/2),WHITE,.006)]
    for r in rails: o.append(box((d*.8,y1-y0,.032),(x,-(y0+y1)/2,z0+(z1-z0)*r),WHITE,.004))
    return o
for k,(a,b) in enumerate(WINS):
    t=.07; x=-W-.12; m=(a+b)/2
    G('trim',box((.30,b-a,.03),(-W-.10,-m,WZ1-.015),WHITE,.004),box((.42,b-a+.16,.045),(-W-.06,-m,WZ0-.01),WHITE,.008),box((.26,.03,WZ1-WZ0),(-W-.12,-a-.015,(WZ0+WZ1)/2),WHITE,.004),box((.26,.03,WZ1-WZ0),(-W-.12,-b+.015,(WZ0+WZ1)/2),WHITE,.004))
    for c in (box((.03,.09,WZ1-WZ0+.16),(-W+.012,-a+.045,(WZ0+WZ1)/2+.04),WHITE,.006),box((.03,.09,WZ1-WZ0+.16),(-W+.012,-b-.045,(WZ0+WZ1)/2+.04),WHITE,.006),box((.034,b-a+.30,.10),(-W+.013,-m,WZ1+.045),WHITE,.006)): G('trim',c)
    if k==0:  # open casement: both leaves swung inward against the wall
        for hinge,s in ((a+.03,1),(b-.03,-1)):
            L=sash(0,(b-a)/2-.03,WZ0+.04,WZ1-.03,0,(.36,.68)); ang=math.radians(100 if s>0 else 62)
            M=Matrix.Translation((-W-.02,-hinge,0))@(Matrix.Rotation(ang,4,'Z') if s>0 else Matrix.Rotation(math.pi-ang,4,'Z'))
            bpy.context.view_layer.update()
            for o in L: o.matrix_world=M@o.matrix_world
            G('trim',L)
    else: G('trim',sash(a+.03,m+.02,WZ0+.02,WZ1-.03,x,(.36,.68)),sash(m-.02,b-.03,WZ0+.02,WZ1-.03,x,(.36,.68)))
# radiators
for a,b in WINS:
    n=int((b-a-.2)/.075)
    for i in range(n): G('trim',box((.10,.052,.60),(-W+.11,-(a+.12+i*.075),.45),WHITE,.024,seg=3))
    G('trim',cyl(.018,b-a-.1,(-W+.11,-(a+b)/2,.2),WHITE,(math.pi/2,0,0),10),cyl(.018,b-a-.1,(-W+.11,-(a+b)/2,.7),WHITE,(math.pi/2,0,0),10))
# clock
G('trim',cyl(.17,.05,(0,-.03,3.02),IRON,(math.pi/2,0,0),32),cyl(.155,.052,(0,-.031,3.02),PAPER,(math.pi/2,0,0),32),box((.008,.006,.10),(.02,-.062,3.06),BLACK,0,(0,.5,0)),box((.008,.006,.07),(-.02,-.062,3.0),BLACK,0,(0,-1.2,0)))
# pendant school lamps
for x in (-2.4,2.4):
    for y in (-2.6,-6.2): G('trim',cyl(.008,.62,(x,y,H-.31),IRON,n=6),sphere(.17,(x,y,H-.74),WHITE,20,(1,1,.85)),cyl(.06,.07,(x,y,H-.58),BRASS,n=16))
# drawing triangles + ruler on the wall over the desk
def tri(cx,cz,w,h,flip=1):
    p=[(0,0),(w*flip,0),(0,h)]; q=[(.05*flip,.05),((w-.13)*flip,.05),(.05*flip,h-.13)]
    v=[(cx+a,-.02,cz+b) for a,b in p+q]+[(cx+a,-.008,cz+b) for a,b in p+q]
    fa=[]; 
    for i in range(3): j=(i+1)%3; fa+=[(i,j,3+j,3+i),(6+j,6+i,9+i,9+j),(j,i,6+i,6+j),(3+i,3+j,9+j,9+i)]
    return mesh_obj('tri',v,fa,DESK)
G('trim',tri(3.15,2.62,.42,.42),tri(4.15,2.62,.30,.46),box((.05,.012,.95),(4.72,-.012,2.45),DESK,.002),box((.022,.05,1.25),(-3.72,-.1,.62),DESK,.003,(math.radians(-9),0,0)))
# framed poster rail on right wall is left empty for the class chat

# pupils' desks and chairs
def chair(leg=IRON):
    o=[]; 
    for x,y in ((-.17,-.17),(.17,-.17)): o.append(tube([(x,y,0),(x,y,.44)],.011,leg))
    for x in (-.17,.17): o.append(tube([(x,.17,0),(x,.17,.44),(x,.2,.62),(x,.23,.82)],.011,leg))
    o+=[box((.40,.40,.018),(0,0,.45),DESK,.007),box((.38,.014,.11),(0,.235,.79),DESK,.005,(math.radians(-8),0,0)),box((.38,.014,.07),(0,.205,.63),DESK,.005,(math.radians(-8),0,0)),tube([(-.17,-.17,.2),(.17,-.17,.2)],.008,leg)]
    return o
def desk():
    o=[box((1.2,.5,.026),(0,0,.735),DESK,.008,seg=2),box((1.1,.40,.012),(0,.02,.6),DESK,.003)]
    for x in (-.54,.54):
        for y in (-.2,.2): o.append(tube([(x,y,0),(x,y,.72)],.013,IRON))
        o.append(tube([(x,-.2,.12),(x,.2,.12)],.010,IRON)); o.append(tube([(x,-.2,.6),(x,.2,.6)],.010,IRON))
    o.append(tube([(-.54,.2,.12),(.54,.2,.12)],.010,IRON)); return o
books=[(.32,.05,.04),(.05,.16,.30),(.38,.24,.06),(.06,.24,.13)]
BK=[flat('bk%d'%i,c,.6) for i,c in enumerate(books)]
for r,y in enumerate((-3.7,-5.2,-6.7)):
    for c,x in enumerate((-2.9,0,2.9)):
        j=lambda s:(random.random()-.5)*s
        G('desks',xform(desk(),(x+j(.12),y+j(.1),0),j(.06)))
        for dx in (-.29,.29):
            if random.random()<.9: G('desks',xform(chair(),(x+dx+j(.05),y-.48+j(.12),0),math.pi+j(.35)))
        if random.random()<.75:
            h=0
            for k in range(random.randint(1,3)): t=.02+random.random()*.02; G('desks',box((.2,.145,t),(x+.32+j(.03),y+j(.05),.748+h+t/2),random.choice(BK),.003,(0,0,j(.6)))); h+=t
        if random.random()<.8: G('desks',box((.21,.297,.002),(x-.28+j(.1),y+j(.1),.7495),PAPER,0,(0,0,j(.5))),cyl(.0038,.17,(x-.1+j(.1),y+j(.1),.752),BK[2],(math.pi/2,0,j(3)),6))

# teacher's desk (dark top: slide 5 is written on it) at the front right
TX,TY=3.55,-1.25
G('tdesk',box((1.7,.85,.04),(TX,TY,.76),WAL,.01,seg=2),box((1.6,.03,.55),(TX,TY-.36,.46),OAK,.004),box((.42,.72,.68),(TX-.6,TY,.38),OAK,.008),box((.42,.72,.68),(TX+.6,TY,.38),OAK,.008))
G('tdesk',xform(chair(OAKZ),(TX-1.15,TY+.55,0),math.radians(200)))
# globe
gx,gy,gz=TX+.62,TY+.22,.78
def globe_mat():
    n=N('globe'); v=n.obj(); l=n.ramp(n.noise(4.2,8,.55,n.obj((1,1,1.2))),[(.49,(.55,.60,.55)),(.51,(.60,.44,.2)),(.62,(.50,.42,.22)),(.75,(.62,.36,.2))]); n.col(l); return n.rough(.35).m
G('tdesk',cyl(.10,.02,(gx,gy,gz+.01),WAL,n=28),cyl(.015,.08,(gx,gy,gz+.06),BRASS),torus(.19,.007,(gx,gy,gz+.285),BRASS,(math.pi/2,math.radians(-23),0),40,8,math.pi*1.12)); G('tdesk',sphere(.17,(gx,gy,gz+.285),globe_mat(),40,rot=(math.radians(23),0,1)))
# apple, pencil cup
G('tdesk',sphere(.038,(TX+.16,TY+.29,gz+.034),RED,20,(1,1,.9)),cyl(.002,.025,(TX+.16,TY+.29,gz+.075),BLACK,n=6),cyl(.036,.10,(TX+.05,TY+.34,gz+.05),BRASS,n=20))
for k in range(5): a=random.random()*6; G('tdesk',cyl(.0035,.17,(TX+.05+.015*math.cos(a),TY+.33+.015*math.sin(a),gz+.12),random.choice(BK),(math.cos(a)*.15,math.sin(a)*.15,0),6))
# desk microphone (slide 9)
mx,my=TX+.32,TY+.30; mh=.70
STEEL=flat('steel',(.34,.34,.35),.25); SDK=flat('steel2',(.16,.155,.15),.3)
G('mic',cyl(.075,.022,(mx,my,gz+.011),BLACK,n=36),cyl(.018,.05,(mx,my,gz+.045),STEEL,n=20),tube([(mx,my,gz+.06),(mx,my,gz+.35),(mx+.008,my,gz+.50),(mx,my,gz+mh-.10)],.0075,STEEL,10),cyl(.020,.05,(mx,my,gz+mh-.10),STEEL,n=20,r2=.030))
G('mic',sphere(.050,(mx,my,gz+mh),BLACK,28,(1,1,1.5)),cyl(.0525,.016,(mx,my,gz+mh-.012),BRASS,n=32),torus(.078,.0045,(mx,my,gz+mh),BRASS,(math.pi/2,0,0),40,8))
for k in range(-6,7):
    q=k*.0105; G('mic',torus(.0505*math.sqrt(max(.05,1-(q/.075)**2)),.0016,(mx,my,gz+mh+q),SDK,n=30,k=6))
for k in range(10): a_=k*math.pi/10; G('mic',torus(.0508,.0012,(mx,my,gz+mh),SDK,(math.pi/2,0,a_),30,5))
for o in groups['mic'][-10:]: o.scale=(1,1,1.0); 
# wall plant on the sill
px,py=-W-.02,-(WINS[1][0]+.25); G('trim',cyl(.055,.10,(px,py,WZ0+.07),TERRA,n=20,r2=.07))
for k in range(26):
    a=random.random()*6.28; l=.10+random.random()*.12; e=(px+math.cos(a)*l*.8,py+math.sin(a)*l*.8,WZ0+.14+l*(.4+random.random()*.8)); G('trim',mesh_obj('lf',[(px,py,WZ0+.12),(e[0]-.02*math.sin(a),e[1]+.02*math.cos(a),(e[2]+WZ0+.16)/2+.03),e,(e[0]+.02*math.sin(a),e[1]-.02*math.cos(a),(e[2]+WZ0+.16)/2+.03)],[(0,1,2,3)],LEAF))
# low bookcase, right wall rear
for z in (.05,.42,.79): G('desks',box((.30,1.9,.025),(W-.16,-7.4,z),OAKY,.003))
for y in (-6.46,-8.34): G('desks',box((.30,.025,.8),(W-.16,y,.42),OAKZ,.003))
for z in (.065,.435):
    y=-6.52
    while y>-8.2: t=.018+random.random()*.03; hh=.20+random.random()*.10; G('desks',box((.19,t*.94,hh),(W-.19,y-t/2,z+hh/2),random.choice(BK+[PAPER]),.002)); y-=t+(.05 if random.random()<.08 else 0)

# open book on the teacher's desk (slide 5): own hi-res map
from PIL import Image, ImageDraw, ImageFont
import glob
def page_img():
    im=Image.new('RGB',(2048,1450),(226,214,186)); d=ImageDraw.Draw(im)
    ff=[f for f in glob.glob('/usr/share/fonts/**/*.ttf',recursive=True) if 'Serif' in f and 'Bold' not in f and 'Italic' not in f and 'Mono' not in f]
    F=lambda s: ImageFont.truetype(sorted(ff)[0],s) if ff else ImageFont.load_default(s)
    L="""The passenger says that a serving cart struck his knee during the flight. The airline answers that he waited too long to bring his claim. The question for this court is when the clock began to run.

We hold that it stopped while the airline was in bankruptcy, and began again on the day the stay was lifted. The claim was therefore brought in time."""
    R="""The airline points to several earlier decisions. We have read each of them with care, and each one says what the airline needs it to say.

None of them can be found in any library. No judge recalls writing them. The names, the dates and the page numbers are exactly the kind that real cases have, and that is all they have in common with real cases."""
    if os.environ.get('BOOK')=='story': # lesson 2 opens a novel instead of the court reports
        L="""Mara left the bakery before the lamps were lit. The road to the river was empty, and the wind carried the smell of rain. She had folded the letter twice and put it in the pocket of her coat, where she could feel its corner each time she took a step.

Her brother had told her to wait until morning. He was usually right about such things. She walked on anyway, counting the fence posts."""
        R="""At the landing the ferryman was coiling a rope. He looked at her shoes, then at the sky. "Last crossing," he said. "You will have to stand." She nodded and stepped down beside the crates.

Nobody spoke on the water. The far bank came closer by inches, one window lit, then two."""
    ink=(52,42,34)
    def para(x,y,w,t,f):
        for p in t.split('\n\n'):
            line='     '
            for wd in p.split():
                if d.textlength(line+wd,font=f)>w: d.text((x,y),line,font=f,fill=ink); y+=46; line=''
                line+=wd+' '
            d.text((x,y),line,font=f,fill=ink); y+=46
    d.text((360,150),'CHAPTER EIGHT' if os.environ.get('BOOK')=='story' else 'COURT REPORTS',font=F(46),fill=ink); d.line((440,225,600,225),fill=ink,width=2); para(130,300,780,L,F(33)); para(1150,150,780,R,F(33))
    d.text((500,1340),'112',font=F(28),fill=ink); d.text((1520,1340),'113',font=F(28),fill=ink)
    im.save(OUT+'/_page.png'); return bpy.data.images.load(OUT+'/_page.png')
def book():
    n=N('page'); uvn=n.t.nodes.new('ShaderNodeUVMap'); uvn.uv_map='bake'; ti=n.t.nodes.new('ShaderNodeTexImage'); ti.image=page_img(); n.t.links.new(uvn.outputs[0],ti.inputs[0])
    n.col(n.mix(ti.outputs[0],n.ramp(n.noise(5),[(.3,.85),(.7,1.)]),.6,'MULTIPLY')); n.rough(.9)
    w,h,K=.40,.283,48; v=[];f=[]
    def z(u): a=abs(u-.5)*2; return .006+.026*(1-a)**.35*min(1,a*14)**.6*(.75+.25*math.cos(a*2.6)) if a>0 else .004
    for i in range(K+1):
        u=i/K; 
        for y in (0,1): v.append(((u-.5)*w,(y-.5)*h,z(u)))
    for i in range(K): f.append((2*i,2*i+2,2*i+3,2*i+1))
    o=mesh_obj('book',v,f,n.m,True); l=o.data.uv_layers.new(name='bake')
    for p in o.data.polygons:
        for li in p.loop_indices: k=o.data.loops[li].vertex_index; l.data[li].uv=((k//2)/K,k%2)
    # block under the pages
    vv=v+[(a,b,0) for a,b,_ in v]; M=len(v); ff=[]
    for i in range(K): ff+=[(2*i,M+2*i,M+2*i+2,2*i+2),(2*i+1,2*i+3,M+2*i+3,M+2*i+1)]
    ff+=[(0,1,M+1,M),(2*K,M+2*K,M+2*K+1,2*K+1)]
    bl=mesh_obj('blk',vv,ff,PAPER); cov=box((w+.012,h+.012,.004),(0,0,-.001),BK[0],.001)
    return o,bl,cov
bk,bl,cov=book(); BXY=(TX-.02+.42,TY-.10); BR=0
BXY=(TX+.33,TY-.15)
for o in (bk,bl,cov): o.location=(BXY[0],BXY[1],.782+(0 if o is not cov else .001)); 
G('tdesk',bl,cov)

# light: low sun from the left windows + sky
sun=bpy.data.lights.new('sun','SUN'); sun.energy=15; sun.color=(1,.66,.34); sun.angle=math.radians(.9); so=link(bpy.data.objects.new('sun',sun))
SD=Vector((5,4,-.62)).normalized(); so.rotation_euler=SD.to_track_quat('-Z','Y').to_euler()
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(1.,.80,.62,1); w.node_tree.nodes['Background'].inputs[1].default_value=1.7
for a,b in WINS:
    l=bpy.data.lights.new('win','AREA'); l.shape='RECTANGLE'; l.size=b-a; l.size_y=WZ1-WZ0; l.energy=95; l.color=(1.,.84,.68); o=link(bpy.data.objects.new('win',l)); o.location=(-W-.35,-(a+b)/2,(WZ0+WZ1)/2); o.rotation_euler=Vector((1,.12,-.12)).to_track_quat('-Z','Y').to_euler()

if __name__=='__main__':
    mode=sys.argv[1] if len(sys.argv)>1 else 'preview'
    if mode=='save': save(sys.argv[2],(0,-7.9,1.75),(0,0,1.55),22); sys.exit()
    if mode=='preview':
        preview(OUT+'/pv_wide.png',(0,-7.9,1.75),(0,0,1.55),22); preview(OUT+'/pv_desk.png',(TX-.15,TY-.35,2.0),(TX-.1,TY-.02,.78),30); preview(OUT+'/pv_win.png',(-1.6,-2.3,1.7),(-5,-2.3,1.75),24); preview(OUT+'/pv_mic.png',(3.2,-2.3,1.35),(3.7,0,1.45),30)
        sys.exit()
    J={k:join(v,k) for k,v in groups.items()}
    if '--quads' in sys.argv or True:
        want=sys.argv[2].split(',') if len(sys.argv)>2 else None
        jobs=[('board',board,2048,748,True),('front',front,4096,1392,False),('left',left,4096,1548,False),('right',right,4096,1548,False),('back',backw,512,176,False),('floor',floor,3072,2764,False),('ceil',ceil,1024,920,False),('book',bk,2048,1448,False)]
        for n,o,a,b,wh in jobs:
            if want and n not in want: continue
            export(o,n,tex=n); bake(o,a,b,n,white=wh,lf=.5)
        for n,sz in (('trim',4096),('desks',4096),('tdesk',4096),('mic',1024)):
            if want and n not in want: continue
            uv_smart(J[n],.0022 if sz>2000 else .004); export(J[n],n,tex=n); bake(J[n],sz,sz,n,lf=.5 if n in('tdesk','mic') else .28)
