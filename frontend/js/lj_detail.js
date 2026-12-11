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
/* 部署在 GitHub Pages / Gitee Pages 这类纯静态平台时没有 Node 后端，接口必然 404；
   这里提前判定为无接口，页面直接用本地示例数据，不发请求，控制台就不会出现 404 */
var LJ_NO_API = /\.(github\.io|gitee\.io)$/i.test(location.hostname);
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

// ===== 接口不可用时的本地兜底数据 =====
// 场景：GitHub Pages 等纯静态环境、后端未启动、断网。
// 目的：页面结构照常展示，而不是只剩一行"加载失败"。
// 按 id 配了 4 条种子笔记的写死副本，离线时不同 id 显示不同内容，更接近真实浏览效果
const LJ_FALLBACK_NOTES = {
  '1': {
    id: '1',
    title: '每天打开ipad跟选妃一样',
    content: '每天打开ipad跟选妃一样，壁纸挑来挑去，桌面整理得比人都精致。\n'
      + '配件也配了一整套：笔、保护壳、类纸膜，学习生产力拉满。\n'
      + '分享给大家我的桌面布局思路，照着摆就行。',
    img: '../img/note1.jpg',
    avatar: '../img/avatar1.jpg',
    author: '木木',
    tags: ['iPad', '桌面整理', '生产力'],
    category: '其他',
    likeNum: 917,
    createTime: '2026-12-02T09:00:00'
  },
  '2': {
    id: '2',
    title: '难怪大家都不注销校园卡。。。',
    content: '难怪大家都不注销校园卡，食堂、澡堂、机房全靠它，毕业了还能打折。\n'
      + '整理了一波校园卡的隐藏福利，新生真的别急着注销。',
    img: '../img/note2.jpg',
    avatar: '../img/avatar2.jpg',
    author: '怪我太天真',
    tags: ['校园', '校园卡', '新生'],
    category: '校园',
    likeNum: 980,
    createTime: '2026-12-03T09:00:00'
  },
  '3': {
    id: '3',
    title: '泡泡玛特招聘岗位',
    content: '泡泡玛特招聘岗位，综合月薪6000-8000元，五险二金福利齐全。\n'
      + '岗位涵盖文员、内勤、网络安全等，应届生也能投！\n'
      + '报名地点覆盖佛山、深圳、北京、上海等城市。',
    img: '../img/note3.jpg',
    avatar: '../img/avatar3.jpg',
    author: '小米求职',
    tags: ['#求职', '#校招', '#泡泡玛特'],
    category: '校园',
    likeNum: 201,
    createTime: '2026-12-04T09:00:00'
  },
  '4': {
    id: '4',
    title: '🔥做的好喜欢这次的美甲',
    content: '做的好喜欢这次的美甲，短甲星人放心冲。\n'
      + '款式是奶咖色打底加猫眼，光下会流动，拍照特别出片。\n'
      + '店里小姐姐手法也细，全程一个半小时搞定。',
    img: '../img/note4.jpg',
    avatar: '../img/avatar_mine.jpg',
    author: '满一玛玛',
    tags: ['美甲', '猫眼', '显白'],
    category: '美妆',
    likeNum: 1547,
    createTime: '2026-12-05T09:00:00'
  }
};

// id 不在上面映射里时（比如乱填的 id）使用的默认兜底笔记
const LJ_DEFAULT_NOTE = {
  id: lj_note_id || '0',
  title: '短甲也能做的猫眼，显白又高级',
  content: '做了一款雾面猫眼，短甲也能撑起来，指甲短星人终于不用留长甲了。\n'
    + '颜色选的是深蓝偏紫，光线下猫眼纹路会流动，拍照很出片。\n'
    + '店里环境安静，小姐姐手法也细，整个过程大概一个半小时。\n'
    + '位置在大连中山区，地铁二号线出来走五分钟就到。',
  img: '../img/note1.jpg',
  avatar: '../img/avatar_mine.jpg',
  author: '林大宝😈',
  tags: ['美妆', '短甲', '猫眼'],
  category: '美妆',
  likeNum: 1320,
  createTime: '2026-12-02T09:00:00'
};

