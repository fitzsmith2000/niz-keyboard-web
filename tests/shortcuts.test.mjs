import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {KEY_NAMES,keyName} from '../dist/v1/keycodes.js';
import {shortcutEntries} from '../dist/v1/shortcuts.js';

const read=path=>readFile(new URL(`../${path}`,import.meta.url),'utf8');

test('firmware keycode labels match verified mini84 defaults',()=>{
  assert.equal(keyName(149),'固定触发行程切换');
  assert.equal(keyName(151),'内嵌数字键盘开关');
  assert.equal(keyName(152),'交换左 Ctrl / Caps Lock');
  assert.equal(keyName(153),'Win 锁定');
  assert.equal(keyName(154),'USB 回报率');
  assert.equal(keyName(155),'Win / Mac 切换');
  assert.equal(keyName(157),'鼠标连动像素');
  assert.equal(keyName(158),'鼠标点动像素');
  assert.equal(keyName(159),'切换键盘模式');
  assert.equal(keyName(173),'鼠标加速档位');
  assert.equal(keyName(174),'按键重复速率');
  assert.equal(keyName(175),'按键响应延迟');
  assert.equal(keyName(177),'交换反斜杠 / Backspace');
  assert.equal(keyName(198),'鼠标加速');
  assert.equal(keyName(203),'00');
  assert.equal(KEY_NAMES[151],'内嵌数字键盘开关');
  assert.notEqual(KEY_NAMES[154],'MouseLock');
  assert.notEqual(KEY_NAMES[177],'Key Scan Period');
  assert.notEqual(KEY_NAMES[151],'Shift&Up');
});

test('shortcut catalog covers verified firmware defaults and drops stale manual copy',()=>{
  const byId=Object.fromEntries(shortcutEntries.map(entry=>[entry[0],entry]));
  const text=shortcutEntries.map(entry=>entry.flat(2).join('\n')).join('\n');
  for(const id of ['trigger','system','profile','swap','backslash','polling','numpad-toggle','repeat','delay','media','mouse','mouse-accel','mouse-speed','mouse-tap','mouse-cont','utility','numpad','backlight','winlock','interface','counters','reset']){
    assert.ok(byId[id],id);
  }
  assert.match(byId.trigger[2],/Fn \+ F8/);
  assert.match(text,/10\/40/);
  assert.match(text,/22\/40/);
  assert.match(text,/30\/40/);
  assert.match(text,/约 1\.0 mm/);
  assert.match(text,/约 2\.2 mm/);
  assert.match(text,/约 3\.0 mm/);
  assert.match(text,/恢复出厂默认写入此档/);
  assert.match(byId.polling[2],/Fn \+ R/);
  assert.match(text,/8000 Hz/);
  assert.match(byId.backslash[2],/Fn \+ \\/);
  assert.match(byId.profile[4].join('\n'),/Office/);
  assert.match(byId.profile[4].join('\n'),/板载第 1–3 层/);
  assert.match(byId.profile[4].join('\n'),/板载第 4–6 层/);
  assert.match(byId.profile[4].join('\n'),/板载第 7–9 层/);
  assert.match(byId.mouse[2],/Fn \+ W \/ A \/ S \/ D/);
  assert.match(byId.mouse[4].join('\n'),/Fn \+ F 滚轮上/);
  assert.match(byId.mouse[4].join('\n'),/Fn \+ V 滚轮下/);
  assert.match(byId['mouse-tap'][2],/Fn \+ Q/);
  assert.match(byId['mouse-cont'][2],/Fn \+ E/);
  assert.match(byId.media[2],/Fn \+ F1–F7/);
  assert.match(byId.media[4].join('\n'),/Fn \+ F4 停止播放/);
  assert.match(byId.media[4].join('\n'),/Fn \+ F7 下一曲/);
  assert.match(byId.numpad[4].join('\n'),/功能码 203/);
  assert.match(byId.interface[2],/物理位置 80/);
  assert.match(byId.counters[2],/物理位置 80/);
  assert.match(byId.reset[4].join('\n'),/自动进行电容校准/);
  assert.match(byId.winlock[4].join('\n'),/默认未绑定/);
  assert.doesNotMatch(text,/1\.0 \/ 2\.0 \/ 2\.8/);
  assert.doesNotMatch(text,/Fn \+ S \/ F \/ E \/ D/);
  assert.doesNotMatch(text,/Fn \+ V \/ G/);
  assert.doesNotMatch(text,/不能直接逐项对应/);
  assert.doesNotMatch(text,/Fn \+ F1–F6/);
});

test('RT footnote, layer copy and docs use verified trigger gears and program mapping',async()=>{
  const [rt,app,html,readme,parity,protocol]=await Promise.all([
    read('dist/v1/rt.js'),read('dist/v1/app.js'),read('dist/v1/index.html'),read('README.md'),read('FEATURE_PARITY.md'),read('RT_PROTOCOL.md')
  ]);
  for(const source of [rt,readme,parity,protocol]){
    assert.match(source,/10/);
    assert.match(source,/22/);
    assert.match(source,/30/);
    assert.doesNotMatch(source,/1\.0\s*\/\s*2\.0\s*\/\s*2\.8/);
    assert.doesNotMatch(source,/1\.0\/2\.0\/2\.8/);
  }
  assert.match(rt,/Fn \+ F8/);
  assert.match(rt,/22\/40/);
  assert.match(app,/Program 1/);
  assert.match(app,/板载第 1–3 层/);
  assert.doesNotMatch(app,/用途未确认/);
  assert.doesNotMatch(app,/Fn \/ 模式对应尚未确认/);
  assert.match(html,/层 1–3 Program 1/);
  assert.doesNotMatch(html,/模式对应未确认/);
  assert.match(readme,/Program 1 为板载第 1–3 层/);
});
