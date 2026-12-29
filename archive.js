const Archive = (() => {
  'use strict';
  const W=540, H=720;
  const pad=n=>String(n).padStart(2,'0');
  const viewNames={intimate:'亲密的人', professional:'面试官', public:'网络陌生人', camera:'公共摄像头', ai:'面部分析 AI', future:'五年后的观众'};
  const sourceNames={demo:'示例肖像',camera:'相机拍摄',upload:'导入照片'};
  const actions=['adjust','brush','add','undo','change','remove','redo','reset','finish','reopen','palette','color','move','reorder'];
  const kinds=['push','heal','blush','light'];
  const pick=(dict,k,fallback)=>Object.prototype.hasOwnProperty.call(dict,k)?k:fallback;
  const num=x=>Number.isFinite(+x)?+x:0;
  const demoIndexOf=r=>r.source==='demo'&&Number.isInteger(r.demoIndex)&&r.demoIndex>=0&&r.demoIndex<5?r.demoIndex:null;
  function make(w=W,h=H){
    const b=document.createElement('canvas'); b.width=w;b.height=h; return b;
  }
  function stats(r){
    const f=r.field,p=r.coverage;let sum=0,max=0,col=0,changed=0;
    for(let i=0;i<f.length;i++){
      const v=f[i];sum+=v;if(v>max)max=v;if(v>=1)changed++; col+=p[i];
    }
    return {mean:sum/f.length,max,cover:100*col/p.length,warped:100*changed/f.length,occluded:num(r.occluded)};
  }
  function layers(r){
    const b=make(),c=b.getContext('2d');
    for(const layer of r.slices)c.drawImage(layer,0,0,W,H);
    return b;
  }
  function paletteChoices(r){
    const colors={};
    for(const [k,list] of Object.entries(Beauty.palettes||{})){
      if(!list.length)continue;
      const index=Math.max(0,Math.min(list.length-1,Math.round(num(r.values[k+'Color']))));
      const applied=num(r.values[k])!==0||(k==='blush'&&r.strokes.some(s=>s.type==='blush'&&num(s.strength)>0));
      colors[k]={index,hex:list[index],applied};
    }
    return colors;
  }

  const plateFor=(r,k)=>r[k]||Ink.print(r,k,1,1);
  function sheet(r){
    const canvas=make(3000,2200),g=canvas.getContext('2d');
    const m=stats(r),{paper,ink,accent}=Ink.style,blue='#203f87',muted='#645e59';
    const sans='"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
    const serif='Georgia,"Times New Roman","Liberation Serif",serif';
    const mono='"SFMono-Regular","Menlo","Consolas","Liberation Mono",monospace';
    const x0=114,x1=1050,x2=1986,right=2886,w=900,slot=936;
    g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
    function rect(x,y,a,b,col=ink,opacity=1){
      g.save();g.globalAlpha=opacity;g.fillStyle=col;g.fillRect(x,y,a,b);g.restore();
    }
    function type(str,x,y,size,opts={}){
      const {color=ink,family=sans,weight=400,align='left',max=2800,alpha=1,italic=false,track=0}=opts;
      g.save();g.fillStyle=color;g.font=(italic?'italic ':'')+weight+' '+size+'px '+family;
      g.textAlign=align;g.globalAlpha=alpha;if(track&&'letterSpacing' in g)g.letterSpacing=track+'px';
      g.fillText(String(str),x,y,max);g.restore();
    }
    function micro(str,x,y,opts={}){type(str,x,y,24,{family:mono,track:1.6,...opts})}

    rect(0,0,3000,2200,paper);
    type('Impossible Glints',x0-4,144,105,{family:serif});
    type('面孔档案',x0+800,136,37,{track:3});
    type(r.audience||viewNames[r.id],right,141,58,{align:'right',max:950});
    rect(x0,193,right-x0,2);
    const line=(s,x,y,o={})=>type(s,x,y,29,{color:muted,...o});
    const info=[sourceNames[r.source],'编辑 '+num(r.duration).toFixed(1)+' 秒'].filter(Boolean).join('   /   ');
    const desc=[
      ['最终造型',info],
      ['双色套印','蓝色记录塑形位移，朱红记录妆效色差'],
      ['遮挡裁片',r.items.length?'装饰遮挡处留白，占全图 '+m.occluded.toFixed(2)+'%':'未添加装饰，保留完整肖像']
    ];
    [r.final,r.duo,r.cut].forEach((p,j)=>{
      const x=x0+j*slot;
      g.drawImage(p,x,251,w,1200);
      type(desc[j][0],x,1524,39);
      line(desc[j][1],x,1576,{max:w});
    });
    rect(x0,1633,right-x0,2,ink,.43);
    const items=Array.from(new Set(r.items.map(t=>Wear.find(t.id)?.name||t.id)));
    const active=Beauty.tools.filter(t=>num(r.values[t.id])!==0).length;
    const details=[
      [r.base,'本轮原图',ink,active+' 项调参   /   '+r.items.length+' 件装饰',items.slice(0,4).join(' · ') + (items.length>4?' 等':'')],
      [plateFor(r,'warp'),'塑形位移',blue,'最大位移   '+m.max.toFixed(2)+' px','全图均值   '+m.mean.toFixed(2)+' px'],
      [plateFor(r,'makeup'),'妆效覆盖',accent,'全图平均色差强度   '+m.cover.toFixed(2)+'%','包含美白、修容和彩妆']
    ];
    details.forEach(([p,label,color,a,b],i)=>{
      const x=x0+i*slot,y=1685;
      g.drawImage(p,x,y,249,332);
      type(label,x+289,y+78,35,{color});
      line(a,x+289,y+156,{max:606});
      line(b,x+289,y+217,{max:606});
    });
    Object.values(paletteChoices(r)).filter(v=>v.applied).forEach((v,i)=>rect(x0+290+51*i,1953,34,34,v.hex));
    rect(x0,2060,right-x0,2,ink,.43);
    line('位移与色差在佩戴装饰前计算。裁片仅保留露出的部分，多件装饰重叠处只计一次。',x0,2135);
    micro('540 × 720 PX',right,2135,{align:'right'});
    return canvas;
  }
  const table=Array.from({length:256},(_,i)=>{
    let v=i;for(let b=0;b<8;b++)v=(v>>>1)^((v&1)?0xedb88320:0);return v>>>0;
  });
  function crc(buf){
    let c=0xffffffff;
    for(let j=0;j<buf.length;j++)c=(c>>>8)^table[(c^buf[j])&255];
    return (c^0xffffffff)>>>0;
  }
  const enc=new TextEncoder();
  function header(n){
    const b=new Uint8Array(n),d=new DataView(b.buffer);let p=0;
    const h={b,u16(v){d.setUint16(p,v,true);p+=2;return h},u32(v){d.setUint32(p,v,true);p+=4;return h}};
    return h;
  }
  function zip(){
    const local=[],central=[];
    let offset=0,centralLength=0,count=0;
    function add(path,data){
      const name=enc.encode(path),body=typeof data==='string'?enc.encode(data):data;
      const size=body.byteLength,check=crc(body);
      if(offset+size+name.length+30>0xffffffff||count>=65534)throw Error('导出量过大，请逐轮保存。');
      const info=h=>h.u16(20).u16(0x800).u16(0).u16(0).u16(33).u32(check).u32(size).u32(size).u16(name.length).u16(0);
      const front=info(header(30).u32(0x04034b50)).b;
      const back=info(header(46).u32(0x02014b50).u16(20)).u16(0).u16(0).u16(0).u32(0).u32(offset).b;
      local.push(front,name,body);central.push(back,name);
      offset+=front.length+name.length+size;centralLength+=back.length+name.length;count++;
    }
    function finish(){
      const end=header(22).u32(0x06054b50).u16(0).u16(0).u16(count).u16(count).u32(centralLength).u32(offset).u16(0).b;
      return new Blob([...local,...central,end],{type:'application/zip'});
    }
    return {add,finish};
  }
  const csv=rows=>'\ufeff'+rows.map(row=>row.map(v=>{
    if(typeof v==='number')return Number.isFinite(v)?String(v):'';
    const s=String(v??'');return '"'+(/^\s*[=+@-]/.test(s)?"'":'')+s.replace(/"/g,'""')+'"';
  }).join(',')).join('\r\n')+'\r\n';
  const png=async canvas=>{
    const blob=await new Promise((ok,fail)=>canvas.toBlob(b=>b?ok(b):fail(Error('图片生成失败，请逐轮重试。')),'image/png'));
    return new Uint8Array(await blob.arrayBuffer());
  };
  function fieldBytes(arr){
    const buf=new Uint8Array(4*arr.length),dv=new DataView(buf.buffer);
    for(let i=0;i<arr.length;i++)dv.setFloat32(4*i,arr[i],true);
    return buf;
  }
  function download(blob,name){
    const url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download=name;a.hidden=true;document.body.appendChild(a);
    try{a.click()}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)}
  }
  async function pack(rounds,withImages,single){
    if(!rounds.length)throw Error('请先完成一轮编辑。');
    const files=zip(),records=[];
    const summary=[['round','audience_id','audience','source','edit_seconds','mean_warp_px','max_warp_px','area_warp_ge_1px_pct','mean_tone_delta_pct','occlusion_pct','active_controls','push_count','heal_points','blush_points','light_points','accessory_count','logged_actions',...actions.map(k=>'events_'+k)]];
    const colorKeys=Object.keys(Beauty.palettes||{}),colorIds=colorKeys.map(k=>k+'Color');
    const accKeys=Wear.tools.map(t=>t.id),zones=new Set(Wear.tools.map(t=>t.zone));
    const controlKeys=Beauty.tools.map(t=>t.id);
    const knownTools=new Set([...kinds,...colorIds,...controlKeys,...accKeys]);
    const knownParams=new Set([...colorIds,...controlKeys,...Wear.tools.flatMap(t=>t.params.map(p=>p.id))]);
    summary[0].push('style_name',...colorKeys.flatMap(k=>[k+'Color',k+'_hex',k+'_applied']),'demo_index');
    const controls=[['round','audience_id','group','tool_id','tool_name','min','max','final_value','swatch_index','swatch_hex','swatch_applied']];
    const wardrobe=[['round','audience_id','layer','tool_id','tool_name','region','parameter_id','parameter_name','min','max','final_value']];
    const timeline=[['round','audience_id','event_no','t_ms','action','tool_id','parameter','before','after','layer','zone']];
    const trace=[['round','audience_id','sample_no','type','from_x','from_y','to_x','to_y','radius_px','strength']];
    for(let i=0;i<rounds.length;i++){
      const r=rounds[i],index=i+1,id=pick(viewNames,r.id,'other'),who=viewNames[id]||'其他';
      const source=pick(sourceNames,r.source,'unknown');
      const duration=num(r.duration),m=stats(r),values={},counts={},demoIndex=demoIndexOf(r);
      const stem=pad(index)+'_'+id+'/',colors=paletteChoices(r);
      const colorInfo=k=>colors[k]?[colors[k].index,colors[k].hex,Number(colors[k].applied)]:['','',''];
      for(const k of colorKeys)values[k+'Color']=colors[k]?.index||0;
      for(const t of Beauty.tools){
        const v=num(r.values[t.id]);values[t.id]=v;
        controls.push([index,id,t.group,t.id,t.name,t.min,t.max,v,...colorInfo(t.id)]);
      }
      for(const k of kinds)counts[k]=r.strokes.filter(v=>v.type===k).length;
      const items=r.items.map((item,j)=>{
        const t=Wear.find(item.id),vals={};
        for(const p of t.params){
          const v=num(item.values?.[p.id]??p.init);vals[p.id]=v;
          wardrobe.push([index,id,j+1,t.id,t.name,t.zone,p.id,p.name,p.min,p.max,v]);
        }
        return {layer:j+1,id:t.id,name:t.name,zone:t.zone,values:vals};
      });
      const eventCounts=Object.fromEntries(actions.map(a=>[a,0]));
      const events=(r.events||[]).map((e,j)=>{
        const action=actions.includes(e.action)?e.action:'other';
        if(action!=='other')eventCounts[action]++;
        const raw=e.tool||e.item?.id||e.id;
        const tool=knownTools.has(raw)?raw:'';
        const parameter=knownParams.has(e.id)?e.id:'';
        const before=Number.isFinite(e.from)?e.from:'';
        const after=Number.isFinite(e.to)?e.to:Number.isFinite(e.v)?e.v:'';
        const layer=Number.isInteger(e.layer)?e.layer+1:'', z=e.zone||e.item?.zone||Wear.find(tool)?.zone;
        const zone=zones.has(z)?z:'';
        timeline.push([index,id,j+1,num(e.t),action,tool,parameter,before,after,layer,zone]);
        return {t:num(e.t),action,tool,parameter,before,after,layer,zone};
      });
      const active=Beauty.tools.filter(t=>values[t.id]!==0).length;
      summary.push([index,id,who,source,duration,m.mean,m.max,m.warped,m.cover,m.occluded,active,...kinds.map(k=>counts[k]),items.length,events.length,...actions.map(k=>eventCounts[k]),Ink.style.name,...colorKeys.flatMap(colorInfo),demoIndex]);
      const row={round:index,id,audience:who,source,demoIndex,duration,stats:m,values,strokeCounts:counts,items,events,colors};
      if(withImages){
        Object.assign(row,{folder:stem,pts:r.pts,note:r.note||'',strokes:r.strokes,events:r.events||[]});
        r.strokes.forEach((s,j)=>trace.push([index,id,j+1,s.type,s.x,s.y,s.toX,s.toY,s.radius,s.strength]));
        for(const [file,canvas] of [['01_original',r.base],['02_retouched',r.face],['03_final',r.final],['04_warp',plateFor(r,'warp')],['05_makeup',plateFor(r,'makeup')],['06_accessories',layers(r)],['08_duo',r.duo],['10_cut',r.cut],['11_occlusion',r.matte]]){
          files.add(stem+file+'.png',await png(canvas));
        }
        const receipt=sheet(r);
        files.add(stem+'07_record.png',await png(receipt));
        receipt.width=receipt.height=1;
        for(let j=0;j<items.length;j++){
          const leaf=pad(j+1)+'_'+items[j].id+'.png';
          files.add(stem+'layers/'+leaf,await png(r.slices[j]));
          files.add(stem+'masks/'+leaf,await png(r.masks[j]));
        }
        files.add(stem+'occlusion_alpha.u8',r.cutAlpha||new Uint8Array(W*H));
        files.add(stem+'warp_px.f32',fieldBytes(r.field));
        files.add(stem+'makeup_weight.f32',fieldBytes(r.coverage));
        files.add(stem+'warp_dx_px.f32',fieldBytes(r.dx));
        files.add(stem+'warp_dy_px.f32',fieldBytes(r.dy));
      }
      records.push(row);
    }
    const stack=withImages&&rounds.filter(r=>r.items.length).length>=2;
    if(stack)files.add('occlusion_overlay.png',await png(Ink.overlay(rounds,2)));
    files.add('summary.csv',csv(summary));files.add('controls.csv',csv(controls));
    files.add('accessory_parameters.csv',csv(wardrobe));files.add('activity.csv',csv(timeline));
    if(withImages)files.add('brush_samples.csv',csv(trace));
    files.add('records.json',JSON.stringify({version:7,canvas:[W,H],withImages,edition:Ink.style,records},null,2));
    const notes=[
      'Impossible Glints  /  面孔档案',
      withImages?'本次导出包含原始照片、完整肖像、遮挡裁片、装饰图层、面部定位点、编辑详情与可能的文字备注。裁片中的留白仅适用于该图，完整档案内可见原始五官。请妥善保管。':'仅含结构化参数与统计。未包含照片、图层、面部定位、像素场、笔触坐标、备注或原始轨迹。',
      '一轮对应一个观看对象。round 从 1 开始，按本次导出包含的拍摄先后顺序排列。source 区分 camera、upload 和 demo。demo_index 和 demoIndex 仅对示例肖像有效，索引为 0 至 4。',
      'summary.csv 每轮一行，edit_seconds 为编辑秒数。均值和比例以整幅 540 × 720 画面计算，包含背景。位移与色差在添加装饰之前记录。',
      'mean_warp_px 和 max_warp_px 分别为塑形与推脸采样位移模长的均值和最大值。area_warp_ge_1px_pct 为位移达到 1 像素的全图占比。蓝墨强度随位移 d 增长，基础响应为 d / (d + 7.5)。',
      'mean_tone_delta_pct 为妆效覆盖图中局部色差强度的全图均值乘 100。对每个像素，以同一塑形和推脸参数下未施妆的底片为基准，计算美白、美化、修容、彩妆和局部画笔造成的最终净色差。设 d 为三个 8 位 sRGB 通道差值的均方根，强度为 (295/255) × d / (40 + d)。改变相互抵消时，红墨相应变浅。此值表示归一化色差强度，不能当作化妆面积。',
      'occlusion_pct 为所有装饰蒙版合并后透明度通道的全图均值除以 255 再乘 100。重叠部分按合并结果计算。它描述画面裁切量，无法衡量身份识别或视线追踪的效果。',
      '蓝色排线由塑形的横向和纵向位移共同弯折，蓝色等值线按位移量绘制。朱红等高线使用局部平滑后的妆效色差，色调以原始逐像素色差为准。线宽、纸纹与印刷网点仅用于显示。定量分析请使用表格及原始数据。',
      'controls.csv 给出各项最终参数。active_controls 为非零参数数量，不含装饰或色号。push_count 为保留的推脸记录数，其他 points 为笔刷采样点数。同一笔可有多个采样点。',
      'lipstickColor、blushColor、shadowColor 依次为唇色、腮红、眼影的色号，从 0 开始。hex 为所选色卡值。applied 为 1 表示该色号已启用。局部腮红画笔也可启用腮红色号。',
      'accessory_parameters.csv 按图层记录每件装饰的部位、上下位置、尺寸等各项参数及范围。activity.csv 记录事件顺序、相对时间 t_ms、动作、工具、参数及调整前后数值。事件计数包含之后被撤销或重置的操作。',
      'records.json 的 stats 中 mean、max、warped、cover、occluded 依次对应位移均值、最大位移、位移达到 1 像素的全图占比、全图平均色差强度、装饰覆盖占比。后三者为百分数。layer 从 1 开始，完整包内的原始 events 沿用程序索引，从 0 开始。'
    ];
    if(withImages)notes.push(
      '每轮文件夹内 01 至 07 依次为原图、未加装饰的修改结果、最终肖像、蓝版塑形、红版妆效、透明装饰合成、档案图。08_duo 为未裁切的完整双色套印。10_cut 为遮挡裁片，仅保留露出的铜版区域，装饰物遮挡处留白。未佩戴装饰时，10_cut 保留完整肖像。11_occlusion 为合并蒙版。layers 和 masks 分别保存每件装饰及对应蒙版。',
      'brush_samples.csv 保存最终笔触的采样位置与强度。原点在左上角，向右和向下为正方向。records.json 另含定位点、备注和交互日志。',
      '所有像素场为单通道 540 列 × 720 行，按行从左上起存储，无文件头。occlusion_alpha.u8 为合并蒙版的 8 位无符号通道值，0 表示保留，255 表示完全留白。各 .f32 为小端 float32。warp_px 为像素位移模长，makeup_weight 为 0 至 1 的色差强度。warp_dx_px 和 warp_dy_px 分别记录横纵采样偏移。输出像素 (x,y) 在美化后的原图上从 (x+dx,y+dy) 采样。此方向与手部推脸动作的方向可能不同。'
    );
    if(stack)notes.push('occlusion_overlay.png 将佩戴装饰的各轮裁片按双眼位置和间距对齐。每轮仅将露出的部分参与叠印。同一位置如在其他轮露出，叠印后仍可见。墨色深浅受原片、妆效和重叠的共同影响，无法直接读作出现次数。');
    files.add('README.txt','\ufeff'+notes.join('\r\n\r\n'));
    const filename='ImpossibleGlints_'+(single?records[0].id:(withImages?'Full':'Data'))+'.zip';
    const blob=files.finish();download(blob,filename);return blob;
  }
  return {stats,layers,sheet,exportRound:r=>pack([r],true,true),exportStudy:(rounds,includeImages=false)=>pack(rounds,includeImages===true,false)};
})();
