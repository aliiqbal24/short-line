/* Layered cut-paper landscapes at CSS-pixel scale, cached per station. */
function railway(canvas) {
 const context=canvas.getContext("2d"), background=document.createElement("canvas")
 let w=0,h=0,c,site,scale,ground,unit
 let still=matchMedia("(prefers-reduced-motion: reduce)").matches
 const rect=(x,y,a,b,f)=>{c.fillStyle=f;c.fillRect(x,y,a,b)}
 const disk=(x,y,r,f)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=f;c.fill()}
 const poly=(pts,f)=>{c.beginPath();for(const [x,y] of pts)c.lineTo(x,y);c.closePath();c.fillStyle=f;c.fill()}
 const line=(pts,f,n=1)=>{c.beginPath();for(const [x,y] of pts)c.lineTo(x,y);c.lineWidth=n;c.strokeStyle=f;c.stroke()}
 const dark="#123435",ivory="#fff3d6",red="#cc3f23",brass="#ffc15b"
 function tree(x,y,size,tone){
   rect(x-size*.028,y-size*.12,size*.056,size*.16,tone)
   for(let i=0;i<4;i++){
     const d=(i*.038+.09)*size,sy=y-size+i*size*.168
     poly([[x,sy],[x-d,sy+size*.38],[x,sy+size*.34],[x+d,sy+size*.38]],tone)
   }
 }
 function scenery(id) {
   w=canvas.clientWidth;h=canvas.clientHeight
   if(!w||!h)return
   site=id;scale=Math.min(devicePixelRatio,2)
   for(const obj of [canvas,background]){obj.width=Math.round(w*scale);obj.height=Math.round(h*scale)}
   c=background.getContext('2d');c.scale(scale,scale)
   const palettes=[
    ['#8dcac4','#ffdc9e','#e49a63','#b95a44','#427879','#226065'],
    ['#f4b37f','#ffe2a8','#e17a42','#ad4532','#954637','#68392f'],
    ['#a7c7d5','#e0e3c5','#719ab7','#49648b','#3b6378','#22465e']
   ]
   const [sky,light,peak,shadow,slope,pine]=palettes[id%3]
   let seed=18+id*347
   function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647}
   const g=c.createLinearGradient(0,0,0,h*.68)
   g.addColorStop(0,sky);g.addColorStop(1,light);rect(0,0,w,h,g)
   const sun=w*(.78-(id%3)*.055)
   disk(sun,h*.235,h*.13,ivory)
   for(let i=0;i<17;i++){
     let x=rnd()*w,y=(.09+rnd()*.33)*h
     rect(x,y,h*(.03+rnd()*.27),1+rnd()*3,'#fff3d67a')
   }
   for(let i=0;i<5;i++){
     let x=w*.53+i*h*.055,y=h*.177-h*.04*Math.sin(i)
     line([[x,y],[x+4,y+2],[x+9,y-1]],dark,1.2)
   }
   let span=Math.max(w*.44,h*.5)
   function mountain(x,y,b,sun,shade){
     let pts=[[x-b,y+b*.92],[x-b*.46,y+b*.43],[x-b*.38,y+b*.39],[x-b*.105,y+b*.14],[x,y],[x+b*.17,y+b*.18],[x+b*.22,y+b*.19],[x+b,y+b*.93],[x+b,h],[x-b,h]]
     poly(pts,sun)
     poly([pts[4],[x+b*.065,y+b*.224],[x+b*.027,y+b*.195],[x+b*.118,y+b*.43],[x-.06*b,y+.38*b],[x+b*.33,h],pts[8],pts[7],pts[6],pts[5]],shade)
     poly([[x-b*.215,y+b*.24],pts[3],pts[4],pts[5],pts[6],[x+b*.28,y+b*.246],[x+b*.16,y+b*.21],[x+b*.16,y+b*.26],[x+b*.036,y+b*.15],[x-b*.019,y+b*.24],[x-.06*b,y+.16*b]],ivory)
   }
   mountain(.24*w,.43*h,span*.78,peak,shadow)
   mountain(w*.96,.32*h,span,shadow,peak)
   mountain(w*(.59-(id%3)*.047),.28*h,span*.78,peak,shadow)
   for(let j=0;j<2;j++){
     const fill=[slope,pine][j],pts=[[0,h]]
     for(let x=0;x<=w+6;x+=5){
       let y=h*(.58+j*.115+.065*Math.sin(x/w*5+j*2+id*3)+rnd()*.03)
       pts.push([x,y])
       if(j&&rnd()>.43)tree(x,y+2,h*(.03+rnd()*.075),fill)
     }
     poly(pts.concat([[w,h]]),fill)
   }
   ground=.855*h
   unit=Math.min(1.6,h/278,w/338)
   const u=unit
   // A different watchhouse on each platform.
   c.save();c.translate(w*(.68+id%2*.085),ground-2);c.scale(u,u)
   const rooms=2+id%3
   rect(-15,-75,rooms*23+17,73,ivory);rect(-15,-75,12,74,red)
   rect(6,-99,10,25,dark)
   rect(-15,-73,rooms*23+17,6,'#c69068')
   poly([[-25,-74],[-10,-90],[rooms*23,-90],[rooms*23+15,-74]],dark)
   for(let k=0;k<rooms;k++){
     const x=4+k*21
     rect(x,-64,13,18,dark);rect(x+2,-62,9,14,brass)
     rect(x+6,-62,1,14,dark);rect(x+2,-57,10,1,dark)
   }
   rect(-18,-44,rooms*23+23,43,red)
   rect(-25,-46,rooms*23+37,6,dark)
   for(let k=0;k<rooms;k++){rect(3+20*k,-37,13,37,dark);rect(5+20*k,-34,9,11,brass)}
   disk(-6,-57,9,dark);disk(-6,-57,7,ivory);line([[-6,-62],[-6,-57],[-2,-55]],dark,1.4)
   c.restore()
   for(let i=0;i<13;i++){
     let x=i<8?rnd()*.22*w: w*(1-rnd()*.1)
     tree(x,ground,h*(.15+rnd()*.21),dark)
   }
   rect(0,ground,w,h-ground,dark)
   for(let i=0;i<w;i+=u*13) rect(i,ground+u*6,u*8,u*4,'#566255')
   rect(0,ground,w,u*2,ivory);rect(0,ground+3*u,w,u*2,'#a89767')
   for(let i=0;i<w;i+=u*48)rect(i,h-2*u,23*u,2*u,pine)
   c.globalAlpha=.054
   for(let i=0;i<w*h*.042;i++)rect(rnd()*w,rnd()*h,1,1,rnd()>.5?'#fff':'#000')
   c.globalAlpha=1
 }
 function wheel(x,r,t){
   disk(x,-r,r,dark);disk(x,-r,r-2,red)
   for(let j=0;j<4;j++){
     let a=Math.PI*j/4+t
     line([[x+(r-2)*Math.cos(a),-r+(r-2)*Math.sin(a)],[x-(r-2)*Math.cos(a),-r-(r-2)*Math.sin(a)]],dark,1)
   }
   disk(x,-r,2.5,ivory)
 }
 function engine(x,dir,clock,moving) {
    const t=clock/95
    c.save(); c.translate(x,ground); c.scale(unit*dir,unit)
    for(let i=0;i<9;i++){
      let phase=(clock/1600+i/9)%1
      c.globalAlpha=.84*(1-phase)
      disk(51-Math.pow(phase,1.35)*(moving?129:32)+3*Math.sin(phase*13),-58-phase*53,4+phase*12,ivory)
    }
    c.globalAlpha=1
    rect(-95,-17,171,6,dark)
    rect(-96,-50,69,34,dark);rect(-93,-47,63,28,red);rect(-99,-52,75,5,dark)
    rect(-75,-42,28,17,ivory);line([[-75,-42],[-61,-32],[-47,-42]],red,1.4)
    rect(0,-43,64,26,dark);rect(7,-41,53,19,red);rect(9,-40,51,3,brass)
    rect(17,-50,12,8,dark);disk(23,-49,6,brass)
    poly([[43,-58],[59,-58],[55,-41],[47,-41]],dark);rect(42,-60,18,4,red)
    rect(-18,-59,28,43,dark);rect(-15,-55,22,35,red)
    rect(-22,-61,36,5,dark);rect(-12,-53,15,13,dark);rect(-10,-51,11,9,brass)
    disk(64,-34,6,brass);disk(65,-34,3,ivory)
    poly([[70,-17],[79,-3],[70,-3],[63,-17]],red)
    const a=moving?t:0
    for(const [cx,r] of [[-83,7],[-40,7],[-6,11],[19,11],[48,8],[66,7]])wheel(cx,r,a)
    const dx=4*Math.cos(a),dy=4*Math.sin(a)
    line([[-6+dx,-11+dy],[19+dx,-11+dy],[41,-13]],brass,3)
    c.restore()
 }
 return function draw(id,trip,now,home){
   if(site!==id||w!==canvas.clientWidth||h!==canvas.clientHeight)scenery(id)
   if(!w||!h)return
   c=context;c.setTransform(scale,0,0,scale,0,0);c.drawImage(background,0,0,w,h)
   let x=.445*w,dir=1,moving=false
   if(trip){
     const i=trip.route.indexOf(id)
     if(i<0)return
     dir=trip.origin<trip.dest?1:-1
     let f=(now-trip.start)/trip.step
     f=Math.max(0,Math.min(trip.route.length-1,f))
     if(still)f=Math.round(f)
     x=w*(.5+dir*(f-i))
     moving=f>0&&f<trip.route.length-1
     if(x< -150*unit||x>w+150*unit)return
   } else if(!home)return
   engine(x,dir,still?0:now,moving)
 }
}
