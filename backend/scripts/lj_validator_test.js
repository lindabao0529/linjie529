/**
 * 姓名：林洁 | 学号：24001010529
 * 文件说明：校验器单元测试——不调用模型，直接喂各种非法 JSON，
 *           验证「类型错误必须被拦下」，作为结构化输出可验收的证据
 *   用法：node scripts/lj_validator_test.js
 */
const { lj_validate } = require('../utils/lj_validator');

const LJ_OK = {
  title: '高铁上刷平板的治愈时刻',
  content: '靠窗坐着，阳光刚好落在屏幕上，一集剧看完，窗外的田野已经换了颜色。这种慢下来的感觉真好。',
  tags: ['#高铁', '#平板', '#治愈', '#旅行'],
  category: '旅行',
  objects: ['平板', '车窗'],
  ocr_text: '',
  confidence: 0.95,
  need_review: false
};

const LJ_BAD = [
  { name: 'confidence 返回字符串', patch: { confidence: '0.9' }, expect: 'confidence' },
  { name: 'category 不在白名单', patch: { category: '摄影' }, expect: 'category' },
  { name: 'tags 缺少 # 前缀', patch: { tags: ['高铁', '#旅行'] }, expect: 'tags[0]' },
  { name: 'need_review 返回字符串', patch: { need_review: 'false' }, expect: 'need_review' },
  { name: '缺少 content 字段', patch: { content: undefined }, expect: 'content' },
  { name: 'title 过短', patch: { title: '好' }, expect: 'title' },
  { name: 'objects 混入数字', patch: { objects: ['平板', 123] }, expect: 'objects[1]' },
  { name: 'confidence 超出 0~1', patch: { confidence: 1.4 }, expect: 'confidence' },
  { name: '顶层不是对象', patch: null, expect: '$' }
];

function lj_clone(lj_obj) {
  return JSON.parse(JSON.stringify(lj_obj));
}

let lj_pass = 0;
let lj_fail = 0;

// 1) 合法样本必须通过
const lj_valid = lj_validate(LJ_OK);
if (lj_valid.ok) {
  lj_pass++;
  console.log('[PASS] 合法样本通过校验，confidence=' + lj_valid.data.confidence);
} else {
  lj_fail++;
  console.log('[FAIL] 合法样本被误判：' + JSON.stringify(lj_valid.errors));
}

// 2) 非法样本必须被拦下，且错误定位到预期字段
LJ_BAD.forEach(function (lj_case) {
  let lj_input;
  if (lj_case.patch === null) {
    lj_input = 'not-an-object';
  } else {
    lj_input = lj_clone(LJ_OK);
    Object.keys(lj_case.patch).forEach(function (lj_k) {
      if (lj_case.patch[lj_k] === undefined) delete lj_input[lj_k];
      else lj_input[lj_k] = lj_case.patch[lj_k];
    });
  }

  const lj_r = lj_validate(lj_input);
  const lj_hit = !lj_r.ok && lj_r.errors.some(function (lj_e) { return lj_e.path.indexOf(lj_case.expect) === 0; });

  if (lj_hit) {
    lj_pass++;
    console.log('[PASS] ' + lj_case.name + ' → 已拦截（' + lj_r.errors[0].path + '：' + lj_r.errors[0].message + '）');
  } else {
    lj_fail++;
    console.log('[FAIL] ' + lj_case.name + ' → 未被正确拦截，ok=' + lj_r.ok);
  }
});

console.log('\n校验器测试：通过 ' + lj_pass + ' 条，失败 ' + lj_fail + ' 条');
process.exit(lj_fail ? 1 : 0);