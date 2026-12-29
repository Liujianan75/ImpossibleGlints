'use strict';
const Ink=(()=>{
 const paper='#f9f6ed';
 const style={name:'铜版',en:'Intaglio',paper,ink:'#222333',accent:'#a63725',
  warp:['#f9f6ed','#bcc6e6','#708aca','#304999','#0f2268'],makeup:['#f9f6ed','#f1beaa','#e47a5a','#c33522','#861924']};
 const styles={1:style};
 function complement(whole,mask,transparent=false){
   const c=Wear.canvas(whole.width/540),g=c.getContext('2d'),w=c.width,h=c.height;
   g.drawImage(whole,0,0);
   if(mask){
     g.globalCompositeOperation='destination-out';
     g.drawImage(mask,0,0,w,h)
   }
   if(!transparent){g.globalCompositeOperation='destination-over';g.fillStyle=paper;g.fillRect(0,0,w,h)}
   g.globalCompositeOperation='source-over';return c
 }
 function print(r,k,mode=1,scale=1){
   if(k==='warp'||k==='makeup')return Gravure.print(r,k,scale);
   const full=Gravure.print(r,'duo',scale);
   return k==='cut'&&r.items.length?complement(full,r.matte):full;
 }
 function apply(r,mode=1,scale=1){
   r.style=1;
   if(!r.whole||r.whole.width!==540*scale||r._printed!==r.field){
    r.whole=Gravure.print(r,'duo',scale,r);r._printed=r.field;
   }
   r.duo=r.whole;
   r.cut=r.items.length?complement(r.whole,r.matte):r.whole;
 }
 // Rigid eye alignment with one uniform scale. Only exposed ink, never hidden fragments, contributes.
 function overlay(rounds,scale=2){
   const c=Wear.canvas(scale),g=c.getContext('2d');
   g.fillStyle=paper;g.fillRect(0,0,c.width,c.height);
   for(const r of rounds){
    if(!r.items.length)continue;
    const {L,R}=r.pts,dist=Math.hypot(R[0]-L[0],R[1]-L[1]);
    const k=scale*176/Math.max(40,dist);
    const f=complement(r.whole,r.matte,true),b=f.getContext('2d');
    const a=b.getImageData(0,0,f.width,f.height),d=a.data;
    for(let i=0;i<d.length;i+=4)if(d[i+3]){
      d[i]*=255/249;d[i+1]*=255/246;d[i+2]*=255/237
    }
    b.putImageData(a,0,0);
    g.save();g.globalCompositeOperation='multiply';g.globalAlpha=Math.min(.8,1.52/Math.max(1,rounds.filter(z=>z.items.length).length));
    g.translate(270*scale,290*scale);g.rotate(-Math.atan2(R[1]-L[1],R[0]-L[0]));
    g.scale(k,k);g.translate(-(L[0]+R[0])/2,-(L[1]+R[1])/2);
    g.drawImage(f,0,0,540,720);g.restore();
   }
   return c
 }
 return {styles,style,apply,print,complement,overlay}
})();
