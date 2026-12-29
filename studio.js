"use strict";
const $=id=>document.getElementById(id), app=$('app'), dialog=$('modal'), clone=o=>JSON.parse(JSON.stringify(o));
const svg=(k,w=18)=>`<svg aria-hidden="true" width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${icons[k]||''}</svg>`;
const html=s=>String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const btn=(name,icon,act,cl='')=>`<button class="action ${cl}" onclick="${act}">${icon?svg(icon):''}${name}</button>`;
const ib=(name,icon,act)=>`<button class="iconbtn" title="${name}" aria-label="${name}" onclick="${act}">${svg(icon)}</button>`;
const divider='<hr class="divider">', n2=n=>String(n).padStart(2,'0'), clamp=(v,a,b)=>Math.min(b,Math.max(a,v));

const audiences=[
 ['intimate','亲密的人','你正准备把一张近照发给很亲近的人。对方熟悉你日常的样子。','Intimacy'],
 ['professional','面试官','面试即将开始。屏幕另一端的面试官会先看到你的这张照片。','Interview'],
 ['public','网络陌生人','这张照片将出现在公开的个人主页上，任何路过的人都能看到。','Public'],
 ['camera','公共摄像头','你刚走进一座车站。入口处的摄像头拍下了你经过的这一刻。','Surveillance'],
 ['ai','面部分析 AI','想象一套面部分析程序将读取这张照片，并把分析结果展示给他人。','Algorithm'],
 ['future','五年后的观众','五年后，有人重新打开今天的影像。那时的人并不了解此刻发生了什么。','Future']
];
const rehearsal=location.hash==='#demo';
const sourceNames={demo:'示例肖像',camera:'现场拍摄'};
const pointNames={L:'左眼',R:'右眼',N:'鼻尖',M:'嘴唇',A:'左脸缘',B:'右脸缘',C:'下巴'};
const defaults={L:[180,288],R:[360,288],N:[270,392],M:[270,474],A:[90,380],B:[450,380],C:[270,590]};
const groups=['塑形','美化','彩妆','画笔','装饰物'],viewLabels={duo:'双色套印',final:'成图',base:'原图',face:'摘下装饰',warp:'塑形位移',makeup:'妆效覆盖',cut:'遮挡裁片'};
const brushes={push:['推脸','Hand','按住面部，顺着想改变的方向拖动。'],heal:['祛斑','Eraser','点按或涂过斑点，柔化局部细节。'],blush:['腮红','Brush','沿着脸颊轻扫，调整力度控制颜色深浅。'],light:['提亮','Sparkles','在需要提亮的部位点按或涂抹。']};
let who=-1,rounds=[],stream=null,camToken=0,stage='choose',draft=null,reviewing=null,ended=false;
let countdown=0,waitClock=0,delayShot=false,showGuide=true,fileToken=0;
let noticeTimer;function notice(text){clearTimeout(noticeTimer);$('notice').textContent=text;noticeTimer=setTimeout(()=>$('notice').textContent='',3800)}
function showDialog(title,body,yes,callback){
 dialog.innerHTML=`<div class="spread"><h2>${title}</h2>${ib('关闭','X',"dialog.close()")}</div>${body}${yes?`<div class="twocol space">${btn('取消','','dialog.close()')}${btn(yes,'','dialog.close();dialog.go()','primary')}</div>`:''}`;
 dialog.go=callback;if(!dialog.open)dialog.showModal()
}
function help(){
 if(countdown)cancelShot();
 showDialog(ended?'关于面孔档案':'拍摄说明',ended?
 `<p>蓝色随塑形位移加深，朱红随美白、修容和彩妆产生的实际色差加深。两种颜色记录最终改动。</p>
 <p>遮挡裁片只保留露出的铜版。透明眼镜仅镜框留白，墨镜和竖纹镜片整片留白。双色套印和单色版保留遮挡前的面孔。</p>
 <p>照片只保存在当前页面。关闭或刷新前，可以下载单张图或本次档案。</p>`:
 `<p>这里有六种虚构的观看情境。每次选择一位观看对象，${rehearsal?'使用示例肖像预演拍摄。':'允许浏览器使用相机，准备好后按下快门。拍照后相机会自动关闭。'}</p>
 <p>拍好后可以修图，也可以保留原样。完成本轮后再选下一位，结束体验后一起查看结果。</p>
 <p>照片和编辑记录只保存在当前页面，不会发给观看对象。关闭或刷新页面会清空本次体验。</p>`);
}
$('about').innerHTML=svg('CircleHelp');
function cnew(w=540,h=720){const a=document.createElement('canvas');a.width=w;a.height=h;return a}
function paste(dst,src){if(!dst||!src)return;const ctx=dst.getContext('2d');ctx.clearRect(0,0,dst.width,dst.height);ctx.imageSmoothingQuality='high';ctx.drawImage(src,0,0,dst.width,dst.height)}
function canvasEl(id,alt,cl=''){return `<canvas id="${id}" width="540" height="720" class="${cl}" role="img" aria-label="${alt}"></canvas>`}
function pos(e,b){const rect=b.getBoundingClientRect();return [Math.round(clamp((e.clientX-rect.left)*540/rect.width,0,539)),Math.round(clamp((e.clientY-rect.top)*720/rect.height,0,719))]}
function header(index){
 document.body.dataset.phase=stage;
 $('steps').innerHTML=['选择对象','拍照','修图','查看结果'].map((v,i)=>`<span ${index===i?'class="active" aria-current="step"':''}>${v}</span>`).join('<i></i>');
 $('collection').innerHTML=`${rehearsal?'<span class="rehearse">示例模式</span>':''}<span class="countText">已完成</span><span class="counter">${rounds.length} / 6</span>`
}
function topPage(){window.scrollTo(0,0)}
const art=i=>`<span class="etching" aria-hidden="true" style="background-position:${i%3*50}% ${i>2?100:0}%"></span>`;
function chooseScreen(){
 stopCam();ended=false;stage='choose';who=-1;draft=reviewing=null;header(0);
 const count=rounds.length;
 app.innerHTML=`<section class="gallery">
 <div class="welcome"><div><h1>${count?'下一张，给谁看？':'这一次，谁在看你？'}</h1>
 <p>${rehearsal?'选择一位观看对象，用示例肖像预演拍摄。':'选择一位观看对象，允许使用相机后拍照。'}</p></div>
 ${count?btn('结束体验，查看结果','','askEnd()','sm endlink'):rehearsal?'':'<button class="textlink qrEntry" onclick="phoneEntry()">'+svg('ScanLine',20)+'用手机拍摄</button>'}</div>
 <div class="viewers">${audiences.map(([id,name,,english],i)=>{
 const done=rounds.some(r=>r.id===id);
 return `<button class="viewer${done?' done':''}" aria-label="${name}${done?'，已完成':''}" ${done?'disabled':''} onclick="choose(${i})">${art(i)}<span class="viewerName">${name}</span><span class="viewerMeta">${done?svg('Check',15)+'已完成':english}</span></button>`
 }).join('')}</div>
 <footer class="privacy">${svg('LockKeyhole',16)}<span>${rehearsal?'此模式使用合成肖像，不会开启相机。':'观看情境均为虚构，照片只在本机处理。'}刷新页面会清空记录。</span></footer>
 </section>`;
 topPage()
}
function choose(i){
 if(stage!=='choose'||ended||!audiences[i]||rounds.some(r=>r.id===audiences[i][0]))return;
 who=i;camera()
}
function stopCam(){
 camToken++;clearInterval(countdown);countdown=0;clearTimeout(waitClock);
 if(stream){const old=stream;stream=null;old.getTracks().forEach(t=>t.stop())}
 const video=$('live');if(video)video.srcObject=null
}
window.addEventListener('pagehide',stopCam);
window.addEventListener('beforeunload',e=>{if(rounds.length||draft){e.preventDefault();e.returnValue=''}});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&stage==='camera'&&!rehearsal&&stream)cameraProblem('pause')
});
window.addEventListener('pageshow',e=>{if(e.persisted&&stage==='camera'&&!rehearsal)cameraProblem('pause')});
const photoLink='https://liujianan75.github.io/ImpossibleGlints/';
function phoneEntry(){
 showDialog('用手机拍摄',`<div class="phoneInvite">
 <p>用手机相机扫码，在 Safari 或 Chrome 中打开。选好观看对象，允许使用相机后就可以拍照。</p>
 <img src="phone.png" width="245" height="245" alt="拍摄版网址二维码">
 <p>手机上会开始一次新体验。照片和编辑记录只保留在拍摄设备的当前页面。</p>
 <textarea rows="2" aria-label="拍摄版网址" onclick="this.select()" readonly>${photoLink}</textarea>
 ${btn('复制拍摄链接','Copy','copyCameraLink(this)','primary')}
 </div>`)
}
async function copyCameraLink(button){
 try{
  await navigator.clipboard.writeText(photoLink);
  button.textContent='链接已复制'
 }catch{
  const field=dialog.querySelector('.phoneInvite textarea');
  if(!field)return;
  field.focus();field.select();field.setSelectionRange(0,photoLink.length);
  button.textContent='已选中网址，请手动复制'
 }
}
function canUseStillCamera(){
 return !!(navigator.maxTouchPoints&&'capture' in $('file'))
}
function systemCamera(){
 if(stage!=='camera'||rehearsal||!canUseStillCamera())return;
 // Cancel any late permission reply before handing control to the OS.
 cameraProblem('native');
 fileToken=camToken;
 $('file').value='';
 $('file').click()
}
function cameraOptions(){
 if(rehearsal)return btn('重新载入示例','RefreshCw','camera()','primary');
 return btn('重新开启相机','Camera','camera()','primary')+
  (canUseStillCamera()?btn('使用系统相机拍照','Aperture','systemCamera()'):'')+
  `<button class="textlink phoneHelp" onclick="phoneEntry()">${svg('ScanLine',17)}${canUseStillCamera()?'查看拍摄链接':'用手机扫码拍摄'}</button>`
}

