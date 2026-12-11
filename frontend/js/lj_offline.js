/**
 * 姓名：林洁 | 学号：24001010529
 * 文件说明：离线提示条
 *           接口请求失败（后端未启动 / 断网 / 静态托管）时，在页面右上角显示一个醒目标记，
 *           让使用者一眼看出「当前不是真实数据，而是本地示例数据」，避免误以为接口正常。
 *           同一页面只提示一次。
 */
(function () {
  if (window.lj_offline_tip) return;

  var lj_shown = false;

  window.lj_offline_tip = function (lj_msg) {
    if (lj_shown) return;
    lj_shown = true;

    var el = document.createElement('div');
    el.id = 'lj_offline_bar';
    el.textContent = lj_msg || '接口未连接 · 本地示例数据';
    el.style.cssText = [
      'position:fixed',
      'left:50%',
      'transform:translateX(-50%)',
      'bottom:72px',            /* 放页面底部、底部导航栏上方，不挡顶部搜索和返回 */
      'z-index:99999',
      'max-width:78%',
      'padding:6px 14px',
      'border-radius:14px',
      'background:rgba(255,77,109,.94)',
      'color:#fff',
      'font-size:11px',
      'line-height:16px',
      'text-align:center',
      'letter-spacing:.3px',
      'box-shadow:0 3px 10px rgba(0,0,0,.45)',
      'pointer-events:none',
      'font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif'
    ].join(';');
    document.body.appendChild(el);

    console.warn('[离线提示] ' + el.textContent);
  };
})();

/**
 * Service Worker 注册（四个页面通用）
 * 说明：早期版本注册的是 ../sw.js，浏览器长期不更新旧脚本，导致改了文件却一直是旧页面。
 *      这里改为「先注销除 sw-v2.js 之外的所有注册，再注册 sw-v2.js」，
 *      浏览器把换名的脚本当作全新 Service Worker，必定重新安装并接管页面。
 */
(function () {
  if (!('serviceWorker' in navigator)) return;
  if (location.protocol === 'file:') return;

  var lj_reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', function () {
    if (lj_reloaded) return;
    lj_reloaded = true;
    location.reload();
  });

  navigator.serviceWorker.getRegistrations().then(function (lj_regs) {
    return Promise.all(lj_regs.map(function (lj_r) {
      var lj_url = (lj_r.active && lj_r.active.scriptURL) || (lj_r.installing && lj_r.installing.scriptURL) || '';
      if (lj_url.indexOf('sw-v2.js') === -1) {
        console.log('注销旧版离线缓存：' + lj_url);
        return lj_r.unregister();
      }
      return null;
    }));
  }).then(function () {
    return navigator.serviceWorker.register('../sw-v2.js', { updateViaCache: 'none' });
  }).then(function (reg) {
    console.log('离线缓存已注册，作用域：' + reg.scope);
    /*检查更新时必须兜住：后端服务关闭时这次请求必然失败，
      不 catch 会在控制台抛 Uncaught (in promise)，看着像严重错误*/
    try {
      var lj_upd = reg.update();
      if (lj_upd && lj_upd.catch) {
        lj_upd.catch(function () {
          console.log('离线缓存暂时无法更新（后端未启动），继续使用已有缓存');
        });
      }
    } catch (lj_e) {
      console.log('离线缓存暂时无法更新（后端未启动），继续使用已有缓存');
    }
    return navigator.serviceWorker.ready;
  }).then(function () {
    var lj_c = navigator.serviceWorker.controller;
    console.log('当前页面由 ' + (lj_c ? lj_c.scriptURL.split('/').pop() : '（尚无 Service Worker）') + ' 接管');
  }).catch(function (err) {
    console.warn('离线缓存注册失败：', err);
  });
})();