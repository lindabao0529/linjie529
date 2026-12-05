/**
 * 提示词对比实验：v1（原版一句话式） vs v2（分段 + 少样本 + 错误回灌）
 * 用法：node scripts/lj_prompt_compare.js
 * 输出：每张图两版结果、校验是否通过、字段差异，供报告引用
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { lj_vision, lj_extract_json } = require('../utils/lj_aiClient');
const { lj_validate } = require('../utils/lj_validator');
const { lj_build_prompt } = require('../prompts/lj_note_prompt');

const LJ_IMG = path.join(__dirname, '..', '..', 'frontend', 'img');
const LJ_CASES = ['note2.jpg', 'tableware.jpg', 'note3.jpg'];

// v1：改造前的提示词（来自 git 历史 850f8b9 版本）
function lj_prompt_v1() {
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
    '4. category：只能从 [美妆、穿搭、美食、旅行、家居、数码、校园、母婴、健身、其他] 中选一个；',
    '5. objects：画面中 1~5 个主要物品，名词，不要成句；',
    '6. ocr_text：把画面中出现的所有文字原样转写出来，换行用 \\n；画面没有文字就输出空字符串；',
    '7. confidence：0~1 的小数，表示你对这条文案的把握；',
    '8. need_review：画面信息太少、写不出有效文案，或 ocr_text 与内容明显矛盾时置为 true，否则 false。'
  ].join('\n');
}

function lj_mime(lj_name) {
  return path.extname(lj_name).toLowerCase() === '.png' ? 'image/png' : 'image/jpeg';
}

function lj_digest(lj_text) {
  try {
    const lj_raw = lj_extract_json(lj_text);
    const lj_v = lj_validate(lj_raw);
    return {
      valid: lj_v.ok,
      title: lj_raw.title,
      titleLen: typeof lj_raw.title === 'string' ? lj_raw.title.length : 0,
      contentLen: typeof lj_raw.content === 'string' ? lj_raw.content.length : 0,
      tagCount: Array.isArray(lj_raw.tags) ? lj_raw.tags.length : -1,
      category: lj_raw.category,
      confidence: lj_raw.confidence,
      ocrLen: typeof lj_raw.ocr_text === 'string' ? lj_raw.ocr_text.length : 0,
      errorCount: lj_v.errors.length,
      errors: lj_v.errors.slice(0, 3)
    };
  } catch (lj_err) {
    return { valid: false, error: lj_err.message };
  }
}

(async function () {
  for (const lj_name of LJ_CASES) {
    const lj_buf = fs.readFileSync(path.join(LJ_IMG, lj_name));
    const lj_uri = 'data:' + lj_mime(lj_name) + ';base64,' + lj_buf.toString('base64');

    for (const lj_ver of ['v1', 'v2']) {
      const lj_p = lj_ver === 'v1' ? lj_prompt_v1() : lj_build_prompt([]);
      const lj_temp = lj_ver === 'v1' ? 0.3 : 0.2;
      const lj_t0 = Date.now();
      try {
        const lj_out = await lj_vision(lj_uri, lj_p, lj_temp);
        const lj_d = lj_digest(lj_out.text);
        console.log(JSON.stringify({
          image: lj_name, version: lj_ver, temp: lj_temp,
          promptChars: lj_p.length, ms: Date.now() - lj_t0, ...lj_d
        }));
      } catch (lj_err) {
        console.log(JSON.stringify({ image: lj_name, version: lj_ver, error: lj_err.message }));
      }
    }
  }
})();