function cameraProblem(code){
 stopCam();if(stage!=='camera')return;
 const causes={
  NotAllowedError:['相机权限未开启','请在浏览器的网站设置中允许使用相机。如果从应用内打开，请改用 Safari 或 Chrome。'],
  SecurityError:['相机访问受限','请复制拍摄链接，在 Safari 或 Chrome 中直接打开并允许使用相机。'],
  NotFoundError:['未找到摄像头','请连接摄像头后重试，或在有前置相机的手机上打开此页面。'],
  NotReadableError:['暂时无法使用相机','请关闭正在使用摄像头的其他应用，再试一次。'],
  native:['使用系统相机','拍摄后确认使用照片，即可在本页继续修图。'],
  pause:['相机已暂停','重新开启相机即可继续这一轮。'],
  demo:['示例未能载入','请重新载入示例。']
 };
 const [title,reason]=causes[code]||['无法开启相机','请使用系统浏览器打开此页面，检查相机权限后重试。'];
 $('photoArea').innerHTML=`<div class="camProblem" role="status">${svg('CameraOff',30)}<h2>${title}</h2><p>${reason}</p>
 ${cameraOptions()}</div>`;
 $('cameraActions').innerHTML=''
}
function waitMessage(){return `<div id="waiting" class="camProblem" role="status">${svg('Camera',32)}<p>${rehearsal?'准备示例肖像':'正在开启相机…'}</p></div>`}
let demoFace=null;
function requestVideo(){return navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'user'},width:{ideal:1440},height:{ideal:1080}}})}
async function camera(){
 stopCam();if(ended||who<0)return;
 stage='camera';header(1);const token=camToken;
 const [,name,scene,english]=audiences[who];
 app.innerHTML=`<section class="sitting">
 <div class="direction">${art(who)}<div><div class="label">${english}</div><h1>${name}</h1><p>${scene}</p></div>
 <button class="textlink again" onclick="chooseScreen()">${svg('RefreshCw')}重选对象</button></div>
 <div class="cameraWork"><div id="photoArea" class="frame">${waitMessage()}</div>
 <div id="cameraActions"></div></div></section>`;topPage();
 try{
  if(rehearsal){
    const img=new Image();img.src='faces.webp';await img.decode();
    if(token!==camToken)return;
    demoFace=Proofs.portrait(img,0);$('photoArea').innerHTML=canvasEl('demoView','试拍示例肖像');
    paste($('demoView'),demoFace);
  }else{
    const policy=document.permissionsPolicy||document.featurePolicy;
    if(!navigator.mediaDevices?.getUserMedia||policy?.allowsFeature?.('camera')===false)return cameraProblem('SecurityError');
    waitClock=setTimeout(()=>{if(token===camToken&&$('waiting'))$('waiting').innerHTML=`<p>请在浏览器弹窗中允许开启相机。</p>${cameraOptions()}`},9000);
    let feed;
    try{feed=await requestVideo()}catch(e){
     if(token!==camToken)return;
     if(e.name!=='OverconstrainedError')throw e;
     feed=await navigator.mediaDevices.getUserMedia({audio:false,video:true})
    }
    if(token!==camToken||document.hidden){feed.getTracks().forEach(t=>t.stop());if(token===camToken)cameraProblem('pause');return}
    stream=feed;
    feed.getVideoTracks()[0].addEventListener('ended',()=>{if(token===camToken)cameraProblem('pause')},{once:true});
    $('photoArea').insertAdjacentHTML('afterbegin','<video playsinline muted autoplay id="live" aria-label="相机预览"></video>');
    const v=$('live');v.muted=true;v.srcObject=feed;
    await v.play();if(token!==camToken)return;
    clearTimeout(waitClock);$('waiting').remove()
  }
  $('photoArea').insertAdjacentHTML('beforeend',`<span class="brackets"></span><div class="facescope" id="guide" ${showGuide?'':'hidden'}></div>
    <div class="topmark">${rehearsal?'示例 · ':''}${name}</div><span id="countdown" role="status"></span>`);
  shutterUI()
 }catch(err){if(token===camToken)cameraProblem(rehearsal?'demo':err.name)}
}
function shutterUI(){
 $('cameraActions').innerHTML=`<div class="shutterBar">
  <button aria-pressed="${delayShot}" onclick="delayShot=!delayShot;shutterUI()">${svg('Timer')}${delayShot?'3 秒后拍':'定时 3 秒'}</button>
  <button id="snap" class="shutter" aria-label="${rehearsal?'模拟拍照':'拍照'}" title="拍照" onclick="shutter()">${svg('Camera',25)}</button>
  <button aria-pressed="${showGuide}" onclick="showGuide=!showGuide;$('guide').hidden=!showGuide;shutterUI()">${svg('ScanFace')}辅助线</button></div>`
}
function cancelShot(){clearInterval(countdown);countdown=0;if(stage==='camera'&&$('countdown')){$('countdown').textContent='';shutterUI()}}
function shutter(){
 if(stage!=='camera'||countdown)return;
 if(!delayShot)return snap();
 let n=3;$('countdown').textContent=n;
 $('cameraActions').innerHTML='<div class="shutterBar cancel">'+btn('取消定时','X','cancelShot()','sm')+'</div>';
 countdown=setInterval(()=>{if(--n>0){$('countdown').textContent=n;return}cancelShot();snap()},1000)
}
function snap(){
 if(stage!=='camera')return;
 if(rehearsal)return beginPortrait(demoFace,Proofs.landmarks[0]);
 const v=$('live');if(!stream||!v?.videoWidth||v.readyState<2)return notice('请稍等，正在准备画面。');
 const a=cnew(),g=a.getContext('2d'),w=v.videoWidth,h=v.videoHeight,s=Math.max(540/w,720/h);
 g.translate(540,0);g.scale(-1,1);g.drawImage(v,(540-w*s)/2,(720-h*s)/2,w*s,h*s);
 beginPortrait(a)
}
$('file').onchange=async e=>{
 const f=e.target.files[0];if(!f||stage!=='camera'||rehearsal)return;
 e.target.value='';const token=fileToken,url=URL.createObjectURL(f);
 try{
  const img=new Image();img.src=url;await img.decode();
  if(stage!=='camera'||token!==camToken)return;
  const a=cnew(),g=a.getContext('2d'),w=img.naturalWidth,h=img.naturalHeight,s=Math.max(540/w,720/h);
  g.drawImage(img,(540-w*s)/2,(720-h*s)/2,w*s,h*s);beginPortrait(a)
 }catch{notice('无法读取这张照片，请再次拍摄。')}finally{URL.revokeObjectURL(url)}
};
function beginPortrait(base,supplied){
 stopCam();
 let marks=supplied;
 if(!marks)try{marks=Guides.estimate(base)}catch{}
 if(!marks||!validPoints(marks))marks=defaults;
 draft={id:audiences[who][0],audience:audiences[who][1],source:rehearsal?'demo':'camera',style:1,demoIndex:rehearsal?0:null,pts:clone(marks),base,values:{},strokes:[],items:[],events:[],duration:0,note:''};
 group=0;shapeBin=0;fxBin=0;current=-1;brush='push';undoStack=[];redoStack=[];radius=56;power=70;
 if(location.hash==='#dress')group=4;
 startEdit()
}

