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
    if ref['status'] in ('已核摘要', '已核原文'):
        assert ref['url'].startswith('https://')
        assert all(ref[k] for k in ('checked','locator','note','author','year'))
        continue
    assert ref['title'] in article and f'id="{ref["section"]}"' in article
    assert ref['status'] in ('已核母本', '待核原件')
chapters = json.loads(Path('research/chapters.json').read_text())
assert len({r['id'] for r in chapters}) == len(chapters) == 24
assert len({r['part'] for r in chapters}) == 8
rows = catalog['haizhu']['rows']
assert catalog['haizhu']['source'] in {r['id'] for r in refs if r['status']=='已核原文'}
for k in ('units','workers'):
    assert abs(rows[0][k]-sum(r[k] for r in rows[1:]))<1e-6
assert [round(100*((100+r['workerGrowth'])/(100+r['unitGrowth'])-1),2) for r in rows] == [-6.01,16.36,-5.15]
for data in catalog['datasets']:
    assert any(r['id']==data['source'] and r['status']=='已核母本' for r in refs)
    assert all(type(r['count']) is int and r['count']>=0 for r in data['rows'])

server = ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler)
Thread(target=server.serve_forever,daemon=True).start()
url = f'http://127.0.0.1:{server.server_port}/'
with sync_playwright() as p:
    browser = p.chromium.launch(timeout=10000,executable_path='/usr/bin/chromium')
    for width in (375,1280):
        page = browser.new_page(viewport={'width':width,'height':850})
        page.set_default_timeout(6000)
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
        assert '山脉为骨' in page.inner_text('.hero')
        assert page.locator('summary').first.inner_text().startswith('山脉')
        assert '地脉' in page.inner_text('#theory')
        def topics(term):
            page.fill('[type=search]',term)
            return page.locator('#results article a').all_text_contents()
        current = topics('山脉')
        assert len(current) >= 4 and current == topics('地脉')
        page.fill('[type=search]','王德文')
        assert page.locator('#results article').count()==1
        page.select_option('#library select','待核原件')
        assert page.locator('#results article').count()==0
        page.fill('[type=search]','水脉 2016')
        assert page.locator('#results article').count()==1
        page.select_option('#library select','已核摘要')
        page.fill('[type=search]', '临街商铺')
        assert page.locator('#results article a').get_attribute('href').startswith('https://www.rddl.com.cn/')
        assert '-6.01%' in page.inner_text('#economy')
        page.select_option('#economy select','第二产业')
        assert '+16.36%' in page.inner_text('#economy')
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
        page.locator('a[href="desk.html"]').first.click()
        page.wait_for_selector('#board')
        page.select_option('#kind',index=1)
        assert page.locator('#item option').count()==24
        page.select_option('#item','C24')
        page.fill('#note','旧版')
        page.select_option('#state','已完成')
        assert page.is_disabled('#kind')
        page.click('#save')
        page.fill('#note','修订')
        page.click('#save')
        page.reload()
        page.wait_for_selector('#board')
        assert page.inner_text('#books')=='1 / 24'
        page.select_option('#kind',index=1)
        page.select_option('#item','C24')
        assert page.input_value('#note')=='修订'
        page.locator('#history button').last.click()
        assert page.input_value('#note')=='旧版'
        page.click('#reset')
        with page.expect_download() as event:
            page.click('#export')
        backup = event.value.path()
        assert len(json.loads(backup.read_text())['versions'])==2
        page.click('details summary')
        page.set_input_files('#file',dict(name='bad.json',mimeType='application/json',buffer=b'{}'))
        page.click('#import')
        page.wait_for_function("document.querySelector('#notice').textContent.includes('未更改')")
        page.fill('#note','丢弃此版')
        page.click('#save')
        page.set_input_files('#file',backup)
        page.once('dialog',lambda d:d.accept())
        page.click('#import')
        page.wait_for_function("document.querySelector('#note').value==='修订'")
        page.select_option('#kind',index=2)
        page.select_option('#item','ref-H23')
        assert '10349312' in page.get_attribute('#source a','href')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth') and not errors, errors
        print(width,'PASS')
        page.close()
    browser.close()
server.shutdown()
