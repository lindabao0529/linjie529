/**
 * 学号：24001010529 姓名：林洁 时间：2026-12-07
 * 文件说明：本地 SVG 图标雪碧图注入（配合 lj_icons.css 使用）
 *           引入本文件后即可写 <svg class="lj_svg_icon"><use href="#lj-user"></use></svg>
 *           可用图标 id（不得使用列表之外的 id）：
 *           lj-user lj-sliders lj-bell lj-lock lj-trash lj-doc lj-pin lj-grid
 *           lj-umbrella lj-flask lj-headset lj-info lj-chevron lj-wechat
 *           lj-eye lj-eye-off
 *           lj-search lj-heart lj-star lj-chat
 *           lj-user-plus lj-flash lj-inbox lj-clock lj-download
 *           lj-receipt lj-cart lj-wallet lj-mini lj-leaf lj-scan lj-gear
 *           lj-back lj-shield-check lj-trend lj-camera lj-cap lj-gift lj-close
 *           全部为 24x24 视窗的描边图形，stroke 用 currentColor，颜色由 CSS 控制
 */
(function () {
  var LJ_SPRITE =
    '<svg xmlns="http://www.w3.org/2000/svg" style="display:none">' +
    // lj-user 用户：头 + 肩
    '<symbol id="lj-user" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
    '<circle cx="12" cy="8" r="4"/><path d="M4.5 20c1.6-3.2 4.3-4.8 7.5-4.8s5.9 1.6 7.5 4.8"/></symbol>' +
    // lj-sliders 调节滑杆：三条横线 + 圆点
    '<symbol id="lj-sliders" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round">' +
    '<path d="M4 7h16M4 12h16M4 17h16"/><circle cx="9" cy="7" r="2" fill="#121212"/><circle cx="15" cy="12" r="2" fill="#121212"/><circle cx="7" cy="17" r="2" fill="#121212"/></symbol>' +
    // lj-bell 铃铛
    '<symbol id="lj-bell" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2.5h-15L6 16z"/><path d="M10.5 20.5a1.8 1.8 0 0 0 3 0"/></symbol>' +
    // lj-lock 锁
    '<symbol id="lj-lock" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
    '<rect x="5.5" y="10.5" width="13" height="9" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/><circle cx="12" cy="15" r="1.3"/></symbol>' +
    // lj-trash 垃圾桶（存储空间）
    '<symbol id="lj-trash" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M4.5 6.5h15M9.5 6.5V4.8A1.3 1.3 0 0 1 10.8 3.5h2.4a1.3 1.3 0 0 1 1.3 1.3v1.7M6.5 6.5l1 12.2A1.5 1.5 0 0 0 9 20h6a1.5 1.5 0 0 0 1.5-1.3l1-12.2M10 10v6M14 10v6"/></symbol>' +
    // lj-doc 文档
    '<symbol id="lj-doc" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M6 3.5h8l4 4V20a.5.5 0 0 1-.5.5h-11A.5.5 0 0 1 6 20V3.5z"/><path d="M14 3.5V8h4M9 12h6M9 16h6"/></symbol>' +
    // lj-pin 定位（收货地址）
    '<symbol id="lj-pin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M12 21s-6.5-5.4-6.5-10a6.5 6.5 0 0 1 13 0c0 4.6-6.5 10-6.5 10z"/><circle cx="12" cy="11" r="2.3"/></symbol>' +
    // lj-grid 四宫格（小组件）
    '<symbol id="lj-grid" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round">' +
    '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/></symbol>' +
    // lj-umbrella 雨伞（未成年人模式）
    '<symbol id="lj-umbrella" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M3.5 12a8.5 8.5 0 0 1 17 0h-17z"/><path d="M12 3.5V12M12 12v6.2a2 2 0 0 1-4 0"/></symbol>' +
    // lj-flask 锥形瓶（新功能体验）
    '<symbol id="lj-flask" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M9.5 3.5h5M10.5 3.5v5L5.8 17a2 2 0 0 0 1.7 3h9a2 2 0 0 0 1.7-3l-4.7-8.5v-5"/><path d="M8 14h8"/></symbol>' +
    // lj-headset 客服耳机
    '<symbol id="lj-headset" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M4.5 13v-1.5a7.5 7.5 0 0 1 15 0V13"/><rect x="3.5" y="12.5" width="4" height="6" rx="1.5"/><rect x="16.5" y="12.5" width="4" height="6" rx="1.5"/><path d="M19.5 18.5v1a2.5 2.5 0 0 1-2.5 2.5h-3"/></symbol>' +
    // lj-info 圆圈 i（关于）
    '<symbol id="lj-info" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round">' +
    '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5"/><circle cx="12" cy="8" r="0.8" fill="currentColor" stroke="none"/></symbol>' +
    // lj-chevron 右箭头 >
    '<symbol id="lj-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M9 5l7 7-7 7"/></symbol>' +
    // lj-eye 密码可见
    '<symbol id="lj-eye" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M2.5 12s3.5-5.8 9.5-5.8S21.5 12 21.5 12 18 17.8 12 17.8 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3.2"/></symbol>' +
    // lj-eye-off 密码隐藏
    '<symbol id="lj-eye-off" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M4 4l16 16"/><path d="M9.6 5.5A9.6 9.6 0 0 1 12 5.2c6 0 9.5 6.8 9.5 6.8a17.5 17.5 0 0 1-3.3 4.1"/><path d="M6.2 7.7A17.5 17.5 0 0 0 2.5 12s3.5 6.8 9.5 6.8a9.6 9.6 0 0 0 4.3-1"/><path d="M9.9 9.9a3.2 3.2 0 0 0 4.4 4.4"/></symbol>' +
    // lj-search 放大镜（搜索框 / 跳搜索页）
    '<symbol id="lj-search" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
    '<circle cx="10.8" cy="10.8" r="6.3"/><path d="M15.4 15.4l4.6 4.6"/></symbol>' +
    // lj-heart 心形（点赞 / 通知）
    '<symbol id="lj-heart" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M12 20s-7.5-4.6-7.5-9.6A4.4 4.4 0 0 1 12 7.4a4.4 4.4 0 0 1 7.5 3C19.5 15.4 12 20 12 20z"/></symbol>' +
    // lj-star 星形（收藏）
    '<symbol id="lj-star" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M12 3.8l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8L3.6 9.9l5.8-.8z"/></symbol>' +
    // lj-chat 对话气泡（评论 / 私信）
    '<symbol id="lj-chat" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M20.5 12.2c0 4-3.8 7.2-8.5 7.2a9.9 9.9 0 0 1-2.8-.4L4.5 20.5l1.4-3.6A6.9 6.9 0 0 1 3.5 12.2c0-4 3.8-7.2 8.5-7.2s8.5 3.2 8.5 7.2z"/></symbol>' +
    // lj-user-plus 添加好友：头肩 + 加号
    '<symbol id="lj-user-plus" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
    '<circle cx="10" cy="8" r="3.8"/><path d="M3.5 20c1.4-3 4-4.6 6.9-4.6 1 0 2 .2 2.8.6"/><path d="M17.5 13.6v5M15 16.1h5"/></symbol>' +
    // lj-flash 创作者中心：圆圈内闪电
    '<symbol id="lj-flash" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
    '<circle cx="12" cy="12" r="8.5"/><path d="M12.9 7.4l-3.3 5.1h2.7l-.9 4.4 3.4-5.2h-2.7z"/></symbol>' +
    // lj-inbox 我的草稿：收纳盒
    '<symbol id="lj-inbox" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M3.5 13.5h4.2l1.5 2.6h5.6l1.5-2.6h4.2"/><path d="M3.5 13.5L6.2 5.6h11.6l2.7 7.9v3.3a1.7 1.7 0 0 1-1.7 1.7H5.2a1.7 1.7 0 0 1-1.7-1.7z"/></symbol>' +
    // lj-clock 浏览记录：时钟
    '<symbol id="lj-clock" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
    '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.4V12l3.3 2"/></symbol>' +
    // lj-download 我的下载：向下箭头入托盘
    '<symbol id="lj-download" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M12 3.8v10.2"/><path d="M8 10.2l4 4 4-4"/><path d="M4.5 15.4v2.6a1.7 1.7 0 0 0 1.7 1.7h11.6a1.7 1.7 0 0 0 1.7-1.7v-2.6"/></symbol>' +
    // lj-receipt 订单：小票
    '<symbol id="lj-receipt" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
    '<rect x="5.2" y="3.5" width="13.6" height="17" rx="2"/><path d="M8.6 8.6h6.8M8.6 12.2h6.8M8.6 15.8h4.2"/></symbol>' +
    // lj-cart 购物车
    '<symbol id="lj-cart" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
    '<circle cx="9.6" cy="19" r="1.4"/><circle cx="17" cy="19" r="1.4"/><path d="M2.8 4.2h2.4l2.4 10.6h10.6L21 7.2H6"/></symbol>' +
    // lj-wallet 钱包
    '<symbol id="lj-wallet" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
    '<rect x="3.2" y="6" width="17.6" height="12.8" rx="2.6"/><path d="M3.2 10.2h17.6"/><circle cx="16.6" cy="14.6" r="1.3"/></symbol>' +
    // lj-mini 小程序：圆环相扣
    '<symbol id="lj-mini" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
    '<circle cx="12" cy="12" r="8.5"/><circle cx="10" cy="12" r="2.4"/><circle cx="14" cy="12" r="2.4"/></symbol>' +
    // lj-leaf 社区公约：小苗两片叶
    '<symbol id="lj-leaf" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M12 20.2V12"/><path d="M12 13.6c0-3.2-2.2-5.4-5.4-5.4 0 3.2 2.2 5.4 5.4 5.4z"/><path d="M12 15.4c0-3.2 2.2-5.4 5.4-5.4 0 3.2-2.2 5.4-5.4 5.4z"/></symbol>' +
    // lj-scan 扫一扫：四角取景框
    '<symbol id="lj-scan" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M3.8 8.6V6.4a2.2 2.2 0 0 1 2.2-2.2h2.2M20.2 8.6V6.4a2.2 2.2 0 0 0-2.2-2.2h-2.2M3.8 15.4v2.2a2.2 2.2 0 0 0 2.2 2.2h2.2M20.2 15.4v2.2a2.2 2.2 0 0 1-2.2 2.2h-2.2"/><path d="M3.8 12h16.4"/></symbol>' +
    // lj-gear 设置：齿轮
    '<symbol id="lj-gear" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
    '<circle cx="12" cy="12" r="3.1"/><path d="M12 3.4v2.1M12 18.5v2.1M5.1 7.9l1.8 1M17.1 15.1l1.8 1M5.1 16.1l1.8-1M17.1 8.9l1.8-1"/><circle cx="12" cy="12" r="8.4"/></symbol>' +
    // lj-back 返回：左箭头
    '<symbol id="lj-back" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M15 4.6L7.4 12l7.6 7.4"/></symbol>' +
    // lj-shield-check 盾牌打勾（创作者中心右上角）
    '<symbol id="lj-shield-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M12 3.2l7 2.6v6c0 4.3-2.9 7.6-7 9-4.1-1.4-7-4.7-7-9v-6l7-2.6z"/><path d="M9.2 11.8l2 2 3.6-3.8"/></symbol>' +
    // lj-trend 折线上升（成长中心）
    '<symbol id="lj-trend" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M3.5 17.5l5.5-5.5 3.5 3.5 7.5-7.5"/><path d="M15.5 8h4.5v4.5"/></symbol>' +
    // lj-camera 相机加星（主播中心）
    '<symbol id="lj-camera" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
    '<rect x="3" y="7" width="13.5" height="11" rx="2.4"/><path d="M6.2 7l1.3-2.2h4.6L13.4 7"/><circle cx="9.8" cy="12.5" r="2.8"/>' +
    '<path d="M19.6 5.4l.9 1.9 2 .3-1.5 1.4.4 2-1.8-1-1.8 1 .4-2-1.5-1.4 2-.3z"/></symbol>' +
    // lj-cap 学士帽（创作学院）
    '<symbol id="lj-cap" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M2.8 9.2L12 5l9.2 4.2L12 13.4 2.8 9.2z"/><path d="M6.4 11v4.2c0 1.3 2.5 2.4 5.6 2.4s5.6-1.1 5.6-2.4V11"/><path d="M21 9.6v5"/></symbol>' +
    // lj-gift 礼盒（活动中心）
    '<symbol id="lj-gift" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
    '<rect x="3.4" y="9.4" width="17.2" height="4" rx="1.2"/><path d="M4.8 13.4v5.4a1.6 1.6 0 0 0 1.6 1.6h11.2a1.6 1.6 0 0 0 1.6-1.6v-5.4"/><path d="M12 9.4v11"/>' +
    '<path d="M12 9.4S10.6 4 8 4a2.2 2.2 0 0 0 0 4.4h4zM12 9.4S13.4 4 16 4a2.2 2.2 0 0 1 0 4.4h-4z"/></symbol>' +
    // lj-close 关闭叉号
    '<symbol id="lj-close" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round">' +
    '<path d="M6 6l12 12M18 6L6 18"/></symbol>' +
    // lj-wechat 微信气泡（填充式）
    '<symbol id="lj-wechat" viewBox="0 0 24 24" fill="currentColor" stroke="none">' +
    '<path d="M8.7 4C5 4 2 6.5 2 9.6c0 1.8 1 3.4 2.6 4.4l-.7 2.3 2.6-1.4c.6.2 1.3.3 2 .3-.2-.6-.3-1.2-.3-1.9 0-3.2 3-5.8 6.7-5.8h.5C14.8 5.5 12 4 8.7 4zM6.5 7.2a.9.9 0 1 1 0 1.8.9.9 0 0 1 0-1.8zm4.6 0a.9.9 0 1 1 0 1.8.9.9 0 0 1 0-1.8z"/>' +
    '<path d="M22 13.4c0-2.7-2.6-4.9-5.8-4.9s-5.8 2.2-5.8 4.9 2.6 4.9 5.8 4.9c.7 0 1.3-.1 1.9-.3l2.3 1.2-.6-2c1.4-.9 2.2-2.3 2.2-3.8zm-7.7-1.1a.8.8 0 1 1 0-1.6.8.8 0 0 1 0 1.6zm3.8 0a.8.8 0 1 1 0-1.6.8.8 0 0 1 0 1.6z"/></symbol>' +
    '</svg>';

  // 雪碧图插到 body 末尾，display:none 不占布局
  var lj_div = document.createElement('div');
  lj_div.innerHTML = LJ_SPRITE;
  document.body.appendChild(lj_div.firstChild);
})();