const range=(id,label,min,max,value,handler,end='',units='')=>`<label class="adjust"><span class="spread">${label}<output id="v_${id}">${value}${units}</output></span><input type="range" min="${min}" max="${max}" id="${id}" value="${value}" oninput="track(this,'${units}');${handler}" onchange="${end}"></label>`;
function track(el,units=''){let a=+el.min,b=+el.max,x=+el.value,o=clamp(0,a,b),pct=v=>100*(v-a)/(b-a)+'%';el.style.setProperty('--lo',pct(Math.min(o,x)));el.style.setProperty('--hi',pct(Math.max(o,x)));if($('v_'+el.id))$('v_'+el.id).textContent=x+units}
function initTracks(){app.querySelectorAll('input[type=range]').forEach(e=>track(e,e.id==='zoom'?'%':''))}

let drag=null,calibKey='L',points;
function validPoints(p){
 return p.L[0]+45<=p.R[0]&&p.A[0]+75<=p.B[0]&&p.N[1]>Math.min(p.L[1],p.R[1])&&p.M[1]>p.N[1]&&p.C[1]>p.M[1]
}
function align(){
 if(stage!=='edit'||!draft)return;
 commitSlider();draft.duration=elapsed();stage='align';header(2);drag=null;
 points=clone(draft.pts);
 app.innerHTML=`<div class="layout align"><section class="panel vertical"><h1>微调五官位置</h1>
 <p>把圆点移到瞳孔、鼻尖、唇中、两侧脸颊外缘和下巴。左右以画面为准。</p>
 <div class="row wrap">${Object.entries(pointNames).map(([k,v])=>`<button id="pt${k}" class="pill" onclick="selectPoint('${k}')">${v}</button>`).join('')}</div>
 <span class="secondary">可直接拖动圆点，或选中后用方向键微调。</span>
 </section>
 <div class="photo"><div class="frame">${canvasEl('calibrate','面部定位点')}</div>
 <div class="caption">${audiences[who][1]}<button onclick="points=clone(draft.pts);drawAlign()">恢复定位点</button></div></div>
 <section class="panel vertical">${btn('应用并返回修图','Check','savePoints()','primary')}${btn('取消','','startEdit()','ghost')}</section></div>`;
 const b=$('calibrate');b.onpointerdown=e=>{
 const [x,y]=pos(e,b);const key=Object.keys(points).sort((k,h)=>Math.hypot(x-points[k][0],y-points[k][1])-Math.hypot(x-points[h][0],y-points[h][1]))[0];
 if(Math.hypot(x-points[key][0],y-points[key][1])>34)return;
 drag={key,x,y};b.setPointerCapture(e.pointerId);selectPoint(key)
 };
 b.onpointermove=e=>{if(!drag)return;points[drag.key]=pos(e,b);drawAlign()};
 b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>drag=null;
 selectPoint('L');topPage()
}
function savePoints(){
 if(!validPoints(points))return notice('请核对双眼、鼻尖、脸缘、嘴唇和下巴的位置。');
 saveUndo();draft.pts=clone(points);startEdit()
}
function selectPoint(k){calibKey=k;Object.keys(points).forEach(p=>$('pt'+p).classList.toggle('selected',p===k));drawAlign()}
function drawAlign(){const b=$('calibrate'),c=b.getContext('2d');paste(b,draft.base);
 for(const [k,[x,y]] of Object.entries(points)){
  c.beginPath();c.fillStyle=k===calibKey?'#233e87':'#fff';c.arc(x,y,11,0,Math.PI*2);c.fill();c.lineWidth=3;c.strokeStyle=k===calibKey?'#fff':'#203777';c.stroke();
  c.fillStyle='#15152bcc';const a=clamp(x,43,497),t=y>55?y-52:y+18;c.fillRect(a-38,t,76,28);c.fillStyle='#fff';c.textAlign='center';c.font='17px sans-serif';c.fillText(pointNames[k],a,t+20);
 }
}
let group=0,current=-1,brush='push',undoStack=[],redoStack=[],radius=56,power=70;
let renderTask=0,editStart,strokeDrag=null,editingValue=null,changes=true,cache=[],lastFace=null;
const findTool=Wear.find;
const snapshot=()=>clone({pts:draft.pts,values:draft.values,strokes:draft.strokes,items:draft.items});
function elapsed(){return draft.duration+(performance.now()-editStart)/1000}
function log(action,ext={}){draft.events.push({t:Math.round(elapsed()*1000),action,...clone(ext)})}
function saveUndo(s=snapshot()){undoStack.push(s);if(undoStack.length>70)undoStack.shift();redoStack=[]}
let wearingDrag=null,comparing=false;
function startEdit(){
 stage='edit';header(2);editStart=performance.now();wearingDrag=null;changes=true;cache=[];editingValue=null;strokeDrag=null;comparing=false;
 const done=rounds.length===5?'完成并查看结果':'完成本轮';
 app.innerHTML=`<div class="layout edit">
 <section class="panel editTools"><div class="bar" id="categories"></div><div class="controlScroll" id="toolsBody"><div id="controls" class="space"></div>
 <div class="toolFoot">${divider}<div class="spread toolsHead"><h3>已戴装饰 <span class="meta" id="layerNo"></span></h3><button class="textlink" onclick="changeGroup(4)">${svg('Plus')}添加</button></div><div id="layers" class="layerlist space"></div></div></div>
 </section>
 <div class="photo">
 <div class="mobileEdit"><button onclick="retake()" class="textlink">重拍</button><b>${draft.audience}</b>${btn(done,'','finish()','primary sm')}</div>
 <div class="frame" id="editFrame">${canvasEl('preview','正在修图的照片')}</div>
 <div class="navrow">${ib('撤销','Undo2','undoEdit(false)').replace('<button','<button id="undo"')}
 ${ib('重做','Redo2','undoEdit(true)').replace('<button','<button id="redo"')}
 ${ib('清除本轮调整','RotateCcw','resetEdits()')}<div class="grow"></div><button id="compare" class="pill">${svg('Eye')}按住看原图</button></div></div>
 <section class="panel editContext">${art(who)}<div class="label">${audiences[who][3]}</div>
 <h2>${draft.audience}</h2><p>${audiences[who][2]}</p>
 <div class="vertical tight editNext">${btn(done,'Check','finish()','primary')}${btn('重新拍摄','Camera','retake()','ghost')}</div>
 <div class="fine"><button class="textlink" onclick="align()">${svg('ScanFace')}微调五官位置</button><button onclick="changeViewer()">重选对象</button></div>
 </section></div>`;
 const cmp=$('compare');cmp.oncontextmenu=e=>e.preventDefault();cmp.onpointerdown=e=>{cmp.setPointerCapture(e.pointerId);comparing=true;displayPreview()};
 cmp.onpointerup=cmp.onpointercancel=cmp.onlostpointercapture=cmp.onblur=()=>{comparing=false;displayPreview()};
 cmp.onkeydown=e=>{if([' ','Enter'].includes(e.key)){comparing=true;displayPreview()}};cmp.onkeyup=()=>{comparing=false;displayPreview()};
 bindBrush();bindDress();controls();repaint();topPage()
}
function discardFor(next){
 if(renderTask){cancelAnimationFrame(renderTask);renderTask=0}
 resetDraft();next()
}
function retake(){showDialog('重新拍摄？','<p>本轮照片和调整会被清除。其他已完成的轮次不受影响。</p>','重新拍摄',()=>discardFor(camera))}
function changeViewer(){showDialog('重选观看对象？','<p>将放弃当前照片和调整，回到选择页。</p>','重选对象',()=>discardFor(chooseScreen))}
function changeGroup(i){commitSlider();group=i;controls();layersPanel();$('toolsBody').scrollTop=0}
function pickBrush(k){brush=k;radius=k==='push'?56:k==='heal'?12:34;changeGroup(3)}
function setInteractive(){
 $('editFrame').classList.toggle('interactive',group===3||group===4&&current>=0)
}
function displayPreview(){
 if(stage!=='edit')return;
 paste($('preview'),comparing?draft.base:draft.final)
}
function queuePaint(geometry=false){
 changes=changes||geometry;
 if(!renderTask)renderTask=requestAnimationFrame(()=>{renderTask=0;if(stage==='edit')repaint()})
}
function repaint(){
 if(renderTask){cancelAnimationFrame(renderTask);renderTask=0}
 if(changes||!draft.face){Object.assign(draft,Beauty.render(draft.base,draft.pts,draft.values,draft.strokes));changes=false}
 if(lastFace!==draft.face){cache=[];lastFace=draft.face}
 Wear.apply(draft,cache,1);
 displayPreview();layersPanel();historyButtons();setInteractive()
}

