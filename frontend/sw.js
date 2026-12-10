/**
 * 姓名：林洁 | 学号：24001010529
 * 文件说明：Service Worker —— 页面离线缓存
 *           1) 页面、样式、脚本、图片首次访问后缓存到浏览器本地
 *           2) 服务器停止（8529 无人监听）时，同一地址仍能从缓存打开
 *           3) /api 接口一律不缓存、不拦截，由页面 JS 走本地兜底数据
 *           注意：改动前端代码后，把下面的 LJ_CACHE 版本号 +1，用户才会拿到新文件
 */

const LJ_CACHE = 'lj_xhs_shell_v3';

// 引入自动生成的资源清单（css / js / img 共 67 个文件）
importScripts('./sw-assets.js');

// 首次安装时预缓存所有页面，保证断网后每一页都能打开
const LJ_PAGES_SHELL = [
  '/html/index.html',
  '/html/list.html',
  '/html/detail.html',
  '/html/search.html',
  '/html/mine.html',
  '/html/publish.html',
  '/html/message.html',
  '/html/notice.html',
  '/html/settings.html',
  '/html/creator.html',
  '/html/favorites.html',
  '/html/login.html',
  '/html/login-phone.html',
  '/html/register.html',
  '/html/about.html',
  '/'
];

// 安装：预缓存页面 + 全部样式/脚本/图片，保证服务器停止后整站仍能打开
self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(
    caches.open(LJ_CACHE).then(function (cache) {
      const lj_all = LJ_PAGES_SHELL.concat(typeof LJ_ASSETS !== 'undefined' ? LJ_ASSETS : []);
      // 逐个 add，单个失败不影响整体（比如某张图 404）
      return Promise.all(lj_all.map(function (u) {
        return cache.add(new Request(u, { cache: 'reload' })).catch(function () {
          console.warn('[SW] 缓存失败：' + u);
        });
      }));
    })
  );
});

// 激活：清掉旧版本缓存
self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        if (k !== LJ_CACHE) return caches.delete(k);
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

// 判断是否属于"页面骨架"（HTML / CSS / JS）：这类走网络优先，保证改动能及时生效
function lj_is_shell(url, req) {
  if (req.mode === 'navigate') return true;
  const p = url.pathname.toLowerCase();
  return p.endsWith('.html') || p.endsWith('.css') || p.endsWith('.js');
}

self.addEventListener('fetch', function (e) {
  const req = e.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // 接口请求完全不接管：服务器停了就让它失败，页面自己有兜底数据
  if (url.pathname.indexOf('/api/') === 0) return;

  if (lj_is_shell(url, req)) {
    // 网络优先：正常开发时永远拿最新文件；服务器停了就回退到缓存
    e.respondWith(
      fetch(req).then(function (res) {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(LJ_CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () {
        // 忽略查询串匹配：detail.html?id=2 也能命中缓存的 detail.html
        return caches.match(req, { ignoreSearch: true }).then(function (hit) {
          if (hit) return hit;
          // 连缓存都没有时，给一个可读的提示页，避免浏览器自带的错误页
          return new Response(
            '<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8">'
            + '<title>离线状态</title></head><body style="font-family:sans-serif;background:#000;color:#eee;'
            + 'display:flex;align-items:center;justify-content:center;height:100vh;margin:0">'
            + '<div style="text-align:center">'
            + '<p style="font-size:16px">页面尚未缓存，请先启动服务访问一次</p>'
            + '<p style="font-size:13px;color:#888">node server_static.js</p>'
            + '</div></body></html>',
            { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
          );
        });
      })
    );
    return;
  }

  // 图片、字体等静态资源：缓存优先，命中直接返回
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(LJ_CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () { return hit; });
    })
  );
});