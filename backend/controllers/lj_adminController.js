/**
 * 姓名：林洁 | 学号：24001010529
 * 文件说明：后台管理控制器
 *           1) 管理员登录（校验 lj_user.role = 1）
 *           2) 仪表盘统计（笔记 / 用户 / 评论总量、分类分布、近 7 日发布趋势）
 *           3) 三个实体的增删改查：笔记 lj_note、用户 lj_user、评论 lj_comment
 *           所有管理接口统一支持 keyword 搜索与 page / pageSize 分页，
 *           除登录外全部经过 lj_auth 中间件，未登录返回 HTTP 401
 */
const crypto = require('crypto');
const lj_db = require('../utils/lj_db');
const { lj_sign } = require('../utils/lj_token');

//各实体允许后台写入的字段白名单，防止前端塞入非法列
const LJ_NOTE_FIELDS = ['title', 'content', 'img', 'tags', 'category', 'ocr_text'];
const LJ_USER_FIELDS = ['nickname', 'avatar', 'phone', 'role'];
const LJ_COMMENT_FIELDS = ['note_id', 'user_id', 'content', 'like_num'];

//分页参数收敛：页码最小 1，每页 1-50 条
function lj_page_arg(lj_query) {
  const lj_page = Math.max(1, parseInt(lj_query.page, 10) || 1);
  const lj_size = Math.min(50, Math.max(1, parseInt(lj_query.pageSize, 10) || 10));
  return { lj_page, lj_size, lj_offset: (lj_page - 1) * lj_size };
}

//统一分页查询：先 COUNT 再 LIMIT/OFFSET，返回前端约定的结构
async function lj_paged(lj_from, lj_where, lj_params, lj_page, lj_size, lj_offset, lj_order) {
  const [lj_count] = await lj_db.query(
    'SELECT COUNT(*) AS c ' + lj_from + lj_where, lj_params
  );
  const lj_total = lj_count[0].c;

  const [lj_rows] = await lj_db.query(
    'SELECT * ' + lj_from + lj_where + ' ORDER BY ' + lj_order +
    ' LIMIT ' + lj_size + ' OFFSET ' + lj_offset,
    lj_params
  );

  return {
    total: lj_total,
    page: lj_page,
    pageSize: lj_size,
    totalPage: Math.max(1, Math.ceil(lj_total / lj_size)),
    list: lj_rows
  };
}

//密码校验，与前台登录使用同一套 scrypt 方案
function lj_check_pwd(lj_pwd, lj_saved) {
  const lj_parts = String(lj_saved || '').split('$');
  if (lj_parts.length !== 3 || lj_parts[0] !== 'scrypt') return false;
  const lj_hash = crypto.scryptSync(lj_pwd, lj_parts[1], 32);
  const lj_saved_buf = Buffer.from(lj_parts[2], 'hex');
  if (lj_hash.length !== lj_saved_buf.length) return false;
  return crypto.timingSafeEqual(lj_hash, lj_saved_buf);
}

/**
 * 接口：POST /api/lj_admin/login
 * 参数：lj_phone、lj_password
 * 功能：只有 role = 1 的账号才能进后台，返回 7 天有效的 token
 */
