import cairocffi as c
def rr(x,X,Y,W,H,r):
    import math
    x.new_sub_path(); x.arc(X+W-r,Y+r,r,-math.pi/2,0); x.arc(X+W-r,Y+H-r,r,0,math.pi/2); x.arc(X+r,Y+H-r,r,math.pi/2,math.pi); x.arc(X+r,Y+r,r,math.pi,1.5*math.pi); x.close_path()
def mark(x,S,scale=1.0,col=(1,1,1)):
    # The S from src/ui/Logo.tsx, in its 24-unit box, centred
    u=S/24*scale; o=(S-24*u)/2
    x.set_source_rgb(*col)
    for i in range(5):
        w=4.7 if i%2 else 12.6; X=5.7+12.6-4.7 if i==3 else 5.7
        rr(x,o+X*u,o+(3.55+i*3.6)*u,w*u,2.5*u,.9*u); x.fill()
def make(path,S,bg=(0,0,0),radius=0,scale=1.0,col=(1,1,1)):
    s=c.ImageSurface(c.FORMAT_ARGB32,S,S); x=c.Context(s)
    if bg is not None:
        x.set_source_rgb(*bg)
        if radius: rr(x,0,0,S,S,S*radius); x.fill()
        else: x.paint()
    mark(x,S,scale,col); s.write_to_png(path)
import os; R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); A=R+'/assets/'; P=R+'/public/'
make(A+'icon.png',1024,scale=.92)
make(A+'favicon.png',64,radius=.29,scale=1.08)
make(A+'splash-icon.png',1024,bg=None,col=(0,0,0))
make(A+'android-icon-foreground.png',1024,bg=None,scale=.72)
make(A+'android-icon-monochrome.png',1024,bg=None,scale=.72)
s=c.ImageSurface(c.FORMAT_ARGB32,1024,1024); x=c.Context(s); x.set_source_rgb(0,0,0); x.paint(); s.write_to_png(A+'android-icon-background.png')
make(P+'apple-touch-icon.png',180,scale=.92); make(P+'icon-192.png',192,scale=.92); make(P+'icon-512.png',512,scale=.92); make(P+'icon-maskable.png',512,scale=.8)
