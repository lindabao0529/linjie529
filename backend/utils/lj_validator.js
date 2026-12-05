/**
 * 姓名：林洁 | 学号：24001010529
 * 文件说明：结构化输出校验器——严格按 backend/lj_schema.md 判断，
 *           不做隐式类型转换，不自动补字段；校验全部通过后才做归一化
 */

const { LJ_CATEGORIES } = require('../prompts/lj_note_prompt');

const LJ_LIMITS = {
  title: { min: 6, max: 40 },
  content: { min: 20, max: 1200 },
  tags: { min: 1, max: 8, itemMax: 20 },
  objects: { min: 0, max: 8, itemMax: 20 },
  ocr_text: { max: 800 }
};

function lj_is_plain_object(lj_v) {
  return !!lj_v && typeof lj_v === 'object' && !Array.isArray(lj_v);
}

/**
 * 函数名：lj_validate
 * 功能：逐字段校验模型返回对象
 * 返回：{ ok, data, errors, warnings }
 *       ok 为 true 时 data 已完成 trim / 去重 / 截断；ok 为 false 时 data 为 null
 */
function lj_validate(lj_raw) {
  const lj_errors = [];
  const lj_warnings = [];

  function lj_push(lj_path, lj_message, lj_got) {
    lj_errors.push({ path: lj_path, message: lj_message, got: lj_got === undefined ? null : lj_got });
  }

  if (!lj_is_plain_object(lj_raw)) {
    lj_push('$', '顶层必须是 JSON 对象', typeof lj_raw);
    return { ok: false, data: null, errors: lj_errors, warnings: lj_warnings };
  }

  // ---------- title ----------
  if (typeof lj_raw.title !== 'string') {
    lj_push('title', '必须是字符串', typeof lj_raw.title);
  } else {
    const lj_t = lj_raw.title.trim();
    if (lj_t.length < LJ_LIMITS.title.min || lj_t.length > LJ_LIMITS.title.max) {
      lj_push('title', '长度需在 ' + LJ_LIMITS.title.min + '~' + LJ_LIMITS.title.max + ' 字之间，当前 ' + lj_t.length + ' 字', lj_t.slice(0, 50));
    }
  }

  // ---------- content ----------
  if (typeof lj_raw.content !== 'string') {
    lj_push('content', '必须是字符串', typeof lj_raw.content);
  } else {
    const lj_c = lj_raw.content.trim();
    if (lj_c.length < LJ_LIMITS.content.min) {
      lj_push('content', '正文过短，至少 ' + LJ_LIMITS.content.min + ' 字，当前 ' + lj_c.length + ' 字', lj_c.slice(0, 50));
    }
    if (lj_c.length > LJ_LIMITS.content.max) {
      lj_push('content', '正文过长，超过 ' + LJ_LIMITS.content.max + ' 字，当前 ' + lj_c.length + ' 字', lj_c.length);
    }
  }

  // ---------- tags ----------
  if (!Array.isArray(lj_raw.tags)) {
    lj_push('tags', '必须是数组', typeof lj_raw.tags);
  } else {
    if (lj_raw.tags.length < LJ_LIMITS.tags.min || lj_raw.tags.length > LJ_LIMITS.tags.max) {
      lj_push('tags', '数量需在 ' + LJ_LIMITS.tags.min + '~' + LJ_LIMITS.tags.max + ' 个之间，当前 ' + lj_raw.tags.length + ' 个', lj_raw.tags.length);
    }
    lj_raw.tags.forEach(function (lj_tag, lj_i) {
      if (typeof lj_tag !== 'string') {
        lj_push('tags[' + lj_i + ']', '必须是字符串', typeof lj_tag);
        return;
      }
      const lj_t = lj_tag.trim();
      if (!lj_t) lj_push('tags[' + lj_i + ']', '不能为空字符串', lj_t);
      else if (lj_t[0] !== '#') lj_push('tags[' + lj_i + ']', '必须以 # 开头', lj_t);
      else if (lj_t.length > LJ_LIMITS.tags.itemMax) lj_push('tags[' + lj_i + ']', '单个标签不超过 ' + LJ_LIMITS.tags.itemMax + ' 字', lj_t);
    });
  }

  // ---------- category ----------
  if (typeof lj_raw.category !== 'string') {
    lj_push('category', '必须是字符串', typeof lj_raw.category);
  } else if (LJ_CATEGORIES.indexOf(lj_raw.category) === -1) {
    lj_push('category', '必须属于白名单 [' + LJ_CATEGORIES.join('、') + ']', lj_raw.category);
  }

  // ---------- objects ----------
  if (!Array.isArray(lj_raw.objects)) {
    lj_push('objects', '必须是数组', typeof lj_raw.objects);
  } else {
    if (lj_raw.objects.length > LJ_LIMITS.objects.max) {
      lj_push('objects', '最多 ' + LJ_LIMITS.objects.max + ' 个，当前 ' + lj_raw.objects.length + ' 个', lj_raw.objects.length);
    }
    lj_raw.objects.forEach(function (lj_o, lj_i) {
      if (typeof lj_o !== 'string') {
        lj_push('objects[' + lj_i + ']', '必须是字符串', typeof lj_o);
      } else if (!lj_o.trim()) {
        lj_push('objects[' + lj_i + ']', '不能为空', '');
      } else if (lj_o.trim().length > LJ_LIMITS.objects.itemMax) {
        lj_push('objects[' + lj_i + ']', '单个名称不超过 ' + LJ_LIMITS.objects.itemMax + ' 字', lj_o);
      }
    });
  }

  // ---------- ocr_text ----------
  if (typeof lj_raw.ocr_text !== 'string') {
    lj_push('ocr_text', '必须是字符串，无文字时为空字符串', typeof lj_raw.ocr_text);
  } else if (lj_raw.ocr_text.trim().length > LJ_LIMITS.ocr_text.max) {
    lj_push('ocr_text', '超过 ' + LJ_LIMITS.ocr_text.max + ' 字', lj_raw.ocr_text.length);
  }

  // ---------- confidence ----------
  if (typeof lj_raw.confidence !== 'number' || !isFinite(lj_raw.confidence)) {
    lj_push('confidence', '必须是数字（不接受字符串）', typeof lj_raw.confidence);
  } else if (lj_raw.confidence < 0 || lj_raw.confidence > 1) {
    lj_push('confidence', '必须在 0~1 之间', lj_raw.confidence);
  }

  // ---------- need_review ----------
  if (typeof lj_raw.need_review !== 'boolean') {
    lj_push('need_review', '必须是布尔值 true / false（不接受字符串）', typeof lj_raw.need_review);
  }

  // ---------- 冗余字段（只告警） ----------
  const LJ_ALLOWED = ['title', 'content', 'tags', 'category', 'objects', 'ocr_text', 'confidence', 'need_review'];
  Object.keys(lj_raw).forEach(function (lj_k) {
    if (LJ_ALLOWED.indexOf(lj_k) === -1) lj_warnings.push({ path: lj_k, message: '未声明的冗余字段，已忽略' });
  });

  if (lj_errors.length) {
    return { ok: false, data: null, errors: lj_errors, warnings: lj_warnings };
  }

  // ---------- 校验通过后才归一化 ----------
  let lj_tags = lj_raw.tags
    .map(function (lj_t) { return lj_t.trim(); })
    .filter(function (lj_t, lj_i, lj_arr) { return lj_arr.indexOf(lj_t) === lj_i; });

  const lj_data = {
    title: lj_raw.title.trim(),
    content: lj_raw.content.trim(),
    tags: lj_tags,
    category: lj_raw.category,
    objects: lj_raw.objects.map(function (lj_o) { return lj_o.trim(); }),
    ocr_text: lj_raw.ocr_text.trim(),
    confidence: Math.round(lj_raw.confidence * 100) / 100,
    need_review: lj_raw.need_review === true
  };

  // 规则补充：置信度偏低强制人工复核（属于业务兜底，不改字段合法性）
  if (lj_data.confidence < 0.5) lj_data.need_review = true;

  return { ok: true, data: lj_data, errors: [], warnings: lj_warnings };
}

/**
 * 函数名：lj_fallback
 * 功能：两次重试仍失败时的兜底对象，字段与 lj_schema.md 完全一致
 */
function lj_fallback() {
  return {
    title: '未命名笔记',
    content: '',
    tags: ['#记录'],
    category: '其他',
    objects: [],
    ocr_text: '',
    confidence: 0,
    need_review: true
  };
}

module.exports = { lj_validate: lj_validate, lj_fallback: lj_fallback, LJ_LIMITS: LJ_LIMITS };