exports.lj_admin_login = async (req, res) => {
  try {
    const lj_phone = String(req.body.lj_phone || '').trim();
    const lj_password = String(req.body.lj_password || '');

    if (!lj_phone || !lj_password) {
      return res.json({ code: 1, msg: '请填写账号和密码', data: null });
    }

    const [lj_rows] = await lj_db.query(
      'SELECT id, nickname, avatar, phone, password, role FROM lj_user WHERE phone = ? LIMIT 1',
      [lj_phone]
    );
    if (!lj_rows.length) {
      return res.json({ code: 1, msg: '账号或密码错误', data: null });
    }

    const lj_user = lj_rows[0];
    if (!lj_check_pwd(lj_password, lj_user.password)) {
      return res.json({ code: 1, msg: '账号或密码错误', data: null });
    }
    if (Number(lj_user.role) !== 1) {
      return res.json({ code: 1, msg: '该账号没有后台权限', data: null });
    }

    const lj_token = lj_sign({ id: lj_user.id, nickname: lj_user.nickname, role: 1 });
    res.json({
      code: 0,
      msg: '登录成功',
      data: {
        token: lj_token,
        admin: { id: lj_user.id, nickname: lj_user.nickname, avatar: lj_user.avatar, phone: lj_user.phone }
      }
    });
  } catch (lj_err) {
    console.error('后台登录失败：', lj_err.message);
    res.json({ code: 1, msg: '登录失败：' + lj_err.message, data: null });
  }
};

/**
 * 接口：GET /api/lj_admin/stats
 * 功能：仪表盘所需的全部统计，ECharts 直接用这份数据渲染
 */
exports.lj_stats = async (req, res) => {
  try {
    const [lj_note_c] = await lj_db.query('SELECT COUNT(*) AS c FROM lj_note');
    const [lj_user_c] = await lj_db.query('SELECT COUNT(*) AS c FROM lj_user');
    const [lj_comment_c] = await lj_db.query('SELECT COUNT(*) AS c FROM lj_comment');

    //分类分布（饼图）
    const [lj_cate] = await lj_db.query(
      'SELECT category AS name, COUNT(*) AS value FROM lj_note GROUP BY category ORDER BY value DESC'
    );

    //近 7 日发布趋势（折线），缺数据的日期补 0
    const [lj_trend_rows] = await lj_db.query(
      'SELECT DATE_FORMAT(create_time, "%Y-%m-%d") AS d, COUNT(*) AS c FROM lj_note ' +
      'WHERE create_time >= DATE_SUB(CURDATE(), INTERVAL 6 DAY) GROUP BY d ORDER BY d'
    );
    const lj_map = {};
    lj_trend_rows.forEach(r => { lj_map[r.d] = r.c; });

    const lj_days = [];
    const lj_counts = [];
    for (let lj_i = 6; lj_i >= 0; lj_i--) {
      const lj_d = new Date();
      lj_d.setDate(lj_d.getDate() - lj_i);
      const lj_key = lj_d.getFullYear() + '-' +
        String(lj_d.getMonth() + 1).padStart(2, '0') + '-' +
        String(lj_d.getDate()).padStart(2, '0');
      lj_days.push(lj_key.slice(5));
      lj_counts.push(lj_map[lj_key] || 0);
    }

    //评论最多的 5 条笔记（横向柱状）
    const [lj_hot] = await lj_db.query(
      'SELECT n.title AS name, COUNT(c.id) AS value FROM lj_note n ' +
      'LEFT JOIN lj_comment c ON c.note_id = n.id ' +
      'GROUP BY n.id, n.title ORDER BY value DESC, n.id DESC LIMIT 5'
    );

    res.json({
      code: 0,
      msg: '查询成功',
      data: {
        total: {
          note: lj_note_c[0].c,
          user: lj_user_c[0].c,
          comment: lj_comment_c[0].c
        },
        category: lj_cate,
        trend: { days: lj_days, counts: lj_counts },
        hotNote: lj_hot
      }
    });
  } catch (lj_err) {
    console.error('统计查询失败：', lj_err.message);
    res.json({ code: 1, msg: '统计失败：' + lj_err.message, data: null });
  }
};

/* ===================== 笔记 lj_note ===================== */

/**
 * 接口：GET /api/lj_admin/notes?keyword=&category=&page=&pageSize=
 * 功能：后台笔记列表，支持标题/正文/标签模糊搜索与分类筛选
 */
