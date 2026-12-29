// Everyday textiles in local portrait coordinates. The alpha matte is read
// before casting the shadow, separately from the background image.
const DailyCloth=(()=>{
  const {abs,max,min,sin,cos,sqrt,pow,exp,hypot,floor}=Math;
  const sat=x=>max(0,min(1,x)),sq=x=>x*x;
  const gauss=x=>abs(x)>2.8?0:exp(-x*x);
  const wrap=x=>x-floor(x+.5),smooth=x=>sat(x)*sat(x)*(3-2*sat(x));
  function canvas(s=1){
    const c=document.createElement('canvas');c.width=540*s;c.height=720*s;return c
  }
  // Parallel rows of stockinette and lifted strands.
  function knit(x,y,noise){
    const f=wrap(x),r=abs(f),h=wrap(y-r*1.4),a=abs(h),w=.5-r;
    const yarn=(1-4.1*a*a)*(.51+1.8*w);
    return yarn*17-14-14*gauss(w*10)-9*gauss(f*11)-7*gauss((a-.47)*8)
      +8*gauss((r-.145)*9)+noise*17+2.3*sin(37*x+4*y);
  }
  function draw(ctx,p,v,mode){
    const {L,R,A,B,N,M,C}=p;
    const h=(v.height??(mode===3?.39:.5))-.5,t=v.tilt??0,a=(v.amount??.5)-.5;
    const S=max(1,min(3,Math.round(ctx.getTransform().a||1)));
    const mat=canvas(),mg=mat.getContext('2d'),fabric=canvas(S),g=fabric.getContext('2d');
    const w=fabric.width,H=fabric.height;
    const ex=(L[0]+R[0])/2,ey=(L[1]+R[1])/2,faceW=max(69,(B[0]-A[0])/2),s=faceW/182;
    const eyeAngle=Math.atan2(R[1]-L[1],R[0]-L[0]);
    const hat=mode===0||mode===1,mask=mode===2;
    const scale=s*(1+a*(hat?.20:mask?.16:.26));
    const theta=eyeAngle+t*(hat?.28:mask?.13:.22),co=cos(theta),si=sin(theta);
    const cx=hat?ex:mask?N[0]:(N[0]+C[0])*.5;
    const cy=hat?ey+h*190*s:mask?N[1]+h*42*s:M[1]-13*s+h*290*s;
    const unit=1/scale,lower=(C[1]+19*s-cy)*unit;
    const yLow=hat?0:max(0,floor((cy-scale*(mask?125:133))*S));
    const yHigh=hat?min(H,Math.ceil((cy+scale*157)*S)):mask?min(H,Math.ceil((C[1]+97*scale)*S)):H;
    if(yHigh<=yLow)return mat;
    const field=g.createImageData(w,yHigh-yLow),d=field.data;
    let seed=711387;
    const center=mask? (N[1]-ey)/scale:0,peak=-center*(.49-h*.67)+max(0,h)*41;
    function maskTop(u){
      return peak+(.95*center*.58)*(1-exp(-u*u*13))+u*u*31+4.5*sin(4.7*u);
    }
    function maskBottom(u){
      return lower-(lower-103)*pow(u,1.83);
    }
    const px=(co*unit)/S,py=(-si*unit)/S;
    for(let j=yLow;j<yHigh;j++){
      const ry=(j+.5)/S-cy,rx=.5/S-cx;
      let x=(rx*co+ry*si)*unit,y=(ry*co-rx*si)*unit;
      for(let i=0;i<w;i++,x+=px,y+=py){
        const X=abs(x),k=(i+(j-yLow)*w)*4;
        let b=0,r=0,green=0,blue=0,alpha=0;
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        const noise=seed/4294967296-.5;
        if(mode===0){
          // Indigo cotton twill, domed seams, bound edge and six lines of
          // lockstitch following the changing radius of the curved peak.
          if(X>242||y>60)continue;
          const shell=229-.0009*sq(max(0,y+111))-2*Math.sin(y*.038+1)-.00125*sq(min(0,y+149))-.0022*sq(min(0,y+233));
          const q=x/224,u=abs(q);
          const seam=-101+64*q*q+6*q;
          const end=-48+87*q*q+7*q-71*pow(max(0,(u-.85)/.15),2);
          const panelEdge=min(shell-X,seam+21-y,y+382);
          if(panelEdge>0){
            const m=x/(1+.00172*(y+95)),dc=min(X,abs(abs(m)-130));
            const side=gauss((q-.83)*5.4)+gauss((q+.68)*4);
            b=38+23*side-16*u*u-17*gauss((y-seam-4)/25)+6*q;
            b+=1.8*sin(.13*x+1.4+.014*y)+4*noise+2.7*sin(3.1*(x+y));
            b+=10*gauss((dc-2.7)/1.3)-17*gauss(dc/1.4);
            if(abs(dc-5.3)<.8&&sin(y*1.9)>-.6)b+=15;
            const eyelet=hypot(X-102,(y+194)*1.1);
            b-=32*gauss(eyelet/4); b+=13*gauss((eyelet-5.5)/1.5);
            alpha=sat(panelEdge*S*scale);
          }
          const brimEdge=min(224-X,y-seam,end+8-y);
          if(brimEdge>0){
            const depth=end-y,ratio=(y-seam)/(end-seam);
            const highlight=gauss((q+.4+.16*ratio)*2.75)+.49*gauss((q-.72)*6.1);
            b=27+31*highlight+8*ratio-13*gauss((y-seam)/7)-13*pow(u,3);
            b+=7*noise+3*sin(3.55*x+3.7*y)+2.4*sin(x*6.3-1.7*y);
            if(depth>=1&&depth<34){
              const pos=wrap((depth-2)/5.2);
              b+=gauss(pos*8)*(sin((x+.46*depth)*2.2)>.07?18:5)-8*gauss((pos-.16)*6);
            }
            if(depth<0)b=8+12*highlight+14*gauss((depth+1.15)*1.7)+noise*4+3.2*sin(2.1*depth);
            b+=13*gauss(depth*1.5);alpha=max(alpha,sat(brimEdge*S*scale));
          }
          if(!alpha)continue;
          r=.54*b;green=.73*b+1;blue=1.07*b+4;
        }else if(mode===1){
          if(X>252||y>18)continue;
          // Folded wool brim with a rolled upper seam.
          const u=x/236,edge=-54+36*u*u+3*sin(4.3*u),z=edge-y;
          const hem=102+7*sin(u*3.11+.64);
          const dist=z-hem;
          const width=dist<1?239-5*gauss((dist+1)/8)-10*gauss(z/12):232-.00092*sq(dist)-.0037*sq(max(0,dist-147));
          if(z<-2||X>width+2||y< -354)continue;
          const f=dist<0?z:dist;
          const horiz=x*(1-.00044*z)+u*u*x*.113+3.4*sin(z*.018+u*3.11)-.8*u*f*.054+(dist<0?0:4);
          const row=horiz/17;
          const texture=knit(horiz/6.2,(z+2.1*sin(.05*x))/5.9,noise);
          const rib=12*cos(row*6.283)+4.4*cos(row*12.566);
          const fuzz=2.8*noise+1.9*sin(x*3.6+z);
          const boundary=min(width-X,z,y+354)+.45*sin(6.283*row)+fuzz*.32;
          if(boundary<0)continue;
          b=105+22*u+17*gauss((u-.17)*2.8)-58*u**4+texture+rib;
          b+=12*gauss((f-39)/38)-24*gauss((dist-7)/8)-19*gauss(z/3)+15*gauss((dist+4)/3);
          if(dist>0)b-=11+9*gauss((abs(u)-.65)*9);
          alpha=sat(boundary*S*scale);
          r=b*.96;green=b*.38+2;blue=b*.29+2;
        }else if(mode===2){
          if(X>177)continue;
          const u=X/176,top=maskTop(u),bottom=maskBottom(u);
          if(y<top||y>bottom||top>bottom-4)continue;
          const ratio=(y-top)/(bottom-top),xEdge=176-X-5.0*sq(2*ratio-1);
          const dtop=y-top,dbottom=bottom-y,edge=min(dtop,dbottom,xEdge);
          if(edge<0)continue;
          const light=222+22*gauss((x-80)/82)-39*u*u+11*x/181;
          b=light+noise*15+2.1*sin(x*4.25+y*.26)-31*ratio*ratio;
          b-=18*gauss((x+5.3)/4.1)+9*gauss(X/1.2);
          b+=15*gauss((x-3.2)/3.7)-8*gauss((x+19)/15);
          const hollow=gauss((ratio-.55)/.22)*gauss((u-.79)/.22);
          b-=21*hollow;
          const ridge=abs(ratio-.52)-.21-.12*(1-u);
          b+=(10*gauss((ridge-.01)*64)-13*gauss((ridge+.018)*42))*smooth((u-.28)*2);
          b+=12*gauss((edge-1.8)*.92)-8*gauss((edge-7)*.48)-10*gauss(edge*1.3);
          // Embossed welded rows and the small covered nose wire.
          if(edge<12){
            const along=edge===xEdge?y:x;
            if(abs(wrap(along/5.4))<.27)b-=14*gauss((edge-4.5)*.92)+12*gauss((edge-9)*1.12);
          }
          if(abs(wrap(y/5.8))<.29)b-=17*gauss((X-3.1)*1.1);
          if(X<84){
            const strip=smooth((84-X)/5);
            b+=strip*(12*gauss((dtop-14)/2)-11*gauss((dtop-20)/2.1)-17*gauss((dtop-25)/3));
          }
          if(u>.76){
            const weld=hypot(X-161,(ratio-.5>0?ratio-.77:ratio-.23)*100);
            b+=12*gauss((weld-4.4)/1.3)-26*gauss((weld-6.2)/1.25);
          }
          r=b+1.5;green=b+1.2;blue=b+.5+ratio*3;alpha=sat(edge*S*scale);
        }else{
          // Fine oatmeal wool wrapped twice, with opposing diagonal folds.
          const u=x/260;
          const edge=13+17*cos(u*3.3)-30*u+8*sin(u*5.1);
          const z=y-edge;
          if(z< -2)continue;
          const outer=245+min(81,z*.245)-14*gauss(z/16)+11*sin(z*.035+u);
          if(X>outer+3)continue;
          const fold=81-50*u+18*sin(3.4*u),fold2=171+79*u+13*cos(5*u);
          const first=z-fold,second=z-fold2;
          const band=second>=0?2:first>=0?1:0;
          const f=band===2?second:band===1?first:z;
          const uv=x*.92+21*u*u*u+10*sin(f*.026+u*2.3)+f*(band===1?.29:-.22)+band*31;
          const yarn=knit(uv/6.4,(f+4*sin(uv*.04))/5.6,noise);
          const rib=5*cos(uv*.49)+3*sin(uv*.92);
          const lighting=184+21*sin(2.61*u+.72+f*.005)-41*u**4;
          b=lighting+yarn+rib+13*gauss((f-18)/24)-22*gauss(f/5)-18*gauss(z/7);
          if(first<0)b-=45*gauss(first/18);
          if(second<0)b-=56*gauss(second/23);
          b+=9*sin(u*7.12+f*.0045)-14*gauss((u-.71)*8.1);
          alpha=sat((min(z,outer-X)+noise*2+rib*.11)*S*scale);
          r=b+16;green=b+4;blue=b-14;
        }
        d[k]=r;d[k+1]=green;d[k+2]=blue;d[k+3]=alpha*255;
      }
    }
    g.putImageData(field,0,yLow);
    ctx.save();
    if(mask){
      // Fine elastic loops start at each of the two heat-welded dots.
      const loops=canvas(S),lg=loops.getContext('2d');lg.scale(S,S);
      for(const side of [-1,1]){
        const [X,Y]=side<0?A:B;
        const xx=side*161,u=abs(xx)/176;
        const attach=r=>{
          let yy=maskTop(u)*(1-r)+maskBottom(u)*r;
          return [cx+scale*(xx*co-yy*si),cy+scale*(xx*si+yy*co)];
        };
        const [x0,y0]=attach(.23),[x1,y1]=attach(.77);
        const ear=X+side*16*s;
        lg.beginPath();lg.moveTo(x0,y0);
        lg.bezierCurveTo(ear-side*1*s,y0-12*s,ear+side*1*s,ey+9*s,ear+side*2*s,ey+2*s);
        lg.bezierCurveTo(ear-side*9*s,Y+6*s,ear-side*13*s,y1-32*s,x1,y1);
        lg.strokeStyle='#b3b0ab';lg.lineWidth=4.1*s;lg.stroke();lg.strokeStyle='#f5f3ef';lg.lineWidth=2.5*s;lg.stroke();
      }
      g.globalCompositeOperation='destination-over';g.drawImage(loops,0,0);
    }
    const offset=mode===0?18:mode===1?8:mask?6:-3;
    ctx.shadowColor=hat?'rgba(10,9,14,.69)':'rgba(36,20,14,.62)';
    ctx.shadowOffsetY=offset*S;ctx.shadowOffsetX=-4*S;ctx.shadowBlur=(mode===0?25:mask?11:16)*S;
    ctx.drawImage(fabric,0,0,540,720);ctx.restore();
    mg.drawImage(fabric,0,0,540,720);mg.globalCompositeOperation='source-in';mg.fillStyle='#fff';mg.fillRect(0,0,540,720);
    return mat
  }
  return {draw}
})();
function drawCap(ctx,src,pts,v={}){return DailyCloth.draw(ctx,pts,v,0)}
function drawBeanie(ctx,src,pts,v={}){return DailyCloth.draw(ctx,pts,v,1)}
function drawDailyMask(ctx,src,pts,v={}){return DailyCloth.draw(ctx,pts,v,2)}
function drawScarf(ctx,src,pts,v={}){return DailyCloth.draw(ctx,pts,v,3)}
