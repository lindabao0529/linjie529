/**
 * 学号：24001010529 姓名：林洁 时间：2026-12-07
 * 文件说明：笔记详情页脚本——
 *           1) URLSearchParams 取 id → 请求 /api/lj_notes/detail?id=x → 渲染
 *           2) 点赞/收藏状态存 localStorage
 *           3) 相关推荐取列表接口里同分类的其它笔记（双列 4 条）
 */

// 详情接口地址由当前页面的 id 参数拼出来
const lj_note_id = new URLSearchParams(location.search).get('id');
const LJ_API = location.protocol === 'file:' ? 'http://localhost:8529' : '';
const lj_detail_url = LJ_API + '/api/lj_notes/detail?id=' + encodeURIComponent(lj_note_id || '');

console.log('详情页参数：id =', lj_note_id);
console.log('发起请求：GET ' + lj_detail_url);

// ===== 工具函数 =====

// file:// 直接打开页面时，/uploads 绝对路径图片解析不到本地，统一指向后端 8529
function lj_img_url(lj_u) {
  if (lj_u && lj_u.charAt(0) === '/' && location.protocol === 'file:') {
    return 'http://localhost:8529' + lj_u;
  }
  return lj_u;
}

/**
 * 函数名：lj_get_storage
 * 功能：读取 localStorage 里某个键（点赞/收藏状态），返回 '1' 或 null
 */
function lj_get_storage(lj_key) {
  try { return localStorage.getItem(lj_key); } catch (lj_err) { return null; }
}

/**
 * 函数名：lj_set_storage
 * 功能：写入/删除 localStorage 键（value 为 '1' 表示选中，删除表示取消）
 */
function lj_set_storage(lj_key, lj_val) {
  try {
    if (lj_val) localStorage.setItem(lj_key, lj_val);
    else localStorage.removeItem(lj_key);
  } catch (lj_err) { /* 隐私模式下忽略 */ }
}

/**
 * 函数名：lj_show_tip
 * 功能：加载中 / 加载失败的整页提示
 */
function lj_show_tip(lj_text) {
  const lj_tip = document.getElementById('lj_detail_tip');
  lj_tip.style.display = 'flex';
  lj_tip.textContent = lj_text;
}

/**
 * 函数名：lj_hide_tip
 * 功能：隐藏整页提示，显示页面主体
 */
function lj_hide_tip() {
  document.getElementById('lj_detail_tip').style.display = 'none';
  document.getElementById('lj_detail_header').style.display = 'flex';
  document.getElementById('lj_detail_wrap').style.display = 'block';
  document.getElementById('lj_detail_inputbar').style.display = 'flex';
}

/**
 * 函数名：lj_render_detail
 * 功能：把接口返回的单条笔记渲染到页面各处
 */
function lj_render_detail(lj_note) {
  console.log('详情接口返回：', lj_note);

  document.getElementById('lj_detail_avatar').src = lj_img_url(lj_note.avatar);
  document.getElementById('lj_detail_nickname').textContent = lj_note.author;
  // 先恢复透明度再赋值，防止上次 onerror 留下的 0.2 透明度导致图片发灰
  const lj_img_el = document.getElementById('lj_detail_img');
  lj_img_el.style.opacity = '1';
  lj_img_el.src = lj_img_url(lj_note.img);
  document.getElementById('lj_detail_title').textContent = lj_note.title;
  document.getElementById('lj_detail_content').textContent = lj_note.content || '（作者没有填写正文）';

  // 话题标签
  const lj_tags_html = (lj_note.tags || []).map(function (t) {
    return '<span class="lj_detail_tag"># ' + t + '</span>';
  }).join('');
  document.getElementById('lj_detail_tags').innerHTML = lj_tags_html;

  // 日期 + 分类一行（仿小红书「11-10 广西」那行）
  const lj_date = lj_note.createTime ? new Date(lj_note.createTime) : new Date();
  const lj_date_str = (lj_date.getMonth() + 1) + '-' + lj_date.getDate() + ' ' + lj_date.getHours() + ':' + String(lj_date.getMinutes()).padStart(2, '0');
  document.getElementById('lj_detail_meta').innerHTML =
    '<span>' + lj_date_str + '</span><span>' + (lj_note.category || '') + '</span>';

  // 点赞数：接口的 likeNum + 本地点赞状态
  const lj_like_base = parseInt(lj_note.likeNum, 10) || 0;
  const lj_liked = lj_get_storage('lj_like_' + lj_note.id) === '1';
  document.getElementById('lj_like_num').textContent = (lj_like_base + (lj_liked ? 1 : 0)).toLocaleString();
  document.getElementById('lj_like_icon').textContent = lj_liked ? '❤' : '♡';
  if (lj_liked) document.getElementById('lj_action_like').classList.add('lj_liked');

  // 收藏数：演示固定基数 + 本地收藏状态
  const lj_collect_base = Math.max(20, Math.floor(lj_like_base / 9));
  const lj_collected = lj_get_storage('lj_collect_' + lj_note.id) === '1';
  document.getElementById('lj_collect_num').textContent = (lj_collect_base + (lj_collected ? 1 : 0)).toLocaleString();
  document.getElementById('lj_collect_icon').textContent = lj_collected ? '★' : '☆';
  if (lj_collected) document.getElementById('lj_action_collect').classList.add('lj_collected');

  lj_hide_tip();
}

