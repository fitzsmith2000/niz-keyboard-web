"""Root landing chooser and preserved v1 entry."""
import json
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(channel='chrome', headless=True)
    page = browser.new_page(viewport={'width': 1440, 'height': 900})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda msg: errors.append(msg.text) if msg.type == 'error' else None)
    page.goto('http://127.0.0.1:4180/', wait_until='networkidle')
    assert page.locator('h1').inner_text() == '宁芝键盘网页驱动 Nizy'
    assert 'NiZ mini84v6pro' in page.locator('.model').inner_text()
    assert page.locator('#enter-v1').get_attribute('href') in ('./v1/', 'v1/')
    assert page.locator('#enter-v2').get_attribute('href') in ('./v2/', 'v2/')
    assert page.locator('#enter-v1').inner_text() == 'v1'
    assert page.locator('#enter-v2').inner_text() == 'v2 alpha'
    assert '稳定版' not in page.locator('body').inner_text()
    assert '进入 v1' not in page.locator('body').inner_text()
    assert '体验 v2' not in page.locator('body').inner_text()
    html = page.content()
    for token in ['<title>', 'name="description"', 'name="keywords"', 'rel="canonical"', 'og:title', 'twitter:card', 'SoftwareApplication', 'mini84EC(S) V2.3.3']:
        assert token in html, token
    page.locator('#enter-v1').click()
    page.wait_for_url('**/v1/')
    page.wait_for_load_state('networkidle')
    assert page.locator('#keyboard .key').count() == 84
    assert page.locator('.nav-item[data-view="keymap"]').count() == 1
    assert '稳定版' not in page.locator('body').inner_text()
    assert page.locator('a[href="../v2/"]').inner_text() == 'v2 alpha'
    page.goto('http://127.0.0.1:4180/', wait_until='networkidle')
    page.locator('#enter-v2').click()
    page.wait_for_url('**/v2/')
    page.wait_for_load_state('networkidle')
    assert page.locator('.brand-name').inner_text() == 'Nizy'
    assert page.locator('#keyboard .key').count() == 84
    assert page.locator('.side-switch a[href="../v1/"]').inner_text() == 'v1'
    assert '稳定版' not in page.locator('body').inner_text()
    page.goto('http://127.0.0.1:4180/v1/', wait_until='networkidle')
    v1_errors = []
    page.on('pageerror', lambda e: v1_errors.append(str(e)))
    page.reload(wait_until='networkidle')
    assert page.locator('title').inner_text().startswith('NiZ Web')
    assert not v1_errors, v1_errors
    assert not errors, errors
    print(json.dumps({'result': 'PASS', 'landing': True, 'v1': True, 'v2': True, 'pageErrors': errors}))
    browser.close()
