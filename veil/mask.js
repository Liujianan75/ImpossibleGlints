// Pin-tucked silk. Pleat normals and the weave are evaluated in face coordinates.
function drawMask(ctx,src,pts,v) {
 const {L,R,N,M,C,A,B}=pts;
 const H=v.height??.5,T=v.tilt??0,V=v.amount??.93;
 const cv=(w=540,h=720)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
 const mask=cv(),km=mask.getContext('2d'),layer=cv(1080,1440),g=layer.getContext('2d');
 const clamp=(x)=>Math.max(0,Math.min(1,x)),sat=x=>Math.max(0,Math.min(255,x)),sq=x=>x*x;
 const center=N[0],W=(B[0]-A[0])*.528,eyeY=(L[1]+R[1])*.5,chin=C[1]+16,dy=N[1]-eyeY;
 const q=clamp(2*H-1),z=clamp(1-2*H),slope=T*31+(R[1]-L[1])*.9;
 const top=N[1]-.40*dy-z*.29*dy +q*(M[1]+33-N[1]+.40*dy);
 const side=N[1]-.28*dy-z*.19*dy+q*.65*(M[1]-N[1]);
 const xRadius=W*(1-.13*q);
 function ends(u) {
  const a=Math.abs(u);
  const shoulder=side+(q*18+3)*(1-a)+slope*u+7*u;
  const lower=chin-(chin-side-61-14*u-.7*slope*u)*a**2.57;
  const peak=top+(shoulder-top)*(1-Math.exp(-9.4*u*u*(1-q*q)-2.95*q*q*u*u*u*u))+(25*(1-q)+12*q)*(1.1+.48*u)*Math.sin(Math.PI*a)**2;
  return [Math.min(peak,lower-23),lower];
 }
 const img=g.createImageData(1080,1440),d=img.data;
 const alpha=.16+.84*Math.pow(V,.6);
 const left=Math.max(0,Math.floor((center-xRadius-2)*2)),right=Math.min(1080,Math.ceil((center+xRadius+2)*2));
 const px=x=>Math.max(0,Math.min(1440,Math.floor(x*2)));
 let seed=456231;
 for(let i=left;i<right;i++){
  const x=(i+.25)*.5,u=(x-center)/xRadius,a=Math.abs(u);
  if(a>=1)continue;
  const [y0,y1]=ends(u),span=y1-y0,curvature=Math.asin(.975*u),
      col=curvature*10.1,falloff=Math.pow(a,2.6),
      sheen=37*Math.exp(-sq((u-.19)*3.9)) + 10*Math.exp(-sq((u+.39)*5))-76*falloff+25*u+2,
      grainX=Math.sin(x*5.26);
  for(let j=px(y0-7),end=px(y1+5);j<end;j++){
    const y=j*.5,t=(y-y0)/span,
      phase=col+(u+.63)*(t*7.5+t*t*2.8)+.2*Math.sin(t*4+u*5)+.22*Math.sin(2.1*u+t*1.7),
      f=phase-Math.floor(phase), valley=(.54+.04*Math.sin(phase*.72)),
      fold=f<valley?f/valley:(1-f)/(1-valley);
    const edge=Math.min(y-y0-5*(fold-.42),y1-y-3*(fold-.5),(1-a)*xRadius-(3.3+7.4*t)*Math.abs(t-.24));
    if(edge<0) continue;
    const crest=1-fold,
          depth=clamp((fold-.8)*5),
          glow=clamp((u+.54)*.76),
          band=f<valley?8+26*glow-35*fold:-15-56*fold+26*(1-glow),
          spine=38*Math.exp(-sq(crest*12))-26*depth,
          turn=5*Math.sin(phase*1.8)+4*Math.cos(phase*.63);
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    const noise=((seed/4294967296)-.5)*11+grainX*2.3+2.5*Math.sin(y*5.2+.45*phase);
    let l=205+sheen-58*t*t*t-17*sq(2*t-1)+noise+band+.4*turn+16*Math.exp(-sq(fold*9))+spine;
    l-=15*clamp((1-edge*.31)) + 14*clamp((1-edge*1.4));
    l+=14*Math.exp(-sq((edge-1.25)*2.25));
    l+=8*Math.exp(-sq((t-.21)*7));
    const k=(i+1080*j)*4;
    l=l>240?240+14.5*(1-Math.exp((240-l)*.081)):l;
    d[k]=sat(l+5); d[k+1]=sat(l-1.2);d[k+2]=sat(l-14+6.2*(l/255)**4);d[k+3]=255*clamp(edge*2.5);
  }
 }
 g.putImageData(img,0,0);
 ctx.save();km.save();
 const transform=ctx.getTransform?.(),sc=transform?transform.a:2;
 for(const sideSign of [-1,1]){
   const outer=sideSign<0?A:B;
   const earX=outer[0]+sideSign*W*.081,earY=eyeY-.03*dy;
   const ua=.95*sideSign,xx=center+xRadius*ua,[y0,y1]=ends(ua);
   const trail=(c)=>{
     c.beginPath();c.moveTo(xx,y0+10);
     c.bezierCurveTo(earX-sideSign*5,y0-8,earX+sideSign*1,earY+4,earX+sideSign*1,earY);
     c.lineTo(earX-sideSign*2,outer[1]-.12*dy);
     c.quadraticCurveTo(earX-sideSign*4,y1-25,xx-sideSign*6,y1-11);
   };
   trail(km);km.strokeStyle='white';km.lineWidth=2.5;km.stroke();
   trail(ctx);ctx.shadowColor='rgba(20,9,6,.56)';ctx.shadowBlur=3*sc;ctx.shadowOffsetY=2*sc;
   ctx.globalAlpha=.69*alpha;ctx.strokeStyle='#786c5a';ctx.lineWidth=2.75;ctx.stroke();
   ctx.lineJoin='round';ctx.shadowColor='transparent';ctx.strokeStyle='#f1e6d3';ctx.lineWidth=1.45;ctx.stroke();
 }
 km.drawImage(layer,0,0,540,720);km.globalCompositeOperation='source-in';km.fillStyle='#fff';km.fillRect(0,0,540,720);
 ctx.globalAlpha=alpha;
 ctx.shadowColor='rgba(20,8,3,.62)';ctx.shadowBlur=11*sc;ctx.shadowOffsetX=-3*sc;ctx.shadowOffsetY=3*sc;
 ctx.drawImage(layer,0,0,540,720);
 km.restore();ctx.restore();
 return mask;
}
