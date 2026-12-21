from pathlib import Path
import os, subprocess, sys
root=Path.cwd()
work=Path(sys.argv[1])
ff=Path(sys.argv[2])
fonts=Path(os.environ['WINDIR'])/'Fonts'
def draw(s,x,y,size,color='white',bold=False,after=None):
    opt='' if after is None else f":enable='{after}'"
    return f"drawtext=fontfile={'segoeuib.ttf' if bold else 'segoeui.ttf'}:text='{s}':x={x}:y={y}:fontsize={size}:fontcolor={color}{opt}"
def run(args):
    subprocess.run([str(ff),'-nostdin','-hide_banner','-loglevel','error','-y',*map(str,args)],cwd=fonts,check=True)
def clip(name, inputs, filters, length):
    run([*inputs,'-vf',filters+',setsar=1,fps=20,format=yuv420p','-t',length,'-an','-c:v','libx264','-preset','medium','-crf',24,work/f'{name}.mp4'])
def concat_file(path,entries):
    path.write_text(''.join("file '"+f.as_posix()+"'\n"+(f"duration {duration}\n" if duration else '') for f,duration in entries),encoding='ascii')
before="lt(t,2.96)"
after="gte(t,2.96)"
bg='0x102639'
blue='0x9de0fa'
accent='0x37b4e6'
clip('plant',['-i',root/'assets/showcase/living-plant-preview.mp4'],
     f'scale=672:378,pad=800:450:64:0:{bg},drawbox=x=22:y=390:w=5:h=38:color={accent}:t=fill,'
     +draw('ASTER WORKS / LIVING PLANT',40,384,28,bold=True)+','
     +draw('Run a fictional factory. Make real operating tradeoffs.',40,419,22,blue),3.20)
chapters=[
 ('decision','01  /  PRODUCTION RECOVERY','Move Batch 4 instead of waiting for repair','The shift journal records who approved the move.',False),
 ('bi','02  /  BUSINESS INTELLIGENCE','Select the Cash paid measure','$1,250 paid, traced to one cost center.',False),
 ('kanban','03  /  QR KANBAN',['Scan a fictional','stock-point tag'],['Verify stock and','reorder limits','before requesting','more material.'],True),
 ('ladder','04  /  LADDER INSPECTION',['Scan the expected','asset tag'],['The matching tag','opens observations','for a separate','review.'],True)
]
for key,label,action,outcome,phone in chapters:
    frames=work/'frames'
    entries=[(frames/f'{key}-start.png',1.92)]+[(frames/f'{key}-move-{i}.png',0.08) for i in range(1,9)]+[(frames/f'{key}-click.png',0.40),(frames/f'{key}-result.png',4.12),(frames/f'{key}-result.png',0)]
    path=work/f'{key}.txt'
    concat_file(path,entries)
    inputs=['-f','concat','-safe',0,'-i',path]
    if phone:
        filters=[f'crop=430:510:0:0,scale=348:412,pad=800:450:432:18:{bg}',f'drawbox=x=27:y=149:w=42:h=4:color={accent}:t=fill',draw(label,27,40,21,blue,True),draw('FICTIONAL TRAINING DATA',27,405,18,blue,True)]
        for i,line in enumerate(action): filters.append(draw(line,27,179+i*43,34,bold=True,after=before))
        for i,line in enumerate(outcome): filters.append(draw(line,27,179+i*42,32,bold=True,after=after))
    else:
        filters=[f'scale=680:368,pad=800:450:60:0:{bg}',f'drawbox=x=24:y=382:w=5:h=48:color={accent}:t=fill',draw(label,40,377,20,blue,True),draw(action,40,404,27,bold=True,after=before),draw(outcome,40,404,26,bold=True,after=after)]
    if phone:
        clip(key,inputs,','.join(filters),7)
    else:
        clip(key,inputs,','.join(filters),2.95)
        # Cut to a tighter evidence insert instead of panning through unrelated UI.
        crop='crop=900:386:50:52' if key=='decision' else 'crop=950:372:25:72'
        evidence=[crop,f'scale=760:315,pad=800:450:20:30:{bg}',
          f'drawbox=x=24:y=374:w=5:h=53:color={accent}:t=fill',
          draw('RESULT  /  '+label[6:],40,370,21,blue,True),draw(outcome,40,405,26,bold=True)]
        clip(key+'-evidence',['-loop','1','-i',frames/f'{key}-result.png'],','.join(evidence),4.05)
clip('network',['-ss',5.65,'-i',root/'assets/showcase/living-plant-preview.mp4'],
     f'scale=672:378,pad=800:450:64:0:{bg},drawbox=x=22:y=390:w=5:h=38:color={accent}:t=fill,'
     +draw('THREE SITES. ONE OPERATING PICTURE.',40,384,27,bold=True)+','
     +draw('Choose Play Aster Works Living Plant to run the full shift.',40,420,20,blue),7.80)
listing=work/'concat.txt'
concat_file(listing,[(work/f'{name}.mp4',0) for name in ['plant','decision','decision-evidence','bi','bi-evidence','kanban','ladder','network']])
run(['-f','concat','-safe',0,'-i',listing,'-c','copy','-movflags','+faststart',root/'assets/showcase/portfolio-demo-reel.mp4'])