function controls(){
 $('categories').innerHTML=groups.map((n,i)=>`<button aria-pressed="${group===i}" class="${group===i?'selected':''}" onclick="changeGroup(${i})">${n}</button>`).join('');
 const body=$('controls');
 if(group<3){
 body.innerHTML=processControls()+divider+
 (group===0?`<button class="textlink" onclick="changeGroup(3)">${svg('Hand')}用手指自由推脸</button>`:`<span class="secondary">${group===1?'想精确祛斑，可切换到画笔工具。':'调整局部颜色，拖回零点可移除。'}</span>`);
 }else if(group===3){
 body.innerHTML=`<div class="vertical"><div class="tools draw">${Object.entries(brushes).map(([k,[v,i]])=>`<button class="tool ${brush===k?'selected':''}" onclick="pickBrush('${k}')">${svg(i)}${v}</button>`).join('')}</div><div class="note">${brushes[brush][2]}</div>
 ${range('brushRadius','笔刷半径',4,118,radius,'radius=+this.value') }${range('brushPower','力度',1,100,power,'power=+this.value')}
 <small>半径按 540 × 720 画布的像素计算。每次松手算一笔，可单独撤销。</small></div>`;
 }else{
 body.innerHTML=outfitControl()
 }
 initTracks();setInteractive()
}

