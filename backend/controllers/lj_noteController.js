/**
 * 姓名：林洁 | 学号：24001010529
 * 文件说明：AI 发布助手控制器——
 *           1) /api/lj_note_generate：图片 → 视觉模型 → 结构化 JSON 文案（含 OCR）
 *           2) /api/lj_notes：笔记列表 / 发布新笔记
 *           API Key 只存在于 backend/.env，前端不接触
 */
const fs = require('fs');
const path = require('path');
const { lj_run } = require('../utils/lj_pipeline');
const { LJ_CATEGORIES } = require('../prompts/lj_note_prompt');
const lj_db = require('../utils/lj_db');

// ===== 上传目录 =====
const LJ_UPLOAD_DIR = path.join(__dirname, '..', 'data', 'uploads');
fs.mkdirSync(LJ_UPLOAD_DIR, { recursive: true });

// 演示用点赞数：前 4 条与原种子数据一致，其余按 id 确定性生成
const LJ_LIKE_SEED = { 1: '917', 2: '980', 3: '201', 4: '1547' };
function lj_like_num(lj_id) {
  return LJ_LIKE_SEED[lj_id] || String((lj_id * 137 + 311) % 1800 + 88);
}

/**
 * 函数名：lj_fix_img
 * 功能：把历史遗留的 ./data/uploads/xxx 路径统一改成 /uploads/xxx，
 *       保证前端无论从哪个页面取图都能正确命中静态资源
 */
function lj_fix_img(lj_url) {
  if (typeof lj_url !== 'string') return lj_url;
  const lj_hit = lj_url.match(/^\.?\/?data\/uploads\/(.+)$/);
  return lj_hit ? '/uploads/' + lj_hit[1] : lj_url;
}

/**
 * 函数名：lj_parse_tags
 * 功能：note.tags 是 JSON 列，兼容 mysql2 返回对象/字符串两种形态，归一为数组
 */
function lj_parse_tags(lj_tags) {
  if (Array.isArray(lj_tags)) return lj_tags;
  try {
    const lj_p = JSON.parse(lj_tags || '[]');
    return Array.isArray(lj_p) ? lj_p : [];
  } catch (lj_err) {
    return [];
  }
}

/**
 * 函数名：lj_row_to_note
 * 功能：把数据库行(note JOIN user)映射成前端约定的字段结构，
 *       保留 author / avatar / likeNum / createTime 等原有字段名
 */
function lj_row_to_note(lj_row) {
  return {
    id: lj_row.id,
    title: lj_row.title,
    content: lj_row.content || '',
    img: lj_fix_img(lj_row.img),
    tags: lj_parse_tags(lj_row.tags),
    category: lj_row.category,
    ocr_text: lj_row.ocr_text || '',
    confidence: Number(lj_row.confidence) || 0,
    need_review: lj_row.need_review === 1,
    author: lj_row.nickname || '佚名',
    avatar: lj_row.avatar || './img/avatar1.jpg',
    likeNum: lj_like_num(lj_row.id),
    createTime: lj_row.create_time ? new Date(lj_row.create_time).toISOString() : new Date().toISOString()
  };
}

/**
 * 接口：POST /api/lj_note_generate（multipart/form-data，字段 lj_image）
 * 功能：接收图片，交给结构化生成管线（提示词 → 模型 → 解析 → 校验 → 重试 → 兜底），
 *       响应结构见 backend/lj_schema.md
 */
