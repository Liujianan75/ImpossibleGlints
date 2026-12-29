/* Daily accessories. White matte follows the physical solids, including opaque
   lenses, but excludes cast shadows, reflected light and transparent glass. */
const StudioFrames=(()=>{
 function draw(g,src,p,v={},type) {
  const {L,R,A,B}=p;
  const size=v.amount??.5,h=(v.height??.5)-.5,tilt=v.tilt??0;
  const frame=type<3,wire=type===0,sun=type===2,phones=type===3;
  const dpi=Math.hypot(g.getTransform().a,g.getTransform().b)||1;
  const glassMid=(L[0]+R[0])/2,avg=(A[0]+B[0])/2,cy=(L[1]+R[1])/2,fw=(B[0]-A[0]);
  const ipd=Math.hypot(R[0]-L[0],R[1]-L[1]);
  const fit=Math.max(.44,Math.min(1.42,frame?(.71*ipd+.29*fw*.488)/184:fw/362));
  const mask=document.createElement('canvas');mask.width=540;mask.height=720;
  const m=mask.getContext('2d');
  const pair=[g,m],TAU=Math.PI*2;
  function grad(shader,stops){
    stops.forEach((o,i)=>typeof o==='string'?shader.addColorStop(i/(stops.length-1),o):shader.addColorStop(...o));return shader
  }
  const ln=(x,y,u,w,...a)=>grad(g.createLinearGradient(x,y,u,w),a);
  const radial=(x,y,r,...a)=>grad(g.createRadialGradient(x,y,0,x,y,r),a);
  const silver=(x,y,u,w)=>ln(x,y,u,w,'#393332','#b5b4b0','#fffefd','#979694','#5f5c59','#ededec','#686869','#222120');
  const gold=(x,y,u,w)=>ln(x,y,u,w,'#4e3721','#a88451','#faf1bc','#c49e71','#503726','#ffedbb','#896844','#332116');
  function form(z,path,col,n=0){
    z.beginPath();path(z);
    if(n){z.lineWidth=n;z.strokeStyle=col;z.stroke()}else{z.fillStyle=col;z.fill()}
  }
  const ink=(path,col,n=0)=>form(g,path,col,n);
  const solid=(path,col,n=0,shadow=0)=>{
    form(m,path,'#fff',n);
    if(shadow){
     g.save();g.shadowBlur=shadow*dpi;g.shadowColor='rgba(29,12,6,.58)';g.shadowOffsetY=shadow*dpi*.88;g.shadowOffsetX=-shadow*dpi*.29;
     ink(path,col,n);g.restore()
    }else ink(path,col,n)
  };
  const ellipse=(x,y,a,b,r=0)=>z=>z.ellipse(x,y,a,b,r,0,TAU);
  const curve=(x,y,...ctrl)=>z=>{z.moveTo(x,y);for(let i=0;i<ctrl.length;i+=6)z.bezierCurveTo(...ctrl.slice(i,i+6))};
  const polygon=(...pts)=>z=>{z.moveTo(...pts[0]);for(const xy of pts.slice(1))z.lineTo(...xy);z.closePath()};
  const tr=(action)=>{for(const z of pair)action(z)};
  const save=()=>tr(z=>z.save()),restore=()=>tr(z=>z.restore());
  save();
  tr(z=>{
   z.lineCap='round';z.lineJoin='round';
   z.translate(frame?glassMid:avg,cy+fit*(frame?(sun?6:5)+h*92:0));
   z.rotate(Math.atan2(R[1]-L[1],R[0]-L[0])+tilt*(frame?.145:phones?.073:.021));
   z.scale(fit,fit)
  });
  if(frame){
    const sz=.856+.288*size;
    tr(z=>z.scale(sz,sz));
    const lens=wire?z=>{
      z.moveTo(15,-1);z.bezierCurveTo(17,-42,54,-63,98,-61);
      z.bezierCurveTo(153,-59,173,-39,170,-3);
      z.bezierCurveTo(165,41,143,73,92,74);
      z.bezierCurveTo(43,76,18,48,15,-1);z.closePath()
    }:sun?z=>{
      z.moveTo(17,-16);z.bezierCurveTo(37,-42,128,-45,174,-36);
      z.bezierCurveTo(169,18,148,44,90,45);
      z.bezierCurveTo(43,46,25,35,17,-16);z.closePath()
    }:z=>{
      z.moveTo(20,-31);z.bezierCurveTo(24,-51,94,-59,157,-48);
      z.bezierCurveTo(175,-45,174,-31,171,-12);
      z.bezierCurveTo(166,29,162,51,138,56);
      z.bezierCurveTo(103,64,46,64,31,43);
      z.bezierCurveTo(19,26,16,-13,20,-31);z.closePath()
    };
    const bridge=wire?curve(-16,-7,-8,-20,8,-20,16,-7):
      sun?curve(-21,-14,-11,-21,11,-21,21,-14):curve(-22,-24,-12,-30,12,-30,22,-24);
    const baseWidth=wire?5:sun?13:15;
    solid(bridge,wire?'#241e1b':'#1b0f09',baseWidth,7);
    ink(bridge,wire?gold(-14,-24,12,-2):ln(-8,-33,-8,-6,'#4d3120','#34221a','#160f0c','#63442f'),baseWidth-.95);
    g.save();g.translate(0,-baseWidth*.35);ink(bridge,'#f0dfcd83',.94);g.restore();
    for(const sign of [-1,1]){
      save();tr(z=>z.scale(sign,1));
      const bx=wire?166:sun?168:167,by=wire?-20:sun?-29:-33;
      const ex=Math.max(182,(sign<0?glassMid-A[0]:B[0]-glassMid)/(sz*fit)+6);
      const hinge=curve(bx,by,180,by-1,ex+1,by+1,ex+3,by+17+sign*tilt*12);
      solid(hinge,wire?'#38291f':'#1d120e',wire?6:14,5);
      ink(hinge,wire?gold(181,by-3,182,by+3):ln(178,by-6,178,by+6,'#918276','#231813','#130d0b'),wire?4.8:11);
      if(wire){
       const pad=ellipse(18,14,5.5,12,-.33);solid(pad,'#ead7ba75',0,3.3);
       ink(pad,'#e5d8c3a4',1);ink(ellipse(18,12,2,5,-.4),'#8b755c');
       ink(curve(16,3,8,6,11,12,18,13),gold(11,7,18,13),2.8)
      }
      if(sun){
       solid(lens,ln(80,-37,88,52,'#120f0e','#221a16','#39251c','#5d3827'),0,11)
      }else{
       ink(lens,ln(47,-49,108,76,'#afdbef2b','#c6e0f900','#0003050a','#d9ffff15'))
      }
      // Tilted window reflections, clipped entirely to the transparent surface.
      g.save();g.beginPath();lens(g);g.clip();
      const rx=sign>0?122:58;
      g.translate(rx,-17);g.rotate(sign*-.39);
      const streak=ln(0,-44,0,48,sun?'#d7dbdd34':'#bddfed20','#effaff0c','#d3dfff00');
      for(const [a,b] of [[-32,10],[-21,32],[13,14],[28,5]]){g.fillStyle=streak;g.fillRect(a,-50,b,102)}
      ink(curve(-130,27,-52,-5,25,13,100,-12),'#f5fff90c',1.2);
      g.restore();
      const rim=wire?4.6:sun?15:12;
      solid(lens,wire?'#221b15':'#160f0d',rim,wire?6:8);
      if(wire){
       ink(lens,gold(18,-46,160,54),3.1);
       ink(lens,ln(75,-57,79,78,'#ffefb3','#ffffff12','#150e0982','#f7e9cb'),.87);
       ink(curve(54,-54,73,-61,94,-62,119,-58),'#fff8d7bf',.8)
      }else{
       const resin=ln(24,-52,165,37,...(sun?
        ['#1f1713','#36241b','#1d130f','#32251c','#120e0c']:
        ['#442619','#291712','#734220','#281811','#492817','#321d12','#784525','#23140e']));
       ink(lens,resin,rim-2.5);
       if(!sun){
         g.save();g.setLineDash([5,15,9,4,12,29,6,19,15,16,9,6,6,6,26,15,15,4,6,19,5,11]);
         g.lineDashOffset=sign*24;ink(lens,'#150c0b87',8.7);
         g.lineDashOffset=sign*77;g.setLineDash([2,42,4,19,2,8,7,31,13,29]);ink(lens,'#cc77392d',7);g.restore()
       }
       g.save();g.translate(-sign*.8,-rim*.32);
       ink(lens,ln(28,-52,151,66,'#ffffff7f','#fce6d20b','#e0d6bc50','#4c30221a','#edcaa565'),1.3);g.restore();
       g.save();g.translate(.1,rim*.31);ink(lens,'#100a0882',1.4);g.restore();
      }
      const joint=wire?polygon([166,-26],[177,-24],[177,-16],[168,-16]):
          polygon([165,by-9],[183,by-8],[183,by+6],[164,by+12]);
      solid(joint,wire?gold(173,-26,173,-16):ln(168,by-9,168,by+11,'#6e574a','#251610','#160f0c'));
      if(wire){ink(ellipse(173,-20,2,2),silver(171,-21,174,-18))}
      else{
       ink(ellipse(172,by-1,5.4,1.5,-.06),gold(167,by-1,176,by+1));
       ink(ellipse(174,by-1.3,1.6,.65),'#fffbd6c2')
      }
      restore()
    }
  }else{
   const ear=(A[1]+B[1])*.5-cy;
   if(phones){
     const width=197+size*20,th=15+size*11;
     const band=z=>{
       z.moveTo(-width,ear-28);
       z.bezierCurveTo(-width,-180,-214,-270,0,-270);
       z.bezierCurveTo(214,-270,width,-180,width,ear-28)
     };
     solid(band,'#0b0b0e',th,10);
     ink(band,ln(-225,0,225,0,'#3e4047','#090a0b','#55555a','#1f2025','#343338','#161619'),th-3);
     ink(band,ln(-225,0,225,0,'#ccccce','#414247','#817f7b','#18191e','#d4d4d2'),th*.42)
   }
   for(const sign of [-1,1]){
     save();tr(z=>z.scale(sign,1));
     const edge=sign>0?B:A;
     const ex=sign*(edge[0]-avg)/fit,ey=(edge[1]-cy)/fit;
     if(phones){
       const f=.83+size*.34;
       tr(z=>{z.translate(ex+24,ey-36+h*72);z.rotate(.06+tilt*.04*sign);z.scale(f,f)});
       const cushion=ellipse(-2,0,39,103,.01);
       solid(cushion,'#141416',0,14);
       ink(cushion,ln(-39,-7,28,3,'#17161a','#45434a','#222327','#111114','#77767c'));
       g.save();g.beginPath();cushion(g);g.clip();
       for(let i=-102;i<103;i+=2.3){
        const lat=Math.sin(i*.016);ink(curve(-45,i, -24,i-lat*3,12,i-lat*7,36,i-lat*15),'#05050967',.96)
       }g.restore();
       const bracket=curve(4,-120,0,-95,12,-78,12,-58);
       solid(bracket,silver(0,-98,18,-101),14,4);
       const cup=ellipse(22,0,43,97,.01);
       solid(cup,'#423f40',0,4);
       ink(cup,ln(-18,-4,65,2,'#484e56','#edeae4','#aaaeb3','#8d9398','#eeeae6','#585656'));
       ink(cup,ln(8,-93,10,86,'#f6f7f4','#6e7379','#cecece','#2f3031'),1.4);
       ink(ellipse(32,0,31,88,.015),ln(11,-86,52,77,'#bbbabb','#8d9093','#c0c0be','#616469','#333337'));
       ink(ellipse(32,0,31,88,.015),'#dedede88',1);
       g.save();g.beginPath();ellipse(32,0,31,88,.015)(g);g.clip();
       for(let k=1;k<107;k++){
         const a=k/105,j=.025+.021*Math.sin(.36*k)+.025*Math.sin(2.3*k);
         ink(ellipse(32,0,31*a,88*a,.015),'rgba(244,239,231,'+Math.max(.012,j)+')',.43)
       }
       ink(ellipse(32,0,28,81,.015),'#191a1a42',.63);
       g.restore();
       for(let k=0;k<4;k++)ink(ellipse(9,45+3.1*k,.58,.9),'#343334')
     }else{
       const sz=.68+.64*size;
       tr(z=>{z.translate(ex+Math.max(-3,Math.min(16,14-(ipd/fw-.45)*180)),ey+Math.max(16,Math.min(42,35-(ipd/fw-.45)*241))+h*76);z.rotate(tilt*.26*sign);z.scale(sz,sz)});
       const head=ellipse(0,0,7.8,7.8);
       solid(head,radial(-3,-4,13,'#fffde8','#f8e5bd','#b38b4f','#533323','#d7b877'),0,4.5);
       ink(ellipse(-2,-3,3,1.6,-.41),'#fffef6');
       const pendant=curve(0,6,1,19,-2,18,0,30);
       solid(pendant,gold(-1,15,2.5,14),2.2,2);
       solid(ellipse(0,29,4.6,2.9),gold(-5,29,4,29));
       const pearl=ellipse(0,45,13.6,16.5,-.04);
       solid(pearl,radial(-4,37,25,'#fffdf0','#fbf5eb','#dad0c6','#aca2a0','#7b7069','#e5c7b1'),0,6);
       ink(pearl,'#e4e1d7a1',.9);
       ink(ellipse(-4,36,3.5,2.4,-.26),'#fffefa');
       ink(ellipse(6,51,1.6,3.5,.65),'#fcf5dc62')
     }
     restore()
   }
  }
  restore();return mask;
 }
 return draw
})();
function drawTitanium(ctx,src,pts,v){return StudioFrames(ctx,src,pts,v,0)}
function drawAcetate(ctx,src,pts,v){return StudioFrames(ctx,src,pts,v,1)}
function drawShades(ctx,src,pts,v){return StudioFrames(ctx,src,pts,v,2)}
function drawPhones(ctx,src,pts,v){return StudioFrames(ctx,src,pts,v,3)}
function drawStuds(ctx,src,pts,v){return StudioFrames(ctx,src,pts,v,4)}
