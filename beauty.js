/* All point, brush and displacement units are pixels on the 540 by 720 study canvas. */
const Beauty = (() => {
  'use strict';
  const W=540, H=720, count=W*H;
  // Swatch zero keeps the first edition's exact tinting formulas.
  const palettes={
    lipstick:['#CE3F5D','#A85343','#B92131','#742738','#D0786D','#922D8F','#24348D','#184E4D'],
    blush:['#F58F91','#E87744','#D88A71','#AE4662','#F171B1','#AC75E9','#4F9CDD','#45B697'],
    shadow:['#915E65','#C87942','#6C4132','#B54259','#633899','#186085','#148876','#20295B']
  };
  const paletteKeys=Object.keys(palettes);
  const tones=Object.fromEntries(paletteKeys.map(k=>[k,palettes[k].map(hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)))]));
  const specs=[
    [['slim','瘦脸'],['eyes','大眼'],['spacing','眼距'],['nose','鼻翼宽度'],['mouth','嘴宽'],['lips','丰唇'],['smile','嘴角'],['chin','下巴长度'],
     ['browLift','眉尾'],['canthus','眼尾'],['cheekbone','颧骨宽度'],['cupid','唇峰'],['bridge','鼻梁宽度'],['noseTip','鼻尖高度']],
    [['whiten','美白'],['smooth','磨皮'],['spot','淡斑'],['bright','亮眼'],['shadows','淡黑眼圈']],
    [['contour','修容阴影'],['highlight','立体提亮'],['blush','腮红'],['lipstick','唇色'],['shadow','眼影'],['brow','眉色'],['freckles','雀斑'],['pearl','珠光高光'],['gloss','水光唇']]
  ];
  const tools=specs.flatMap((list,g)=>list.map(([id,name])=>({id,name,group:['塑形','美化','彩妆'][g],min:g?0:-100,max:100})));
  const clamp=(x,min=0,max=1)=>x<min?min:x>max?max:x;
  const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
  const fall=q=>q>=1?0:(1-q)*(1-q);
  const arr=()=>new Float32Array(count);
  let styleKey='',cachedStyle=null;
  const defaults={L:[172,282],R:[364,282],N:[269,398],M:[268,490],A:[80,380],B:[456,380],C:[270,598]};
  let lastPixels=null, blurred=null, masks=null, lastKey='', lastPush='', pushX=null,pushY=null;
  // Separable running sums for two low pass filters. Skin smoothing retains fine grain.
  function box(src,r){
    const temp=new Float32Array(src.length), out=new Uint8ClampedArray(src.length),n=r*2+1;
    for(let y=0;y<H;y++){
      const start=y*W*4,limit=start+(W-1)*4;
      let a=0,b=0,c=0;
      for(let x=-r;x<=r;x++){const p=start+Math.max(0,x)*4;a+=src[p];b+=src[p+1];c+=src[p+2];}
      for(let i=start;i<=limit;i+=4){
        temp[i]=a/n;temp[i+1]=b/n;temp[i+2]=c/n;
        const u=Math.min(limit,i+4*(r+1)),v=Math.max(start,i-r*4);
        a+=src[u]-src[v];b+=src[u+1]-src[v+1];c+=src[u+2]-src[v+2];
      }
    }
    const row=4*W;
    for(let x=0;x<W;x++){
      const start=x*4,limit=start+(H-1)*row;
      let a=0,b=0,c=0;
      for(let y=-r;y<=r;y++){const p=start+Math.max(0,y)*row;a+=temp[p];b+=temp[p+1];c+=temp[p+2];}
      for(let i=start;i<=limit;i+=row){
        out[i]=a/n;out[i+1]=b/n;out[i+2]=c/n;
        const u=Math.min(limit,i+row*(r+1)),v=Math.max(start,i-r*row);
        a+=temp[u]-temp[v];b+=temp[u+1]-temp[v+1];c+=temp[u+2]-temp[v+2];
      }
    }
    return out;
  }
  function prepare(base){
    const raw=base.getContext('2d',{willReadFrequently:true}).getImageData(0,0,W,H).data;
    const px=new Uint32Array(raw.buffer,raw.byteOffset,count);
    let changed=!lastPixels;
    if(!changed)for(let i=0;i<count;i++)if(px[i]!==lastPixels[i]){changed=true;break;}
    if(changed){
      lastPixels=px;cachedStyle=null;blurred=null;masks=null;
    }
    return raw;
  }
  function coords(pts){
    const dx=pts.R[0]-pts.L[0],dy=pts.R[1]-pts.L[1],d=Math.hypot(dx,dy)||1;
    const s=clamp(d/192,.32,2.15),co=d>1?dx/d:1,si=d>1?dy/d:0;
    const cx=(pts.R[0]+pts.L[0])*.5,cy=(pts.R[1]+pts.L[1])*.5;
    const loc={};
    for(const id in pts){
      const x=pts[id][0]-cx,y=pts[id][1]-cy;
      loc[id]=[(co*x+si*y)/s,(co*y-si*x)/s];
    }
    return {s,co,si,cx,cy,loc};
  }
  // All style masks are attached to the source face and resampled with the deformation.
  function makeMasks(t,src){
    const {s,co,si,cx,cy,loc:{L,R,N,M,A,B,C}}=t;
    const skin=arr(),cheeks=arr(),lip=arr(),shade=arr(),brow=arr(),under=arr(),eye=arr();
    const pearl=arr(),gloss=arr(),freckles=arr(),contour=arr(),highlight=arr();
    const mid=(A[0]+B[0])/2,rx=Math.max(70,Math.abs(B[0]-A[0])/2),my=(A[1]+B[1])/2-41;
    const bottom=Math.max(90,C[1]-my+10),top=Math.max(90,my+248);
    const noseH=clamp(N[1],67,150), cheekH=clamp(M[1],128,252);
    for(let v=0,i=0;v<H;v++)for(let u=0;u<W;u++,i++){
      const x=((u-cx)*co+(v-cy)*si)/s, y=((v-cy)*co-(u-cx)*si)/s;
      const right=x>=0, ex=(right?x-R[0]:L[0]-x), ey=y-(right?R[1]:L[1]);
      const mx=x-M[0],ly=y-M[1],ax=Math.abs(mx),ln=ax/76;
      const ltop=-26+24*ln*ln+5*ease(1-ax/11)-3*ease(1-Math.abs(ax-21)/16);
      const lbottom=38-39*ln*ln;
      const lipIn=ease((ly-ltop+5)/9)*ease((lbottom-ly+4)/10)*ease((78-ax)/14);
      const eheight=ey+ex*.061;
      const eq=ex*ex/(48*48)+eheight*eheight/(18*18);
      const eyeIn=ease((1.32-eq)/.78);
      const bdy=ey+57-.0048*(ex-20)*(ex-20);
      const browIn=ease((80-Math.abs(ex-4))/30)*ease((19-Math.abs(bdy))/13);
      const yrel=(y-my)/(y>my?bottom:top);
      const center=mid+(C[0]-mid)*clamp(yrel)*clamp(yrel);
      const xr=(x-center)/rx;
      const fq=xr*xr+yrel*yrel;
      const dark=ease((src[i*4+1]-18)/33);
      const face=ease((1.085-fq)/.245)*dark;
      const nz=(x-N[0])**2/2450+(y-N[1]-14)**2/246;
      skin[i]=face*(1-.98*ease((2-eq)/1.24))*(1-.95*lipIn)*(1-.86*browIn)*(1-.7*fall(nz));
      cheeks[i]=face*fall(((ex-21)/83)**2+((ey-89+.26*ex)/61)**2);
      lip[i]=lipIn;
      eye[i]=eyeIn;
      shade[i]=fall((ex-10)**2/4120+(eheight+22-.0048*ex*ex)**2/920)*(1-eyeIn);
      brow[i]=browIn;
      if(lipIn>0){
        const band=fall(((ly-16+.002*mx*mx)/9)**2+(mx/51)**2);
        const upper=fall(((ly-ltop-5)/4.1)**2+((ax-20)/24)**2);
        const texture=ease((src[4*i+1]-55)/117);
        gloss[i]=lipIn*Math.max(band*(.40+.60*texture),upper*.62);
      }
      if(face>0){
        // Face-space sweeps follow each cheekbone, nasal sidewall, temple and jaw.
        const a=Math.abs(xr), z=y/cheekH, t=(y-N[1])/noseH;
        const shaft=Math.abs(x-N[0]*ease(t+1)), offset=shaft-20-15*ease((t+.54)/.53)-13*ease((-t-.68)/.65);
        const nasal=fall((offset/20)**2)*ease((t+1.39)/.69)*ease((.16-t)/.33);
        const sweep=.74-.65*(a-.37)+.063*Math.sin((a-.37)*6.5);
        const hollow=fall(((z-sweep)/(.18+.18*a))**2)*ease((a-.32)/.43);
        const temple=fall(((a-.925-.075*Math.sin(z*3.6))/.216)**2)*fall(((z+.3)/.64)**2);
        const jaw=fall(((fq-.848)/.248)**2)*ease((z-.57)/.45)*ease((1.6-z)/.45)*ease((a-.08)/.34);
        contour[i]=skin[i]*Math.max(hollow,.68*nasal,.57*temple,.42*jaw);
        // The lifted cheek plane tapers towards the eye corners. No shine is
        // painted on pupils, lips or the hairline. Highlights are matte.
        const cheekTop=.396-.40*(a-.34)-.11*(a-.57)**2;
        const highCheek=fall(((z-cheekTop)/.185)**2+((a-.555)/.348)**2);
        const spread=ease((15-y)/101);
        const highBridge=fall((shaft/(16+99*spread))**2)*ease((y+127)/59)*ease((.025-t)/.24);
        const chinLight=fall(((x-C[0])/62)**2+((y-C[1]+46)/29)**2);
        highlight[i]=skin[i]*Math.max(highCheek,(.84-.69*spread)*highBridge,.45*chinLight);
        const ridge=fall(((ex-22)/57)**2+((ey-56+.39*ex)/21)**2);
        const tip=fall(((x-N[0]-5)/19)**2+((y-N[1]+9)/13)**2);
        const centerline=fall(((x-N[0])/12)**2+((y-N[1]+64)/47)**2);
        const cupid=fall(((ax-14)/17)**2+((ly-ltop+4)/7)**2);
        const corner=fall(((ex+42)/14)**2+((ey-6)/10)**2);
        const lustre=.65+.35*ease((src[i*4+1]-100)/91);
        pearl[i]=lustre*face*Math.max(ridge,tip,.77*centerline,.7*cupid,.9*corner);
      }
      under[i]=face*fall((ex+3)**2/3820+(ey-25+.12*ex)**2/1080)*(1-eyeIn);
    }
    // A fixed seed anchors the specks in face coordinates as the user changes intensity.
    let seed=193742;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    for(let z=0;z<198;z++){
      const side=z%2?1:-1,px=(z<32?N[0]+side*random()*45:side*(42+random()*115));
      const py=(z<32?N[1]-53:73)+(random()+random()+random()-1.5)*37-.125*(Math.abs(px)-72);
      const tx=cx+s*(px*co-py*si),ty=cy+s*(px*si+py*co);
      const radius=Math.max(1,(1.3+random()**2*2.65)*s),density=.34+.66*random();
      const x0=Math.max(0,Math.floor(tx-radius)),x1=Math.min(W,Math.ceil(tx+radius));
      const y0=Math.max(0,Math.floor(ty-radius)),y1=Math.min(H,Math.ceil(ty+radius));
      for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
        const i=y*W+x,d=((x-tx)**2+(y-ty)**2)/(radius*radius);
        freckles[i]=Math.max(freckles[i],skin[i]*density*ease(1-d));
      }
    }
    return {skin,cheeks,lip,shade,brow,under,eye,pearl,gloss,freckles,contour,highlight};
  }
  // Inverse-coordinate map: output pixel -> original sample. Compact support keeps background still.
  function deform(t,pts,v){
    const {s,co,si}=t;
    const dx=arr(),dy=arr();
    function region(p,oy,rx,ry,tx,ty,hx,hy,lift){
      const cx=p[0]-oy*si*s,cy=p[1]+oy*co*s;
      const xmax=s*(Math.abs(rx*co)+Math.abs(ry*si)),ymax=s*(Math.abs(ry*co)+Math.abs(rx*si));
      const l=Math.max(0,Math.floor(cx-xmax)),r=Math.min(W,Math.ceil(cx+xmax));
      const a=Math.max(0,Math.floor(cy-ymax)),b=Math.min(H,Math.ceil(cy+ymax));
      for(let y=a;y<b;y++)for(let x=l,i=y*W+l;x<r;x++,i++){
        const xx=((x-cx)*co+(y-cy)*si)/s,yy=((y-cy)*co-(x-cx)*si)/s;
        const q=xx*xx/(rx*rx)+yy*yy/(ry*ry);
        if(q>=1)continue;
        const f=ease((1-q)/.87)*s;
        const ux=(tx+xx*hx)*f,uy=(ty+yy*hy+lift*ease((Math.abs(xx)-11)/61))*f;
        dx[i]+=ux*co-uy*si;dy[i]+=ux*si+uy*co;
      }
    }
    const move=(p,x,y)=>[p[0]+(x*co-y*si)*s,p[1]+(x*si+y*co)*s];
    for(const [point,side] of [[pts.A,-1],[pts.B,1]]){
      if(v.cheekbone)region(move(point,-side*8,-25),0,111,114,-side*14*v.cheekbone,0,0,0,0);
      if(v.slim)region(point,64,124,172,side*18*v.slim,-3*v.slim,0,0,0);
    }
    for(const [point,side] of [[pts.L,-1],[pts.R,1]]){
      if(v.browLift)region(move(point,side*48,-51),0,64,47,0,12*v.browLift,0,0,0);
      if(v.canthus)region(move(point,side*46,0),0,54,48,0,10*v.canthus,0,0,0);
      if(v.eyes||v.spacing)region(point,1,97,74,-side*9*v.spacing,0,-.165*v.eyes,-.258*v.eyes,0);
    }
    if(v.bridge)region(pts.N,-66,70,84,0,0,-.25*v.bridge,0,0);
    if(v.noseTip)region(pts.N,1,74,67,0,11*v.noseTip,0,0,0);
    if(v.cupid)for(const side of [-1,1])region(move(pts.M,side*21,-26),0,24,28,0,5.6*v.cupid,0,0,0);
    if(v.nose)region(pts.N,-4,91,97,0,0,-.225*v.nose,0,0);
    if(v.mouth||v.lips||v.smile)region(pts.M,1,144,85,0,0,-.145*v.mouth,-.207*v.lips,13*v.smile);
    if(v.chin)region(pts.C,1,168,90,0,-16*v.chin,0,0,0);
    return [dx,dy];
  }
  function paint(strokes){
    const a={};
    const pushes=strokes.filter(o=>o.type==='push'),key=JSON.stringify(pushes);
    const rebuild=lastPush!==key;
    if(rebuild){pushX=pushes.length?arr():null;pushY=pushes.length?arr():null;lastPush=key;}
    for(const o of strokes){
      const {x,y,type}=o;
      const radius=clamp(+o.radius||1,1,720),z=clamp(+o.strength||0);
      if(!z||!Number.isFinite(x+y))continue;
      let cx=x,cy=y,ux=0,uy=0;
      const push=type==='push';
      if(push){
        if(!rebuild||!Number.isFinite(o.toX+o.toY))continue;
        ux=(o.toX-x)*z;uy=(o.toY-y)*z;
        const m=Math.min(1,radius*.39/(Math.hypot(ux,uy)||1));
        ux*=m;uy*=m;cx+=ux;cy+=uy;
      }else if(type==='heal'||type==='light'||type==='blush'){
        if(!a[type])a[type]=arr();
      }else continue;
      const left=Math.max(0,Math.floor(cx-radius)),right=Math.min(W,Math.ceil(cx+radius));
      const top=Math.max(0,Math.floor(cy-radius)),bottom=Math.min(H,Math.ceil(cy+radius));
      for(let v=top;v<bottom;v++)for(let u=left,i=v*W+left;u<right;u++,i++){
        const d=((u-cx)**2+(v-cy)**2)/(radius*radius);
        if(d>=1)continue;
        if(push){const w=fall(d);pushX[i]-=ux*w;pushY[i]-=uy*w;}
        else {const w=z*(type==='heal'?ease((1-d)/.9):fall(d));a[type][i]=Math.max(a[type][i],w);}
      }
    }
    return a;
  }
  function style(src,t,key,v,paint){
    const need=v.whiten||v.smooth||v.spot||v.bright||v.shadows||v.blush||v.lipstick||v.shadow||v.brow||v.freckles||v.pearl||v.gloss||v.contour||v.highlight;
    if(!need&&!paint.heal&&!paint.light&&!paint.blush)return src;
    if(!masks||lastKey!==key){masks=makeMasks(t,src);lastKey=key;}
    const {skin,cheeks,lip,shade,brow,under,eye,pearl,gloss,freckles,contour,highlight}=masks;
    const tint=tones.lipstick[v.lipstickColor],rouge=tones.blush[v.blushColor],pigment=tones.shadow[v.shadowColor];
    const smooth=v.smooth||v.spot||paint.heal;
    if(smooth&&!blurred)blurred=[box(src,3),box(src,9)];
    const result=new Uint8ClampedArray(src);
    for(let i=0,j=0;i<count;i++,j+=4){
      const sk=skin[i],wh=sk*v.whiten,sm=sk*v.smooth,sp=sk*v.spot,bl=cheeks[i]*v.blush;
      const sh=shade[i]*v.shadow,br=brow[i]*v.brow,li=lip[i]*v.lipstick,ey=eye[i]*v.bright,un=under[i]*v.shadows;
      const heal=paint.heal?paint.heal[i]:0,light=paint.light?paint.light[i]:0,red=paint.blush?paint.blush[i]:0;
      const dew=v.pearl*pearl[i],wet=v.gloss*gloss[i],dust=v.freckles*freckles[i];
      const carve=v.contour*contour[i],lift=v.highlight*highlight[i];
      if(!(carve+lift+wh+sm+sp+bl+sh+br+li+ey+un+heal+light+red+dew+wet+dust))continue;
      let r=src[j],g=src[j+1],b=src[j+2];
      if(smooth&&(sm||sp||heal)){
        const small=blurred[0],large=blurred[1];
        const diff=large[j+1]-g;
        const edge=1-ease((Math.abs(diff)-18)/45);
        const weight=sm*edge;
        const spots=sp*ease((diff-2)/12)*edge;
        const part=weight*.76;
        const mix=1-(1-spots*.88)*(1-heal*.95);
        r+=(small[j]-r)*part;g+=(small[j+1]-g)*part;b+=(small[j+2]-b)*part;
        r+=(large[j]-r)*mix;g+=(large[j+1]-g)*mix;b+=(large[j+2]-b)*mix;
      }
      const lightening=1-(1-wh*.254)*(1-light*.285)*(1-un*.182);
      r+=(255-r)*lightening;g+=(255-g)*lightening;b+=(255-b)*lightening+wh*2;
      r+=ey*(r-70)*.235;g+=ey*(g-60)*.25;b+=ey*(b-48)*.292;
      // Multiplicative shadow and soft shoulder highlight retain skin texture.
      if(carve||lift){
        const lum=r*.27+g*.62+b*.11;
        const roll=lift*clamp((lum-14)/83,.28,1);
        r=r*(1-carve*.246)+(255-r)*roll*.235;
        g=g*(1-carve*.276)+(255-g)*roll*.215;
        b=b*(1-carve*.252)+(255-b)*roll*.19;
      }
      const blush=1-(1-bl)*(1-red);
      // Preserve part of the original luminance so skin texture reads through the pigment.
      if(!v.blushColor){r+=(255-r)*.38*blush;g-=g*.184*blush;b+=(112-b)*.25*blush;}
      else if(blush){
        const k=blush*.52,d=(.28*r+.58*g+.14*b-145)*.61;
        r+=(rouge[0]+d-r)*k;g+=(rouge[1]+d-g)*k;b+=(rouge[2]+d-b)*k;
      }
      if(!v.lipstickColor){r+=((224-r)*.43+(r-127)*.2)*li;g-=g*.49*li;b+=(71-b)*.39*li;}
      else if(li){
        const k=li*.89,d=(.28*r+.58*g+.14*b-129)*.72;
        r+=(tint[0]+d-r)*k;g+=(tint[1]+d-g)*k;b+=(tint[2]+d-b)*k;
      }
      if(!v.shadowColor){r*=1-sh*.173;g*=1-sh*.31;b+=(65-b)*.18*sh;}
      else if(sh){
        const k=sh*.73,d=(.28*r+.58*g+.14*b-125)*.67;
        r+=(pigment[0]+d-r)*k;g+=(pigment[1]+d-g)*k;b+=(pigment[2]+d-b)*k;
      }
      r*=1-br*.33;g*=1-br*.37;b*=1-br*.38;
      if(dust){const k=dust*.68;r+=(73-r)*k;g+=(37-g)*k;b+=(24-b)*k;}
      if(dew){r+=(270-r)*dew*.64;g+=(252-g)*dew*.58;b+=(276-b)*dew*.73;}
      if(wet){r+=(255-r)*wet*.63;g+=(245-g)*wet*.61;b+=(255-b)*wet*.61;}
      result[j]=r;result[j+1]=g;result[j+2]=b;
    }
    return result;
  }
  // Coverage is a normalized measure of the net colour change, not the painted area.
  // Compare the 8-bit edited sRGB to the unpainted original at IDENTICAL inverse-warp
  // coordinates. Pure spatial deformation therefore produces no cosmetic ink. The
  // transfer maps the RGB RMS difference d=0..255 to 0..1 with a fixed soft knee.
  // No normalization per person/portrait, so zero is blank and changes can cancel.
  function toneDelta(r,g,b){
    const d=Math.sqrt((r*r+g*g+b*b)/3);
    return (295/255)*d/(40+d);
  }
  function render(baseCanvas,pts={},values={},strokes=[]){
    const p={...defaults,...pts}, t=coords(p),key=JSON.stringify(p),v={};
    for(const tool of tools)v[tool.id]=clamp(+values[tool.id]||0,tool.min,100)/100;
    for(const id of paletteKeys)v[id+'Color']=clamp(Math.round(+values[id+'Color']||0),0,palettes[id].length-1);
    const src=prepare(baseCanvas),[dx,dy]=deform(t,p,v),brush=paint(strokes);
    const signature=key+'|'+tools.slice(specs[0].length).map(q=>v[q.id]).concat(paletteKeys.map(id=>v[id+'Color'])).join(',')+'|'+JSON.stringify(strokes.filter(o=>o.type!=='push'));
    if(!cachedStyle||signature!==styleKey){
      cachedStyle=style(src,t,key,v,brush);
      styleKey=signature;
    }
    const rgb=cachedStyle,painted=rgb!==src;
    // Use exactly the same clamping and rounding as the displayed face.
    const ref=new Uint8ClampedArray(3);
    function target(){
      const c=typeof document!=='undefined'?document.createElement('canvas'):new baseCanvas.constructor(W,H);
      c.width=W;c.height=H;
      const ctx=c.getContext('2d'),img=ctx.createImageData(W,H);
      return [c,img.data,()=>ctx.putImageData(img,0,0)];
    }
    const [face,f,sendFace]=target();
    const field=arr(),coverage=arr();
    const f32=new Uint32Array(f.buffer,f.byteOffset,count),r32=new Uint32Array(rgb.buffer,rgb.byteOffset,count);
    for(let y=0,i=0,k=0;y<H;y++)for(let x=0;x<W;x++,i++,k+=4){
      const edge=(x<60||x>W-61||y<60||y>H-61)?ease(Math.min(x,W-1-x,y,H-1-y)/60):1;
      const ux=(dx[i]+(pushX?pushX[i]:0))*edge,uy=(dy[i]+(pushY?pushY[i]:0))*edge;
      if(ux===0&&uy===0){
        dx[i]=dy[i]=0;f32[i]=r32[i];
        if(painted)coverage[i]=toneDelta(f[k]-src[k],f[k+1]-src[k+1],f[k+2]-src[k+2]);
      }else{
        const sx=clamp(x+ux,0,W-1),sy=clamp(y+uy,0,H-1),ix=sx|0,iy=sy|0;
        const u=sx-ix,h=sy-iy;
        const a=iy*W+ix,b=ix===W-1?a:a+1,c=iy===H-1?a:a+W,d=iy===H-1?b:b+W;
        const A=(1-u)*(1-h),B=u*(1-h),C=(1-u)*h,D=u*h;
        for(let z=0;z<4;z++)f[k+z]=A*rgb[a*4+z]+B*rgb[b*4+z]+C*rgb[c*4+z]+D*rgb[d*4+z];
        dx[i]=sx-x;dy[i]=sy-y;
        field[i]=Math.sqrt((sx-x)**2+(sy-y)**2);
        if(painted){
          for(let z=0;z<3;z++)ref[z]=A*src[a*4+z]+B*src[b*4+z]+C*src[c*4+z]+D*src[d*4+z];
          coverage[i]=toneDelta(f[k]-ref[0],f[k+1]-ref[1],f[k+2]-ref[2]);
        }
      }
    }
    sendFace();
    return {face,field,coverage,dx,dy};
  }
  return {tools,render,palettes};
})();
