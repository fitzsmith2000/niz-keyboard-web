import {renderFeedback} from './feedback.js';
import {shortcutEntries} from './shortcuts.js';
import {triggerPackets} from './rt.js';
import {chooseTravel} from './tracking.js';
import {MODEL,DEFAULT_CODES,ROWS,assert,decode,encode,equal,validateSnapshot,demoSnapshot} from './protocol.js';
import {KEY_NAMES,keyName} from './keycodes.js';
import {NiZDevice} from './hid.js';
import {saveBackup,backups,download} from './storage.js';

const $=selector=>document.querySelector(selector);
const $$=selector=>Array.from(document.querySelectorAll(selector));
const escapeHTML=text=>String(text).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const WIDTHS={30:2,32:1.5,45:1.5,47:1.75,59:2.25,61:2.25,72:1.75,75:1.25,76:1.25,77:1.25,78:6.25,79:1.25,80:1.25,81:1.25};
const MOD_KEYS=new Set([14,15,16,30,31,32,45,46,47,59,60,61,72,73,74,75,76,77,79,80,81,82,83,84]);
const MEDIA_LABELS={108:'下一曲',109:'上一曲',110:'停止播放',111:'播放 / 暂停',112:'静音',113:'增大音量',114:'减小音量',115:'媒体选择',116:'邮件',117:'计算器',118:'我的电脑',119:'搜索',120:'浏览器首页',121:'浏览器后退',122:'浏览器前进',123:'浏览器停止',124:'浏览器刷新',125:'收藏夹'};
const MOUSE_LABELS={126:'光标左移',127:'光标右移',128:'光标上移',129:'光标下移',130:'左键',131:'右键',132:'中键',133:'滚轮上',134:'滚轮下',199:'左键双击'};
const DEVICE_LABELS={135:'背光开关',136:'背光宏',137:'演示',138:'星雨',139:'涟漪',140:'停止演示',141:'呼吸',142:'呼吸序列−',143:'呼吸序列+',144:'背光亮度−',145:'背光亮度+',146:'日落 / 放松',147:'彩色呼吸',148:'底色切换',149:'固定触发行程切换',150:'键盘锁定',151:'内嵌数字键盘开关',152:'交换左 Ctrl / Caps Lock',153:'Win 锁定',154:'USB 回报率',155:'Win / Mac 切换',157:'鼠标连动像素',158:'鼠标点动像素',159:'切换键盘模式',160:'背光记录 1',161:'背光记录 2',162:'背光记录 3',163:'背光记录 4',164:'背光记录 5',165:'背光记录 6',167:'有线 / 无线切换',168:'蓝牙 1',169:'蓝牙 2',170:'蓝牙 3',171:'游戏',172:'节能',173:'鼠标加速档位',174:'按键重复速率',175:'按键响应延迟',176:'USB 回报率',177:'交换反斜杠 / Backspace',198:'鼠标加速',203:'00',204:'<>|'};
const shortName=code=>({0:'—',1:'Esc',27:'Backspace',28:'Tab',42:'Caps',54:'Enter',55:'左 Shift',66:'右 Shift',67:'左 Ctrl',68:'左 ⌘ / Win',69:'左 ⌥ / Alt',70:'Space',71:'右 ⌥ / Alt',72:'右 ⌘ / Win',74:'右 Ctrl',78:'PrtSc',79:'ScrLk',83:'PgUp',84:'Del',86:'PgDn',156:'右 Fn',166:'左 Fn',...MEDIA_LABELS,...MOUSE_LABELS}[code]??DEVICE_LABELS[code]??keyName(code));
const tileLabel=code=>MOUSE_LABELS[code]??MEDIA_LABELS[code]??DEVICE_LABELS[code]??shortName(code);
const BASIC=[...Array.from({length:26},(_,i)=>DEFAULT_CODES.find(code=>keyName(code)===String.fromCharCode(65+i))).filter(code=>code!==undefined),...Array.from({length:10},(_,i)=>i+15),25,26,39,40,41,52,53,14,63,64,65,1,27,28,42,54,70,84,82,85,83,86,87,88,89,90,...Array.from({length:12},(_,i)=>i+2)];
const MODS=[
  {group:'左侧修饰键',items:[67,68,69,55]},
  {group:'右侧修饰键',items:[74,72,71,66]},
  {group:'Fn',items:[166,156]}
];
const MEDIA=Array.from({length:18},(_,i)=>108+i);
const MOUSE=[...Array.from({length:9},(_,i)=>126+i),199];
const ALL_GROUPS=[
  {group:'基本字符',items:BASIC},
  ...MODS.map(group=>({group:`修饰键与 Fn · ${group.group}`,items:group.items,fn:true})),
  {group:'媒体及音频控制',items:MEDIA},
  {group:'鼠标',items:MOUSE},
  {group:'设备与系统功能',items:Object.keys(KEY_NAMES).map(Number).filter(code=>code!==0&&!BASIC.includes(code)&&!MODS.flatMap(g=>g.items).includes(code)&&!MEDIA.includes(code)&&!MOUSE.includes(code))}
];
const CONNECT_STEPS=['识别键盘型号与固件','读取 9 层键位配置','读取灯光备份','读取触发行程参数','读取按键计数','保存连接备份'];
const DIAG={
  busy:{title:'被原厂驱动占用',fix:'请完全退出宁芝原厂驱动或其它配置工具，然后重试。'},
  cable:{title:'未插 USB 线或未选择设备',fix:'请用 USB 数据线连接键盘和电脑，并在浏览器授权框选择 mini84v6pro。蓝牙和 2.4G 暂不支持。'},
  browser:{title:'浏览器不支持',fix:'当前浏览器不能直接访问 USB 设备，请改用桌面版 Chrome 或 Edge 打开本页。'},
  firmware:{title:'型号或固件不匹配',fix:'当前仅适配 mini84v6pro / mini84EC(S) V2.3.3。请确认键盘型号后重试。'}
};
const SC_GROUPS=[['触发与模式',['trigger','profile']],['系统与布局',['system','swap','backslash','winlock']],['输入与回报率',['polling','repeat','delay']],['媒体与背光',['media','backlight']],['鼠标',['mouse','mouse-accel','mouse-speed','mouse-tap','mouse-cont']],['数字键盘与功能键',['numpad-toggle','utility','numpad']],['设备与维护',['interface','counters','reset']]];
const RT_LIMITS=[[6,34],[8,36],[0,6]];
const sample=demoSnapshot();
const state={view:'keymap',mode:'demo',connecting:false,snapshot:sample,baseline:structuredClone(sample),channel:null,layer:1,key:47,definition:{kind:0,codes:[42],interval:30,cycles:1},category:'basic',search:'',append:false,busy:false,saving:false,backupItems:[],calibrationSamples:0,calibrationReleaseDone:false,calibrationMessage:'',settingsTab:'backups',shortcutGroup:'',rtPaused:false};
const rt={selection:new Set(),values:[8,35,2],sample:null,history:[],peak:0,message:'连接键盘后进入本页将自动开始全键监测。',stopping:false,previous:new Map(),byKey:new Map(),pressed:[],scanMs:null};
let toastTimer,modalAction=null;
const mm=(n,i)=>((n+(i===2?1:0))/10);
const summary=mapping=>{const d=decode(mapping);return d.kind<2?(d.kind===1?'连发 · ':'')+(d.codes.length?d.codes.map(code=>tileLabel(code)).join(' + '):'未分配'):`宏 · ${d.codes.length} 个动作`;};
const selected=()=>state.snapshot.mappings[(state.layer-1)*84+state.key-1];
const changed=()=>state.snapshot.mappings.filter((m,i)=>!equal(m,state.baseline.mappings[i]));
const changedTriggers=()=>Array.from({length:84},(_,i)=>i).filter(key=>state.snapshot.triggers.slice(key*3,key*3+3).some((n,i)=>n!==state.baseline.triggers[key*3+i]));
const hasChanges=()=>changed().length+changedTriggers().length;
const physName=key=>shortName(DEFAULT_CODES[key-1]);
function log(text){const node=$('#status-text');if(node)node.textContent=text;}
function toast(text){const t=$('#toast');t.textContent=text;t.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{t.hidden=true;},2400);}
function closeDialog(dialog){dialog?.close();if(dialog===$('#app-modal'))modalAction=null;}
function showDialog(title,body,action=null,confirmLabel='确认'){
  $('#app-modal-title').textContent=title;$('#app-modal-body').innerHTML=body;
  $('#app-modal-foot').innerHTML=`<span></span><div class="right"><button class="btn" data-close>${action?'取消':'知道了'}</button>${action?`<button class="btn btn-primary" id="app-modal-confirm">${escapeHTML(confirmLabel)}</button>`:''}</div>`;
  modalAction=action;if(!$('#app-modal').open)$('#app-modal').showModal();
}
function stepList(labels,statuses,notes=[]){
  return `<ol class="conn-steps">${labels.map((label,i)=>{const s=statuses[i]||'';const ico=s==='done'?'<svg class="i i-sm"><use href="#ic-check"/></svg>':s==='fail'?'<svg class="i i-sm"><use href="#ic-close"/></svg>':`${i+1}.`;return `<li class="${s}"><span class="step-ico">${ico}</span><span>${escapeHTML(label)}</span>${notes[i]?`<span class="step-note">${escapeHTML(notes[i])}</span>`:''}</li>`;}).join('')}</ol>`;
}
function phaseIndex(phase){
  if(phase.includes('识别'))return 0;
  if(phase.includes('键位'))return 1;
  if(phase.includes('灯光'))return 2;
  if(phase.includes('触发'))return 3;
  if(phase.includes('计数'))return 4;
  if(phase.includes('备份'))return 5;
  return 0;
}
function renderConnectProgress(phase,ratio){
  const index=phaseIndex(phase);
  const statuses=CONNECT_STEPS.map((_,i)=>i<index?'done':i===index?'running':'');
  $('#connect-title').textContent='正在连接键盘';
  $('#connect-body').innerHTML=`<p class="conn-status">${escapeHTML(phase)} · ${Math.round(ratio*100)}%</p>${stepList(CONNECT_STEPS,statuses)}`;
  $('#connect-foot').innerHTML='<span></span><div class="right"><button class="btn" data-close>关闭</button></div>';
}
function classifyConnectError(error){
  const text=String(error?.message||error||'');
  if(!('hid' in navigator))return 'browser';
  if(/尚未适配|型号|固件/.test(text))return 'firmware';
  if(/超时|占用|其他配置/.test(text))return 'busy';
  return 'cable';
}
function renderConnectFail(error){
  const selected=classifyConnectError(error);
  $('#connect-title').textContent='连接失败';
  $('#connect-body').innerHTML=`<p class="conn-status">${escapeHTML(error?.message||'连接未完成。')}</p><p class="conn-status">请选择最符合的情况查看解决办法，或直接重试：</p><div class="diag" role="group" aria-label="失败原因">${Object.entries(DIAG).map(([key,item])=>`<button class="diag-item" data-diag="${key}" aria-pressed="${key===selected}"><svg class="i"><use href="#ic-alert"/></svg><span><strong>${item.title}</strong><span>${item.fix}</span></span></button>`).join('')}</div>`;
  $('#connect-foot').innerHTML=`<span></span><div class="right"><button class="btn" data-close>关闭</button><button class="btn btn-primary" id="connect-retry">重试</button></div>`;
}
function renderStatus(){
  const count=hasChanges(),connected=!!state.channel,calibrating=state.channel?.calibrationActive===true,tracking=state.channel?.trackingActive===true;
  $('#side-dot').classList.toggle('on',connected);$('#top-dot').classList.toggle('on',connected);
  $('#side-state').textContent=connected?'USB 已连接':state.mode==='demo'?'离线演示':'离线配置';
  $('#top-mode').textContent=connected?'已连接':state.mode==='demo'?'离线演示':'离线配置';
  $('#connect-btn').textContent=connected?'断开连接':'连接键盘';
  $('#connect-btn').disabled=state.busy||calibrating;
  $('#read').disabled=state.busy||calibrating||tracking||!connected;
  $('#undo-all').disabled=state.busy||calibrating||count===0;
  const btn=$('#save-btn'),wrap=$('#save-wrap');
  btn.classList.remove('btn-accent');
  if(state.saving){btn.disabled=true;btn.textContent='正在写入并核对…';wrap.title='';}
  else if(!connected){btn.disabled=true;btn.textContent=count?`保存到键盘 · ${count} 处改动`:'保存到键盘';wrap.title='离线演示不能写入键盘，请先连接键盘';btn.title=wrap.title;}
  else if(!count){btn.disabled=true;btn.textContent='保存到键盘';wrap.title='没有待保存的修改';btn.title=wrap.title;}
  else if(calibrating||tracking){btn.disabled=true;btn.textContent=`保存到键盘 · ${count} 处改动`;wrap.title=tracking?'请先暂停实时行程监测':'校准期间不能写入';btn.title=wrap.title;}
  else {btn.disabled=false;btn.classList.add('btn-accent');btn.textContent=`保存到键盘 · ${count} 处改动`;wrap.title='';btn.title='';}
  $$('.nav-item').forEach(button=>button.disabled=state.busy||calibrating);
}
function renderLayers(){
  const groups=[['Program 1',[1,2,3]],['Program 2',[4,5,6]],['Program 3',[7,8,9]]];
  $('#layer-groups').innerHTML=groups.map(([name,layers])=>`<div class="layer-group"><span class="layer-group-name">${name}</span><div class="seg">${layers.map(layer=>{
    const changedLayer=Array.from({length:84},(_,i)=>i).some(i=>!equal(state.snapshot.mappings[(layer-1)*84+i],state.baseline.mappings[(layer-1)*84+i]));
    return `<button class="layer-btn" data-layer="${layer}" aria-pressed="${layer===state.layer}" aria-label="层 ${layer}${changedLayer?'，有待保存修改':''}">层 ${layer}${changedLayer?'<i class="layer-changed"></i>':''}</button>`;
  }).join('')}</div></div>`).join('');
}
function mappingLabel(mapping){
  const d=decode(mapping);
  if(d.kind>=2)return '宏';
  if(d.kind===1)return '连发';
  if(d.codes.length===1)return tileLabel(d.codes[0]);
  if(d.codes.length)return d.codes.map(code=>shortName(code)).join('+');
  return '—';
}
function renderKeyboard(){
  $('#keyboard').innerHTML=ROWS.map(row=>`<div class="kb-row">${row.map(key=>{
    const mapping=state.snapshot.mappings[(state.layer-1)*84+key-1],changedKey=!equal(mapping,state.baseline.mappings[(state.layer-1)*84+key-1]);
    const label=mappingLabel(mapping),physical=physName(key);
    return `<button class="key${MOD_KEYS.has(key)?' mod':''}${key===state.key?' selected':''}${changedKey?' changed':''}" data-key="${key}" style="--w:${WIDTHS[key]??1}" aria-pressed="${key===state.key}" aria-label="${escapeHTML(physical)}，当前 ${escapeHTML(summary(mapping))}${changedKey?'，有待保存修改':''}"><span class="key-main${label.length>6?' small':''}">${escapeHTML(label)}</span>${changedKey?`<span class="key-phys">${escapeHTML(physical)}</span>`:''}</button>`;
  }).join('')}</div>`).join('');
}
function tileHTML(code,fn=false){
  const active=state.definition.kind<2&&state.definition.codes.includes(code);
  return `<button class="tile${fn?' fn':''}" draggable="true" data-code="${code}" aria-pressed="${active}" title="${escapeHTML(tileLabel(code))}">${escapeHTML(tileLabel(code))}</button>`;
}
function renderPalette(){
  const search=state.search.trim().toLowerCase();
  const aliases={1:'escape esc 退出',27:'backspace 退格',42:'caps lock 大写',54:'enter return 回车',55:'shift 左',66:'shift 右',67:'control ctrl 左',68:'command cmd win meta 左',69:'option alt 左',71:'option alt 右',72:'command cmd win meta 右',74:'control ctrl 右',111:'play pause 播放 暂停',112:'mute volume 静音 音量',113:'volume up 音量',114:'volume down 音量',166:'左 fn',156:'右 fn'};
  let html='',count=0;
  if(search){
    const pool=Object.keys(KEY_NAMES).map(Number).filter(code=>code!==0);
    const results=pool.filter(code=>`${tileLabel(code)} ${keyName(code)} ${aliases[code]??''} ${code}`.toLowerCase().includes(search));
    count=results.length;
    html=results.length?`<div class="tile-group"><h3>搜索结果</h3><div class="tiles">${results.map(code=>tileHTML(code)).join('')}</div></div>`:'<p class="palette-empty">没有匹配的功能。</p>';
  }else if(state.category==='basic'){
    count=BASIC.length;html=`<div class="tiles">${BASIC.map(code=>tileHTML(code)).join('')}</div>`;
  }else if(state.category==='mods'){
    count=MODS.reduce((n,g)=>n+g.items.length,0);
    html=MODS.map(group=>`<div class="tile-group"><h3>${group.group}</h3><div class="tiles">${group.items.map(code=>tileHTML(code,true)).join('')}</div></div>`).join('');
  }else if(state.category==='media'){
    count=MEDIA.length;html=`<div class="tiles">${MEDIA.map(code=>tileHTML(code)).join('')}</div>`;
  }else if(state.category==='mouse'){
    count=MOUSE.length;html=`<div class="tiles">${MOUSE.map(code=>tileHTML(code)).join('')}</div>`;
  }else{
    count=ALL_GROUPS.reduce((n,g)=>n+g.items.length,0);
    html=ALL_GROUPS.map(group=>`<div class="tile-group"><h3>${group.group}</h3><div class="tiles">${group.items.map(code=>tileHTML(code,!!group.fn)).join('')}</div></div>`).join('');
  }
  $('#palette').innerHTML=html;
  $('#palette-count').textContent=`${count} 个功能`;
  $$('#cat-tabs button').forEach(button=>button.setAttribute('aria-selected',String(!search&&button.dataset.cat===state.category)));
}
function loadSelection(){state.definition=decode(selected());state.append=state.definition.codes.length>1;renderInspector();}
function renderInspector(){
  const d=state.definition,mapping=selected(),changedKey=!equal(mapping,state.baseline.mappings[(state.layer-1)*84+state.key-1]);
  $('#insp-scope').textContent=`${physName(state.key)} · 层 ${state.layer}`;
  $('#insp-phys').textContent=physName(state.key);
  $('#insp-current').textContent=decode(mapping).kind===0&&decode(mapping).codes.length===1?keyName(decode(mapping).codes[0]):summary(mapping);
  const st=$('#insp-state');st.classList.toggle('changed',changedKey);
  st.textContent=changedKey?`待保存修改 · 原为 ${summary(state.baseline.mappings[(state.layer-1)*84+state.key-1])}`:'与读取时一致';
  $('#revert-key').disabled=!changedKey;
  $$('#mode-tabs button').forEach(button=>button.setAttribute('aria-selected',Number(button.dataset.kind)===(d.kind>=2?2:d.kind)));
  $('#combo').innerHTML=d.codes.length?d.codes.map((code,i)=>`<button class="code-chip" data-remove="${i}" aria-label="移除第 ${i+1} 个功能 ${escapeHTML(tileLabel(code))}">${escapeHTML(tileLabel(code))} ×</button>`).join(''):'<span>未分配 · 从右侧选择功能</span>';
  $('#add-mode').textContent=d.kind>=2?'按顺序加入动作':state.append?'组合模式已开启':'组合多个键';
  $('#add-mode').setAttribute('aria-pressed',state.append);$('#add-mode').disabled=d.kind>=2;
  $('#kind-repeat').hidden=d.kind!==1;$('#kind-macro').hidden=d.kind<2;
  $('#repeat-interval').value=d.interval;$('#macro-interval').value=d.interval;$('#macro-cycles').value=Math.max(1,d.cycles);
  $('#macro-custom-delay').checked=d.customDelay===1;
  $('#macro-steps').innerHTML=d.kind>=2&&d.customDelay===1?d.codes.map((code,i)=>`<div class="macro-step"><span>${i+1}. ${escapeHTML(tileLabel(code))}</span>${i<d.codes.length-1?`<input type="number" data-step-delay="${i}" min="0" max="65535" value="${d.delays?.[i]??d.interval}">`:'<small>结束</small>'}</div>`).join(''):'';
  $('#editor-note').textContent=d.kind>=2?'按顺序加入键盘或鼠标动作。已有宏保留播放模式。':d.kind===1?'连发间隔使用原厂协议数值。':'在右侧选择功能，点击后应用到这个键。修改先留在页面，最后统一保存到键盘。';
  renderPalette();
}
function applyDefinition(){
  const result=(()=>{try{return encode(state.layer,state.key,{...state.definition,delays:state.definition.codes.slice(1).map((_,i)=>state.definition.delays?.[i]??state.definition.interval)});}catch(error){showDialog('无法应用此键',`<p>${escapeHTML(error.message)}</p>`);return null;}})();
  if(!result)return;
  state.snapshot.mappings[(state.layer-1)*84+state.key-1]=result;refreshKeymap();toast('已应用到页面，尚未写入键盘。');
}
function chooseCode(code){
  if(state.definition.kind>=2||state.append)state.definition.codes=[...state.definition.codes,code];
  else state.definition.codes=[code];
  if(state.definition.kind===0&&!state.append)applyDefinition();
  else renderInspector();
}
function refreshKeymap(){renderLayers();renderKeyboard();loadSelection();renderStatus();}
function refreshAll(){refreshKeymap();if(state.view==='rt')renderRT();if(state.view==='calibration')renderCalibration();if(state.view==='settings')renderSettingsTab(state.settingsTab);if(state.view==='shortcuts')renderShortcuts();}
async function renderBackups(){
  state.backupItems=await backups();
  $('#backup-list').innerHTML=state.backupItems.length?state.backupItems.map(item=>`<li><svg class="i"><use href="#ic-backup"/></svg><span class="grow">${escapeHTML(item.label)} · mini84v6pro<small>${escapeHTML(new Date(item.createdAt).toLocaleString('zh-CN'))} · 756 条按键定义</small></span><button class="btn btn-sm" data-backup-download="${escapeHTML(item.id)}">下载 JSON</button><button class="btn btn-sm" data-backup-restore="${escapeHTML(item.id)}">恢复到编辑器</button></li>`).join(''):'<li><span class="grow" style="color:var(--ink-2)">还没有本地备份。连接键盘读取配置后会自动生成。</span></li>';
}
function renderParameters(){
  $('#param-firmware').textContent=state.snapshot.version;
  $('#param-conn').textContent=state.channel?'USB 已连接':state.mode==='demo'?'未连接（离线演示）':'未连接（离线配置）';
}
function renderCounters(){
  const counts=state.snapshot.counters,total=counts.reduce((a,b)=>a+b,0),max=Math.max(1,...counts);
  $('#counter-total').textContent=total.toLocaleString('zh-CN');
  const rows=counts.map((count,i)=>({count,key:i+1})).sort((a,b)=>b.count-a.count);
  $('#counter-list').innerHTML=rows.map(item=>`<div class="counter-row"><span class="k">${escapeHTML(physName(item.key))} <small>#${item.key}</small></span><span class="bar"><i style="width:${item.count/max*100}%"></i></span><span class="n">${item.count.toLocaleString('zh-CN')}</span></div>`).join('');
}
function renderCalibration(){
  const channel=state.channel,active=channel?.calibrationActive===true,released=state.calibrationReleaseDone;
  const step=!active?0:released?2:1;
  $$('#cal-steps li').forEach((li,i)=>{li.classList.toggle('done',i<step);if(i===step)li.setAttribute('aria-current','step');else li.removeAttribute('aria-current');});
  const body=$('#cal-body');
  if(!active)body.innerHTML=`<h2>准备校准</h2><p class="sub">先采集全部按键的释放状态，再自行按住任意 1～4 个需要校准的键进行按下采样。开始前自动备份键位配置。</p><div class="callout warn"><svg class="i"><use href="#ic-alert"/></svg><span>校准会改写设备的电容采样值，完成后无法撤销。键位备份不包含这些采样值。</span></div>${!channel?'<p class="sub">请先连接并读取 mini84v6pro。演示模式不会发送校准指令。</p>':hasChanges()?'<p class="sub">有未保存的键位或 RT 修改，请先保存或撤销。</p>':''}<div class="cal-actions"><button class="btn btn-primary" id="cal-begin" ${state.busy||!channel||hasChanges()?'disabled':''}>进入校准模式</button><button class="btn" id="cal-recover" ${state.busy||!channel?'disabled':''}>恢复键盘输入</button></div><p class="sub">${escapeHTML(state.calibrationMessage||'未开始校准。')}</p>`;
  else if(!released)body.innerHTML=`<h2>释放采样</h2><p class="sub">松开全部按键，保持键盘不受按压，再点击「释放采样」。</p><div class="cal-actions"><button class="btn" id="cal-finish">退出校准并恢复输入</button><button class="btn btn-primary" id="cal-release" ${state.busy?'disabled':''}>释放采样</button></div><p class="sub">${escapeHTML(state.calibrationMessage)}</p>`;
  else body.innerHTML=`<h2>按下采样</h2><p class="sub">自行按住任意 <strong>1～4 个</strong>需要校准的键，全部按到底并保持按住，再用鼠标点击「按下采样」。</p><div class="cal-count">${state.calibrationSamples}</div><p class="sub">次按下采样完成。次数仅记录采样操作，设备不返回具体按键。</p><div class="cal-actions"><button class="btn" id="cal-finish">结束校准并恢复输入</button><button class="btn btn-primary" id="cal-press" ${state.busy?'disabled':''}>按下采样</button></div><p class="sub">${escapeHTML(state.calibrationMessage)}</p>`;
}
function scCombo(combo){
  if(combo==='默认未绑定')return '<span class="sc-unbound">默认未绑定</span>';
  const parts=combo.split(/ *(\+|或) +/);
  let out='';
  for(const part of parts){
    if(part==='+'||part==='或'){out+=`<span class="sc-plus">${part}</span>`;continue;}
    part.split(' / ').forEach((key,index)=>{
      if(index)out+='<span class="sc-plus">/</span>';
      const mod=/^Fn/.test(key)||key==='NumLock'?' mod':'';
      out+=`<kbd class="sc-key${mod}${key.length>6?' small':''}">${escapeHTML(key)}</kbd>`;
    });
  }
  return out;
}
function renderShortcuts(){
  const matched=state.channel&&/^mini84EC\(S\);V2\.3\.3;V1\.0;?$/.test(state.snapshot.version);
  $('#shortcut-status').textContent=matched?'当前设备适用 · mini84v6pro 有线版 / V2.3.3':state.channel?'固件未匹配 · 以下为已核对固件默认快捷键':'离线参考 · 连接后核对当前固件';
  const byId=Object.fromEntries(shortcutEntries.map(entry=>[entry[0],entry]));
  let html='',count=0;
  for(const [group,ids] of SC_GROUPS){
    if(state.shortcutGroup&&state.shortcutGroup!==group)continue;
    html+=`<div class="sc-group" data-group="${group}"><div class="sc-group-title">${group}</div>`;
    for(const id of ids){
      const entry=byId[id];if(!entry)continue;count++;
      html+=`<article class="sc-row" data-sc="${entry[0]}"><div class="sc-combo" aria-label="${escapeHTML(entry[2])}">${scCombo(entry[2])}</div><div><h3 class="sc-title">${escapeHTML(entry[1])}</h3>${entry[4].map(text=>`<p class="sc-desc">${escapeHTML(text)}</p>`).join('')}</div><div class="sc-action">${escapeHTML(entry[3])}</div></article>`;
    }
    html+='</div>';
  }
  $('#sc-list').innerHTML=html;$('#sc-count').textContent=`共 ${count} 项`;
}
function initShortcuts(){
  $('#sc-pills').innerHTML=['全部',...SC_GROUPS.map(group=>group[0])].map(group=>`<button type="button" class="sc-pill" data-sc-group="${group==='全部'?'':group}" aria-pressed="${group==='全部'}">${group}</button>`).join('');
}
function renderSettingsTab(tab){
  state.settingsTab=tab;
  $$('#settings-tabs button').forEach(button=>button.setAttribute('aria-selected',String(button.dataset.stab===tab)));
  $$('.stab-panel').forEach(panel=>panel.hidden=panel.id!==`stab-${tab}`);
  if(tab==='parameters')renderParameters();
  if(tab==='counters')renderCounters();
  if(tab==='backups')renderBackups();
}
function rtChanged(key){return state.snapshot.triggers.slice((key-1)*3,key*3).some((n,i)=>n!==state.baseline.triggers[(key-1)*3+i]);}
function currentRTParams(){
  const ids=[...rt.selection];
  if(ids.length===1)return state.snapshot.triggers.slice((ids[0]-1)*3,ids[0]*3);
  return rt.values;
}
function drawGauge(){
  const svg=$('#rt-gauge-svg');if(!svg)return;
  const cw=Math.max(svg.clientWidth||360,280),ch=svg.clientHeight||236;
  const vbW=360,vbH=Math.max(236,Math.round(vbW*ch/cw));
  svg.setAttribute('viewBox',`0 0 ${vbW} ${vbH}`);
  const top=14,h=vbH-28,x=58,w=42,y=value=>top+(value/4)*h;
  const params=currentRTParams(),up=mm(params[0],0),lo=mm(params[1],1),th=mm(params[2],2);
  const compact=cw<300;
  let s='';
  for(let i=0;i<=8;i++){const value=i*0.5,yy=y(value);s+=`<line class="g-tick" x1="${x-8}" y1="${yy}" x2="${x}" y2="${yy}"/><text class="g-tick-label" x="${x-12}" y="${yy+4}">${value.toFixed(1)}</text>`;}
  s+=`<rect class="g-rail" x="${x}" y="${top}" width="${w}" height="${h}" rx="3"/>`;
  s+=`<rect class="g-zone" x="${x+1}" y="${y(up)}" width="${w-2}" height="${Math.max(0,y(lo)-y(up))}"/>`;
  if(rt.sample){
    const ty=y(Math.min(4,rt.sample.mm));
    s+=`<rect class="g-travel" x="${x+1}" y="${top+1}" width="${w-2}" height="${Math.max(0,ty-top-1)}"/>`;
    s+=`<line class="g-travel-line" x1="${x-5}" y1="${ty}" x2="${x+w+5}" y2="${ty}"/>`;
  }
  if(rt.peak>0.05&&rt.sample){const py=y(Math.min(4,rt.peak));s+=`<line class="g-peak-line" x1="${x-5}" y1="${py}" x2="${x+w+5}" y2="${py}"/>`;}
  const labelX=x+w+16;
  s+=`<line class="g-line-upper" x1="${x-5}" y1="${y(up)}" x2="${x+w+10}" y2="${y(up)}"/>`;
  s+=`<text class="g-label acc" x="${labelX}" y="${y(up)+4}">${compact?'上限':'触发上限'} ${up.toFixed(1)} mm</text>`;
  s+=`<line class="g-line-lower" x1="${x-5}" y1="${y(lo)}" x2="${x+w+10}" y2="${y(lo)}"/>`;
  s+=`<text class="g-label" x="${labelX}" y="${y(lo)+4}">${compact?'下限':'触发下限'} ${lo.toFixed(1)} mm</text>`;
  const bx=labelX,y1=Math.min(y(lo)+20,y(up)+20),y2=y1+Math.max(12,th/4*h*1.2);
  s+=`<path class="g-bracket" d="M${bx+6} ${y1} H${bx} V${y2} H${bx+6}"/>`;
  s+=`<text class="g-rt-text" x="${bx+10}" y="${(y1+y2)/2+4}">${compact?'RT':'RT 动态阈值'} ${th.toFixed(1)} mm</text>`;
  svg.innerHTML=s;
}
function paintTravel(){
  const active=state.channel?.trackingActive===true;
  $('#rt-live').dataset.active=String(active);
  $('#rt-live-label').textContent=active?'当前行程':'最后读数';
  $('#rt-live-name').textContent=rt.sample?`${physName(rt.sample.key)} · #${rt.sample.key}`:'等待按键';
  $('#rt-live-value').textContent=rt.sample?rt.sample.mm.toFixed(1):'—';
  $('#rt-live-peak').textContent=rt.sample?rt.peak.toFixed(1):'—';
  $('#rt-live-msg').textContent=rt.message;
  $('#rt-live-rate').textContent=rt.scanMs===null?'0 mm 释放 · 4 mm 按到底':`84 键 / ${Math.round(rt.scanMs)} ms`;
  $('#rt-live-active').innerHTML=rt.pressed.map(sample=>`<span>${escapeHTML(physName(sample.key))}<b>${sample.mm.toFixed(1)} mm</b></span>`).join('');
  const last=rt.history.at(-1);
  $('#rt-live-curve').setAttribute('points',last?rt.history.map(point=>`${Math.max(0,600-(last.time-point.time)/10)},${114-point.mm*27}`).join(' '):'');
  $$('#rt-kb [data-rt-key]').forEach(button=>{
    const key=Number(button.dataset.rtKey),value=active?(rt.previous.get(key)??0):mm(state.snapshot.triggers[(key-1)*3],0);
    button.querySelector('.rk-val').textContent=value.toFixed(1);
    button.classList.toggle('travel-active',active&&rt.pressed.some(sample=>sample.key===key));
    const fill=button.querySelector('.rk-fill');
    if(fill){fill.style.height=`${Math.min(100,(rt.previous.get(key)??0)/4*100).toFixed(1)}%`;fill.classList.toggle('past',(rt.previous.get(key)??0)>=mm(state.snapshot.triggers[(key-1)*3],0));}
  });
  $('#rt-board-readout').textContent=active?'监测中 · 键帽数值为当前行程 mm':'点击键帽多选 · 数值为触发上限 mm';
  const toggle=$('#rt-live-toggle');
  toggle.disabled=!state.channel||state.busy||rt.stopping;
  toggle.setAttribute('aria-pressed',String(active));
  toggle.textContent=rt.stopping?'正在停止…':active?'监测中 · 暂停':state.channel?'已暂停 · 继续':'连接后自动监测';
  drawGauge();
}
function renderRT(){
  const live=state.channel?.trackingActive===true;
  $('#rt-kb').innerHTML=ROWS.map(row=>`<div class="kb-row">${row.map(key=>{
    const params=state.snapshot.triggers.slice((key-1)*3,key*3),travel=live?(rt.previous.get(key)??0):0;
    const value=live?travel.toFixed(1):mm(params[0],0).toFixed(1);
    const name=physName(key);
    return `<button class="rk${MOD_KEYS.has(key)?' mod':''}${rtChanged(key)?' changed':''}${live&&travel>0.05?' travel-active':''}" data-rt-key="${key}" style="--w:${WIDTHS[key]??1}" aria-pressed="${rt.selection.has(key)}" aria-label="选择物理按键 ${key} ${escapeHTML(name)}">${live?`<i class="rk-fill${travel>=mm(params[0],0)?' past':''}" style="height:${Math.min(100,travel/4*100).toFixed(1)}%"></i>`:''}<i class="rk-rt" aria-hidden="true"></i><span class="rk-name${name.length>6?' sm':''}">${escapeHTML(name)}</span><span class="rk-val">${value}</span></button>`;
  }).join('')}</div>`).join('');
  $('#rt-count').textContent=`已选 ${rt.selection.size} 个按键`;
  const ids=[...rt.selection];
  $('#rt-scope').textContent=!ids.length?'未选择按键':ids.length===1?`已选 ${physName(ids[0])}`:`已选 ${ids.length} 个按键`;
  $('#rt-apply').disabled=!ids.length;$('#rt-revert').disabled=!ids.length||!ids.some(rtChanged);
  for(let i=0;i<3;i++){$(`#rt-value-${i}`).value=mm(rt.values[i],i).toFixed(1);$(`#rt-range-${i}`).value=rt.values[i];}
  paintTravel();
}
function setRTValue(index,raw,fromMm){
  let value=fromMm?Math.round(Number(raw)*10)-(index===2?1:0):Number(raw);
  value=Math.max(RT_LIMITS[index][0],Math.min(RT_LIMITS[index][1],value));
  rt.values[index]=value;
  if(index===0&&rt.values[0]>=rt.values[1])rt.values[1]=Math.min(RT_LIMITS[1][1],rt.values[0]+1);
  if(index===1&&rt.values[1]<=rt.values[0])rt.values[0]=Math.max(RT_LIMITS[0][0],rt.values[1]-1);
  $('#rt-error').hidden=true;
  for(let i=0;i<3;i++){$(`#rt-value-${i}`).value=mm(rt.values[i],i).toFixed(1);$(`#rt-range-${i}`).value=rt.values[i];}
  drawGauge();
}
async function startTracking(){
  if(!state.channel||state.channel.trackingActive||state.rtPaused)return;
  rt.sample=null;rt.history=[];rt.peak=0;rt.previous.clear();rt.byKey.clear();rt.pressed=[];rt.scanMs=null;rt.message='正在扫描全部按键，等待设备回复…';
  try{
    state.channel.startTracking(frame=>{
      const time=Date.now(),result=chooseTravel(frame.samples,rt.previous,rt.sample?.key);
      frame.samples.forEach(sample=>{
        const prior=rt.byKey.get(sample.key);
        rt.byKey.set(sample.key,{peak:Math.max(prior?.peak??0,sample.mm),history:[...(prior?.history??[]).filter(point=>time-point.time<=6000),{time,mm:sample.mm}]});
      });
      rt.previous=new Map(frame.samples.map(sample=>[sample.key,sample.mm]));
      rt.sample=result.focused;
      rt.peak=rt.sample?rt.byKey.get(rt.sample.key).peak:0;
      rt.history=rt.sample?rt.byKey.get(rt.sample.key).history:[];
      rt.message=result.pressed.length?`已检测到 ${result.pressed.length} 个按键有行程`:`84 键扫描中，等待按键`;
      rt.pressed=result.pressed;rt.scanMs=frame.scanMs;paintTravel();renderStatus();
    },error=>{rt.stopping=false;rt.message=error?`跟踪已停止：${error.message}`:'已停止全键监测，显示最后一次设备读数。';if(error){rt.sample=null;rt.history=[];rt.pressed=[];}paintTravel();renderStatus();});
  }catch(error){rt.message=error.message;showDialog('无法开始跟踪',`<p>${escapeHTML(error.message)}</p>`);}
  paintTravel();renderStatus();
}
async function stopTracking(){
  if(!state.channel?.trackingActive)return;
  rt.stopping=true;paintTravel();
  await state.channel.stopTracking();
  rt.stopping=false;paintTravel();renderStatus();
}
async function showView(view){
  if(state.view==='rt'&&view!=='rt')await stopTracking();
  state.view=view;
  $$('.view').forEach(el=>el.hidden=el.id!==`view-${view}`);
  $$('.nav-item').forEach(button=>{if(button.dataset.view===view)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');});
  $('#content').scrollTop=0;
  if(view==='keymap')refreshKeymap();
  if(view==='rt'){renderRT();requestAnimationFrame(drawGauge);if(state.channel&&!state.rtPaused)await startTracking();}
  if(view==='calibration')renderCalibration();
  if(view==='shortcuts')renderShortcuts();
  if(view==='settings')renderSettingsTab(state.settingsTab||'backups');
  renderStatus();
}
async function run(action){
  if(state.busy)return;
  state.busy=true;renderStatus();
  try{await action();}
  catch(error){if(state.view==='calibration')state.calibrationMessage=`操作未完成：${error.message}`;log(error.message);showDialog('操作未完成',`<p>${escapeHTML(error.message)}</p>`);}
  finally{state.busy=false;renderStatus();if(state.view==='calibration')renderCalibration();}
}
function openConnectModal(){
  if(!('hid' in navigator)){
    $('#connect-modal').showModal();
    renderConnectFail(new Error('当前浏览器不提供 WebHID。'));
    return;
  }
  $('#connect-title').textContent='连接键盘';
  $('#connect-body').innerHTML=`<p class="conn-status">连接后会依次完成以下步骤，并自动保存一份本地备份。</p>${stepList(CONNECT_STEPS,[])}<div class="callout"><svg class="i"><use href="#ic-info"/></svg><span>请用桌面版 Chrome 或 Edge，通过 USB 数据线连接，并先关闭宁芝原厂驱动。浏览器会弹出设备选择框，请选择 mini84v6pro。</span></div>`;
  $('#connect-foot').innerHTML=`<span></span><div class="right"><button class="btn" data-close>取消</button><button class="btn btn-primary" id="connect-start">开始连接</button></div>`;
  if(!$('#connect-modal').open)$('#connect-modal').showModal();
}
async function connect(){
  if(hasChanges())return showDialog('先保存页面中的修改？','<p>连接并读取键盘会替换当前编辑内容。请先导出配置，或选择继续读取。</p>',()=>{state.snapshot=structuredClone(state.baseline);connect();},'继续连接并读取');
  await run(async()=>{
    const [device]=await navigator.hid.requestDevice({filters:[{vendorId:MODEL.vendorId,productId:MODEL.productId,usagePage:MODEL.usagePage}]});
    if(!device){log('已取消连接，编辑内容保持不变。');return;}
    const channel=new NiZDevice(device);
    state.connecting=true;
    try{
      await channel.open();
      const snapshot=await channel.snapshot((phase,ratio)=>renderConnectProgress(phase,ratio));
      renderConnectProgress('保存连接备份',0.97);
      await saveBackup(snapshot,'读取键盘');
      rt.sample=null;rt.history=[];rt.peak=0;rt.previous=new Map();rt.byKey=new Map();rt.pressed=[];rt.scanMs=null;
      state.channel=channel;state.snapshot=snapshot;state.baseline=structuredClone(snapshot);state.mode='live';state.calibrationSamples=0;state.calibrationReleaseDone=false;state.calibrationMessage='';state.rtPaused=false;
      refreshAll();
      $('#connect-title').textContent='已连接 mini84v6pro';
      $('#connect-body').innerHTML=`${stepList(CONNECT_STEPS,CONNECT_STEPS.map(()=>'done'))}<p class="conn-status">连接成功，已读取全部配置并保存本地备份。</p>`;
      $('#connect-foot').innerHTML='<span></span><div class="right"><button class="btn btn-primary" data-close>完成</button></div>';
      log('读取完成 · 84 键 × 9 层 · 已自动备份');toast('键盘已连接，原始配置已备份。');
      if(state.view==='rt')await startTracking();
    }catch(error){await channel.close();renderConnectFail(error);}
    finally{state.connecting=false;}
  });
}
async function read(){
  if(hasChanges())return showDialog('重新读取会替换当前编辑','<p>请先导出未写入的配置，或继续读取键盘当前状态。</p>',()=>{state.snapshot=structuredClone(state.baseline);read();},'继续读取');
  await run(async()=>{
    if(state.view==='rt')await stopTracking();
    const snapshot=await state.channel.snapshot();
    await saveBackup(snapshot,'读取键盘');
    state.snapshot=snapshot;state.baseline=structuredClone(snapshot);refreshAll();
    if(state.view==='rt'&&!state.rtPaused)await startTracking();
    log('已重新读取完整配置并保存备份。');
  });
}
function importSnapshot(snapshot){
  assert(snapshot.version===state.baseline.version,'配置固件版本与当前编辑的配置不同，请选择相同版本的备份。');
  if(state.channel)state.snapshot={...state.snapshot,mappings:structuredClone(snapshot.mappings),triggers:[...snapshot.triggers]};
  else {state.snapshot=structuredClone(snapshot);state.baseline=structuredClone(snapshot);state.mode='offline';}
  refreshAll();showView('keymap');toast('已恢复到编辑器，检查后才会写入。');
}
function reviewSave(){
  if(!state.channel||!hasChanges())return;
  const changes=changed();
  $('#save-title').textContent=`保存到键盘 · ${hasChanges()} 处改动`;
  $('#save-body').innerHTML=`<p class="conn-status">${changes.length?'将完整写入全部 9 层键位。':'仅写入触发参数。'}写入前会自动备份，写入后会读回核对。</p><ul class="diff-list">${changes.map(mapping=>{const packet=mapping.packets[0];return `<li><span>层 ${packet[2]}</span><span>${escapeHTML(physName(packet[3]))}</span><span>${escapeHTML(summary(state.baseline.mappings[(packet[2]-1)*84+packet[3]-1]))}<span class="arrow">→</span>${escapeHTML(summary(mapping))}</span></li>`;}).join('')}${changedTriggers().map(key=>`<li><span>RT</span><span>${escapeHTML(physName(key+1))}</span><span>${state.baseline.triggers.slice(key*3,key*3+3).map((n,i)=>mm(n,i).toFixed(1)).join(' / ')}<span class="arrow">→</span>${state.snapshot.triggers.slice(key*3,key*3+3).map((n,i)=>mm(n,i).toFixed(1)).join(' / ')} mm</span></li>`).join('')}</ul>`;
  $('#save-foot').innerHTML='<span></span><div class="right"><button class="btn" data-close>返回修改</button><button class="btn btn-accent" id="save-confirm">确认写入</button></div>';
  $('#save-modal').showModal();
}
async function writeToKeyboard(){
  state.saving=true;renderStatus();
  $('#save-title').textContent='正在写入键盘';
  $('#save-body').innerHTML=`<p class="conn-status">正在写入并读回核对…</p>${stepList(['自动备份当前配置','写入键位与触发参数','读回并核对'],['running','',''])}`;
  $('#save-foot').innerHTML='<span></span>';
  try{
    if(state.view==='rt')await stopTracking();
    const after=await state.channel.write(state.snapshot,state.baseline,saveBackup,(phase,ratio)=>{
      const statuses=ratio<0.32?['running','','']:ratio<0.72?['done','running','']:['done','done','running'];
      $('#save-body').innerHTML=`<p class="conn-status">${escapeHTML(phase)} · ${Math.round(ratio*100)}%</p>${stepList(['自动备份当前配置','写入键位与触发参数','读回并核对'],statuses)}`;
    });
    state.snapshot=after;state.baseline=structuredClone(after);refreshAll();
    $('#save-title').textContent='保存完成';
    $('#save-body').innerHTML=`${stepList(['自动备份当前配置','写入键位与触发参数','读回并核对'],['done','done','done'])}<p class="conn-status">已写入键盘，全部定义核对通过。</p>`;
    $('#save-foot').innerHTML='<span></span><div class="right"><button class="btn btn-primary" data-close>完成</button></div>';
    toast('已写入键盘，全部定义核对通过。');
    if(state.view==='rt'&&!state.rtPaused)await startTracking();
  }catch(error){
    $('#save-body').innerHTML=`<p class="conn-status">${escapeHTML(error.message)}</p>`;
    $('#save-foot').innerHTML='<span></span><div class="right"><button class="btn" data-close>关闭</button></div>';
  }finally{state.saving=false;renderStatus();}
}
function recordShortcut(){
  let captured=null;
  showDialog('按下一个快捷键','<p>在下方区域按下快捷键，例如 ⌘ + C。系统保留的快捷键请从功能列表选择。</p><div class="combo" id="shortcut-capture" tabindex="0">等待按键…</div>',()=>{state.definition=captured;state.append=captured.codes.length>1;showView('keymap');renderInspector();},'使用这个快捷键');
  $('#app-modal-confirm').disabled=true;
  const capture=$('#shortcut-capture');capture.focus();
  const codes={Escape:1,Backquote:14,Minus:25,Equal:26,Backspace:27,Tab:28,BracketLeft:39,BracketRight:40,Backslash:41,CapsLock:42,Semicolon:52,Quote:53,Enter:54,Comma:63,Period:64,Slash:65,Space:70,Insert:81,Home:82,PageUp:83,Delete:84,End:85,PageDown:86,ArrowUp:87,ArrowLeft:88,ArrowDown:89,ArrowRight:90};
  Array.from({length:12},(_,i)=>codes[`F${i+1}`]=i+2);
  DEFAULT_CODES.forEach(code=>{if(/^[A-Z]$/.test(keyName(code)))codes[`Key${keyName(code)}`]=code;if(/^\d$/.test(keyName(code)))codes[`Digit${keyName(code)}`]=code;});
  capture.onkeydown=event=>{
    event.preventDefault();event.stopPropagation();if(event.repeat||codes[event.code]===undefined)return;
    const combination=[...(event.ctrlKey?[67]:[]),...(event.metaKey?[68]:[]),...(event.altKey?[69]:[]),...(event.shiftKey?[55]:[]),codes[event.code]];
    captured={kind:0,codes:combination,interval:30,cycles:1};$('#app-modal-confirm').disabled=false;capture.textContent=combination.map(code=>tileLabel(code)).join(' + ');
  };
}
function openFeedback(){renderFeedback(state,escapeHTML);if(!$('#feedback-modal').open)$('#feedback-modal').showModal();$('#feedback-form [name="title"]')?.focus();}

$('#layer-groups').onclick=event=>{const button=event.target.closest('[data-layer]');if(!button)return;state.layer=Number(button.dataset.layer);refreshKeymap();};
$('#keyboard').onclick=event=>{const button=event.target.closest('[data-key]');if(!button)return;state.key=Number(button.dataset.key);renderKeyboard();loadSelection();};
$('#keyboard').oncontextmenu=event=>{const button=event.target.closest('[data-key]');if(!button)return;event.preventDefault();const key=Number(button.dataset.key),index=(state.layer-1)*84+key-1;state.snapshot.mappings[index]=structuredClone(state.baseline.mappings[index]);state.key=key;refreshKeymap();};
$('#palette').onclick=event=>{const button=event.target.closest('[data-code]');if(!button)return;chooseCode(Number(button.dataset.code));};
$('#palette').ondragstart=event=>{const button=event.target.closest('[data-code]');if(!button)return;event.dataTransfer.setData('application/x-niz-code',button.dataset.code);};
$('#keyboard').ondragover=event=>{if(event.dataTransfer.types.includes('application/x-niz-code'))event.preventDefault();};
$('#keyboard').ondrop=event=>{const button=event.target.closest('[data-key]');if(!button)return;event.preventDefault();const code=Number(event.dataTransfer.getData('application/x-niz-code'));if(!Object.hasOwn(KEY_NAMES,code))return;state.key=Number(button.dataset.key);state.definition={kind:0,codes:[code],interval:30,cycles:1};applyDefinition();};
$('#combo').onclick=event=>{const button=event.target.closest('[data-remove]');if(!button)return;state.definition.codes=state.definition.codes.filter((_,i)=>i!==Number(button.dataset.remove));state.definition.delays=state.definition.delays?.filter((_,i)=>i!==Number(button.dataset.remove)).slice(0,Math.max(0,state.definition.codes.length-1));renderInspector();};
$('#fn-search').oninput=event=>{state.search=event.target.value;renderPalette();};
$$('#cat-tabs button').forEach(button=>button.onclick=()=>{state.category=button.dataset.cat;state.search='';$('#fn-search').value='';renderPalette();});
$$('#mode-tabs button').forEach(button=>button.onclick=()=>{state.definition.kind=Number(button.dataset.kind)===2&&state.definition.kind>=2?state.definition.kind:Number(button.dataset.kind);if(state.definition.kind===1&&state.definition.interval<1)state.definition.interval=30;renderInspector();});
$('#add-mode').onclick=()=>{state.append=!state.append;renderInspector();};
$('#clear-codes').onclick=()=>{state.definition.codes=[];renderInspector();};
$('#repeat-interval').onchange=event=>state.definition.interval=Number(event.target.value);
$('#macro-interval').onchange=event=>state.definition.interval=Number(event.target.value);
$('#macro-cycles').onchange=event=>state.definition.cycles=Number(event.target.value);
$('#macro-custom-delay').onchange=event=>{state.definition.customDelay=event.target.checked?1:0;renderInspector();};
$('#macro-steps').onchange=event=>{if(!event.target.matches('[data-step-delay]'))return;state.definition.delays=state.definition.codes.slice(1).map((_,i)=>state.definition.delays?.[i]??state.definition.interval);state.definition.delays[Number(event.target.dataset.stepDelay)]=Number(event.target.value);};
$('#apply-key').onclick=applyDefinition;
$('#revert-key').onclick=()=>{const index=(state.layer-1)*84+state.key-1;state.snapshot.mappings[index]=structuredClone(state.baseline.mappings[index]);refreshKeymap();};
$('#undo-all').onclick=()=>showDialog('撤销全部修改？','<p>页面将恢复为上次读取或加载的配置，键盘内的配置不会改变。</p>',()=>{state.snapshot=structuredClone(state.baseline);refreshAll();toast('已撤销全部修改。');},'撤销全部');
$('#record-btn').onclick=recordShortcut;
$('#connect-btn').onclick=()=>state.channel?run(async()=>{await stopTracking();await state.channel.close();state.channel=null;state.mode='offline';renderStatus();toast('已断开连接。');}):openConnectModal();
$('#read').onclick=read;
$('#save-btn').onclick=reviewSave;
$('#compat-btn').onclick=()=>{const rect=$('#compat-btn').getBoundingClientRect();const pop=$('#compat-pop');pop.style.top=`${rect.bottom+6}px`;pop.style.left=`${rect.left}px`;};
$$('.nav-item').forEach(button=>button.onclick=()=>showView(button.dataset.view).catch(error=>showDialog('无法打开此页',`<p>${escapeHTML(error.message)}</p>`)));
$('#settings-tabs').onclick=event=>{const button=event.target.closest('[data-stab]');if(button)renderSettingsTab(button.dataset.stab);};
$('#sc-pills').onclick=event=>{const button=event.target.closest('[data-sc-group]');if(!button)return;state.shortcutGroup=button.dataset.scGroup;$$('#sc-pills .sc-pill').forEach(pill=>pill.setAttribute('aria-pressed',String(pill===button)));renderShortcuts();};
$('#import-btn').onclick=()=>$('#import-file').click();
$('#export-btn').onclick=()=>{download(state.snapshot,state.mode==='demo'?'NiZ-demo':'NiZ-mini84v6pro');toast('配置已导出。');};
$('#factory-btn').onclick=()=>{download(state.baseline,'NiZ-mini84v6pro-出厂备份');toast('已下载当前基准配置 JSON。');};
$('#backup-list').onclick=event=>{
  const button=event.target.closest('[data-backup-download],[data-backup-restore]');if(!button)return;
  const item=state.backupItems.find(entry=>entry.id===(button.dataset.backupDownload??button.dataset.backupRestore));
  if(button.dataset.backupDownload)return download(item.snapshot);
  showDialog('将这份备份恢复到编辑器？','<p>这会替换页面中的按键编辑，尚未向键盘写入。</p>',()=>importSnapshot(validateSnapshot(item.snapshot)),'恢复到编辑器');
};
$('#counter-refresh').onclick=()=>state.channel?read():renderCounters();
$('#import-file').onchange=()=>run(async()=>{
  const file=$('#import-file').files[0];if(!file)return;
  assert(file.size<=4*1024*1024,'配置文件超过 4MB，请选择有效的备份文件。');
  const snapshot=validateSnapshot(JSON.parse(await file.text()));
  showDialog('导入这份配置？','<p>将替换页面中的按键编辑。不会立即写入键盘。</p>',()=>importSnapshot(snapshot),'导入到编辑器');
  $('#import-file').value='';
});
$('#view-rt').oninput=event=>{if(event.target.matches('[data-rt-field]')&&event.target.value!=='')setRTValue(Number(event.target.dataset.rtField),event.target.value,false);};
$('#view-rt').onchange=event=>{if(event.target.matches('[data-rt-mm]')&&event.target.value!=='')setRTValue(Number(event.target.dataset.rtMm),event.target.value,true);};
$('#view-rt').onclick=async event=>{
  const key=event.target.closest('[data-rt-key]'),select=event.target.closest('[data-rt-select]'),preset=event.target.closest('[data-rt-preset]'),step=event.target.closest('[data-step]');
  if(key){const n=Number(key.dataset.rtKey);if(rt.selection.has(n))rt.selection.delete(n);else{rt.selection.add(n);rt.values=state.snapshot.triggers.slice((n-1)*3,n*3);}renderRT();return;}
  if(select){rt.selection=new Set(select.dataset.rtSelect==='all'?Array.from({length:84},(_,i)=>i+1):select.dataset.rtSelect==='wasd'?[34,48,49,50]:[]);if(rt.selection.size===1)rt.values=state.snapshot.triggers.slice(([...rt.selection][0]-1)*3,[...rt.selection][0]*3);renderRT();return;}
  if(preset){rt.values=preset.dataset.rtPreset==='drt'?[16,24,4]:preset.dataset.rtPreset==='narrow'?[16,17,1]:[22,30,3];renderRT();return;}
  if(step){setRTValue(Number(step.dataset.step),rt.values[Number(step.dataset.step)]+Number(step.dataset.dir),false);return;}
  if(event.target.closest('#rt-live-toggle')){
    if(state.channel?.trackingActive){state.rtPaused=true;await stopTracking();rt.message='已暂停，显示最后一次读数。';paintTravel();return;}
    state.rtPaused=false;await startTracking();return;
  }
  if(event.target.closest('#rt-live-reset')){rt.byKey.clear();rt.peak=rt.sample?.mm??0;rt.history=[];paintTravel();return;}
  if(event.target.closest('#rt-apply')){
    const target=[...state.snapshot.triggers];rt.selection.forEach(n=>target.splice((n-1)*3,3,...rt.values));
    try{triggerPackets(target,state.snapshot.triggers);}catch(error){$('#rt-error').hidden=false;$('#rt-error').textContent=error.message;return;}
    state.snapshot.triggers=target;renderRT();renderStatus();toast(`已把触发参数应用到 ${rt.selection.size} 个按键，保存到键盘后生效。`);return;
  }
  if(event.target.closest('#rt-revert')){rt.selection.forEach(n=>state.snapshot.triggers.splice((n-1)*3,3,...state.baseline.triggers.slice((n-1)*3,n*3)));if(rt.selection.size)rt.values=state.snapshot.triggers.slice(([...rt.selection][0]-1)*3,[...rt.selection][0]*3);renderRT();renderStatus();}
};
$('#view-calibration').onclick=event=>{
  if(event.target.closest('#cal-begin'))showDialog('进入校准模式？','<p>将暂停键盘输入。请使用鼠标操作。释放采样后，按需采集任意 1～4 个键，可随时结束并恢复输入。</p>',()=>run(async()=>{
    const snapshot=await state.channel.beginCalibration(saveBackup);
    state.snapshot=snapshot;state.baseline=structuredClone(snapshot);state.calibrationSamples=0;state.calibrationReleaseDone=false;state.calibrationMessage='校准模式已开启。松开全部按键，然后采集释放状态。';
  }),'进入校准模式');
  if(event.target.closest('#cal-release'))run(async()=>{await state.channel.calibrate('release');state.calibrationReleaseDone=true;state.calibrationMessage='释放状态采集完成。请自行按住任意 1～4 个需要校准的键。';});
  if(event.target.closest('#cal-press'))run(async()=>{await state.channel.calibrate('press');state.calibrationSamples+=1;state.calibrationMessage=`按下采样完成，可以松开按键。本次已采样 ${state.calibrationSamples} 次。`;});
  if(event.target.closest('#cal-finish'))showDialog('结束校准？',`<p>本次已完成 ${state.calibrationSamples} 次按下采样。请先松开所有按键，再恢复键盘输入。</p>`,()=>run(async()=>{await state.channel.endCalibration();state.calibrationMessage=`校准已结束，本次完成 ${state.calibrationSamples} 次按下采样。已发送恢复输入指令，请逐键检查。`;}),'松开按键并恢复输入');
  if(event.target.closest('#cal-recover'))run(async()=>{await state.channel.endCalibration();state.calibrationMessage='已发送恢复键盘输入指令。';});
};
$('#connect-modal').onclick=event=>{
  if(event.target.closest('#connect-start')||event.target.closest('#connect-retry'))connect();
  const diag=event.target.closest('[data-diag]');if(diag)$$('#connect-modal [data-diag]').forEach(item=>item.setAttribute('aria-pressed',String(item===diag)));
};
$('#save-modal').onclick=event=>{if(event.target.closest('#save-confirm'))writeToKeyboard();};
$('#app-modal').onclick=event=>{if(event.target.closest('#app-modal-confirm')){const action=modalAction;closeDialog($('#app-modal'));Promise.resolve().then(()=>action?.()).catch(error=>showDialog('操作未完成',`<p>${escapeHTML(error.message)}</p>`));}};
document.addEventListener('click',event=>{const button=event.target.closest('[data-close]');if(button)closeDialog(button.closest('dialog'));});
$('#side-feedback').onclick=openFeedback;
$('#help-feedback').onclick=openFeedback;
window.addEventListener('beforeunload',event=>{if(hasChanges()||state.busy||state.channel?.calibrationActive){event.preventDefault();event.returnValue='';}});
if('hid' in navigator)navigator.hid.addEventListener('disconnect',event=>{
  if(state.channel?.device!==event.device)return;
  state.channel.close().catch(()=>{});state.channel=null;state.mode='offline';renderStatus();toast('USB 连接已断开。');
});
window.addEventListener('pagehide',()=>{if(state.channel?.calibrationActive||state.channel?.trackingActive)state.channel.close().catch(()=>{});});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state.channel?.trackingActive)stopTracking().catch(error=>log(error.message));});
window.addEventListener('resize',()=>{if(state.view==='rt')drawGauge();});
initShortcuts();
refreshKeymap();
renderStatus();
log('未连接键盘。可使用离线演示。');
