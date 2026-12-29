'use strict';
let shapeBin=0,fxBin=0;
const groupsFx=[['帽子与面罩',Wear.tools.slice(0,6).map(a=>a.id)],['眼镜与耳饰',Wear.tools.slice(6).map(a=>a.id)]];
const isPrint=k=>['warp','makeup','duo','cut','whole'].includes(k);
const shapeBins=[['轮廓',['slim','chin','cheekbone']],['眼眉',['eyes','spacing','canthus','browLift']],['鼻唇',['nose','noseTip','bridge','mouth','lips','smile','cupid']]];
function bins(list,chosen,click){return `<div class="bins">${list.map(([name,ids],i)=>`<button aria-pressed="${chosen===i}" onclick="${click}(${i})">${name}<sup>${ids.length}</sup></button>`).join('')}</div>`}
function switchFx(i){commitSlider();fxBin=i;controls()}
function switchShape(i){commitSlider();shapeBin=i;controls()}
function effectLibrary(layer){
 return bins(groupsFx,fxBin,'switchFx')+`<div class="effects">${groupsFx[fxBin][1].map(id=>{
  const t=findTool(id),worn=draft.items.some(o=>o.id===id);
  return `<button class="effect ${layer?.id===id?'selected':''}" aria-pressed="${worn}" aria-label="${t.name}" onclick="addLayer('${id}')" title="${worn?'调整':'试戴'}${t.name}"><img src="thumbs/w_${id}.webp" alt=""><span>${t.name}</span>${worn?svg('Check',14):''}</button>`
 }).join('')}</div>`
}
function outfitControl(){
 const layer=draft.items[current],t=layer&&findTool(layer.id);
 return effectLibrary(layer)+(t?`<div class="spread space"><h3>${t.name}</h3><button class="textlink" onclick="removeLayer(${current})">移除</button></div>
 <section class="sliders space">${t.params.map(p=>range('effect_'+p.id,p.name,p.min,p.max,layer.values[p.id],`slide('${p.id}',+this.value,true)`,'commitSlider()')).join('')}</section>
 <div class="secondary space">在肖像上拖动可调整高低和倾角。同一部位换款会替换原件。</div>`:
 '<p class="secondary space">选择一件试戴。帽子、口罩、眼镜等不同部位的装饰物可以叠戴。</p>')
}
function stylePanel(){
 return `<button type="button" class="proofEntry proofMore" onclick="openDegrees()"><span class="duoSwatch"></span>套印强度对照<small>用原片试印</small></button>`
}
function scaleBar(k){
 if(!['makeup','warp'].includes(k))return '';
 return `<div class="scale" style="background:linear-gradient(to right,${Ink.style[k].join(',')})"></div>`
}
function colorScale(k,r){
 if(!isPrint(k))return '';
 const both=k==='duo'||k==='whole'||k==='cut';
 const spec={warp:'蓝 · 塑形位移',makeup:'红 · 妆效覆盖'};
 const list=both?['warp','makeup']:[k];
 return `<div class="duoscale ${both?'':'solo'}">${list.map(t=>`<div>${spec[t]} <span>浅至深</span>${scaleBar(t)}</div>`).join('')}</div><div class="readout" id="readout">${readTip(k,r)}</div>`
}
function readTip(k,r){
 if(k==='cut'&&!r.items.length)return '本轮没有遮挡，保留整张铜版。';
 if(k==='cut'&&r.items.length)return '装饰物覆盖处留白。指向画面查看数值。';
 return '指向铜版查看位移和妆效变化'
}
function bindProbe(b,r,kind){
 const probe=e=>{
 const k=kind();if(!isPrint(k)||!$('readout')||!r.field)return;
 const [x,y]=pos(e,b),i=y*540+x,covered=(r.cutAlpha?.[i]||0)>127;
 if(covered&&k==='cut'){$('readout').textContent='装饰物遮挡处留白';return}
 $('readout').textContent='位移 '+r.field[i].toFixed(2)+' px　·　妆效色差 '+(r.coverage[i]*100).toFixed(2)+'%';
 };
 b.addEventListener('pointermove',probe);b.addEventListener('pointerdown',probe);
 b.addEventListener('pointerleave',()=>{if(isPrint(kind())&&$('readout'))$('readout').textContent=readTip(kind(),r)});
}
function processControls(){
 const ts=group===0?shapeBins[shapeBin][1].map(id=>Beauty.tools.find(t=>t.id===id)):Beauty.tools.filter(t=>t.group===groups[group]);
 let s=group===0?bins(shapeBins,shapeBin,'switchShape'):'';
 return s+'<section class="sliders g'+group+'">'+ts.map(t=>range('control_'+t.id,t.name,t.min,t.max,draft.values[t.id]||0,`slide('${t.id}',+this.value,false)`,'commitSlider()')+swatches(t)).join('')+'</section>';
}
function swatches(t){
 let p=Beauty.palettes[t.id];if(!p)return '';
 return `<div class="tints">${p.map((hex,i)=>`<button style="--spot:${hex}" aria-label="${t.name}色号 ${i+1}" title="${hex}" aria-pressed="${i===(draft.values[t.id+'Color']||0)}" onclick="tint('${t.id}',${i})"></button>`).join('')}</div>`
}
function tint(key,i){
 commitSlider();const id=key+'Color',from=draft.values[id]||0;
 if(from===i&&draft.values[key])return;
 saveUndo();draft.values[id]=i;log('color',{id,tool:id,from,to:i});
 if(!draft.values[key]){draft.values[key]=60;log('adjust',{id:key,tool:key,from:0,to:60})}

 changes=true;controls();repaint()
}

