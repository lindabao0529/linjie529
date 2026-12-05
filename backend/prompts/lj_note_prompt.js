/**
 * 姓名：林洁 | 学号：24001010529
 * 文件说明：AI 发布助手的提示词模块（集中管理，便于对比实验）
 *           结构固定为：角色 / 任务 / 输入说明 / 约束 / 输出格式 / 少样本示例
 *           字段定义与 backend/lj_schema.md 保持一致
 */

const LJ_CATEGORIES = ['美妆', '穿搭', '美食', '旅行', '家居', '数码', '校园', '母婴', '健身', '其他'];

// ===== 少样本示例（few-shot），全部为标准 JSON，不带任何解释文字 =====
const LJ_EXAMPLE_MENU = '{"title":"这家小馆的菜单也太实在了","content":"路过看到墙上的手写菜单，价格一笔一划写得清清楚楚，荤菜二十出头，素菜个位数。老板说开了十几年，熟客都是附近上班的。","tags":["#街边小店","#手写菜单","#平价美食","#探店","#烟火气"],"category":"美食","objects":["手写菜单","白墙","木桌"],"ocr_text":"招牌牛肉面 22元\\n番茄鸡蛋面 15元\\n凉拌黄瓜 8元","confidence":0.92,"need_review":false}';

const LJ_EXAMPLE_EMPTY = '{"title":"安静的桌面一角","content":"午后光线落在木桌上，杯子边缘留着一圈水痕，旁边摊开的笔记本没有合上。没什么特别的，就是想记一下这个时刻。","tags":["#桌面","#午后","#静物","#氛围感","#日常记录"],"category":"家居","objects":["马克杯","木桌","笔记本"],"ocr_text":"","confidence":0.83,"need_review":false}';

/**
 * 函数名：lj_build_prompt
 * 功能：拼接完整提示词；lj_errors 非空时，把上一轮校验错误作为修复清单追加进去
 * 参数：lj_errors —— 上一轮的校验错误数组（可为空）
 */
function lj_build_prompt(lj_errors) {
  const lj_lines = [
    '# 角色',
    '你是小红书图文笔记的文案助手，负责把一张图片转成可以直接发布的笔记数据。',
    '',
    '# 任务',
    '根据用户上传的图片，输出一条笔记的标题、正文、话题标签、分类、主要物品，并原样转写画面中的文字。',
    '',
    '# 输入说明',
    '输入为一张图片。只依据图片里能看到的视觉信息作答。',
    '',
    '# 约束',
    '1. 只输出一个 JSON 对象，不要输出解释、前后缀、markdown 代码块或注释。',
    '2. 字段名与类型必须与下方结构完全一致，不得增删字段。',
    '3. title：6~40 字，第一人称或带情绪，最多 1 个 emoji，结尾不加句号。',
    '4. content：20~150 字，口语化，分 2~3 句，最多 4 个 emoji；只写画面里真实看得到的细节，不得编造价格、品牌、地点、人物关系。',
    '5. tags：3~5 个，每个以 # 开头，紧扣画面内容，不要用 #日常 #生活 这类泛标签。',
    '6. category：只能从 [' + LJ_CATEGORIES.join('、') + '] 中选一个。',
    '7. objects：画面中 0~5 个主要物品，名词短语，不要成句。',
    '8. ocr_text：把画面中所有文字原样转写（菜单、价签、字幕、包装、截图文字都算），换行用 \\n；画面没有文字时必须输出空字符串，不要描述、不要翻译、不要补全。',
    '9. confidence：0~1 的小数，表示你对这条文案的把握，必须是数字，不能是字符串。',
    '10. need_review：画面信息太少、写不出有效文案，或 ocr_text 与 content 明显矛盾时为 true，否则为 false，必须是布尔值。',
    '',
    '# 输出格式',
    '{"title":"","content":"","tags":[],"category":"","objects":[],"ocr_text":"","confidence":0,"need_review":false}',
    '',
    '# 示例一：画面含大量文字（菜单 / 价签）',
    '输入：一张小馆手写菜单的照片',
    '输出：' + LJ_EXAMPLE_MENU,
    '',
    '# 示例二：画面无文字',
    '输入：一张桌面静物照片，物体上没有可读文字',
    '输出：' + LJ_EXAMPLE_EMPTY
  ];

  if (Array.isArray(lj_errors) && lj_errors.length) {
    lj_lines.push('');
    lj_lines.push('# 上一轮输出未通过校验，请严格修正以下问题后重新输出完整 JSON');
    lj_errors.slice(0, 10).forEach(function (lj_e, lj_i) {
      lj_lines.push((lj_i + 1) + '. 字段 ' + lj_e.path + '：' + lj_e.message);
    });
    lj_lines.push('不要解释错误，直接给出修正后的完整 JSON。');
  }

  return lj_lines.join('\n');
}

module.exports = { lj_build_prompt: lj_build_prompt, LJ_CATEGORIES: LJ_CATEGORIES };