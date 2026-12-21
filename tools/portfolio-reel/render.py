from pathlib import Path
import os, subprocess, sys
root=Path.cwd()
work=Path(sys.argv[1])
ff=Path(sys.argv[2])
font_directory=Path(os.environ['WINDIR'])/'Fonts'
def draw(s,x,y,size,color='white',bold=False):
    return f"drawtext=fontfile={'segoeuib.ttf' if bold else 'segoeui.ttf'}:text='{s}':x={x}:y={y}:fontsize={size}:fontcolor={color}"
def run(args):
    subprocess.run([str(ff),'-nostdin','-hide_banner','-loglevel','error','-y',*map(str,args)],cwd=font_directory,check=True)
def clip(name, inputs, filters, length):
    run([*inputs,'-vf',filters+',setsar=1,fps=20,format=yuv420p','-t',length,'-an','-c:v','libx264','-preset','medium','-crf',23,work/f'{name}.mp4'])
bar="drawbox=x=0:y=356:w=800:h=94:color=0x102639@0.95:t=fill"
clip('plant',['-i',root/'assets/showcase/living-plant-preview.mp4'],'scale=672:378,pad=800:450:64:0:0x102639,'+draw('01 / ASTER WORKS LIVING PLANT',26,384,27,bold=True)+','+draw('Run a shift across three fictional plants',26,420,20,'0xb8def5'),16.15)
clip('bi',['-loop','1','-i',work/'frames/bi.png'],'crop=1000:440:25:75,scale=760:334,pad=800:450:20:12:0x102639,'+bar+','+draw('02 / BUSINESS INTELLIGENCE',26,369,29,bold=True)+','+draw('Trace purchasing figures back to records',26,409,22,'0xb8def5'),4)
for name,num,title,lines in [('kanban',3,'QR KANBAN',['Match a stock point.','Check what can be','replenished.']),('ladder',4,'LADDER INSPECTION',['Verify the asset tag.','Record evidence for','independent review.'])]:
    filters='crop=434:516:308:114,scale=336:400,pad=800:450:443:25:0x102639'
    filters+=','+draw(f'0{num} / STAND-ALONE DEMO',28,62,22,'0xb8def5',True)+','+draw(title,28,114,34,bold=True)
    for i,line in enumerate(lines): filters+=','+draw(line,28,188+i*42,31)
    clip(name,['-loop','1','-i',work/f'frames/{name}.png'],filters,4)
listing=work/'concat.txt'
listing.write_text(''.join("file '"+str((work/f'{name}.mp4').as_posix())+"'\n" for name in ['plant','bi','kanban','ladder']),encoding='ascii')
run(['-f','concat','-safe',0,'-i',listing,'-c','copy','-movflags','+faststart',root/'assets/showcase/portfolio-demo-reel.mp4'])