// ===== 请求详情 =====

fetch(lj_detail_url)
  .then(function (r) { return r.json(); })
  .then(function (res) {
    console.log('详情接口返回：', res);
    if (res.code === 0 && res.data) {
      lj_render_detail(res.data);
      lj_load_comments();
      lj_load_related(res.data);
    } else {
      console.warn('详情接口业务失败：', res.msg);
      lj_show_tip(res.msg || '笔记不存在');
    }
  })
  .catch(function (lj_err) {
    console.error('详情接口请求失败：', lj_err);
    lj_show_tip('加载失败，请确认后端已启动后刷新重试');
  });

// ===== 评论区：3 条示例评论 =====

function lj_load_comments() {
  const lj_comments = [
    { name: '小鹿乱撞', avatar: '../img/avatar2.jpg', text: '收藏了！周末就去试试，求一个详细地址～' },
    { name: '爱吃芋泥的猫', avatar: '../img/avatar3.jpg', text: '真的绝绝子，上一次去的时候人也好多，建议早点去排队！' },
    { name: '大连本地宝', avatar: '../img/avatar1.jpg', text: '这篇写得太全了，转发给我闺蜜一起冲！' }
  ];
  const lj_html = lj_comments.map(function (c) {
    return '<div class="lj_comment_item">'
      + '<img src="' + c.avatar + '" alt="头像">'
      + '<div class="lj_comment_body">'
      + '<p class="lj_comment_name">' + c.name + '</p>'
      + '<p class="lj_comment_text">' + c.text + '</p>'
      + '</div></div>';
  }).join('');
  document.getElementById('lj_comment_list').innerHTML = lj_html;
}

// 底部输入栏回车发送评论：追加到评论列表最上面
function lj_send_comment() {
  if (!lj_require_login()) return;
  const lj_input = document.getElementById('lj_comment_input');
  const lj_text = lj_input.value.trim();
  if (!lj_text) return;
  const lj_item = document.createElement('div');
  lj_item.className = 'lj_comment_item';
  lj_item.innerHTML = '<img src="../img/avatar_mine.jpg" alt="头像">'
    + '<div class="lj_comment_body">'
    + '<p class="lj_comment_name">林大宝😈</p>'
    + '<p class="lj_comment_text"></p>'
    + '</div>';
  lj_item.querySelector('.lj_comment_text').textContent = lj_text;
  document.getElementById('lj_comment_list').insertBefore(lj_item, document.getElementById('lj_comment_list').firstChild);
  lj_input.value = '';
  // 评论计数 +1
  const lj_cnt = document.getElementById('lj_comment_count');
  lj_cnt.textContent = parseInt(lj_cnt.textContent, 10) + 1;
  document.getElementById('lj_comment_num').textContent = lj_cnt.textContent;
}
document.getElementById('lj_comment_input').addEventListener('keydown', function (e) {
  if (e.key === 'Enter') lj_send_comment();
});

// ===== 登录拦截：浏览不受限，点赞/收藏/关注/评论需要登录 =====

function lj_require_login() {
  if (window.LJ_AUTH && LJ_AUTH.isLogin()) return true;
  if (window.LJ_AUTH) {
    LJ_AUTH.toast('登录后才能操作');
    setTimeout(function () { LJ_AUTH.needLogin(); }, 800);
  }
  return false;
}

