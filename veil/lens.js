/* A ribbed optical screen. Work in its tangent plane, then project back to
   the calibrated portrait. The analytical mask records footprint, not opacity. */
function drawLens(ctx,src,pts,v={}) {
  const {L,R,A,B,M}=pts;
  const min=Math.min,max=Math.max,abs=Math.abs;
  const clamp=t=>max(0,min(1,t));
  const height=clamp(v.height??.5), amount=clamp(v.amount??.65), tilt=max(-1,min(1,v.tilt??0));
  const span=Math.hypot(R[0]-L[0],R[1]-L[1]), eyeX=(L[0]+R[0])*.5, eyeY=(L[1]+R[1])*.5;
  const t=max(0,2*height-1),cx=eyeX+(M[0]-eyeX)*t,cy=eyeY+(M[1]-eyeY)*t+min(0,2*height-1)*span*.278;
  const radius=max(1.05*span,.57*(B[0]-A[0]))*(1-.095*t*t), high=.338*span;
  const angle=Math.atan2(R[1]-L[1],R[0]-L[0])+tilt*.32;
  const cs=Math.cos(angle),sn=Math.sin(angle),scale=Math.min(3,Math.max(1,Math.round(ctx.getTransform().a)||2));
  function canvas(w,h) {
    const c=typeof document==='undefined'?new src.constructor(w,h):document.createElement('canvas');
    c.width=w;c.height=h;return c
  }
  const mask=canvas(540,720),mk=mask.getContext('2d');
  const w=Math.ceil(2*radius*scale)+4,h=Math.ceil(2*high*scale)+4;
  const lens=canvas(w,h),g=lens.getContext('2d'),im=g.createImageData(w,h),pix=im.data;
  const photo=src.getContext('2d').getImageData(0,0,540,720).data;
  // A smooth variable thickness visor, neatly eased at the temples.
  function outline(a) {
    const u=a*a,s=Math.sqrt(max(0,1-u*u*u*u*u));
    const top=-high*(.96-.09*u)*s;
    const bot=high*(.93+.12*u-.24*u*u-.145*Math.exp(-u*23))*s;
    const mid=-high*.1*u;
    return [top+mid,bot+mid]
  }
  const segments=120;
  function profile(p){
    p.beginPath();
    for(let i=0;i<=segments;i++){
      const a=2*i/segments-1;
      p.lineTo(a*radius,outline(a)[0]);
    }
    for(let i=segments;i>=0;i--){
      const a=2*i/segments-1;
      p.lineTo(a*radius,outline(a)[1]);
    }
    p.closePath();
  }
  mk.translate(cx,cy);mk.rotate(angle);profile(mk);mk.fillStyle='#fff';mk.fill();mk.resetTransform();
  // Bilinear sampling of the source through the optical grooves.
  function rgb(x,y,c) {
    x=min(538.999,max(0,x));y=min(718.999,max(0,y));
    const ix=x|0,iy=y|0,i=4*(ix+540*iy)+c,dx=x-ix,dy=y-iy;
    return ((1-dx)*photo[i]+dx*photo[i+4])*(1-dy)+((1-dx)*photo[i+2160]+dx*photo[i+2164])*dy
  }
  const sq=x=>x*x,gauss=x=>1/(1+x*x*(1+.5*x*x)),strength=(.006+.18*amount)*span;
  for(let ix=0;ix<w;ix++){
    const x=(ix+.5-w*.5)/scale,U=x/radius,uu=U*U;
    if(uu>=1)continue;
    const [top,bot]=outline(U),edgeX=(radius-abs(x))*.83;
    const arc=10.5*U+1.95*U*uu;
    const bright=gauss((U+.56)*6.5)+.6*gauss((U-.69)*9)+.28*gauss((U-.2)*5);
    const soft=1/(1+uu*3);
    for(let iy=max(0,Math.floor(h*.5+top*scale));iy<min(h,h*.5+bot*scale);iy++){
      const y=(iy+.5-h*.5)/scale,V=y/high,k=(ix+iy*w)*4;
      const edge=min(y-top,bot-y,edgeX);
      if(edge<0)continue;
      // The cylindrical flutes compress near the sides of the wrapped sheet.
      const ph=arc*(1+.018*V*V-.012*V)-.17*V+.12*V*V-.12;
      const f=(ph-Math.round(ph))*2;
      const slope=f*(.7+.3*f*f);
      const rim=gauss(edge*.295);
      const dx=strength*(slope*(1-.28*uu)-.31*U)-span*.102*rim*U;
      const dy=strength*(.06*slope-.165*V+.045*U)+span*.068*rim*V;
      const px=cx+cs*(x+dx)-sn*(y+dy),py=cy+sn*(x+dx)+cs*(y+dy);
      const shift=.014*dx+.42*rim;
      const r=rgb(px+shift,py,0),gg=rgb(px,py,1),b=rgb(px-shift,py,2);
      // Studio reflections: a tall key, a narrow back light and soft reflected sky.
      const glint=gauss((f+.735+.11*U-.03*V)*28)*(.11+.62*bright)*(.86-.23*V);
      const sheen=gauss((f+.53+.14*U-.055*V)*5)*(.08+.20*bright);
      const fine=gauss((f-.925)*30)*(.135+.14*bright);
      const streak=gauss((V+.74+.17*U+.06*slope)*13)*(.034+.082*bright);
      const key=gauss((U+.57+.038*V-.032*slope)*19)*.18+gauss((U-.68+.061*V+.038*slope)*23)*.12;
      const light=clamp(glint+sheen+fine+streak+key+rim*(.18+.19*bright)+.04+.04*V*V);
      const trans=(.88+.082*soft-.12*amount-.26*gauss((f-.74)*7)-.18*rim-.08*slope)*(.945+.07*V);
      const tint=4+6*amount;
      pix[k]=(1-light)*(r*trans*.92+tint*.20)+light*231;
      pix[k+1]=(1-light)*(gg*trans+tint*.82)+light*245;
      pix[k+2]=(1-light)*(b*trans*1.04+tint)+light*249;
      pix[k+3]=255*clamp(.5+edge*scale)
    }
  }
  g.putImageData(im,0,0);
  ctx.save();ctx.translate(cx,cy);ctx.rotate(angle);
  profile(ctx);
  ctx.save();
  ctx.shadowColor='rgba(17,13,15,.46)';ctx.shadowBlur=scale*9;ctx.shadowOffsetX=scale*-3;ctx.shadowOffsetY=scale*9;
  ctx.fillStyle='#151316';ctx.fill();
  ctx.restore();
  ctx.drawImage(lens,-w/(2*scale),-h/(2*scale),w/scale,h/scale);
  ctx.lineJoin='round';ctx.lineWidth=2.8;ctx.strokeStyle='rgba(13,25,27,.72)';ctx.stroke();
  const rim=ctx.createLinearGradient(-radius,-high,radius,high);
  for(const [n,c] of [[0,'#8c9e9f'],[.12,'#d6e2e5'],[.19,'#ffffff'],[.29,'#758586'],[.51,'#d0dbd9'],[.69,'#5d6b6e'],[.82,'#f8ffff'],[.95,'#8da0a7'],[1,'#daf6f8']])rim.addColorStop(n,c);
  ctx.strokeStyle=rim;ctx.lineWidth=1.13;ctx.stroke();
  ctx.scale(.987,.963);profile(ctx);ctx.lineWidth=.55;ctx.strokeStyle='rgba(244,253,255,.66)';ctx.stroke();
  ctx.restore();
  return mask;
}
