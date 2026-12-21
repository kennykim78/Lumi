// 브라우저 시험의 전송만 파일 응답으로 바꾼다. 서버 listen·실제 API·외부 요청 0.
import { earlierTodayConfig } from '../../tests/helpers/earlier-today.mjs';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { chromium } from 'playwright';
export const FILE_BASE = 'http://w3.test';
const MIME = { '.html':'text/html', '.js':'text/javascript', '.mjs':'text/javascript', '.css':'text/css', '.json':'application/json', '.svg':'image/svg+xml', '.woff2':'font/woff2', '.png':'image/png' };
export async function launchFileBrowser() {
  const browser = await chromium.launch({
    ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } : {}),
    args: ['--disable-background-networking', '--host-resolver-rules=MAP * ~NOTFOUND'],
  });
  const newContext = browser.newContext.bind(browser);
  browser.newContext = async options => {
    const context = await newContext({ ...options, serviceWorkers: 'block' });
    await context.route('**/*', async route => {
      const u = new URL(route.request().url());
      if (u.origin !== FILE_BASE) return route.abort('blockedbyclient');
      if (u.pathname === '/public/config.js') return route.fulfill({contentType:MIME['.js'],body:'window.LUMI_CONFIG = {};'});
      if (u.pathname.startsWith('/api/')) return route.fulfill({json:{ok:true,people:[]}});
      if (!/^\/(?:public|web|engine|i18n|locale|content|_comp-import|tests\/fixtures)\/[\w./-]+$/.test(u.pathname)
          || u.pathname.split('/').includes('..')) return route.abort('blockedbyclient');
      try {
        const body = await readFile(new URL('../../' + u.pathname.slice(1), import.meta.url));
        return route.fulfill({body:earlierTodayConfig(u.pathname,body),contentType:MIME[extname(u.pathname)] || 'application/octet-stream'});
      } catch (e) {
        if (e.code !== 'ENOENT') throw e;
        return route.fulfill({status:404,body:''});
      }
    });
    return context;
  };
  return browser;
}