exports.lj_note_list = async (req, res) => {
  try {
    const { lj_page, lj_size, lj_offset } = lj_page_arg(req.query);
    const lj_kw = String(req.query.keyword || '').trim();
    const lj_cate = String(req.query.category || '').trim();

    let lj_where = ' WHERE 1 = 1';
    const lj_params = [];

    if (lj_kw) {
      lj_where += ' AND (title LIKE ? OR content LIKE ? OR tags LIKE ?)';
      const lj_like = '%' + lj_kw + '%';
      lj_params.push(lj_like, lj_like, lj_like);
    }
    if (lj_cate) {
      lj_where += ' AND category = ?';
      lj_params.push(lj_cate);
    }

    const lj_data = await lj_paged(' FROM lj_note', lj_where, lj_params,
      lj_page, lj_size, lj_offset, 'id DESC');
    res.json({ code: 0, msg: '查询成功', data: lj_data });
  } catch (lj_err) {
    console.error('后台笔记列表失败：', lj_err.message);
    res.json({ code: 1, msg: '查询失败：' + lj_err.message, data: null });
  }
};

/**
 * 接口：POST /api/lj_admin/notes
 * 功能：后台新增笔记，只需填标题、内容、图片路径、分类，标签用逗号分隔
 */
exports.lj_note_add = async (req, res) => {
  try {
    const lj_title = String(req.body.lj_title || '').trim();
    if (!lj_title) return res.json({ code: 1, msg: '标题不能为空', data: null });

    const lj_tags = String(req.body.lj_tags || '')
      .split(/[,，]/).map(s => s.trim()).filter(Boolean).slice(0, 8);

    const [lj_r] = await lj_db.query(
      'INSERT INTO lj_note (user_id, title, content, img, tags, category, ocr_text, confidence, need_review) ' +
      'VALUES (?, ?, ?, ?, ?, ?, ?, 0, 0)',
      [
        parseInt(req.body.lj_user_id, 10) || 1,
        lj_title.slice(0, 40),
        String(req.body.lj_content || '').slice(0, 1200),
        String(req.body.lj_img || './img/note1.jpg').slice(0, 255),
        JSON.stringify(lj_tags),
        String(req.body.lj_category || '其他'),
        String(req.body.lj_ocr || '').slice(0, 800)
      ]
    );
    res.json({ code: 0, msg: '新增成功', data: { id: lj_r.insertId } });
  } catch (lj_err) {
    console.error('后台新增笔记失败：', lj_err.message);
    res.json({ code: 1, msg: '新增失败：' + lj_err.message, data: null });
  }
};

/**
 * 接口：PUT /api/lj_admin/notes/:id
 * 功能：按 id 修改笔记，只更新请求里带上的字段
 */
exports.lj_note_update = async (req, res) => {
  try {
    const lj_id = parseInt(req.params.id, 10);
    if (!lj_id) return res.json({ code: 1, msg: '缺少笔记 id', data: null });

    const lj_sets = [];
    const lj_vals = [];
    LJ_NOTE_FIELDS.forEach(function (lj_f) {
      if (req.body[lj_f] !== undefined) {
        lj_sets.push(lj_f + ' = ?');
        lj_vals.push(lj_f === 'tags' ? JSON.stringify(
          String(req.body[lj_f]).split(/[,，]/).map(s => s.trim()).filter(Boolean)
        ) : req.body[lj_f]);
      }
    });
    if (!lj_sets.length) return res.json({ code: 1, msg: '没有需要修改的字段', data: null });

    lj_vals.push(lj_id);
    const [lj_r] = await lj_db.query(
      'UPDATE lj_note SET ' + lj_sets.join(', ') + ' WHERE id = ?', lj_vals
    );
    res.json({ code: 0, msg: lj_r.affectedRows ? '修改成功' : '笔记不存在', data: { changed: lj_r.affectedRows } });
  } catch (lj_err) {
    console.error('后台修改笔记失败：', lj_err.message);
    res.json({ code: 1, msg: '修改失败：' + lj_err.message, data: null });
  }
};

