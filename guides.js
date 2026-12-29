/* Initial handles for the 540 x 720 mirror. Constrained contrast search near
   the on-screen guides only. No image leaves the page or is kept here. */
const Guides=(()=>{
 const W=540,H=720,S=W+1,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const fallback=()=>({L:[180,288],R:[360,288],N:[270,390],M:[270,484],A:[90,384],B:[450,384],C:[270,590]});
 function estimate(canvas){
  if(!canvas||canvas.width!==W||canvas.height!==H)return fallback();
  let raw;
  try{raw=canvas.getContext('2d').getImageData(0,0,W,H).data}catch{return fallback()}
  const lum=new Float64Array(S*(H+1)),red=new Float64Array(lum.length);
  for(let y=1,k=0;y<=H;y++){
   let l=0,r=0;
   for(let x=1,i=y*S+1;x<=W;x++,i++,k+=4){
    l+=.27*raw[k]+.61*raw[k+1]+.12*raw[k+2];r+=raw[k]-raw[k+1];
    lum[i]=lum[i-S]+l;red[i]=red[i-S]+r
   }
  }
  function mean(x,y,w,h,t=lum){
   const a=clamp(Math.round(x-w),0,W-1),b=clamp(Math.round(x+w),a+1,W);
   const u=clamp(Math.round(y-h),0,H-1),v=clamp(Math.round(y+h),u+1,H);
   return (t[v*S+b]-t[u*S+b]-t[v*S+a]+t[u*S+a])/((v-u)*(b-a))
  }
  // Two small dark patches with lighter neighbours on both sides.
  function candidates(mid){
   const peaks=[];
   for(let y=222;y<=354;y+=3)for(let x=mid-84;x<=mid+84;x+=3){
    let s=0;
    for(const q of [0.70,1]){
     const c=mean(x,y,8*q,7*q),left=mean(x-21*q,y,5*q,5*q)-c,right=mean(x+21*q,y,5*q,5*q)-c;
     const cheek=mean(x,y+31*q,25*q,12*q)-c,up=mean(x,y-20*q,15*q,7*q)-c;
     if(cheek>5&&Math.min(left,right)>2)s=Math.max(s,.55*Math.min(left,right)+.18*Math.max(left,right)+.24*cheek+.15*up);
    }
    if(s>10)peaks.push({x,y,s})
   }
   peaks.sort((a,b)=>b.s-a.s);
   const choices=[];
   for(const p of peaks){
    if(!choices.some(q=>Math.abs(p.x-q.x)<13&&Math.abs(p.y-q.y)<10))choices.push(p);
    if(choices.length===30)break
   }
   return choices
  }
  const left=candidates(180),right=candidates(360);
  let pair,best=0;
  for(const l of left)for(const r of right){
    const dx=r.x-l.x,dy=r.y-l.y,cx=(l.x+r.x)/2,cy=(l.y+r.y)/2;
    if(dx<105||dx>222||Math.abs(dy)>.19*dx||Math.abs(cx-270)>65)continue;
    const prior=((cx-270)/122)**2+((cy-288)/102)**2+((dx-162)/168)**2+(dy/35)**2;
    // A true pair tends to share a light bridge and a centred nose.
    const patch=(u,v,w=.058,h=.046)=>mean(cx+u*dx-v*dy,cy+v*dx+u*dy,w*dx,h*dx);
    const dark=(patch(-.5,0)+patch(.5,0))/2;
    const inner=Math.min(patch(-.372,0),patch(.372,0));
    const outer=Math.min(patch(-.63,0),patch(.63,0));
    const shaft=(patch(0,.46)+patch(0,.23))/2;
    const sides=(patch(-.152,.46)+patch(.152,.46))/2;
    let valley=0;
    for(const v of [.56,.62,.68,.74,.8])valley=Math.max(valley,Math.min(patch(0,v-.127,.15),patch(0,v+.13,.15))-patch(0,v,.15,.035));
    const shape=.18*(inner+outer-2*dark)+.18*(shaft-dark)+.45*(shaft-sides)+.47*valley;
    const score=(.44*Math.min(l.s,r.s)+.14*Math.max(l.s,r.s)+shape)/(1+.66*prior);
    if(score>best){best=score;pair={l,r,dx,dy,cx,cy}}
  }
  if(best<14)return fallback();
  const {l,r,dx,dy,cx,cy}=pair;
  const point=(u,v)=>[clamp(Math.round(cx+u*dx-v*dy),0,W-1),clamp(Math.round(cy+v*dx+u*dy),0,H-1)];
  const value=(u,v,w,h,t)=>mean(...point(u,v),w*dx,h*dx,t);
  // Match the dark nostril band and the mouth line separately.
  let n=.59,m=1.12,ns=5,ms=4;
  for(let j=54;j<=82;j++){
    const v=j/100;
    const s=(value(0,v-.115,.18,.04)+value(0,v+.09,.18,.03))/2-value(0,v,.18,.027)-((v-.69)*25)**2;
    if(s>ns){ns=s;n=v-.094}
  }
  for(let j=90;j<=131;j++){
    const v=j/100;
    const s=.46*value(0,v-.14,.235,.04)+.54*value(0,v+.17,.235,.05)-value(0,v,.235,.033)
        +.6*(value(0,v,.24,.09,red)-value(0,v+.23,.24,.07,red))-((v-(.56+n*.9))*28)**2;
    if(s>ms){ms=s;m=v}
  }
  const height=clamp(1.785+(m-1.12)*.32,1.56,1.99),width=clamp(1.054+(m-1.12)*.28,.99,1.15);
  return {L:[l.x,l.y-3],R:[r.x,r.y-3],N:point(0,n),M:point(0,m),A:point(-width,.55),B:point(width,.55),C:point(0,height)}
 }
 return {estimate}
})();

