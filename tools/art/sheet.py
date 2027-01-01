import sys,json
from PIL import Image,ImageDraw
ids=sys.argv[2].split(',');cols=int(sys.argv[3]) if len(sys.argv)>3 else 5;s=float(sys.argv[4]) if len(sys.argv)>4 else 1
cw,ch=int(400*s),int(330*s);rows=-(-len(ids)//cols)
im=Image.new('RGB',(cols*cw,rows*ch),(176,168,128));d=ImageDraw.Draw(im)
for i,k in enumerate(ids):
    a=Image.open(f'out/{k}.webp').convert('RGBA');q=min((cw-6)/a.width,(ch-20)/a.height,s if s<1 else 1);a=a.resize((int(a.width*q),int(a.height*q)),Image.LANCZOS)
    x,y=i%cols*cw,i//cols*ch;im.paste(a,(x+(cw-a.width)//2,y+ch-a.height-14),a);d.text((x+4,y+ch-12),k,fill=(40,30,20))
im.save(sys.argv[1])
