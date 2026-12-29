/* An independent proofing table. The camera, gestures, tool history and saved
   records are left untouched. Time in the proofing dialog is excluded from editing. */
const openDegrees=(()=>{
  const box=$('strength');
  const modeNames={face:'彩色肖像',duo:'双色套印',trace:'仅看痕迹'};
  const slider=(id,title,caption)=>`<div class="degreeLine ${id}">
    <label for="${id}"><b>${title}</b><span>${caption}</span><output id="${id}Val" for="${id}">50%</output></label>
    <input aria-label="${title}强度" type="range" id="${id}" min="0" max="100" step="1" value="50">
  </div>`;
  const delay=ms=>new Promise(r=>setTimeout(r,ms));
  return async function(){
    if(box.open||stage!=='review'||!reviewing||!ended)return;
    const src={base:reviewing.base,pts:reviewing.pts};
    let x=50,y=50,mode='duo',timer,closed=false,busy=false,rendered=null,signature='';
    box.innerHTML=`<div class="studyLayout">
      <section class="trialPrint">
        <canvas id="strike" width="540" height="720" aria-label="铜版试印肖像"></canvas>
        <div class="inkAbsent" hidden id="absent">两版均未着墨</div>
        <div class="trialNumbers" aria-live="polite"><span>最大位移 <b id="peak"></b></span><span>全图平均妆效色差 <b id="tintAvg"></b></span></div>
      </section>
      <section class="trialControls">
        <div class="trialTitle"><div><div class="trialKicker">INTAGLIO　 /　 STUDY</div><h2 id="strengthTitle">套印强度对照</h2></div>
        <button class="iconbtn" id="closeTrial" aria-label="关闭试印">${svg('X')}</button></div>
        <div class="trialTabs">${Object.entries(modeNames).map(([k,t])=>`<button data-kind="${k}">${t}</button>`).join('')}</div>
        <div class="trialLevels"><span>同步试印</span>${Degrees.marks.map(n=>`<button data-level="${n}">${n}%</button>`).join('')}</div>
        ${slider('relief','塑形','眉眼、鼻翼和嘴唇')}
        ${slider('tint','修容','颧骨、鼻梁与下颌的光影')}
        <div class="trialQuick"><button data-pair="100,0">只印塑形</button><button data-pair="0,100">只印修容</button><button data-pair="50,50">各半套印</button></div>
        <div class="trialBottom">
        <p>以本轮原片试印，百分比为预设强度。三联图依次显示纯塑形、各半套印和纯修容。试印不计入档案。</p>
        <div class="trialSave"><button data-save="current">${svg('Download',16)}保存单张</button><button data-save="triptych">下载三联图</button><button data-save="five">下载五档图</button><button data-save="matrix">下载九宫格</button></div>
        <div id="proofStatus" role="status"></div></div>
      </section></div>`;
    const buttons=s=>[...box.querySelectorAll(s)];
    const levels=buttons('[data-level]'),modes=buttons('[data-kind]'),savers=buttons('[data-save]'),pairs=buttons('[data-pair]');
    const report=s=>$('proofStatus').textContent=s;
    function retrieve(){
      const key=x+','+y;
      if(key!==signature){
        rendered=Degrees.make(src,x,y);signature=key;
      }
      return rendered;
    }
    function draw(){
      if(closed||!box.open)return;
      const r=retrieve(),s=Archive.stats(r);
      $('strike').getContext('2d').drawImage(Degrees.print(r,mode),0,0);
      $('strike').setAttribute('aria-label',modeNames[mode]+'，塑形 '+x+'%，修容 '+y+'%');
      $('peak').textContent=s.max.toFixed(2)+' px';
      $('tintAvg').textContent=s.cover.toFixed(2)+'%';
      $('absent').hidden=mode!=='trace'||x+y!==0;
    }
    function update(a,b,wait=0){
      x=a;y=b;
      if(!busy)report('');
      for(const [id,v] of [['relief',x],['tint',y]]){
        $(id).value=v;$(id).style.setProperty('--hi',v+'%');$(id+'Val').textContent=v+'%';
      }
      for(const el of levels)el.setAttribute('aria-pressed',x===y&&x===+el.dataset.level);
      for(const el of modes)el.setAttribute('aria-pressed',mode===el.dataset.kind);
      for(const el of pairs)el.setAttribute('aria-pressed',x+','+y===el.dataset.pair);
      clearTimeout(timer);timer=setTimeout(draw,wait);
    }
    async function download(kind){
      if(busy)return;
      busy=true;
      for(const b of savers)b.disabled=true;
      const captureMode=mode,atX=x,atY=y,record=retrieve();
      try{
        report('正在试印…');
        await delay(40);
        if(closed)return;
        const visit=async(n,total)=>{
          if(closed)throw new Error('closed');
          report('正在试印  '+n+' / '+total);
          await delay(24);
          if(closed)throw new Error('closed');
        };
        if(kind==='current'){
          savePng(Degrees.print(record,captureMode,3),'Proof_'+captureMode+'_S'+atX+'_C'+atY);
        }else{
          const board=kind==='triptych'?await Degrees.triptych(src,visit):await Degrees.board(src,kind,visit);
          if(!closed)savePng(board,'Proof_'+kind);
        }
        if(!closed)report('已生成 PNG，请查看浏览器下载记录。');
      }catch(e){if(!closed)report('生成失败，请重试或选择单张。')}
      finally{busy=false;for(const b of savers)b.disabled=false}
    }
    for(const el of modes)el.onclick=()=>{mode=el.dataset.kind;update(x,y)};
    for(const el of levels)el.onclick=()=>update(+el.dataset.level,+el.dataset.level);
    for(const el of pairs)el.onclick=()=>{mode='duo';update(...el.dataset.pair.split(',').map(Number))};
    for(const el of savers)el.onclick=()=>download(el.dataset.save);
    for(const id of ['relief','tint'])$(id).oninput=()=>update(+$('relief').value,+$('tint').value,55);
    $('closeTrial').onclick=()=>box.close();
    box.onclose=()=>{
      closed=true;clearTimeout(timer);
      box.replaceChildren();box.onclose=null;
    };
    box.showModal();box.scrollTop=0;update(x,y);
  };
})();
