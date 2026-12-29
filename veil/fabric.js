'use strict';
const Textile=(()=>{
  const cv=(w=540,h=720)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
  const sat=t=>Math.max(0,Math.min(t,1)),sq=t=>t*t;
  const whiteMask=fabric=>{
    const m=cv(),g=m.getContext('2d');g.drawImage(fabric,0,0,540,720);g.globalCompositeOperation='source-in';g.fillStyle='white';g.fillRect(0,0,540,720);return m;
  };
  // Two independently drawn edges: the millinery brim and a bias-cut pleated wrap.
  function opening(ctx,src,p,v){
    const {L,R}=p,cx=(L[0]+R[0])*.5,cy=(R[1]+L[1])*.5,scale=(R[0]-L[0])/192;
    const sign=v.tilt>0?-1:1,bias=Math.abs(v.tilt),dz=(v.height-.5)*scale*330;
    const pitch=(R[1]-L[1])/(R[0]-L[0]);
    const slit=(v.amount-.35)*221*scale;
    const layer=cv(1080,1440),g=layer.getContext('2d'),im=g.createImageData(1080,1440),buf=im.data;
    const yBase=cy+dz;
    let seed=13371;
    for(let j=0;j<1080;j++){
      const x=(j+.5)/2,u=(x-cx)*sign/scale;
      const h=yBase+(x-cx)*pitch;
      const arch=1.32*Math.sin((u+32)*.0091)+.4*Math.sin(u*.015);
      const proj=h-.5*slit+bias*scale*(1.5*arch-46*Math.sin((u+18)*.0068)-.13*u)+scale*8*Math.cos(u*.006);
      const low=h+.5*slit+scale*(4+13*Math.sin((u+6)*.013)+bias*20*Math.sin((u-20)*.01));
      const turn=(u+400)*.00165;
      const a=2.9+1.66*Math.sin(u*.009+1.4),light=6+57*Math.exp(-sq((u-193)/153))+10*Math.exp(-sq((u+188)/81));
      for(let i=0;i<1440;i++){
        const y=(i+.5)*.5,edge=(proj-y)/scale,e=(y-low)/scale;
        if(edge<=-.5&&e<=-.5)continue;
        const k=(i*1080+j)*4;
        seed=(Math.imul(1664525,seed)+1013904223)>>>0;
        const n=seed/4294967296-.5;
        let b,w;
        if(edge>-.5){
          const course=edge*.325+.28*Math.sin(edge*.015+u*.004)+u*.0006*edge*.21,stitch=(u+.4*edge)*2.57;
          const row=.5+.5*Math.cos(course*6.283185);
          b=4+(10+43*Math.exp(-sq((u+151+edge*.36)/124))+12*turn)*(.2+.95*row**3*(.71+.27*Math.sin(stitch+course*4))+.22*n);
          b+=n*5+2*Math.sin(course*12.566)+45*Math.exp(-sq((edge-1.5)*1.35))+14*Math.exp(-sq((edge-3.5)*1.3));
          b*=.82+.19*Math.sin(u*.012-edge*.013);
          w=edge;
        }else{
          const lim=Math.max(35,324-u*.55),phase=18.7*Math.atan2(e,lim)+e*.013-1.4*Math.sin(e*.013)*Math.sin(.007*u);
          const f=phase-Math.floor(phase),crease=f<.76?f/.76:(1-f)/.24;
          const edgeShine=78*Math.exp(-sq((e-1.45)*1.35)),shine=61*Math.exp(-sq((crease-1)*16));
          const diag=Math.sin((u-y)*4.94+phase*.24);
          b=3.5+(1.45+light*(.42+.38*Math.cos((e-45)/51+u*.001)))*(crease**2*.71+.1+.015*diag)+shine*(.6+.34*Math.sin(u*.011+e*.006));
          b+=edgeShine+n*(3+b*.31)+3*Math.cos(phase*8+u*.017)+a;
          b*=1-.62*sat((16+proj-y)/24);
          w=e;
        }
        buf[k]=b*.94;buf[k+1]=b*.955+.5;buf[k+2]=b*1.02+2;buf[k+3]=255*sat(.5+w*1.85)
      }
    }
    g.putImageData(im,0,0);
    ctx.save();ctx.shadowBlur=27;ctx.shadowOffsetY=9;ctx.shadowColor='rgba(28,12,5,.74)';ctx.drawImage(layer,0,0,540,720);ctx.restore();
    return whiteMask(layer)
  }
  // Bobbinet with flock dots. Only the real threads and dots enter the analytical mask.
  function net(ctx,src,p,v){
    const {L,R}=p,cx=(L[0]+R[0])*.5,cy=(R[1]+L[1])*.5,scale=(R[0]-L[0])/192;
    const layer=cv(1080,1440),g=layer.getContext('2d');g.scale(2,2);
    const H=cy+(v.height-.27)*530,tilt=v.tilt*.65,amp=v.amount;
    const edge=x=>H+(x-cx)*tilt+37*Math.cos((x-cx+48)*.0085);
    const clipPath=()=>{g.beginPath();g.moveTo(-20,-20);g.lineTo(560,-20);for(let x=560;x>=-20;x-=4)g.lineTo(x,edge(x));g.closePath()};
    clipPath();g.clip();
    const spacing=scale*(17-6*amp),py=spacing*1.35;
    const pos=(i,j)=>{
      let x=(i+(j&1)*.5)*spacing,y=j*py*.5;
      x+=14*Math.sin(y*.009+x*.002)+20*Math.sin((x-214)*.014)*Math.sin(y*.004)+.08*y;
      y+=11*Math.sin(x*.016+y*.001)+5*Math.cos(y*.01)+x*.1;
      return [x,y];
    };
    g.lineCap='round';g.lineJoin='round';g.beginPath();
    const right=Math.ceil(620/spacing);
    for(let j=-25;j<Math.ceil(1510/py);j++)for(let i=-12;i<right;i++){
      const b=pos(i,j),a=pos(i+(j&1)-1,j+1),c=pos(i+(j&1),j+1);
      g.moveTo(...a);g.lineTo(...b);g.lineTo(...c)
    }
    g.strokeStyle='rgba(13,10,16,.88)';g.lineWidth=.3+amp*.51;g.stroke();
    g.beginPath();
    for(let j=-25;j<Math.ceil(1510/py);j++)for(let i=-12;i<right;i++){
      const [x,y]=pos(i,j),f=.42+.58*Math.exp(-sq((y-edge(x)+62)/75));
      const d=(.58+amp*.38)*scale;
      if(j%4===0&&(i+Math.floor(j/4))%2===0){
        const r=d*(2+amp*f*6.1);
        g.moveTo(x+r,y);g.ellipse(x,y,r,r*.88,.3,0,Math.PI*2)
      }else{g.moveTo(x+.85*d,y);g.arc(x,y,.85*d,0,Math.PI*2)}
    }
    g.fillStyle='#100e12';g.fill();
    clipPath();g.lineWidth=2.2;g.strokeStyle='#19171b';g.stroke();
    ctx.save();ctx.shadowColor='#24120b80';ctx.shadowOffsetY=12;ctx.shadowOffsetX=-6;ctx.shadowBlur=5;
    ctx.drawImage(layer,0,0,540,720);ctx.restore();
    return whiteMask(layer);
  }
  return {cv,opening,net}
})();
