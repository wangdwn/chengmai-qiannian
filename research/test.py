"""Run with python research/test.py from the repository root."""
import json
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright

catalog = json.loads(Path('research/catalog.json').read_text())
article = Path('liuMai.html').read_text()
refs = catalog['references']
assert len({r['id'] for r in refs}) == len(refs)
for ref in refs:
    assert ref['title'] in article and f'id="{ref["section"]}"' in article
    assert ref['status'] in ('已核母本', '待核原件')
for data in catalog['datasets']:
    assert any(r['id']==data['source'] and r['status']=='已核母本' for r in refs)
    assert all(type(r['count']) is int and r['count']>=0 for r in data['rows'])

server = ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler)
Thread(target=server.serve_forever,daemon=True).start()
url = f'http://127.0.0.1:{server.server_port}/'
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/chromium')
    for width in (375,1280):
        page = browser.new_page(viewport={'width':width,'height':850})
        errors = []
        page.on('pageerror',lambda error: errors.append(error))
        page.route('**/*',lambda r: r.continue_() if r.request.url.startswith(url+'research/') or r.request.url==url else r.abort())
        page.goto(url)
        page.locator('a[href="./research/"]').first.click()
        page.wait_for_selector('#results article')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert page.locator('nav a').count()==8
        assert page.locator('details').count()==6
        for link in page.locator('details a').all():
            assert 'id="'+link.get_attribute('href').split('#')[1]+'"' in article
        page.fill('[type=search]','王德文')
        assert page.locator('#results article').count()==1
        page.select_option('select','待核原件')
        assert page.locator('#results article').count()==0
        page.fill('[type=search]','水脉 2016')
        assert page.locator('#results article').count()==1
        page.click('#charts button')
        assert '83.3%' in page.inner_text('#charts')
        l,a = page.locator('form input').all()
        for length,access,result in [('0','0','请输入'),('20','21','请输入'),('20','5','25.00%')]:
            l.fill(length)
            a.fill(access)
            assert result in page.inner_text('output')
        page.click('form button')
        assert not a.input_value() and '25.00%' not in page.inner_text('output')
        box = page.locator('[type=checkbox]').first
        box.check()
        page.reload()
        assert box.is_checked() and not errors, errors
        print(width,'PASS')
        page.close()
    browser.close()
server.shutdown()