/**
 * 接口：DELETE /api/lj_admin/notes/:id
 * 功能：删除笔记，同时清掉该笔记下的评论，避免留言孤儿数据
 */
exports.lj_note_delete = async (req, res) => {
  try {
    const lj_id = parseInt(req.params.id, 10);
    if (!lj_id) return res.json({ code: 1, msg: '缺少笔记 id', data: null });

    await lj_db.query('DELETE FROM lj_comment WHERE note_id = ?', [lj_id]);
    const [lj_r] = await lj_db.query('DELETE FROM lj_note WHERE id = ?', [lj_id]);
    res.json({ code: 0, msg: lj_r.affectedRows ? '删除成功' : '笔记不存在', data: { changed: lj_r.affectedRows } });
  } catch (lj_err) {
    console.error('后台删除笔记失败：', lj_err.message);
    res.json({ code: 1, msg: '删除失败：' + lj_err.message, data: null });
  }
};

/* ===================== 用户 lj_user ===================== */

/**
 * 接口：GET /api/lj_admin/users?keyword=&role=&page=&pageSize=
 * 功能：后台用户列表，支持昵称/手机号搜索与角色筛选
 */
exports.lj_user_list = async (req, res) => {
  try {
    const { lj_page, lj_size, lj_offset } = lj_page_arg(req.query);
    const lj_kw = String(req.query.keyword || '').trim();
    const lj_role = String(req.query.role || '').trim();

    let lj_where = ' WHERE 1 = 1';
    const lj_params = [];

    if (lj_kw) {
      lj_where += ' AND (nickname LIKE ? OR phone LIKE ?)';
      const lj_like = '%' + lj_kw + '%';
      lj_params.push(lj_like, lj_like);
    }
    if (lj_role !== '') {
      lj_where += ' AND role = ?';
      lj_params.push(parseInt(lj_role, 10) || 0);
    }

    //不返回密码字段
    const lj_data = await lj_paged(' FROM lj_user', lj_where, lj_params,
      lj_page, lj_size, lj_offset, 'id DESC');
    lj_data.list = lj_data.list.map(function (lj_u) {
      return { id: lj_u.id, nickname: lj_u.nickname, avatar: lj_u.avatar, phone: lj_u.phone, role: lj_u.role };
    });

    res.json({ code: 0, msg: '查询成功', data: lj_data });
  } catch (lj_err) {
    console.error('后台用户列表失败：', lj_err.message);
    res.json({ code: 1, msg: '查询失败：' + lj_err.message, data: null });
  }
};

/**
 * 接口：POST /api/lj_admin/users
 * 功能：后台新增用户，密码可选，不填则不能登录
 */
exports.lj_user_add = async (req, res) => {
  try {
    const lj_nickname = String(req.body.lj_nickname || '').trim();
    if (!lj_nickname) return res.json({ code: 1, msg: '昵称不能为空', data: null });

    const [lj_same] = await lj_db.query(
      'SELECT id FROM lj_user WHERE nickname = ? LIMIT 1', [lj_nickname]
    );
    if (lj_same.length) return res.json({ code: 1, msg: '昵称已存在', data: null });

    const lj_pwd_raw = String(req.body.lj_password || '');
    let lj_pwd = null;
    if (lj_pwd_raw) {
      const lj_salt = crypto.randomBytes(16).toString('hex');
      lj_pwd = 'scrypt$' + lj_salt + '$' + crypto.scryptSync(lj_pwd_raw, lj_salt, 32).toString('hex');
    }

    const [lj_r] = await lj_db.query(
      'INSERT INTO lj_user (nickname, avatar, phone, password, role) VALUES (?, ?, ?, ?, ?)',
      [lj_nickname, String(req.body.lj_avatar || './img/avatar1.jpg'),
        String(req.body.lj_phone || '') || null, lj_pwd, parseInt(req.body.lj_role, 10) || 0]
    );
    res.json({ code: 0, msg: '新增成功', data: { id: lj_r.insertId } });
  } catch (lj_err) {
    console.error('后台新增用户失败：', lj_err.message);
    res.json({ code: 1, msg: '新增失败：' + lj_err.message, data: null });
  }
};