// ===== 点赞 / 收藏（状态存 localStorage）=====

document.getElementById('lj_action_like').onclick = function () {
  if (!lj_note_id) return;
  if (!lj_require_login()) return;
  const lj_liked = lj_get_storage('lj_like_' + lj_note_id) === '1';
  lj_set_storage('lj_like_' + lj_note_id, lj_liked ? null : '1');
  const lj_num_el = document.getElementById('lj_like_num');
  lj_num_el.textContent = (parseInt(lj_num_el.textContent.replace(/,/g, ''), 10) + (lj_liked ? -1 : 1)).toLocaleString();
  document.getElementById('lj_like_icon').textContent = lj_liked ? '♡' : '❤';
  this.classList.toggle('lj_liked', !lj_liked);
  console.log((lj_liked ? '取消点赞' : '点赞') + '笔记 #' + lj_note_id + '，localStorage 键：lj_like_' + lj_note_id);
};

document.getElementById('lj_action_collect').onclick = function () {
  if (!lj_note_id) return;
  if (!lj_require_login()) return;
  const lj_collected = lj_get_storage('lj_collect_' + lj_note_id) === '1';
  lj_set_storage('lj_collect_' + lj_note_id, lj_collected ? null : '1');
  const lj_num_el = document.getElementById('lj_collect_num');
  lj_num_el.textContent = (parseInt(lj_num_el.textContent.replace(/,/g, ''), 10) + (lj_collected ? -1 : 1)).toLocaleString();
  document.getElementById('lj_collect_icon').textContent = lj_collected ? '☆' : '★';
  this.classList.toggle('lj_collected', !lj_collected);
  console.log((lj_collected ? '取消收藏' : '收藏') + '笔记 #' + lj_note_id + '，localStorage 键：lj_collect_' + lj_note_id);
};

// 关注按钮：关注 ↔ 已关注
document.getElementById('lj_detail_follow').onclick = function () {
  if (!lj_require_login()) return;
  const lj_on = this.classList.toggle('lj_followed');
  this.textContent = lj_on ? '已关注' : '关注';
};

// 分享：演示用浏览器复制链接
document.getElementById('lj_action_share').onclick = function () {
  const lj_link = location.href;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(lj_link).then(function () { alert('链接已复制：' + lj_link); });
  } else {
    prompt('复制以下链接分享：', lj_link);
  }
};

// ===== 相关推荐：取列表接口里同分类的其它笔记，双列 4 条 =====

function lj_load_related(lj_cur) {
  const lj_list_url = LJ_API + '/api/lj_notes';
  console.log('发起请求：GET ' + lj_list_url + '（相关推荐）');
  fetch(lj_list_url)
    .then(function (r) { return r.json(); })
    .then(function (res) {
      console.log('相关推荐（列表接口）返回：', res);
      if (res.code !== 0 || !res.data || !res.data.list) return;
      // 同分类优先，凑不够再用其它笔记补齐；排除当前笔记
      const lj_others = res.data.list.filter(function (n) { return n.id !== lj_cur.id; });
      const lj_same = lj_others.filter(function (n) { return n.category === lj_cur.category; });
      const lj_rel = lj_same.concat(lj_others.filter(function (n) { return lj_same.indexOf(n) === -1; })).slice(0, 4);
      const lj_html = lj_rel.map(function (n) {
        return '<div class="lj_rel_card" onclick="location.href=\'detail.html?id=' + n.id + '\'">'
          + '<div class="lj_rel_card_img"><img src="' + lj_img_url(n.img) + '" alt="' + n.title + '" onerror="this.style.opacity=\'0.2\'"></div>'
          + '<p class="lj_rel_card_title">' + n.title + '</p>'
          + '<p class="lj_rel_card_like">♡ ' + n.likeNum + '</p>'
          + '</div>';
      }).join('');
      document.getElementById('lj_rel_grid').innerHTML = lj_html;
    })
    .catch(function (lj_err) { console.error('相关推荐加载失败：', lj_err); });
}

// 返回箭头：有历史就回退，否则回首页
document.getElementById('lj_detail_back').onclick = function () {
  if (history.length > 1) history.back();
  else location.href = 'index.html';
};
