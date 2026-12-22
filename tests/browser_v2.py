"""Nizy 2.0 alpha UI checks with simulated HID only."""
import ast
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

source = ast.parse(Path(__file__).with_name('browser_calibration.py').read_text())
mock = next(n.args[0].value for n in ast.walk(source) if isinstance(n, ast.Call) and isinstance(n.func, ast.Attribute) and n.func.attr == 'evaluate' and n.args and isinstance(n.args[0], ast.Constant) and isinstance(n.args[0].value, str) and 'class Mock' in n.args[0].value)
mock = mock.replace('if(reply)queueMicrotask', '''if(p[1]===0xcf){this.trackRequests=(this.trackRequests??0)+1;reply=[command(0xcf,[p[2],this.trackValues?.[p[2]]??2])];}if(p[1]===0xd2)this.triggerWriting=[];if(p[1]===0xd4)this.triggerWriting.push(...p.slice(3,3+p[2]));if(p[1]===0xd1)this.profile.triggers=this.triggerWriting;if(reply)queueMicrotask''')

def no_truncated_tiles(page):
    return page.evaluate('''() => [...document.querySelectorAll('#palette .tile')].every(tile => {
      const style = getComputedStyle(tile);
      return style.textOverflow !== 'ellipsis' && tile.scrollWidth <= tile.clientWidth + 1;
    })''')

def fits_screen(page):
    return page.evaluate('document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight + 1')

with sync_playwright() as p:
    browser = p.chromium.launch(channel='chrome', headless=True)
    page = browser.new_page(viewport={'width': 1440, 'height': 900})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda msg: errors.append(msg.text) if msg.type == 'error' else None)
    page.goto('http://127.0.0.1:4180/v2/', wait_until='networkidle')
    html = page.content()
    for token in ['宁芝键盘网页驱动 Nizy', 'mini84v6pro', 'mini84EC(S) V2.3.3', 'name="description"', 'name="keywords"', 'rel="canonical"', 'og:title', 'twitter:card', 'SoftwareApplication']:
        assert token in html, token
    assert page.locator('.nav-item').count() == 5
    assert [text.replace('\n', '') for text in page.locator('.nav-item').all_inner_texts()] == ['自定义按键', '触发行程与 RT', '静电容校准实验性', '宁芝组合键', '设置']
    assert page.locator('#side-feedback').is_visible()
    assert page.locator('#keyboard .key').count() == 84
    assert fits_screen(page), 'keymap 1440x900'
    for cat in ['basic', 'mods', 'media', 'mouse', 'all']:
        page.locator(f'#cat-tabs [data-cat="{cat}"]').click()
        assert page.locator('#palette .tile').count() > 0, cat
        assert no_truncated_tiles(page), cat
        if cat == 'mods':
            labels = page.locator('#palette .tile').all_inner_texts()
            assert labels == ['左 Ctrl', '左 ⌘ / Win', '左 ⌥ / Alt', '左 Shift', '右 Ctrl', '右 ⌘ / Win', '右 ⌥ / Alt', '右 Shift', '左 Fn', '右 Fn']
        if cat == 'mouse':
            assert all(not text.startswith('鼠标') for text in page.locator('#palette .tile').all_inner_texts())
    page.locator('#cat-tabs [data-cat="basic"]').click()
    page.locator('[data-key="47"]').click()
    page.locator('#palette [data-code="4"]').click()
    assert 'F3' in page.locator('#insp-current').inner_text()
    assert '保存到键盘' in page.locator('#save-btn').inner_text()
    assert page.locator('#save-btn').is_disabled()
    page.locator('.nav-item[data-view="rt"]').click()
    assert page.locator('[data-rt-key]').count() == 84
    assert page.locator('text=启用 RT').count() == 0
    assert page.locator('text=设备原始值').count() == 0
    assert page.locator('#rt-live-name').inner_text()
    page.locator('[data-rt-select="wasd"]').click()
    assert page.locator('[data-rt-key][aria-pressed="true"]').count() == 4
    assert fits_screen(page), 'rt 1440x900'
    page.locator('.nav-item[data-view="shortcuts"]').click()
    assert page.locator('#sc-list .sc-row').count() == 22
    assert page.locator('#view-shortcuts input[type="search"], #view-shortcuts input[type="text"]').count() == 0
    assert page.locator('.sc-pill').count() == 8
    page.locator('.nav-item[data-view="settings"]').click()
    assert page.locator('#settings-tabs button').all_inner_texts() == ['备份与恢复', '设备参数', '按键计数', '使用帮助']
    assert page.locator('#settings-tabs [data-stab="backups"]').get_attribute('aria-selected') == 'true'
    assert page.locator('text=常规设置').count() == 0
    page.locator('#side-feedback').click()
    assert page.locator('#feedback-form').is_visible()
    page.locator('#feedback-modal [data-close]').click()
    page.locator('#settings-tabs [data-stab="help"]').click()
    page.locator('#help-feedback').click()
    assert page.locator('#feedback-fields').is_visible()
    page.locator('#feedback-modal [data-close]').click()
    page.locator('#undo-all').click()
    page.locator('#app-modal-confirm').click()
    page.evaluate(mock)
    page.locator('#connect-btn').click()
    page.locator('#connect-start').click()
    page.wait_for_function('document.querySelector("#connect-title").textContent.includes("已连接")')
    page.locator('#connect-modal [data-close]').last.click()
    page.locator('.nav-item[data-view="rt"]').click()
    page.wait_for_function('document.querySelector("#rt-live-toggle").getAttribute("aria-pressed")==="true"')
    page.evaluate('window._calMock.trackValues={47:23}')
    page.wait_for_function('document.querySelector("#rt-live-value").textContent==="2.3"')
    assert 'Caps' in page.locator('#rt-live-name').inner_text() or '#47' in page.locator('#rt-live-name').inner_text()
    overlap = page.evaluate('''() => {
      const badge = document.querySelector('#rt-live-name').getBoundingClientRect();
      const value = document.querySelector('#rt-live-value').getBoundingClientRect();
      const peak = document.querySelector('#rt-live-peak').getBoundingClientRect();
      return !(badge.bottom <= value.top + 1 && badge.bottom <= peak.top + 1);
    }''')
    assert not overlap
    page.locator('#rt-live-toggle').click()
    page.wait_for_function('document.querySelector("#rt-live-toggle").getAttribute("aria-pressed")==="false"')
    count = page.evaluate('window._calMock.trackRequests')
    page.wait_for_timeout(250)
    assert page.evaluate('window._calMock.trackRequests') == count
    page.locator('#rt-live-toggle').click()
    page.wait_for_function('document.querySelector("#rt-live-toggle").getAttribute("aria-pressed")==="true"')
    page.locator('.nav-item[data-view="keymap"]').click()
    page.wait_for_timeout(250)
    stopped = page.evaluate('window._calMock.trackRequests')
    page.wait_for_timeout(250)
    assert page.evaluate('window._calMock.trackRequests') == stopped
    page.set_viewport_size({'width': 1280, 'height': 800})
    page.locator('.nav-item[data-view="keymap"]').click()
    assert fits_screen(page), 'keymap 1280x800'
    page.locator('.nav-item[data-view="rt"]').click()
    assert fits_screen(page), 'rt 1280x800'
    assert not errors, errors
    print(json.dumps({'result': 'PASS', 'sidebar': 5, 'shortcuts': 22, 'tiles': True, 'rtMonitor': True, 'pageErrors': errors}))
    browser.close()