/**
 * 接口：PUT /api/lj_admin/users/:id
 * 功能：修改昵称 / 头像 / 手机号 / 角色
 */
exports.lj_user_update = async (req, res) => {
  try {
    const lj_id = parseInt(req.params.id, 10);
    if (!lj_id) return res.json({ code: 1, msg: '缺少用户 id', data: null });

    const lj_sets = [];
    const lj_vals = [];
    LJ_USER_FIELDS.forEach(function (lj_f) {
      if (req.body[lj_f] !== undefined) {
        lj_sets.push(lj_f + ' = ?');
        lj_vals.push(req.body[lj_f]);
      }
    });
    if (!lj_sets.length) return res.json({ code: 1, msg: '没有需要修改的字段', data: null });

    lj_vals.push(lj_id);
    const [lj_r] = await lj_db.query(
      'UPDATE lj_user SET ' + lj_sets.join(', ') + ' WHERE id = ?', lj_vals
    );
    res.json({ code: 0, msg: lj_r.affectedRows ? '修改成功' : '用户不存在', data: { changed: lj_r.affectedRows } });
  } catch (lj_err) {
    console.error('后台修改用户失败：', lj_err.message);
    res.json({ code: 1, msg: '修改失败：' + lj_err.message, data: null });
  }
};

/**
 * 接口：DELETE /api/lj_admin/users/:id
 * 功能：删除用户，同时清掉该用户的评论；笔记保留但作者置空
 */
exports.lj_user_delete = async (req, res) => {
  try {
    const lj_id = parseInt(req.params.id, 10);
    if (!lj_id) return res.json({ code: 1, msg: '缺少用户 id', data: null });

    //不允许删掉自己
    if (req.lj_user && Number(req.lj_user.id) === lj_id) {
      return res.json({ code: 1, msg: '不能删除当前登录的账号', data: null });
    }

    await lj_db.query('DELETE FROM lj_comment WHERE user_id = ?', [lj_id]);
    const [lj_r] = await lj_db.query('DELETE FROM lj_user WHERE id = ?', [lj_id]);
    res.json({ code: 0, msg: lj_r.affectedRows ? '删除成功' : '用户不存在', data: { changed: lj_r.affectedRows } });
  } catch (lj_err) {
    console.error('后台删除用户失败：', lj_err.message);
    res.json({ code: 1, msg: '删除失败：' + lj_err.message, data: null });
  }
};

/* ===================== 评论 lj_comment ===================== */

/**
 * 接口：GET /api/lj_admin/comments?keyword=&page=&pageSize=
 * 功能：后台评论列表，联表带出笔记标题与评论人昵称
 */
exports.lj_comment_list = async (req, res) => {
  try {
    const { lj_page, lj_size, lj_offset } = lj_page_arg(req.query);
    const lj_kw = String(req.query.keyword || '').trim();

    let lj_where = ' WHERE 1 = 1';
    const lj_params = [];
    if (lj_kw) {
      lj_where += ' AND (c.content LIKE ? OR n.title LIKE ? OR u.nickname LIKE ?)';
      const lj_like = '%' + lj_kw + '%';
      lj_params.push(lj_like, lj_like, lj_like);
    }

    const lj_from = ' FROM lj_comment c LEFT JOIN lj_note n ON c.note_id = n.id ' +
      'LEFT JOIN lj_user u ON c.user_id = u.id';

    const [lj_count] = await lj_db.query('SELECT COUNT(*) AS c1 ' + lj_from + lj_where, lj_params);
    const lj_total = lj_count[0].c1;

    const [lj_rows] = await lj_db.query(
      'SELECT c.id, c.note_id, c.user_id, c.content, c.like_num, c.create_time, ' +
      'n.title AS note_title, u.nickname AS author ' + lj_from + lj_where +
      ' ORDER BY c.id DESC LIMIT ' + lj_size + ' OFFSET ' + lj_offset,
      lj_params
    );

    res.json({
      code: 0,
      msg: '查询成功',
      data: {
        total: lj_total,
        page: lj_page,
        pageSize: lj_size,
        totalPage: Math.max(1, Math.ceil(lj_total / lj_size)),
        list: lj_rows
      }
    });
  } catch (lj_err) {
    console.error('后台评论列表失败：', lj_err.message);
    res.json({ code: 1, msg: '查询失败：' + lj_err.message, data: null });
  }
};

