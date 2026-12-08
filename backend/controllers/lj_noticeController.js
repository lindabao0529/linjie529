/**
 * 姓名：林洁 | 学号：24001010529
 * 文件说明：前台通知接口控制器——
 *           /api/lj_notices?type=like|follow|comment
 *           通知流的字段全部来自 lj_comment / lj_note / lj_user 三张真实表，
 *           服务端按类型聚合后统一拼成 { code, msg, data } 结构返回前端渲染
 */
const lj_db = require('../utils/lj_db');

// 评论 + 笔记 + 用户 三表关联的公共查询片段，like / comment 两种通知共用
const LJ_COMMENT_JOIN = `
  SELECT c.id, c.content, c.like_num, c.create_time,
         n.id AS note_id, n.title, n.img, n.category,
         u.id AS user_id, u.nickname, u.avatar
    FROM lj_comment c
    LEFT JOIN lj_note n ON c.note_id = n.id
    LEFT JOIN lj_user u ON c.user_id = u.id`;

/**
 * 函数名：lj_fix_img
 * 功能：把历史遗留的 ./data/uploads/xxx 路径统一改成 /uploads/xxx，
 *       保证前端无论从哪个页面取图都能命中静态资源
 */
function lj_fix_img(lj_url) {
  if (typeof lj_url !== 'string') return lj_url;
  const lj_hit = lj_url.match(/^\.?\/?data\/uploads\/(.+)$/);
  return lj_hit ? '/uploads/' + lj_hit[1] : lj_url;
}

/**
 * 函数名：lj_time_text
 * 功能：把 MySQL 的 datetime 转成「MM-DD HH:mm」字符串，前端直接显示
 */
function lj_time_text(lj_time) {
  if (!lj_time) return '';
  const lj_d = lj_time instanceof Date ? lj_time : new Date(lj_time);
  if (isNaN(lj_d.getTime())) return String(lj_time);
  const lj_pad = function (lj_n) { return lj_n < 10 ? '0' + lj_n : '' + lj_n; };
  return lj_pad(lj_d.getMonth() + 1) + '-' + lj_pad(lj_d.getDate()) +
    ' ' + lj_pad(lj_d.getHours()) + ':' + lj_pad(lj_d.getMinutes());
}

/**
 * 函数名：lj_notices
 * 功能：按 type 返回通知列表
 *       like    —— 评论获赞排行（like_num 高的排前面）
 *       comment —— 最新评论
 *       follow  —— 最新注册用户
 */
async function lj_notices(req, res) {
  const lj_type = String(req.query.type || 'like').toLowerCase();
  const lj_limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 50);

  try {
    let lj_rows = [];
    let lj_list = [];

    if (lj_type === 'follow') {
      // 关注类通知：取最新注册的用户
      const [lj_users] = await lj_db.query(
        'SELECT id, nickname, avatar FROM lj_user ORDER BY id DESC LIMIT ?',
        [lj_limit]
      );
      lj_list = lj_users.map(function (lj_u) {
        return {
          id: 'follow_' + lj_u.id,
          type: 'follow',
          nickname: lj_u.nickname || '小红书用户',
          avatar: lj_u.avatar || './img/avatar1.jpg',
          text: (lj_u.nickname || '小红书用户') + ' 关注了你',
          noteId: 0,
          noteTitle: '',
          noteImg: '',
          time: ''
        };
      });
    } else if (lj_type === 'like') {
      // 赞和收藏：按评论点赞数排序，展示评论热度通知
      const [lj_likes] = await lj_db.query(
        LJ_COMMENT_JOIN + ' ORDER BY c.like_num DESC, c.id DESC LIMIT ?',
        [lj_limit]
      );
      lj_list = lj_likes.map(function (lj_row) {
        const lj_name = lj_row.nickname || '小红书用户';
        return {
          id: 'like_' + lj_row.id,
          type: 'like',
          nickname: lj_name,
          avatar: lj_row.avatar || './img/avatar1.jpg',
          text: lj_name + ' 赞了你的笔记《' + (lj_row.title || '无标题') + '》',
          noteId: lj_row.note_id || 0,
          noteTitle: lj_row.title || '',
          noteImg: lj_fix_img(lj_row.img) || '',
          time: lj_time_text(lj_row.create_time),
          likeNum: lj_row.like_num || 0
        };
      });
    } else {
      // 评论和 @：最新评论
      const [lj_comments] = await lj_db.query(
        LJ_COMMENT_JOIN + ' ORDER BY c.create_time DESC, c.id DESC LIMIT ?',
        [lj_limit]
      );
      lj_list = lj_comments.map(function (lj_row) {
        const lj_name = lj_row.nickname || '小红书用户';
        return {
          id: 'comment_' + lj_row.id,
          type: 'comment',
          nickname: lj_name,
          avatar: lj_row.avatar || './img/avatar1.jpg',
          text: lj_name + ' 评论了《' + (lj_row.title || '无标题') + '》',
          subText: lj_row.content || '',
          noteId: lj_row.note_id || 0,
          noteTitle: lj_row.title || '',
          noteImg: lj_fix_img(lj_row.img) || '',
          time: lj_time_text(lj_row.create_time)
        };
      });
    }

    res.json({
      code: 0,
      msg: 'ok',
      data: { type: lj_type, total: lj_list.length, list: lj_list }
    });
  } catch (lj_err) {
    res.json({ code: 1, msg: '通知加载失败：' + lj_err.message, data: null });
  }
}

module.exports = { lj_notices };