'use strict';
const Wear=(()=>{
 const parts=[
  ['cap','棒球帽','头部',drawCap,[45,55,0]],
  ['beanie','针织帽','头部',drawBeanie,[44,50,0]],
  ['brim','宽檐帽','头部',drawBrim,[47,58,52],'阴影深浅'],
  ['medical','立体口罩','口鼻',drawDailyMask,[50,50,0]],
  ['pleat','折褶口罩','口鼻',drawMask,[44,100,23],'织物厚度'],
  ['scarf','羊毛围巾','颈部',drawScarf,[39,50,0]],
  ['wire','钛丝圆镜','眼部',drawTitanium],
  ['acetate','琥珀方镜','眼部',drawAcetate],
  ['shades','深茶墨镜','眼部',drawShades],
  ['glass','竖纹镜片','眼部',drawLens,[50,72,0],'折射强度'],
  ['phones','头戴耳机','耳侧',drawPhones],
  ['studs','珍珠耳坠','耳垂',drawStuds]
 ];
 const tools=parts.map(([id,name,zone,render,initial=[50,50,0],second='尺寸'])=>({id,name,zone,render,
   params:['上下位置',second,'倾斜方向'].map((name,j)=>({id:['height','amount','tilt'][j],name,min:j===2?-100:0,max:100,init:initial[j]}))}));
 const find=id=>tools.find(t=>t.id===id);
 function item(id,over={}){
   const t=find(id);
   return {id,zone:t.zone,values:{...Object.fromEntries(t.params.map(p=>[p.id,p.init])),...over}}
 }
 const canvas=(s=1)=>{const c=document.createElement('canvas');c.width=540*s;c.height=720*s;return c};
 function paint(src,pts,o,s=1){
   const t=find(o.id),layer=canvas(s),g=layer.getContext('2d');g.scale(s,s);
   const mask=t.render(g,src,pts,Object.fromEntries(t.params.map(p=>[p.id,(o.values[p.id]??p.init)/100])));
   return {layer,mask}
 }
 function apply(r,cache=[],scale=1){
   const union=canvas(),u=union.getContext('2d'),final=canvas(scale),g=final.getContext('2d');
   g.imageSmoothingQuality='high';g.drawImage(r.face,0,0,final.width,final.height);
   r.slices=[];r.masks=[];
   for(const [i,o] of r.items.entries()){
     const key=JSON.stringify(o)+'/'+scale;
     if(cache[i]?.key!==key||cache[i].source!==r.face)cache[i]={key,source:r.face,...paint(r.face,r.pts,o,scale)};
     const {layer,mask}=cache[i];r.slices.push(layer);r.masks.push(mask);
     g.drawImage(layer,0,0);u.drawImage(mask,0,0);
   }
   cache.length=r.items.length;r.final=final;r.matte=union;
   r.occluded=0;r.cutAlpha=null;
   if(r.items.length){
    const d=u.getImageData(0,0,540,720).data,a=new Uint8Array(d.length/4);
    let sum=0;for(let j=0;j<a.length;j++)sum+=a[j]=d[4*j+3];
    r.cutAlpha=a;r.occluded=100*sum/(255*a.length);
   }
   return r
 }
 return {tools,find,item,paint,apply,canvas}
})();