/**
 * 接口：POST /api/lj_admin/comments
 * 功能：后台补录评论
 */
exports.lj_comment_add = async (req, res) => {
  try {
    const lj_content = String(req.body.lj_content || '').trim();
    const lj_note_id = parseInt(req.body.lj_note_id, 10);
    const lj_user_id = parseInt(req.body.lj_user_id, 10);
    if (!lj_content) return res.json({ code: 1, msg: '评论内容不能为空', data: null });
    if (!lj_note_id || !lj_user_id) return res.json({ code: 1, msg: '请填写笔记 id 和用户 id', data: null });

    const [lj_r] = await lj_db.query(
      'INSERT INTO lj_comment (note_id, user_id, content, like_num) VALUES (?, ?, ?, ?)',
      [lj_note_id, lj_user_id, lj_content.slice(0, 500), parseInt(req.body.lj_like_num, 10) || 0]
    );
    res.json({ code: 0, msg: '新增成功', data: { id: lj_r.insertId } });
  } catch (lj_err) {
    console.error('后台新增评论失败：', lj_err.message);
    res.json({ code: 1, msg: '新增失败：' + lj_err.message, data: null });
  }
};

/**
 * 接口：PUT /api/lj_admin/comments/:id
 * 功能：修改评论内容或点赞数
 */
exports.lj_comment_update = async (req, res) => {
  try {
    const lj_id = parseInt(req.params.id, 10);
    if (!lj_id) return res.json({ code: 1, msg: '缺少评论 id', data: null });

    const lj_sets = [];
    const lj_vals = [];
    LJ_COMMENT_FIELDS.forEach(function (lj_f) {
      if (req.body[lj_f] !== undefined) {
        lj_sets.push(lj_f + ' = ?');
        lj_vals.push(req.body[lj_f]);
      }
    });
    if (!lj_sets.length) return res.json({ code: 1, msg: '没有需要修改的字段', data: null });

    lj_vals.push(lj_id);
    const [lj_r] = await lj_db.query(
      'UPDATE lj_comment SET ' + lj_sets.join(', ') + ' WHERE id = ?', lj_vals
    );
    res.json({ code: 0, msg: lj_r.affectedRows ? '修改成功' : '评论不存在', data: { changed: lj_r.affectedRows } });
  } catch (lj_err) {
    console.error('后台修改评论失败：', lj_err.message);
    res.json({ code: 1, msg: '修改失败：' + lj_err.message, data: null });
  }
};

/**
 * 接口：DELETE /api/lj_admin/comments/:id
 */
exports.lj_comment_delete = async (req, res) => {
  try {
    const lj_id = parseInt(req.params.id, 10);
    if (!lj_id) return res.json({ code: 1, msg: '缺少评论 id', data: null });

    const [lj_r] = await lj_db.query('DELETE FROM lj_comment WHERE id = ?', [lj_id]);
    res.json({ code: 0, msg: lj_r.affectedRows ? '删除成功' : '评论不存在', data: { changed: lj_r.affectedRows } });
  } catch (lj_err) {
    console.error('后台删除评论失败：', lj_err.message);
    res.json({ code: 1, msg: '删除失败：' + lj_err.message, data: null });
  }
};