const LJ_FALLBACK_RELATED = [
  { id: '1', img: '../img/note1.jpg', title: '每天打开ipad跟选妃一样', likeNum: 917 },
  { id: '2', img: '../img/note2.jpg', title: '难怪大家都不注销校园卡。。。', likeNum: 980 },
  { id: '3', img: '../img/note3.jpg', title: '泡泡玛特招聘岗位', likeNum: 201 },
  { id: '4', img: '../img/note4.jpg', title: '🔥做的好喜欢这次的美甲', likeNum: 1547 }
];

// 详情 + 评论 + 相关推荐全部用本地数据渲染
function lj_render_fallback() {
  console.warn('接口不可用，改用本地示例数据渲染详情页（id=' + lj_note_id + '）');
  if (window.lj_offline_tip) lj_offline_tip('接口未连接 · 当前为本地示例数据');
  lj_render_detail(LJ_FALLBACK_NOTES[lj_note_id] || LJ_DEFAULT_NOTE);
  lj_load_comments();
  lj_render_related_cards(LJ_FALLBACK_RELATED);
}

// 相关推荐卡片：接口数据和兜底数据共用一套模板
function lj_render_related_cards(lj_list) {
  const lj_html = (lj_list || []).map(function (n) {
    return '<div class="lj_rel_card" onclick="location.href=\'detail.html?id=' + n.id + '\'">'
      + '<div class="lj_rel_card_img"><img src="' + lj_img_url(n.img) + '" alt="' + n.title + '" onerror="this.style.opacity=\'0.2\'"></div>'
      + '<p class="lj_rel_card_title">' + n.title + '</p>'
      + '<p class="lj_rel_card_like">♡ ' + n.likeNum + '</p>'
      + '</div>';
  }).join('');
  document.getElementById('lj_rel_grid').innerHTML = lj_html;
}

// ===== 请求详情 =====

/*纯静态托管环境没有后端：直接渲染本地示例数据，不发请求*/
if (LJ_NO_API) {
  console.log('静态托管环境，详情页使用本地示例数据');
  lj_render_fallback();
} else {
  fetch(lj_detail_url)
    .then(function (r) {
      // 后端返回异常状态码时显式拦住，避免拿错误页去解析
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    })
    .then(function (res) {
      console.log('详情接口返回：', res);
      if (res.code === 0 && res.data) {
        lj_render_detail(res.data);
        lj_load_comments();
        lj_load_related(res.data);
      } else {
        console.warn('详情接口业务失败：' + res.msg + '，改用本地示例数据');
        lj_render_fallback();
      }
    })
    .catch(function (lj_err) {
      console.warn('详情接口不可用，改用本地示例数据：', lj_err && lj_err.message ? lj_err.message : lj_err);
      lj_render_fallback();
    });
}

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
    LJ_AUTH.toast('未登录，请先登录后再操作');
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

  /*纯静态托管环境：相关推荐直接用本地数据，不发请求*/
  if (LJ_NO_API) {
    lj_render_related_cards(LJ_FALLBACK_RELATED);
    return;
  }

  console.log('发起请求：GET ' + lj_list_url + '（相关推荐）');
  fetch(lj_list_url)
    .then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    })
    .then(function (res) {
      console.log('相关推荐（列表接口）返回：', res);
      if (res.code !== 0 || !res.data || !res.data.list) {
        lj_render_related_cards(LJ_FALLBACK_RELATED);
        return;
      }
      // 同分类优先，凑不够再用其它笔记补齐；排除当前笔记
      const lj_others = res.data.list.filter(function (n) { return n.id !== lj_cur.id; });
      const lj_same = lj_others.filter(function (n) { return n.category === lj_cur.category; });
      const lj_rel = lj_same.concat(lj_others.filter(function (n) { return lj_same.indexOf(n) === -1; })).slice(0, 4);
      lj_render_related_cards(lj_rel);
    })
    .catch(function (lj_err) {
      console.warn('相关推荐加载失败：', lj_err && lj_err.message ? lj_err.message : lj_err);
      lj_render_related_cards(LJ_FALLBACK_RELATED);
    });
}

// 返回箭头：有历史就回退，否则回首页
document.getElementById('lj_detail_back').onclick = function () {
  if (history.length > 1) history.back();
  else location.href = 'index.html';
};