exports.lj_generate = async (req, res) => {
  try {
    if (!req.file) return res.json({ code: 1, msg: '请先选择一张图片', data: null });

    const lj_out = await lj_run(req.file.buffer, req.file.mimetype, {
      label: req.file.originalname || 'image',
      verbose: true
    });

    if (lj_out.degraded) {
      // 两次均失败：仍返回 code=0 保证前端可填表，但数据为兜底对象并标记需人工复核
      return res.json({
        code: 0,
        msg: '已降级返回（' + (lj_out.errors[0] ? lj_out.errors[0].message : '模型输出未通过校验') + '）',
        data: Object.assign({}, lj_out.data, {
          model: lj_out.model,
          degraded: true,
          retries: lj_out.rounds - 1,
          errors: lj_out.errors.slice(0, 5)
        })
      });
    }

    res.json({
      code: 0,
      msg: lj_out.rounds > 1 ? '生成成功（已重试）' : '生成成功',
      data: Object.assign({}, lj_out.data, {
        model: lj_out.model,
        degraded: false,
        retries: lj_out.rounds - 1
      })
    });
  } catch (lj_err) {
    console.error('生成笔记失败：', lj_err.message);
    res.json({ code: 1, msg: '生成失败：' + lj_err.message, data: null });
  }
};

/**
 * 接口：GET /api/lj_notes
 * 功能：返回全部笔记（note 表 JOIN user 表），按 id 倒序（新发布在前）
 */
exports.lj_list = async (req, res) => {
  try {
    const [lj_rows] = await lj_db.query(
      'SELECT n.*, u.nickname, u.avatar FROM note n LEFT JOIN user u ON n.user_id = u.id ORDER BY n.id DESC'
    );
    const lj_list = lj_rows.map(lj_row_to_note);
    res.json({ code: 0, msg: '查询成功', data: { total: lj_list.length, list: lj_list } });
  } catch (lj_err) {
    console.error('笔记列表查询失败：', lj_err.message);
    res.json({ code: 1, msg: '查询失败：' + lj_err.message, data: null });
  }
};

/**
 * 接口：POST /api/lj_notes（multipart/form-data）
 * 字段：lj_image（图片）、lj_title、lj_content、lj_tags（JSON 字符串）、lj_category、lj_ocr
 * 功能：图片已由 multer 落盘到 data/uploads，笔记写入 MySQL note 表（发布人固定 user_id=1）
 */
exports.lj_create = async (req, res) => {
  try {
    if (!req.file) return res.json({ code: 1, msg: '请先选择一张图片', data: null });
    const lj_title = (req.body.lj_title || '').trim();
    if (!lj_title) return res.json({ code: 1, msg: '标题不能为空', data: null });

    let lj_tags = [];
    try {
      lj_tags = JSON.parse(req.body.lj_tags || '[]');
    } catch (lj_err) {
      lj_tags = [];
    }
    if (!Array.isArray(lj_tags)) lj_tags = [];
    lj_tags = lj_tags.filter(function (t) { return typeof t === 'string' && t.trim(); }).slice(0, 8);

    const lj_note = {
      title: lj_title.slice(0, 40),
      content: (req.body.lj_content || '').trim().slice(0, 1200),
      img: '/uploads/' + req.file.filename,
      tags: JSON.stringify(lj_tags),
      category: LJ_CATEGORIES.indexOf(req.body.lj_category) > -1 ? req.body.lj_category : '其他',
      ocr_text: (req.body.lj_ocr || '').trim().slice(0, 800)
    };

    const [lj_result] = await lj_db.query(
      'INSERT INTO note (user_id, title, content, img, tags, category, ocr_text, confidence, need_review) VALUES (1, ?, ?, ?, ?, ?, ?, 0, 0)',
      [lj_note.title, lj_note.content, lj_note.img, lj_note.tags, lj_note.category, lj_note.ocr_text]
    );

    const lj_saved = {
      id: lj_result.insertId,
      title: lj_note.title,
      img: lj_note.img,
      tags: lj_tags,
      category: lj_note.category,
      author: '林大宝😈',
      avatar: './img/avatar_mine.jpg',
      likeNum: lj_like_num(lj_result.insertId),
      createTime: new Date().toISOString()
    };

    console.log('笔记发布成功：#' + lj_saved.id + ' ' + lj_saved.title);
    res.json({ code: 0, msg: '发布成功', data: lj_saved });
  } catch (lj_err) {
    console.error('发布笔记失败：', lj_err.message);
    res.json({ code: 1, msg: '发布失败：' + lj_err.message, data: null });
  }
};