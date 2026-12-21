from pathlib import Path
import os, subprocess, sys
root=Path.cwd()
work=Path(sys.argv[1])
ff=Path(sys.argv[2])
fonts=Path(os.environ['WINDIR'])/'Fonts'
ink='0xf2faff'
sub='0xafd5e6'
cyan='0x45dded'
amber='0xffbe6a'
bg='0x0b1b2d'
panel='0x122a41'
def text(s,x,y,size,color=ink,bold=False,when=None):
    suffix='' if when is None else f":enable='{when}'"
    return f"drawtext=fontfile={'segoeuib.ttf' if bold else 'segoeui.ttf'}:text='{s}':x={x}:y={y}:fontsize={size}:fontcolor={color}{suffix}"
def box(x,y,w,h,color):
    return f'drawbox=x={x}:y={y}:w={w}:h={h}:color={color}:t=fill'
def run(args):
    subprocess.run([str(ff),'-nostdin','-hide_banner','-loglevel','error','-y',*map(str,args)],cwd=fonts,check=True)
def clip(name,inputs,filters,duration):
    run([*inputs,'-vf',','.join([*filters,'setsar=1','fps=60','format=yuv420p']),'-t',duration,'-an','-c:v','libx264','-preset','medium','-crf',23,work/f'{name}.mp4'])
def concat_file(path,entries,frames=False):
    path.write_text(''.join("file '"+f.as_posix()+"'\n"+('option framerate 60\n' if frames else '')+(f"duration {duration}\n" if duration else '') for f,duration in entries),encoding='ascii')
def progress(index,y):
    return [box(645+i*32,y,24,4,cyan if i==index else '0x395168') for i in range(4)]
camera='minterpolate=fps=60:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1'
plant=root/'assets/showcase/living-plant-preview.mp4'
clip('hook',['-ss',2.1,'-i',plant],[
     'trim=duration=2.6','setpts=PTS*4',camera,'scale=800:450',
     box(0,0,800,450,'0x071423@0.32'),
     box(24,28,370,306,'0x0b1b2d@0.95'),box(24,28,5,306,amber),
     text('ASTER WORKS  /  LIVING PLANT',48,54,18,cyan,True),
     text('THE LINE',46,112,50,bold=True),text('IS DOWN.',46,169,50,amber,True),
     text('The deadline is not moving.',49,248,24,sub),
     text('A FICTIONAL PLANT. REAL TRADEOFFS.',49,297,15,cyan,True)
],10.00)
chapters=[
 ('decision','SHIFT RECOVERY','MOVE BATCH 4','Give the order another path.','APPROVAL LOGGED','Planning can set up the alternate.',False),
 ('bi','BUSINESS INTELLIGENCE','FOLLOW THE PAYMENT','Select Cash paid, not order value.','$1,250 CASH PAID','Traced to one cost center.',False),
 ('kanban','QR KANBAN',['SCAN THE','STOCK POINT'],['Check on-hand stock','against its minimum.'],['REORDER','ELIGIBLE'],['A request is not','a delivery.'],True),
 ('ladder','LADDER INSPECTION',['MATCH THE','ASSET TAG'],['Verify the right','ladder first.'],['ASSET','MATCHED'],['Record observations','for separate review.'],True)
]
for i,(key,label,action,why,outcome,consequence,phone) in enumerate(chapters):
    frames=work/'frames'
    entries=[(frames/f'{key}-start.png',70/60)]+[(frames/f'{key}-move-{j}.png',1/60) for j in range(1,39)]+[(frames/f'{key}-click.png',27/60),(frames/f'{key}-result.png',3.75),(frames/f'{key}-result.png',0)]
    path=work/f'{key}.txt'
    concat_file(path,entries,frames=True)
    inputs=['-f','concat','-safe',0,'-i',path]
    if phone:
        filters=[f'crop=430:510:0:0,scale=348:412,pad=800:450:433:18:{bg}',
          box(416,18,4,412,cyan),box(23,35,61,34,cyan),text(f'0{i+1}',40,39,22,bg,True),
          text(label,100,43,21,sub,True),box(24,111,68,5,cyan),text('FICTIONAL DATA',24,397,17,sub,True),
          *progress(i,432)]
        for when,words,desc,color in [("lt(t,2.24)",action,why,ink),("gte(t,2.24)",outcome,consequence,cyan)]:
            for j,line in enumerate(words):filters.append(text(line,23,150+j*57,49,color,True,when))
            for j,line in enumerate(desc):filters.append(text(line,24,294+j*37,28,sub,False,when))
        clip(key,inputs,filters,6)
    else:
        title=[box(0,342,800,108,panel),box(0,342,800,3,cyan),
          text(f'0{i+1}  /  {label}',26,353,17,cyan,True),*progress(i,358)]
        filters=[f'scale=632:340,pad=800:450:84:0:{bg}',*title,text(action,26,375,34,bold=True),text(why,28,415,20,sub)]
        clip(key,inputs,filters,2.25)
        crop='crop=900:386:50:52' if key=='decision' else 'crop=950:372:25:72'
        evidence=[crop,f'scale=778:322,pad=800:450:11:10:{bg}',*title,text(outcome,26,375,34,cyan,True),text(consequence,28,415,20,sub)]
        clip(key+'-result',['-loop','1','-i',frames/f'{key}-result.png'],evidence,3.75)
network=[]
for name,start in [('lake',6.0),('lark',8.8),('district',14.2)]:
    clip(name,['-ss',start,'-i',plant],
         [camera,f'scale=672:378,pad=800:450:64:0:{bg}',box(24,385,4,52,cyan),
          text('THREE SITES. YOUR CALL.',42,380,32,bold=True),
          text('Play Aster Works Living Plant.',43,423,19,sub)],1.80)
    network.append(name)
listing=work/'concat.txt'
names=['hook','decision','decision-result','bi','bi-result','kanban','ladder',*network]
concat_file(listing,[(work/f'{name}.mp4',0) for name in names])
run(['-f','concat','-safe',0,'-i',listing,'-c','copy','-movflags','+faststart',root/'assets/showcase/portfolio-demo-reel.mp4'])
