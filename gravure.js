/* Copperplate: fixed, continuous ink density. Linework follows the measured change fields.
   Displacement is expressed in pixels on a 540 x 720 source. Cosmetics use the
   geometry-matched normalized RGB difference computed in Beauty.render. */
const Gravure=(()=>{
const W=540,H=720,N=W*H,cache=new WeakMap(),abs=Math.abs,min=Math.min,max=Math.max;
const clip=x=>x<0?0:x>1?1:x;
const smooth=v=>(v=clip(v),v*v*(3-2*v));
const fold=x=>abs(x-Math.round(x));
const lookup=(a,i,j,x,y)=>a[i]+(a[i+1]-a[i])*x+(a[j]-a[i]+(a[j+1]-a[j]-a[i+1]+a[i])*x)*y;
function blur(a,d){
 const t=new Float32Array(N),r=new Float32Array(N);
 for(let y=0;y<H;y++){
 let sum=0;const o=y*W;
 for(let i=0;i<=d;i++)sum+=a[o+i];
 for(let x=0;x<W;x++){
 if(x>d)sum-=a[o+x-d-1];if(x&&x+d<W)sum+=a[o+x+d];
 t[o+x]=sum/(min(x,d)+min(W-1-x,d)+1)
 }}
 for(let x=0;x<W;x++){
 let sum=0;
 for(let i=0;i<=d;i++)sum+=t[x+i*W];
 for(let y=0,i=x;y<H;y++,i+=W){
 if(y>d)sum-=t[i-(d+1)*W];if(y&&y+d<H)sum+=t[i+d*W];
 r[i]=sum/(min(y,d)+min(H-1-y,d)+1)
 }}
 return r
}
function prepare(r){
 const {base,pts:p}=r;if(cache.has(base))return cache.get(base);
 const cx=(p.L[0]+p.R[0])/2,cy=(p.L[1]+p.R[1])/2,fw=max(68,(p.B[0]-p.A[0])*.53),fh=max(80,p.C[1]-cy),cs=cy+.077*fh;
 const src=base.getContext('2d').getImageData(0,0,W,H).data,L=new Float32Array(N),edge=new Float32Array(N);
 const hist=new Int32Array(256);let total=0;
 for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){
 const v=L[i]=(src[i*4]*.25+src[i*4+1]*.64+src[i*4+2]*.11+.5)|0;
 const q=((x-cx)/fw)**2+((y-cs)/fh)**2;
 if(q<.65){hist[v]++;total++}
 const h=(y-cs)/fh,radial=Math.sqrt(q);
 const vignette=smooth((1.33-radial)/.45)*smooth((1.06-h)/.14);
 const jaw=smooth((1.37-h)/.54)*smooth((.92-abs(x-cx)/fw)/.43)*smooth((h-.54)*4)*.64;
 edge[i]=max(vignette,jaw)*smooth((y+4)/34)*smooth((H-y)/63);
 }
 function pc(f){let sum=0;for(let i=0;i<256;i++)if((sum+=hist[i])>=total*f)return i;return 255}
 const low=pc(.035)*.57,high=max(low+40,pc(.985)*1.105);
 for(let i=0;i<N;i++)L[i]=clip((L[i]-low)/(high-low));
 const fine=blur(L,2),coarse=blur(blur(fine,9),6),key=new Float32Array(N),depth=new Float32Array(N);
 for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){
 const u=(x-cx)/fw,v=(y-cy)/fh,d=coarse[i],l=L[i],f=fine[i];
 key[i]=clip((1-l)*.88+(f-l)*.72+(d-f)*.36-.032);
 depth[i]=(.26*u*u-.08)*fh*(.32-v*.50)+4.9*d+2*f+3.2*Math.sin(x*.024+y*.009);
 }
 const record={key,depth,edge};cache.set(base,record);return record
}
// Optically soften the ground under the coloured cuts. Contour gradients control
// their width, so that steep changes do not become dense, solid bands of ink.
function contour(phase,slope,width,scale){
 const spread=min(.234,width*slope+.007);
 const aa=.009+slope*.93/scale;
 const edge=clip(.5+(spread-fold(phase))/aa);
 return edge*smooth(slope*84)*smooth((.52-slope/scale)*4.8)
}
function print(r,kind,scale=1,split=null){
 const c=document.createElement('canvas');const w=c.width=W*scale,h=c.height=H*scale,g=c.getContext('2d'),img=g.createImageData(w,h),rgb=img.data;
 let blueOut,redOut;
 if(split){blueOut=g.createImageData(w,h);redOut=g.createImageData(w,h)}
 const {key,depth,edge}=prepare(r),separate=r.traceOnly,blue=kind!=='makeup',red=kind!=='warp';

 const D=r.field,C=r.coverage,ux=r.dx,uy=r.dy;
 // Only the relief lines use a low-pass field. Tint is measured per pixel.
 const relief=red&&C&&C.some(v=>v>0)?blur(blur(blur(C,5),5),4):null;
 let seed=81425;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const aa=.32/scale;
 for(let Y=0,k=0;Y<h;Y++){
 const y=min(718.9999,Y/scale),iy=y|0,b=y-iy,roll=(rnd()-.5)*1.42;
 for(let X=0;X<w;X++,k+=4){
 const x=min(538.9999,X/scale),ix=x|0,a=x-ix,i=ix+iy*W,j=i+W;
 const n=rnd()-.5,dust=n*9+roll,jitter=(rnd()-.5)*.08;
 // Align every key impression to the final coordinates, including the cosmetic plate.
 let a0=a,b0=b,i0=i,j0=j;
 if(ux&&uy&&!separate){
 const sx=min(538.9999,max(0,x+lookup(ux,i,j,a,b))),sy=min(718.9999,max(0,y+lookup(uy,i,j,a,b)));
 a0=sx-(sx|0);b0=sy-(sy|0);i0=(sx|0)+W*(sy|0);j0=i0+W;
 }
 const face=separate?0:lookup(edge,i0,j0,a0,b0),tone=separate?0:lookup(key,i0,j0,a0,b0),bend=separate?0:lookup(depth,i0,j0,a0,b0);
 const push=blue&&D?lookup(D,i,j,a,b):0,beauty=red&&C?lookup(C,i,j,a,b):0;
 const z=push/(push+7.5),q=clip(beauty);
 // Variable-width burin cuts, with a second direction confined to shadows.
 const t=clip(tone+n*.072);
 const first=fold((y-.10*x+bend*.84+jitter)/3.22),cross=fold((x*.71+y*.65-bend*.56)/3.17);
 const a1=clip(.5+(.39*t-.016-first)/(aa*.95))*smooth(t*8);
 const a2=clip(.5+(.445*t-.141-cross)/aa)*smooth((t-.295)*4);
 const hatch=(.17*t+.76*a1+.57*a2*(1-.76*a1));
 const gray=face*clip(hatch+.08*t)*.86;
 const R=249-213*gray+dust,G=246-210*gray+dust,B=237-193*gray+dust;
 let blueInk=0,redInk=0,blueLift=0,redLift=0;
 if(z>0){
   const dx=ux?lookup(ux,i,j,a,b):0,dy=uy?lookup(uy,i,j,a,b):0;
   const grad=Math.hypot(D[i+1]-D[i],D[j]-D[i]);
   const level=push*.94;
   const line=contour(level,grad*.94,.46,scale);
   const hair=contour(level+.5,grad*.94,.19,scale);
   // Deflect the blue cutting tool by the actual two components of the pull.
   const phase=(.92*y+.177*x+1.78*dy+1.98*dx+.49*bend+.89*push)/4.65;
   const blade=clip(.5+(.057+.226*z-fold(phase+jitter*.16))/(aa*.76));
   const force=clip(z*2.6);
   blueInk=clip(z*(.491+1.02*blade+.163*n)+force*(.182*blade+.446*line+.097*hair));
   blueLift=z*.535;
 }
 if(q>0&&relief){
   const avg=lookup(relief,i,j,a,b);
   const grad=Math.hypot(relief[i+1]-relief[i],relief[j]-relief[i]);
   const level=avg*16.25;
   const line=contour(level,16.25*grad,.465,scale);
   // Vermilion aquatint: a staggered screen beneath the engraved level lines.
   const u=(x*.925+y*.38)/3.93+avg*2.12+n*.106,v=(y*.925-x*.38)/3.93-avg*.83;
   const sx=fold(u+.5*(Math.round(v)&1)),sy=fold(v);
   const mark=clip(.5+(.172+.375*q-Math.sqrt(sx*sx+sy*sy))/(aa*.79));
   const force=clip(q*3.74);
   const hair=contour(level+.5,16.25*grad,.207,scale);
   const grain=clip(.5+(.055+.032*q-fold((x*.68-y*.75+bend*.27+avg*9)/2.95))/(aa*.92));
   redInk=clip(q*(.846+.41*mark+n*.434)+force*(.113*mark+.58*line+.073*grain+.122*hair));
   redLift=q*.68;
 }
 const rb=R+213*gray*blueLift,gb=G+210*gray*blueLift,bb=B+193*gray*blueLift;
 const rr=R+213*gray*redLift,gr=G+210*gray*redLift,br=B+193*gray*redLift;
 if(split){
   const db=blueOut.data,dr=redOut.data;
   db[k]=rb*(1-.97*blueInk);db[k+1]=gb*(1-.90*blueInk);db[k+2]=bb*(1-.362*blueInk);db[k+3]=255;
   dr[k]=rr*(1-.215*redInk);dr[k+1]=gr*(1-.94*redInk);dr[k+2]=br*(1-.98*redInk);dr[k+3]=255
 }
 const lift=gray*(blueLift+redLift-blueLift*redLift);
 rgb[k]=(R+213*lift)*(1-.97*blueInk)*(1-.215*redInk);
 rgb[k+1]=(G+210*lift)*(1-.90*blueInk)*(1-.94*redInk);
 rgb[k+2]=(B+193*lift)*(1-.362*blueInk)*(1-.98*redInk);
 rgb[k+3]=255
 }}
 if(split)for(const [name,pix] of [['warp',blueOut],['makeup',redOut]]){
   const res=document.createElement('canvas');res.width=w;res.height=h;res.getContext('2d').putImageData(pix,0,0);split[name]=res;
 }
 g.putImageData(img,0,0);
 return c
}
return {print,prepare}
})();