function historyButtons(){if(stage==='edit'){$('undo').disabled=!undoStack.length;$('redo').disabled=!redoStack.length}}
function layersPanel(){
 const l=$('layers');const scroll=l.scrollTop;
 $('layerNo').textContent=draft.items.length?draft.items.length+' 件':'';
 l.innerHTML=draft.items.map((o,i)=>`<div class="layer ${i===current&&group===4?'active':''}"><button onclick="selectLayer(${i})" aria-label="编辑${findTool(o.id).name}"><img class="pieceIcon" alt="" src="thumbs/w_${o.id}.webp"></button><button class="description" onclick="selectLayer(${i})">${findTool(o.id).name}<span>${o.zone}　·　位置 ${o.values.height}</span></button>${ib('移除'+findTool(o.id).name,'X','removeLayer('+i+')')}</div>`).reverse().join('')||'<button class="empty" onclick="changeGroup(4)">试戴帽子、口罩、眼镜等装饰物</button>';
 l.scrollTop=scroll
}
function slide(id,v,isFx){
 if(!editingValue){saveUndo();editingValue={id,tool:isFx?draft.items[current].id:id,layer:isFx?current:null,from:isFx?draft.items[current].values[id]:(draft.values[id]||0)}}
 if(isFx){
   draft.items[current].values[id]=v;
 }else{
   draft.values[id]=v;
 }
 editingValue.to=v;queuePaint(!isFx)
}
function commitSlider(){if(!editingValue)return;log(editingValue.layer===null?'adjust':'change',editingValue);editingValue=null;historyButtons()}
function selectLayer(i){commitSlider();current=i;fxBin=groupsFx.findIndex(g=>g[1].includes(draft.items[i].id));changeGroup(4)}
function addLayer(id){
 commitSlider();
 const o=Wear.item(id),other=draft.items.findIndex(it=>it.zone===o.zone);
 if(other>=0&&draft.items[other].id===id){selectLayer(other);return}
 saveUndo();
 if(other>=0){log('remove',{tool:draft.items[other].id,layer:other});draft.items.splice(other,1)}
 const z=['耳垂','口鼻','眼部','颈部','头部','耳侧'];
 draft.items.push(o);draft.items.sort((a,b)=>z.indexOf(a.zone)-z.indexOf(b.zone));current=draft.items.indexOf(o);log('add',{layer:current,item:o});
 controls();repaint();$('layers').scrollTop=0
}
function focusWear(){
 if(draft.items[current])fxBin=groupsFx.findIndex(g=>g[1].includes(draft.items[current].id));
}
function removeLayer(i){
 commitSlider();saveUndo();log('remove',{layer:i,tool:draft.items[i].id});draft.items.splice(i,1);
 if(i<current)current--;current=Math.min(draft.items.length-1,current);
 if(group===4)focusWear();controls();repaint()
}
function bindDress(){
 const b=$('preview');
 b.addEventListener('pointerdown',e=>{
   if(group!==4||!draft.items[current]||e.button!==0||wearingDrag)return;
   commitSlider();
   const [x,y]=pos(e,b);wearingDrag={pointer:e.pointerId,index:current,x,y,start:{...draft.items[current].values},saved:false};
   b.setPointerCapture(e.pointerId);e.preventDefault();
 });
 b.addEventListener('pointermove',e=>{
   const d=wearingDrag;if(!d||d.pointer!==e.pointerId||stage!=='edit')return;
   const [x,y]=pos(e,b),it=draft.items[d.index];
   if(!it||(!d.saved&&Math.hypot(x-d.x,y-d.y)<2))return;
   if(!d.saved){saveUndo();d.saved=true}
   it.values.height=clamp(d.start.height+Math.round((y-d.y)*.56),0,100);
   it.values.tilt=clamp(d.start.tilt+Math.round((x-d.x)*.63),-100,100);
   for(const k of ['height','tilt']){const s=$('effect_'+k);if(s){s.value=it.values[k];track(s,'')}}
   queuePaint()
 });
 function end(e){
   const d=wearingDrag;if(!d||d.pointer!==e.pointerId)return;
   wearingDrag=null;if(!d.saved||stage!=='edit')return;
   const it=draft.items[d.index];if(!it)return;
   for(const id of ['height','tilt'])if(d.start[id]!==it.values[id])log('change',{id,tool:it.id,layer:d.index,from:d.start[id],to:it.values[id]});
   queuePaint()
 }
 for(const evt of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(evt,end)
}
function undoEdit(redo){
 commitSlider();const a=redo?redoStack:undoStack,b=redo?undoStack:redoStack;if(!a.length)return;
 b.push(snapshot());Object.assign(draft,a.pop());current=clamp(current,0,draft.items.length-1);if(!draft.items.length)current=-1;log(redo?'redo':'undo');changes=true;if(group===4)focusWear();controls();repaint()
}
function resetEdits(){
 commitSlider();saveUndo();Object.assign(draft,{values:{},items:[],strokes:[]});log('reset');current=-1;changes=true;controls();repaint()
}

function bindBrush(){
 const b=$('preview');
 b.onpointerdown=e=>{
 if(group!==3||e.button!==0||strokeDrag)return;
 b.setPointerCapture(e.pointerId);e.preventDefault();const [x,y]=pos(e,b);saveUndo();
 strokeDrag={pointer:e.pointerId,start:draft.strokes.length};draft.strokes.push({type:brush,x,y,toX:x,toY:y,radius,strength:power/100});queuePaint(true)
 };
 b.onpointermove=e=>{
 if(group!==3)return;const [x,y]=pos(e,b);
 if(!strokeDrag){displayPreview();const c=b.getContext('2d');c.beginPath();c.arc(x,y,radius,0,Math.PI*2);c.strokeStyle='#1119';c.lineWidth=4;c.stroke();c.strokeStyle='white';c.lineWidth=1.8;c.stroke();return}
 if(strokeDrag.pointer!==e.pointerId)return;
 const s=draft.strokes[draft.strokes.length-1];
 if(brush==='push'){s.toX=x;s.toY=y}
 else{const d=Math.hypot(x-s.x,y-s.y),spacing=Math.max(2,radius*.34);if(d<spacing)return;const n=Math.ceil(d/spacing);for(let j=1;j<=n;j++){const a=Math.round(s.x+(x-s.x)*j/n),h=Math.round(s.y+(y-s.y)*j/n);draft.strokes.push({...s,x:a,y:h,toX:a,toY:h})}}
 queuePaint(true)
 };
 b.onpointerleave=()=>{if(!strokeDrag)displayPreview()};
 function end(e){if(!strokeDrag||strokeDrag.pointer!==e.pointerId)return;if(e.type==='pointerup'&&brush==='push'){const [x,y]=pos(e,b);const end=draft.strokes[strokeDrag.start];end.toX=x;end.toY=y}const list=draft.strokes.slice(strokeDrag.start);if(brush==='push'&&list[0].x===list[0].toX&&list[0].y===list[0].toY){draft.strokes.pop();undoStack.pop()}else log('brush',{tool:brush,samples:list});strokeDrag=null;queuePaint(true)}
 b.onpointerup=b.onpointercancel=b.onlostpointercapture=end;
}
document.addEventListener('keydown',e=>{
 if(dialog.open||$('strength').open||e.target.closest('input,textarea,select'))return;
 if(stage==='camera'&&e.key==='Escape'){if(countdown)cancelShot();else chooseScreen();return}
 if(stage==='camera'&&e.code==='Space'&&!e.repeat&&!e.target.closest('button')&&$('snap')){e.preventDefault();shutter();return}
 if(stage==='edit'&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();undoEdit(e.shiftKey)}
 if(stage==='align'&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
 e.preventDefault();const [x,y]=points[calibKey],d=e.shiftKey?10:1;
 points[calibKey]=[clamp(x+(e.key==='ArrowLeft'?-d:e.key==='ArrowRight'?d:0),0,539),clamp(y+(e.key==='ArrowUp'?-d:e.key==='ArrowDown'?d:0),0,719)];drawAlign()
 }
});

let selectedOutput='cut',allMode='cut',busy=false;
function resetDraft(){
 draft=null;cache=[];lastFace=null;undoStack=[];redoStack=[];wearingDrag=null;strokeDrag=null;editingValue=null;demoFace=null;points=null
}
function finish(){
 if(stage!=='edit'||!draft||ended)return;
 commitSlider();if(renderTask||changes||!draft.final)repaint();
 log('finish');draft.duration=elapsed();rounds.push(draft);
 resetDraft();
 if(rounds.length===audiences.length)endSession();else chooseScreen()
}
function askEnd(){
 if(stage!=='choose'||!rounds.length||ended)return;
 showDialog('现在结束体验？',`<p>已完成 ${rounds.length} 位观看对象。结束后将展示本次所有结果，无法再向这一组添加照片。</p>`,'结束并查看',endSession)
}
async function endSession(){
 if(ended||!rounds.length)return;
 ended=true;stopCam();stage='printing';header(3);
 app.innerHTML=`<div class="printing" role="status"><img src="mark.svg" alt=""><h2>正在整理面孔档案</h2><span class="mono" id="printing"></span></div>`;topPage();
 try{
  for(let i=0;i<rounds.length;i++){
   $('printing').textContent=n2(i+1)+' / '+n2(rounds.length);
   await new Promise(resolve=>setTimeout(resolve,35));
   Ink.apply(rounds[i],1,1)
  }
  openArchive()
 }catch(err){
  console.error(err);ended=false;
  app.innerHTML=`<div class="printing" role="alert"><p>暂时无法生成结果。已保留本轮照片和记录。</p>${btn('重新生成','RefreshCw','endSession()','primary sm')}${btn('下载纯数据','FileText','runExport(false,false)','sm')}</div>`
 }
}
function labelFor(k,r){return viewLabels[k]}
function imageFor(k,r){return r[k]}
function chooseOutput(k){
 if(!ended||stage!=='review')return;
 const r=reviewing;selectedOutput=k;
 app.querySelectorAll('[data-output]').forEach(b=>{b.classList.toggle('selected',b.dataset.output===k);b.setAttribute('aria-pressed',b.dataset.output===k)});
 $('mainOut').clearDetail();paste($('mainOut'),imageFor(k,r));$('outputName').textContent=labelFor(k,r);$('outScale').innerHTML=colorScale(k,r);
 $('outHelp').textContent={
  duo:'蓝线随推脸方向弯曲，朱红等高线沿妆效色差展开。改动越大，墨色越深。',
  base:'本轮拍摄的原始照片。',face:'保留修容和塑形，摘下全部装饰物。',final:'本轮的最终装扮。',
  warp:'蓝线随局部位移弯曲。颜色越深，采样位置移动得越远。',
  makeup:'朱红等高线勾勒妆效分布，颜色深浅来自美白、修容或上妆前后的实际色差。',
  cut:r.items.length?'只留下露在装饰物之外的铜版，遮住的部分留白。':'本轮没有佩戴装饰物，保留整张双色铜版。'
 }[k]
}
function review(r){
 if(!ended||stage!=='archive')return;
 reviewing=r;stage='review';who=audiences.findIndex(a=>a[0]===r.id);header(3);
 const m=Archive.stats(r),keys=r.items.length?['cut','duo','final','warp','makeup','base','face']:['cut','duo','final','warp','makeup','base'];
 const thumbs=list=>list.map(k=>`<button class="thumb" aria-label="${viewLabels[k]}" data-output="${k}" onclick="chooseOutput('${k}')">${canvasEl('out'+k,labelFor(k,r))}<span>${labelFor(k,r)}</span></button>`).join('');
 const adjust=Beauty.tools.filter(o=>r.values[o.id]).map(o=>[o.name, (Beauty.palettes[o.id]?'色号 '+((r.values[o.id+'Color']||0)+1)+' · ':'')+r.values[o.id]]);
 for(const key of Object.keys(brushes)){const n=r.strokes.filter(x=>x.type===key).length;if(n)adjust.push([brushes[key][0],n+(key==='push'?' 次':' 个采样点')])}
 r.items.forEach(o=>{const t=findTool(o.id);adjust.push([t.name,t.params.map(p=>p.name+' '+o.values[p.id]).join(' · ')])});
 app.innerHTML=`<div class="layout review"><section class="panel">
 <div class="vertical tight"><button class="textlink backResults" onclick="openArchive()">${svg('GalleryHorizontal')}全部面孔</button><h1>${r.audience}</h1><div class="secondary">${sourceNames[r.source]}　/　编辑 ${r.duration.toFixed(1)} 秒</div></div>
 <div class="grid3 space">${thumbs(keys)}</div>${divider}${stylePanel(r)}</section>
 <div class="photo"><div class="mobileReview"><strong>${r.audience}</strong><button class="textlink" onclick="openArchive()">全部面孔</button></div><div class="frame">${canvasEl('mainOut','单项输出预览')}</div><div id="outScale"></div><div class="caption"><h3 id="outputName" class="ink"></h3><button id="magnify" class="textlink" aria-controls="mainOut" hidden></button><button class="textlink" onclick="saveImage()">${svg('Download')}保存此图</button></div><p id="outHelp" class="secondary" style="margin-top:10px"></p></div>
 <section class="panel vertical">
 <h2>本轮编辑记录</h2>
 <div class="metrics"><div><strong>${m.max.toFixed(1)} px</strong><span>最大位移</span></div><div><strong>${m.cover.toFixed(1)}%</strong><span>妆效色差均值</span></div><div><strong>${r.items.length}</strong><span>装饰物</span></div></div>
 <div class="details">${adjust.map(([a,v])=>`<div class="statline"><span>${a}</span><span>${v}</span></div>`).join('')||'<p class="secondary">保留原样，未使用编辑工具。</p>'}</div>
 <label class="field">你想让对方看见或忽略什么？<textarea placeholder="选填，随完整档案保存" maxlength="600" oninput="reviewing.note=this.value">${html(r.note)}</textarea></label>
 <div class="vertical tight">
 ${btn('保存档案图','Download','downloadSheet()','primary')}
 ${btn('下载本轮完整档案','Archive','fullExport(true)')}
 </div></section></div>`;
 mountDetail($('mainOut'),r,()=>selectedOutput);bindProbe($('mainOut'),r,()=>selectedOutput);for(const k of keys)paste($('out'+k),imageFor(k,r));chooseOutput(allMode);topPage()
}
function openArchive(){
 if(!ended||!rounds.length)return;
 reviewing=null;stage='archive';header(3);archiveUI();topPage()
}
function archiveUI(){
 if(!ended||stage!=='archive')return;
 const cols=rounds.map(r=>({r,m:Archive.stats(r)}));
 const keys=['cut','duo','final','warp','makeup','base'];
 const worn=rounds.filter(r=>r.items.length).length;
 const captions={cut:'装饰物遮挡处留白，只印出露在外面的部分。没有遮挡时保留完整肖像。',duo:'完整铜版中，蓝色记录塑形位移，朱红记录妆效色差。改变越大，颜色越深。',warp:'蓝色越深，塑形或推脸产生的位移越大。',makeup:'朱红越深，美白、修容或彩妆带来的实际色差越大。',base:'每一轮按下快门时的照片，按拍摄顺序排列。',final:'面对不同观看对象，最终保留的造型。'};
 app.innerHTML=`<section class="sheet">
 <div class="spread headerline"><div><div class="label">Impossible Glints / Session</div><h1>面孔档案</h1></div>
 <div class="row wrap">${btn('下载纯数据','FileText','runExport(false,false)','sm')+btn('下载完整档案','Archive','fullExport(false)','primary sm')}</div></div>
 <div class="row wrap printModes">${keys.map(k=>`<button class="pill ${allMode===k?'selected':''}" aria-pressed="${allMode===k}" onclick="changeOutput('${k}')">${viewLabels[k]}</button>`).join('')}</div>
 <p id="modeHint" class="secondary space">${captions[allMode]} 点选肖像可查看该轮记录。</p>
 <div class="archiveGrid" style="--count:${rounds.length}">${rounds.map((r,i)=>`<button class="archItem" aria-label="查看${r.audience}的记录" onclick="review(rounds[${i}])">${canvasEl('round'+i,r.audience,'')}<span>${r.audience}</span>${scaleBar(allMode,r)}</button>`).join('')}</div>
 ${worn>=2?`<section class="overprint"><canvas width="1080" height="1440" id="stack" role="img" aria-label="仅将各轮露出部分对齐叠印"></canvas><div><h2>遮挡叠印</h2>
 <p>将佩戴装饰物的 ${worn} 轮肖像按双眼位置对齐，只叠印各自露出的部分。每一轮都被遮住的位置保持空白。</p>
 <p class="secondary">同一部位在其他轮露出时，仍会出现在叠印里。墨色深浅同时受底片、编辑和重叠影响。</p>
 ${btn('保存遮挡叠印','Download',"savePng($('stack'),'overprint')",'sm')}</div></section>`:''}
 <div class="tabwrap space"><table><thead><tr>${['观看对象','有效参数','最大位移','位移 ≥ 1 px','色差均值','覆盖全图','装饰物','编辑时长'].map(h=>'<th>'+h+'</th>').join('')}</tr></thead><tbody>${cols.map(({r,m})=>`<tr><td>${r.audience}</td><td>${Beauty.tools.filter(t=>r.values[t.id]).length}</td><td>${m.max.toFixed(1)} px</td><td>${m.warped.toFixed(1)}%</td><td>${m.cover.toFixed(1)}%</td><td>${r.occluded.toFixed(1)}%</td><td>${r.items.length}</td><td>${r.duration.toFixed(1)} s</td></tr>`).join('')}</tbody></table></div>
 <div class="secondary">每轮与该轮原图对照。有效参数为非零的塑形、美化和彩妆滑杆数。覆盖比例和色差均值按整幅画面计算，包含背景。</div>
 <div class="secondary">纯数据包保留结构化参数和操作类型，不含肖像、定位点、笔触坐标与备注。关闭或刷新前请先下载需要的档案。</div>
 <div class="spread wrap space">${btn('保存对比长图','Images','contactSheet()','sm')}<button class="secondary" onclick="clearStudy()">清空并重新开始</button></div>
 </section>`;
 if(worn>=2)paste($('stack'),Ink.overlay(rounds,2));
 rounds.forEach((r,i)=>paste($('round'+i),imageFor(allMode,r)))
}
function changeOutput(k){if(k!==allMode){allMode=k;archiveUI();app.querySelector('.printModes [aria-pressed=true]').focus({preventScroll:true})}}
function clearStudy(){
 if(busy)return notice('正在准备档案，请稍后再试。');
 showDialog('清空并重新开始？','<p>当前页面中的照片和编辑记录将被清空。已下载的文件不受影响。</p>','确认清空',()=>{rounds=[];allMode='cut';resetDraft();chooseScreen()})
}

function savePng(c,name){
 c.toBlob(blob=>{if(!blob)return notice('无法生成文件，请重试');const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download='Glints_'+name+'.png';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),60000)},'image/png')
}
function saveImage(){const r=reviewing,k=selectedOutput,print=isPrint(k);
 let src=imageFor(k,r);
 if(print)src=Ink.print(r,k,r.style||0,3);
 savePng(src,r.id+'_'+k)}
