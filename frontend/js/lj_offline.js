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
      'right:8px',
      'top:8px',
      'z-index:99999',
      'max-width:68%',
      'padding:6px 12px',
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