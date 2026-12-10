/**
 * 姓名：林洁 | 学号：24001010529
 * 文件说明：Service Worker —— 页面离线缓存
 *           1) 页面、样式、脚本、图片首次访问后缓存到浏览器本地
 *           2) 服务器停止（8529 无人监听）时，同一地址仍能从缓存打开
 *           3) /api 接口一律不缓存、不拦截，由页面 JS 走本地兜底数据
 *           注意：改动前端代码后，把下面的 LJ_CACHE 版本号 +1，用户才会拿到新文件
 */

const LJ_CACHE = 'lj_xhs_shell_v11';

// 引入自动生成的资源清单（css / js / img 共 67 个文件）
// 必须容错：服务器关闭时更新检查拿不到清单文件，若抛错会导致整个 SW 安装失败
let LJ_ASSETS = [];
try {
  importScripts('./sw-assets.js');
} catch (lj_err) {
  console.warn('[SW] 资源清单加载失败，改用内置 CSS/JS 兜底清单：', lj_err.message);
}
// 内置兜底清单：服务器关闭时安装也能把样式和脚本装进缓存（img 之外的必需品）
const LJ_FALLBACK_ASSETS = [
  '/css/lj_about.css', '/css/lj_common.css', '/css/lj_creator.css', '/css/lj_detail.css',
  '/css/lj_drawer.css', '/css/lj_favorites.css', '/css/lj_icons.css', '/css/lj_index.css',
  '/css/lj_login.css', '/css/lj_mine.css', '/css/lj_notice.css', '/css/lj_pages.css',
  '/css/lj_publish.css', '/css/lj_register.css', '/css/lj_settings.css',
  '/css/message.css', '/css/search.css', '/css/shiji.css',
  '/js/lj_detail.js', '/js/lj_pages.js', '/js/lj_auth_ui.js',
  '/js/lj_drawer.js', '/js/lj_icons.js', '/js/lj_publish.js', '/js/lj_offline.js',
  '/font/iconfont.css'
];
if (!LJ_ASSETS.length) LJ_ASSETS = LJ_FALLBACK_ASSETS;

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
  '/html/shiji.html',
  '/html/about.html',
  '/'
];

// 安装：预缓存页面 + 全部样式/脚本/图片，保证服务器停止后整站仍能打开
// LJ_CORE 是兜底数据的依赖资源（示例笔记图/头像/字体），单独重试确保装进缓存
const LJ_CORE = [
  '/img/note1.jpg', '/img/note2.jpg', '/img/note3.jpg', '/img/note4.jpg',
  '/img/avatar_mine.jpg', '/img/avatar1.jpg', '/img/avatar2.jpg', '/img/avatar3.jpg',
  '/font/iconfont.css', '/font/iconfont.ttf', '/font/iconfont.woff', '/font/iconfont.woff2'
];

function lj_cache_one(cache, u) {
  return cache.add(new Request(u, { cache: 'reload' })).catch(function () {
    // 失败重试一次（比如安装瞬间网络抖动导致部分资源漏掉）
    return cache.add(new Request(u, { cache: 'reload' })).catch(function () {
      console.warn('[SW] 缓存失败：' + u);
    });
  });
}

self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(
    caches.open(LJ_CACHE).then(function (cache) {
      const lj_rest = (typeof LJ_ASSETS !== 'undefined' ? LJ_ASSETS : [])
        .concat(LJ_PAGES_SHELL)
        .filter(function (u) { return LJ_CORE.indexOf(u) === -1; });
      // 先装核心兜底资源，再装其余，互不影响
      return Promise.all(LJ_CORE.map(function (u) { return lj_cache_one(cache, u); }))
        .then(function () {
          return Promise.all(lj_rest.map(function (u) { return lj_cache_one(cache, u); }));
        });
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

// 判断是否属于"页面"（HTML）：走网络优先，保证改动能及时生效
function lj_is_page(url, req) {
  if (req.mode === 'navigate') return true;
  return url.pathname.toLowerCase().endsWith('.html');
}

// CSS/JS miss 且网络失败时按正确类型返回空内容，
// 绝不能返回 HTML（Firefox 会报 MIME 类型错误并拒绝载入）
function lj_empty_asset(url) {
  const p = url.pathname.toLowerCase();
  const lj_type = p.endsWith('.css') ? 'text/css' : 'application/javascript';
  return new Response('', { status: 200, headers: { 'Content-Type': lj_type } });
}

self.addEventListener('fetch', function (e) {
  const req = e.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // 接口请求完全不接管：服务器停了就让它失败，页面自己有兜底数据
  if (url.pathname.indexOf('/api/') === 0) return;

  if (lj_is_page(url, req)) {
    // 网络优先，且 cache:'no-store' 强制绕过浏览器 HTTP 缓存，保证页面永远是最新文件；
    // 服务器停了就走 catch 回退到缓存
    e.respondWith(
      fetch(req, { cache: 'no-store' }).then(function (res) {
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
            + '<p style="font-size:13px;color:#888">cd backend && node server.js</p>'
            + '<p style="font-size:12px;color:#666">缓存版本 ' + LJ_CACHE + '</p>'
            + '</div></body></html>',
            { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
          );
        });
      })
    );
    return;
  }

  if (url.pathname.toLowerCase().endsWith('.css') || url.pathname.toLowerCase().endsWith('.js')) {
    // 网络优先：在线时永远拿最新脚本并刷新缓存；服务器停了才用缓存
    e.respondWith(
      fetch(req, { cache: 'no-store' }).then(function (res) {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(LJ_CACHE).then(function (c) { c.put(req, copy); });
          return res;
        }
        return caches.match(req, { ignoreSearch: true }).then(function (hit) {
          return hit || lj_empty_asset(url);
        });
      }).catch(function () {
        return caches.match(req, { ignoreSearch: true }).then(function (hit) {
          return hit || lj_empty_asset(url);   // 离线：用缓存；缓存也没有就返回同类型空内容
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
      }).catch(function () {
        // 缓存未命中且网络失败：返回灰色占位图而不是空 504，
        // 避免 Firefox 报 respondWith 错误，同时页面不会出现裂图
        const LJ_PLACEHOLDER = '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200">'
          + '<rect width="200" height="200" fill="#1c1c1e"/>'
          + '<text x="100" y="105" text-anchor="middle" fill="#777" font-size="14" font-family="sans-serif">离线暂无图片</text></svg>';
        return new Response(LJ_PLACEHOLDER, { status: 200, headers: { 'Content-Type': 'image/svg+xml' } });
      });
    })
  );
});