function downloadSheet(){savePng(Archive.sheet(reviewing),reviewing.id+'_record')}
function fullExport(single){showDialog('下载含肖像的档案','<p>完整 ZIP 包含原图、成图、数据版画、面部定位点、编辑轨迹、文字备注和装饰物蒙版。遮挡裁片只保留露出的部分，原图和完整铜版仍可见全部五官。</p><p>如只需要研究参数，可在面孔档案中下载纯数据包。</p>','下载完整包',()=>runExport(single,true))}
async function runExport(single,images){
 if(busy)return notice('正在准备上一次下载');busy=true;notice('正在整理档案，请稍候');
 try{if(single)await Archive.exportRound(reviewing);else await Archive.exportStudy(rounds.slice(),images);notice('文件已生成，请查看浏览器下载记录。')}
 catch(err){console.error(err);notice('打包失败，请尝试单轮下载。')}finally{busy=false}
}

function contactSheet(){
 const rows=['base','final','duo','cut','warp','makeup'],sorted=rounds.slice();
 const w=Math.min(410,Math.floor(2210/sorted.length)),h=Math.round(w*4/3);
 const out=cnew(Math.max(965,220+sorted.length*(w+16)+60),234+rows.length*(h+24)+94),g=out.getContext('2d');
 g.fillStyle='#f9f6ed';g.fillRect(0,0,out.width,out.height);g.fillStyle='#161721';g.font='italic 60px Georgia,serif';g.fillText('Impossible Glints',58,80);
 g.fillStyle='#873549';g.font='26px sans-serif';g.fillText('面孔档案',60,131);
 sorted.forEach((r,j)=>{const x=220+j*(w+16);g.fillStyle='#111421';g.font='27px sans-serif';g.fillText(r.audience,x,174);g.fillStyle='#595c66';g.font='21px sans-serif';g.fillText(sourceNames[r.source]+'  /  '+Ink.styles[r.style||0].name,x,209)});
 rows.forEach((k,i)=>{const y=234+i*(h+24);g.fillStyle='#14151b';g.font='26px sans-serif';g.fillText(viewLabels[k],56,y+33);sorted.forEach((r,j)=>{const x=220+j*(w+16);g.fillStyle='#11141b';g.fillRect(x,y,w,h);g.drawImage(imageFor(k,r),x,y,w,h);if(k==='warp'||k==='makeup'){const grad=g.createLinearGradient(x,0,x+w,0);Ink.styles[r.style||0][k].forEach((c,j)=>grad.addColorStop(j/4,c));g.fillStyle=grad;g.fillRect(x,y+h+3,w,6)}})});
 g.font='20px sans-serif';g.fillStyle='#49505f';g.fillText('蓝色随塑形位移加深，红色随妆效净色差加深。遮挡裁片仅保留露出区域。',56,out.height-40);
 savePng(out,'comparison')
}

chooseScreen();
