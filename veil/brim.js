/* A swept, concentrically plaited brim. All geometry is in portrait coordinates.
   The matte records the object, excluding cast light and penumbra. */
function drawBrim(ctx,src,pts,v){
  const {L,R}=pts, cx=(L[0]+R[0])/2,cy=(R[1]+L[1])/2;
  const s=Math.max(.80,Math.min(1.2,Math.hypot(R[0]-L[0],R[1]-L[1])/185));
  const tilt=v.tilt??.54, amount=v.amount??.66, h=v.height??.5;
  const theta=Math.atan2(R[1]-L[1],R[0]-L[0])+tilt*.74;
  const offY=(h-.5)*249*s;
  const mask=document.createElement('canvas');mask.width=540;mask.height=720;
  const m=mask.getContext('2d');
  const gradient=(x,y,u,w,pairs)=>{
    const g=ctx.createLinearGradient(x,y,u,w);
    for(const [t,c] of pairs)g.addColorStop(t,c);
    return g;
  };
  const rx=538,ry=124, shift=-145*Math.sin(theta);
  const ellipse=(g,k=1,dy=0)=>{g.beginPath();g.ellipse(0,dy-ry,rx*k,ry*k,0,0,Math.PI*2);g.closePath()};
  const crown=(g)=>{
    g.beginPath();g.moveTo(-233,-124);
    g.bezierCurveTo(-219,-310,-216,-454,-189,-476);
    g.bezierCurveTo(-144,-512,132,-511,190,-480);
    g.bezierCurveTo(218,-465,219,-244,232,-124);
    g.bezierCurveTo(226,-61,-219,-61,-233,-124);
    g.closePath()
  };
  function edge(g,stroke,lineWidth){g.lineWidth=lineWidth;g.strokeStyle=stroke;g.stroke()}
  for(const g of [m,ctx]){
    g.save();g.translate(cx,cy+offY);g.rotate(theta);g.scale(s,s);
  }
  m.fillStyle='#fff';ellipse(m,1,3);m.fill();
  m.translate(shift,0);crown(m);m.fill();m.restore();
  ctx.save();
  // Multiple displaced silhouettes mimic a long key light. The edge turns up at the nose.
  const intensity=amount*.86+.06;
  const penumbra=document.createElement('canvas');
  penumbra.width=180;penumbra.height=240;
  const pen=penumbra.getContext('2d');
  pen.scale(1/3,1/3);pen.save();pen.translate(cx,cy+offY);pen.rotate(theta);pen.scale(s,s);
  pen.fillStyle='#000000';
  for(let n=0;n<52;n++){
    const a=(n+.5)/52;
    pen.globalAlpha=1-Math.pow(1-intensity,(1-.33*a)/43.4);
    ellipse(pen,1,3+Math.pow(a,1.50)*(74+amount*54));pen.fill();
  }
  pen.restore();
  const faceShadow=pen.createRadialGradient(cx,cy+57*s,118*s,cx,cy+57*s,264*s);
  faceShadow.addColorStop(0,'#000000');faceShadow.addColorStop(.48,'#000000ef');
  faceShadow.addColorStop(.81,'#00000036');faceShadow.addColorStop(1,'#00000000');
  pen.globalCompositeOperation='destination-in';
  pen.fillStyle=faceShadow;pen.fillRect(0,0,540,720);
  ctx.scale(1/s,1/s);ctx.rotate(-theta);ctx.translate(-cx,-cy-offY);
  ctx.drawImage(penumbra,0,0,540,720);
  ctx.restore();
  const binding=gradient(-305,0,344,0,[[0,'#17171c'],[.26,'#48484a'],[.42,'#18181b'],[.72,'#050509'],[.91,'#555555'],[1,'#101115']]);
  ellipse(ctx,1,3.2);ctx.fillStyle='#060609';ctx.fill();edge(ctx,binding,.84);
  ellipse(ctx,1,2.1);edge(ctx,binding,.65);
  ellipse(ctx,1,1.1);edge(ctx,'#070708',1.5);
  const base=gradient(-419,-140,382,8,[[0,'#101013'],[.16,'#242427'],[.25,'#111113'],[.42,'#09090b'],[.60,'#111114'],[.78,'#1b1b1e'],[.87,'#232427'],[1,'#0c0c10']]);
  ctx.save();
  ellipse(ctx);ctx.fillStyle=base;ctx.fill();ctx.clip();
  const spec=gradient(-360,-180,361,33,[[0,'#414042'],[.125,'#979692'],[.27,'#555456'],[.44,'#353539'],[.65,'#515254'],[.80,'#8b8985'],[.89,'#c6c2bb'],[1,'#3c3c41']]);
  const under=gradient(-420,0,420,0,[[0,'#0a0a0c'],[.55,'#000104'],[.82,'#121316'],[1,'#09090c']]);
  // Each plait has a recessed seam, a catchlight and a broken strand.
  for(let i=0;i<49;i++){
    const k=1-i*.0176;
    ctx.globalAlpha=.8;ellipse(ctx,k,-.2);edge(ctx,under,.94);
    ctx.globalAlpha=.48;ellipse(ctx,k,-.83);edge(ctx,spec,.35);
    ctx.globalAlpha=.56;ellipse(ctx,k,-1.05);ctx.setLineDash([.8,1.75]);ctx.lineDashOffset=i*.55;edge(ctx,spec,.66);ctx.setLineDash([]);
    ctx.globalAlpha=.18;ellipse(ctx,k,-1.5);edge(ctx,spec,.33);
  }
  ctx.globalAlpha=1;
  let wash=ctx.createRadialGradient(shift,-117,5,shift,-117,365);
  wash.addColorStop(0,'#000007e0');wash.addColorStop(.45,'#00000686');wash.addColorStop(.89,'#0b0c1200');
  ctx.save();ctx.translate(0,-124);ctx.scale(1,.265);ctx.translate(0,124);ctx.fillStyle=wash;ctx.fillRect(-600,-900,1200,1800);ctx.restore();
  ctx.restore();
  ellipse(ctx);edge(ctx,binding,1.1);ellipse(ctx,1,-.28);edge(ctx,spec,.32);
  // Stiffened oval crown and a narrow welt at its base.
  ctx.translate(shift,0);
  ctx.save();
  ctx.scale(1,.23);ctx.translate(0,-511);
  let shade=ctx.createRadialGradient(0,0,179,0,0,290);
  shade.addColorStop(0,'#010104f8');shade.addColorStop(.55,'#01010486');shade.addColorStop(1,'#00010400');
  ctx.fillStyle=shade;ctx.fillRect(-330,-330,660,660);ctx.restore();
  const crownLight=gradient(-227,-196,231,-194,[[0,'#0f1013'],[.06,'#26272a'],[.13,'#1c1d1f'],[.32,'#111215'],[.54,'#08080b'],[.72,'#09090c'],[.9,'#101113'],[1,'#191a1c']]);
  crown(ctx);ctx.fillStyle=crownLight;ctx.fill();ctx.clip();
  const faceLight=gradient(-215,0,230,0,[[0,'#999593'],[.12,'#a19d98'],[.38,'#555554'],[.63,'#2e2e30'],[1,'#676768']]);
  for(let i=0;i<190;i++){
    const y=-124-i*2.3;
    ctx.beginPath();ctx.moveTo(-233,y);ctx.bezierCurveTo(-219,y+63,226,y+63,232,y);
    ctx.globalAlpha=.45;edge(ctx,'#040408',.71);
    ctx.translate(0,-.7);
    ctx.globalAlpha=.29;edge(ctx,faceLight,.37);ctx.setLineDash([1.6,1.3]);ctx.lineDashOffset=i*.84+Math.sin(i*317)*.35;edge(ctx,faceLight,.62);ctx.setLineDash([]);
    ctx.translate(0,.7);
  }
  ctx.globalAlpha=1;
  function welt(d){ctx.beginPath();ctx.moveTo(-233,-124-d);ctx.bezierCurveTo(-219,-61-d,226,-61-d,232,-124-d)}
  welt(9);edge(ctx,'#040407',17);
  welt(10);edge(ctx,crownLight,13);
  welt(16);edge(ctx,binding,1);welt(5);edge(ctx,binding,.7);welt(2);edge(ctx,'#030307',3.2);
  ctx.restore();
  return mask;
}
