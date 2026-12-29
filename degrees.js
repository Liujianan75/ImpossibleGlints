/* Fixed, independent recipes for controlled overprint proofs. No round is mutated. */
const Degrees=(()=>{
  'use strict';
  const geometry={eyes:80,canthus:76,browLift:58,nose:-55,lips:75,smile:34};
  const tone={contour:100,highlight:77};
  const marks=[0,25,50,75,100];
  const scaleGroup=(o,a)=>Object.fromEntries(Object.entries(o).map(([k,x])=>[k,Math.round(x*a/100)]));
  function make(src,x,y){
    const {base,pts}=src,values={...scaleGroup(geometry,x),...scaleGroup(tone,y)};
    return {base,pts,values,proof:true,...Beauty.render(base,pts,values,[])};
  }
  function print(r,mode='duo',scale=1){
    if(mode==='face')return r.face;
    return Gravure.print({...r,traceOnly:mode==='trace'},'duo',scale);
  }
  const paper='#f9f6ed',black='#262326',navy='#163880',rust='#b4371e',sub='#69645d';
  const serif='"Times New Roman","Liberation Serif","Noto Serif CJK SC",serif';
  const mono='"SFMono-Regular","Liberation Mono",monospace';
  const sans='"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
  // Draw each plate directly at its native 540 x 720, preserving the finest dots.
  // Match the crop to the eyes. All three impressions share one frame.
  async function triptych(src,visit){
    const c=document.createElement('canvas');c.width=3468;c.height=1558;
    const g=c.getContext('2d'),{L,R}=src.pts;
    const width=Math.min(540,Math.max(230,Math.hypot(L[0]-R[0],L[1]-R[1])*364/192));
    const height=width*1200/1092;
    const ox=Math.max(0,Math.min(540-width,(L[0]+R[0])/2-width*.5));
    const oy=Math.max(0,Math.min(720-height,(L[1]+R[1])/2-height*.39));
    g.fillStyle=paper;g.fillRect(0,0,c.width,c.height);
    g.imageSmoothingQuality='high';
    function type(s,x,y,style,colour,align='left'){
      g.font=style;g.fillStyle=colour;g.textAlign=align;g.fillText(s,x,y)
    }
    for(const [i,x] of [100,50,0].entries()){
      if(visit)await visit(i,3);
      const left=48+i*1140,rec=make(src,x,100-x);
      const plate=print(rec,'duo',3);
      g.drawImage(plate,3*ox,3*oy,3*width,3*height,left,48,1092,1200);
      plate.width=plate.height=1;
      g.fillStyle=black;g.fillRect(left,1290,1092,2);
      type('塑形',left+4,1382,'32px '+sans,navy);
      type('修容',left+842,1382,'32px '+sans,rust);
      type(x+'%',left+100,1385,'64px '+serif,navy);
      type((100-x)+'%',left+1092,1385,'64px '+serif,rust,'right');
      g.fillStyle=navy;g.fillRect(left+332,1363,428*x/100,7);
      g.fillStyle=rust;g.fillRect(left+332+428*x/100,1363,428*(1-x/100),7)
    }
    type('Impossible Glints',48,1500,'italic 44px '+serif,black);
    type('INTAGLIO     /     04',3420,1497,'28px '+mono,black,'right');
    return c
  }
  async function board(src,kind='five',visit=null){
    const matrix=kind==='matrix',many=kind==='atlas',levels=matrix?[0,50,100]:marks;
    const n=levels.length,rows=many?src.length:3,dx=562,dy=many?738:754,top=246,left=matrix?197:184;
    const c=document.createElement('canvas'),W=c.width=left+n*dx+58,H=c.height=top+dy*rows+102;
    const g=c.getContext('2d');
    g.fillStyle=paper;g.fillRect(0,0,W,H);
    function txt(text,x,y,sz,font=mono,fill=black,align='left'){
      g.fillStyle=fill;g.font=sz+'px '+font;g.textAlign=align;g.fillText(text,x,y);
    }
    function line(y,color='#928e87',x=70,w=W-140,h=1.4){g.fillStyle=color;g.fillRect(x,y,w,h)}
    const id=matrix?'02':many?'03':'01';
    txt('Impossible Glints',69,101,74,serif);
    txt(matrix?'修容与塑形的交叉试印':many?'五张面孔，同一组参数':'同一面孔的五次试印',681,95,34,sans);
    txt('PLATE   /   '+id,W-74,95,29,mono,black,'right');
    line(143,black,70,W-140,2);
    const tag=(label,x,y,color)=>{line(y-19,color,x,24,21);txt(label,x+38,y,26,sans,color)};
    if(matrix){
      tag('塑形',75,221,navy);
    }else{
      txt('强度',76,221,27,sans);
    }
    levels.forEach((p,i)=>txt(p+'%',left+dx*i+270,224,49,serif,matrix?navy:black,'center'));
    const rowLabels=['肖像','套印','留痕'];
    for(let j=0;j<rows;j++){
      const y=top+j*dy;
      if(matrix){
        tag('修容',75,y+324,rust);txt(levels[j]+'%',71,y+390,45,serif,rust)
      }else if(many){
        txt(String.fromCharCode(65+j),76,y+364,48,serif);
      }else{
        txt(rowLabels[j],75,y+356,29,sans);txt(['FACE','INK','MARK'][j],76,y+397,20,mono,sub);
      }
    }
    const total=(matrix||many)?n*rows:n;
    for(let k=0;k<total;k++){
      if(visit)await visit(k,total);
      const i=k%n,j=Math.floor(k/n),x=left+dx*i,y=top+dy*j;
      const rec=make(many?src[j]:src,levels[i],matrix?levels[j]:levels[i]);
      if(matrix||many){g.drawImage(print(rec),x,y);continue}
      g.drawImage(rec.face,x,top);
      g.drawImage(print(rec),x,top+dy);
      g.drawImage(print(rec,'trace'),x,top+2*dy);
      const s=Archive.stats(rec);
      txt(s.max.toFixed(2)+' px',x+248,H-134,25,mono,navy,'right');
      txt('/',x+270,H-134,22,mono,sub,'center');
      txt(s.cover.toFixed(2)+'%',x+292,H-134,25,mono,rust);
    }
    line(H-103);
    tag(matrix||many?'塑形位移':'塑形 · 最大位移',73,H-41,navy);
    tag(matrix||many?'阴影与提亮':'修容 · 平均色差',matrix||many?319:409,H-41,rust);
    txt(matrix?'横向增加塑形，纵向增加修容。百分比为各组预设强度。':'两组参数同步增加。百分比为预设强度。',W-75,H-41,25,sans,sub,'right');
    if(visit)await visit(total,total);
    return c;
  }
  return {geometry,tone,marks,make,print,board,triptych};
})();
