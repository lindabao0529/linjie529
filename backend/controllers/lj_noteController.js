/**
 * 姓名：林洁 | 学号：24001010529
 * 文件说明：AI 发布助手控制器——
 *           1) /api/lj_note_generate：图片 → 视觉模型 → 结构化 JSON 文案（含 OCR）
 *           2) /api/lj_notes：笔记列表 / 发布新笔记
 *           API Key 只存在于 backend/.env，前端不接触
 */
const fs = require('fs');
const path = require('path');
const { lj_vision, lj_extract_json } = require('../utils/lj_aiClient');
const lj_db = require('../utils/lj_db');

// ===== 上传目录 =====
const LJ_UPLOAD_DIR = path.join(__dirname, '..', 'data', 'uploads');
fs.mkdirSync(LJ_UPLOAD_DIR, { recursive: true });

// 允许的分类
const LJ_CATEGORIES = ['美妆', '穿搭', '美食', '旅行', '家居', '数码', '校园', '母婴', '健身', '其他'];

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
 * 函数名：lj_build_prompt
 * 功能：构造发送给视觉模型的中文提示词，明确角色、字段、约束与兜底规则
 */
function lj_build_prompt() {
  return [
    '你是小红书图文笔记的文案助手。请根据用户上传的图片，写一条可以直接发布的笔记草稿。',
    '',
    '只输出一个 JSON 对象，不要输出任何解释文字，不要使用 markdown 代码块，不要加注释。',
    '',
    'JSON 结构如下（字段名不可修改、不可增删）：',
    '{"title":"","content":"","tags":[],"category":"","objects":[],"ocr_text":"","confidence":0,"need_review":false}',
    '',
    '各字段要求：',
    '1. title：12~20 个字，第一人称或带情绪，最多 1 个 emoji，结尾不加句号；',
    '2. content：80~150 字，口语化，分 2~3 句，最多 4 个 emoji；只写画面里真实看得到的细节，不得编造价格、品牌、地点、人物关系；',
    '3. tags：5 个标签，每个以 # 开头，紧扣画面内容，不要使用 #日常、#生活 这类泛标签；',
    '4. category：只能从 [' + LJ_CATEGORIES.join('、') + '] 中选一个；',
    '5. objects：画面中 1~5 个主要物品，名词，不要成句；',
    '6. ocr_text：把画面中出现的所有文字原样转写出来（菜单、价签、字幕、包装、截图文字都算），换行用 \\n；画面没有文字就输出空字符串，不要描述、不要翻译、不要补全；',
    '7. confidence：0~1 的小数，表示你对这条文案的把握；',
    '8. need_review：画面信息太少、写不出有效文案，或 ocr_text 与内容明显矛盾时置为 true，否则 false。'
  ].join('\n');
}

/**
 * 函数名：lj_normalize
 * 功能：对模型返回的 JSON 做字段校验与类型归一化，
 *       非法值全部兜底，保证前端拿到的结构永远可用
 */
function lj_normalize(lj_raw) {
  const lj_title = typeof lj_raw.title === 'string' ? lj_raw.title.trim().slice(0, 40) : '';
  const lj_content = typeof lj_raw.content === 'string' ? lj_raw.content.trim().slice(0, 1200) : '';

  // 标签：补 # 前缀、去空、去重、最多 8 个
  let lj_tags = Array.isArray(lj_raw.tags) ? lj_raw.tags : [];
  lj_tags = lj_tags
    .filter(function (t) { return typeof t === 'string' && t.trim(); })
    .map(function (t) { return t.trim().replace(/^#*/, '#'); })
    .filter(function (t, i, arr) { return arr.indexOf(t) === i; })
    .slice(0, 8);

  const lj_category = LJ_CATEGORIES.indexOf(lj_raw.category) > -1 ? lj_raw.category : '其他';

  let lj_objects = Array.isArray(lj_raw.objects) ? lj_raw.objects : [];
  lj_objects = lj_objects
    .filter(function (o) { return typeof o === 'string' && o.trim(); })
    .map(function (o) { return o.trim(); })
    .slice(0, 8);

  const lj_ocr = typeof lj_raw.ocr_text === 'string' ? lj_raw.ocr_text.trim().slice(0, 800) : '';

  let lj_confidence = Number(lj_raw.confidence);
  if (!isFinite(lj_confidence) || lj_confidence < 0 || lj_confidence > 1) lj_confidence = 0;

  const lj_need_review = lj_raw.need_review === true || lj_confidence < 0.5 || !lj_title;

  return {
    title: lj_title || '未命名笔记',
    content: lj_content,
    tags: lj_tags.length ? lj_tags : ['#记录'],
    category: lj_category,
    objects: lj_objects,
    ocr_text: lj_ocr,
    confidence: Math.round(lj_confidence * 100) / 100,
    need_review: lj_need_review
  };
}

/**
 * 接口：POST /api/lj_note_generate（multipart/form-data，字段 lj_image）
 * 功能：接收图片，调用视觉模型生成笔记文案，返回结构化 JSON
 */
exports.lj_generate = async (req, res) => {
  try {
    if (!req.file) return res.json({ code: 1, msg: '请先选择一张图片', data: null });

    const lj_mime = req.file.mimetype || 'image/jpeg';
    const lj_data_uri = 'data:' + lj_mime + ';base64,' + req.file.buffer.toString('base64');

    // 控制台留证：图片以占位符代替，避免 base64 刷屏
    console.log('===== 发送给视觉模型的提示词 =====');
    console.log('模型：' + (process.env.LLM_MODEL || 'Qwen/Qwen3-VL-8B-Instruct'));
    console.log('图片：' + (req.file.originalname || 'image') + '，' + Math.round(req.file.size / 1024) + ' KB（base64 已省略）');
    console.log(lj_build_prompt());

    let lj_parsed = null;
    let lj_model = '';
    let lj_last_err = null;

    // 最多两次：第一次温度 0.3，解析失败则用 0.1 重试一次
    for (let lj_round = 1; lj_round <= 2 && !lj_parsed; lj_round++) {
      try {
        const lj_out = await lj_vision(lj_data_uri, lj_build_prompt(), lj_round === 1 ? 0.3 : 0.1);
        lj_model = lj_out.model;
        console.log('===== 模型返回的原始内容 =====');
        console.log(lj_out.text);
        lj_parsed = lj_normalize(lj_extract_json(lj_out.text));
      } catch (lj_err) {
        lj_last_err = lj_err;
        console.error('第 ' + lj_round + ' 次生成/解析失败：' + lj_err.message);
      }
    }

    if (!lj_parsed) {
      return res.json({ code: 1, msg: 'AI 生成失败：' + (lj_last_err ? lj_last_err.message : '未知错误'), data: null });
    }

    res.json({ code: 0, msg: '生成成功', data: Object.assign(lj_parsed, { model: lj_model }) });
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