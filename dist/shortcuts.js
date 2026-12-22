export const shortcutEntries=[
 ['trigger','切换触发模式','Fn + F8','短按',['按住 Fn，再短按 F8，循环切换四档触发，断电记忆。','1 闪（档 0）：高位固定触发，阈值系数 10/40；校准跨度等于满行程 40 时约 1.0 mm。','2 闪（档 1）：中位固定触发，阈值系数 22/40，约 2.2 mm。恢复出厂默认写入此档，尽管说明书称默认动态快速触发。','3 闪（档 2）：低位固定触发，阈值系数 30/40，约 3.0 mm。','4 闪（档 3）：动态快速触发（RT）。']],
 ['system','Win / Mac 模式','Fn + 左 Alt','按住 3 秒',['同时按住 Fn 和左 Alt，保持 3 秒，切换 Win / Mac 布局。','Win/Mac 指示灯亮表示 Mac 模式，熄灭表示 Windows 模式；断电记忆。','Mac 模式下，按键布局按 Command / Option 标识使用；PrtSc 位置的苹果 fn 为 macOS 专用 fn。']],
 ['profile','切换键盘模式','Fn + Delete','短按',['按住 Fn，再短按 Delete，循环切换四种模式，断电记忆。','第 1 档：Office，使用固件内置默认键位表。','第 2 档：Program 1，使用板载第 1–3 层。','第 3 档：Program 2，使用板载第 4–6 层。','第 4 档：Program 3，使用板载第 7–9 层。','网页读取的 9 层对应三个可编程模式；Office 使用固件内置默认键位，不占用这 9 层。']],
 ['swap','交换 Ctrl / Caps Lock','Fn + 左 Ctrl','按住 3 秒',['同时按住 Fn 和左 Ctrl，保持 3 秒，在左 Ctrl 与 Caps Lock 互换、恢复正常之间切换。','状态灯闪 2 次表示互换，闪 1 次表示恢复；断电记忆。']],
 ['backslash','交换反斜杠 / Backspace','Fn + \\','按住 3 秒',['同时按住 Fn 和反斜杠键，保持 3 秒，交换 \\ 与 Backspace。','状态灯闪 2 次表示反斜杠与 Backspace 互换，闪 1 次表示恢复；断电记忆。']],
 ['polling','USB 回报率','Fn + R','按住 3 秒',['按住 Fn 和 R 3 秒，循环切换 USB 回报率。仅 USB 有线模式有效。','状态灯闪 1 / 2 / 3 / 4 次分别表示 1000 / 2000 / 4000 / 8000 Hz；出厂默认 8000 Hz，断电记忆。','网页当前未读取或确认你正在使用的档位。']],
 ['numpad-toggle','内嵌数字键盘开关','Fn + Esc','切换',['按住 Fn，再按 Esc，切换 NumLock 开启时是否启用内嵌数字键盘。','断电记忆；出厂默认启用。']],
 ['repeat','按键重复速率','Fn + [','循环切换',['按住 Fn，再按 [，循环切换按键重复速率，共 4 档：×1 / ×2 / ×4 / ×8。']],
 ['delay','按键响应延迟','Fn + ]','循环切换',['按住 Fn，再按 ]，循环切换按键响应延迟，共 3 档：500 / 300 / 100 ms。']],
 ['media','音量与媒体','Fn + F1–F7','按住 Fn 后短按',['Fn + F1 静音；Fn + F2 音量−；Fn + F3 音量+。','Fn + F4 停止播放；Fn + F5 上一曲；Fn + F6 播放 / 暂停；Fn + F7 下一曲。','对应固件默认 Fn 层；如果相关按键已被改写，应以当前映射和系统媒体支持为准。']],
 ['mouse','鼠标移动与点击','Fn + W / A / S / D','按住 Fn',['Fn + W 上、Fn + A 左、Fn + S 下、Fn + D 右，移动鼠标。','Fn + Z 左键、Fn + X 中键、Fn + C 右键；Fn + F 滚轮上、Fn + V 滚轮下。','适用于固件默认鼠标键映射。']],
 ['mouse-accel','鼠标加速','Fn + 左 Shift','按住',['按住 Fn + 左 Shift，再按 WASD，可加速鼠标移动。','松开后恢复常速；此组合只加速，不切换速度档位。']],
 ['mouse-speed','鼠标加速档位','Fn + Tab','按住约 0.5 秒',['按住 Fn + Tab 约 0.5 秒，循环切换 6 档鼠标加速速度：10 / 15 / 20 / 25 / 30 / 35 px。','状态灯闪 1–6 次对应上述档位，并保存设置。']],
 ['mouse-tap','鼠标点动像素','Fn + Q','按住约 0.5 秒',['按住 Fn + Q 约 0.5 秒，循环切换单次点动鼠标移动像素，共 3 档：5 / 10 / 15 px。']],
 ['mouse-cont','鼠标连动像素','Fn + E','按住约 0.5 秒',['按住 Fn + E 约 0.5 秒，循环切换连续移动鼠标像素，共 6 档：1–6 px。']],
 ['utility','功能键映射','Fn + PrintScreen / ScrollLock / Home','按住 Fn',['Fn + PrintScreen 为 Num Lock；Fn + ScrollLock 为 Pause；Fn + Home 为 Insert。']],
 ['numpad','内嵌数字键盘','Fn 或 NumLock','按住 Fn，或 NumLock 且已启用',['在 Fn 层，或 NumLock 开启且 Fn + Esc 已启用内嵌数字键盘时：7 / 8 / 9 / 0 对应 (7) / (8) / (9) / (/)；U / I / O / P 对应 (4) / (5) / (6) / (*)；J / K / L / ; 对应 (1) / (2) / (3) / (-)；M / , / . / / 对应 (0) / 00 / (.) / (+)。','00 为功能码 203，连续发送两次数字键盘 0。']],
 ['backlight','背光亮度','Fn + ↑ / ↓','按住 Fn',['Fn + ↑ 提高背光亮度；Fn + ↓ 降低背光亮度。','这两项出现在固件默认键位表中，即使当前为非 RGB 有线版。']],
 ['winlock','Win 锁定','默认未绑定','按住 3 秒',['功能码 153 为 Win 锁定：按住 3 秒，仅 Win 模式有效，锁定左 Win、右 Win 和 Menu。','固件支持此功能，但出厂默认未绑定到任何按键。']],
 ['interface','USB / PS/2 识别','右 Fn（物理位置 80）+ Backspace','按住',['同时按住右 Fn 和 Backspace。固件按物理键位置 80 检测右 Fn。','状态灯闪 1 次为 USB；闪 2 次为 PS/2 自动识别。松开后重启。','切换接口识别可能使网页连接中断。']],
 ['counters','清除按键计数','右 Fn（物理位置 80）+ Delete','按住',['同时按住右 Fn 和 Delete。固件按物理键位置 80 检测右 Fn。','状态灯闪 1 次，清除各键累计按下次数。']],
 ['reset','恢复出厂设置','Esc + 左 Ctrl + Delete + →','按住',['同时按住键盘四角的 Esc、左 Ctrl、Delete、右方向键。','此操作会恢复出厂设置。松开并重启后，会自动进行电容校准。操作前请先导出备份。','此页面仅提供说明，不会执行重置。']]
];
export function renderShortcuts(state,escapeHTML){
 const root=document.querySelector('#view-shortcuts');
 const matched=state.channel&&/^mini84EC\(S\);V2\.3\.3;V1\.0;?$/.test(state.snapshot.version);
 const status=matched?'当前设备适用 · mini84v6pro 有线版 / V2.3.3':state.channel?'固件未匹配 · 以下为已核对固件默认快捷键':'离线参考 · 连接后核对当前固件';
 const show=id=>{
  const item=shortcutEntries.find(entry=>entry[0]===id);
  root.innerHTML=`<div class="shortcut-status">${escapeHTML(status)}</div>${item?`<button class="text-button" id="shortcut-back">返回宁芝组合键</button><article class="panel section-panel shortcut-detail"><small>${escapeHTML(item[3])}</small><h2>${escapeHTML(item[1])}</h2><div class="shortcut-keys">${escapeHTML(item[2])}</div>${item[4].map(p=>`<p>${escapeHTML(p)}</p>`).join('')}<small>依据：已核对固件 mini84EC(S);V2.3.3;V1.0 的默认快捷键。组合键需在实体键盘上操作。</small></article>`:`<div class="shortcut-list">${shortcutEntries.map(entry=>`<button class="shortcut-row" data-shortcut="${entry[0]}"><span><strong>${escapeHTML(entry[1])}</strong><small>${escapeHTML(entry[3])}</small></span><span class="shortcut-keys">${escapeHTML(entry[2])}</span><span aria-hidden="true">›</span></button>`).join('')}</div><p class="calibration-footnote">依据已核对固件 mini84EC(S);V2.3.3;V1.0。固件匹配表示这些默认快捷键适用，不表示网页已读取每项开关状态。</p>`}`;
 };
 root.onclick=event=>{const row=event.target.closest('[data-shortcut]');if(row)show(row.dataset.shortcut);if(event.target.closest('#shortcut-back'))show(null);};show(null);
}