// Magnify the actual copperplate. The transformed canvas bounds keep the
// pixel readout registered when the print is moved under the viewing frame.
function mountDetail(b,r,kind){
 const button=$('magnify'),frame=b.parentElement;
 let t=0,zoom=false,loaded=null,key='',dx=0,dy=0,drag=null;
 const factor=2.6;
 function shift(x,y){
  const edge=(factor-1)*50;
  dx=clamp(x,-edge,edge);dy=clamp(y,-edge,edge);
  b.style.transform=zoom?`translate(${dx}%,${dy}%) scale(${factor})`:''
 }
 function clear(){
  clearTimeout(t);zoom=false;drag=null;frame.classList.remove('detail');
  button.hidden=!isPrint(kind());button.setAttribute('aria-pressed','false');
  button.innerHTML=svg('ZoomIn',16)+'放大细节';
  shift(0,0);
  if(b.width!==540){b.width=540;b.height=720}
  b.removeAttribute('tabindex');
  if(key!==kind()){if(loaded)loaded.width=loaded.height=1;loaded=null}
 }
 function reset(){
  clear();paste(b,r[kind()]);
  if($('readout'))$('readout').textContent=readTip(kind(),r)
 }
 button.onclick=()=>{
  if(zoom)return reset();
  if(stage!=='review'||!isPrint(kind()))return;
  zoom=true;frame.classList.add('detail');button.setAttribute('aria-pressed','true');
  button.innerHTML=svg('ZoomOut',16)+'查看全图';
  const {L,R}=r.pts,cx=(L[0]+R[0])/2,cy=(L[1]+R[1])/2+.28*(R[0]-L[0]);
  shift((.5-cx/540)*100*factor,(.5-cy/720)*100*factor);
  b.tabIndex=0;$('readout').textContent='拖动画面查看局部，也可使用方向键。';
  const bounds=frame.getBoundingClientRect();
  if(bounds.top<0||bounds.bottom>innerHeight)frame.scrollIntoView({block:'nearest',inline:'nearest'});
  t=setTimeout(()=>{
   if(!zoom||!b.isConnected)return;
   key=kind();
   try{
    if(!loaded)loaded=Ink.print(r,key,1,2);
    b.width=loaded.width;b.height=loaded.height;paste(b,loaded)
   }catch{reset();notice('暂时无法放大，可保存高清图查看。')}
  },35)
 };
 b.addEventListener('pointerdown',e=>{
  if(!zoom||e.button!==0||drag)return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,dx,dy};b.setPointerCapture(e.pointerId);e.preventDefault()
 });
 b.addEventListener('pointermove',e=>{
  if(!zoom||!drag||drag.id!==e.pointerId)return;
  const rect=frame.getBoundingClientRect();
  shift(drag.dx+(e.clientX-drag.x)*100/rect.width,drag.dy+(e.clientY-drag.y)*100/rect.height)
 });
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,e=>{if(drag?.id===e.pointerId)drag=null});
 b.addEventListener('keydown',e=>{
  if(!zoom)return;
  if(e.key==='Escape'){reset();button.focus();return}
  if(e.key.startsWith('Arrow')){
    e.preventDefault();shift(dx+(e.key==='ArrowRight'?-10:e.key==='ArrowLeft'?10:0),dy+(e.key==='ArrowDown'?-10:e.key==='ArrowUp'?10:0))
  }
 });
 b.clearDetail=clear
}
