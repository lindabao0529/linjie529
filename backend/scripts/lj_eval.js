/**
 * 姓名：林洁 | 学号：24001010529
 * 文件说明：结构化输出评测脚本
 *   用法：
 *     node scripts/lj_eval.js            跑全部用例
 *     node scripts/lj_eval.js --limit 3  只跑前 3 条（省额度、快速自测）
 *     node scripts/lj_eval.js --out      额外写出 test/last-report.md
 *   输出：每条用例的轮次/结果/置信度，末尾给出一次通过率、重试率、兜底率、平均耗时
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { lj_run } = require('../utils/lj_pipeline');

const LJ_CASE_FILE = path.join(__dirname, '..', 'test', 'cases.json');
const LJ_IMG_DIR = path.join(__dirname, '..', '..', 'frontend', 'img');
const LJ_REPORT_FILE = path.join(__dirname, '..', 'test', 'last-report.md');

const LJ_MIME = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif' };

function lj_args() {
  const lj_argv = process.argv.slice(2);
  const lj_out = { limit: 0, write: false };
  for (let lj_i = 0; lj_i < lj_argv.length; lj_i++) {
    if (lj_argv[lj_i] === '--limit') lj_out.limit = Number(lj_argv[lj_i + 1]) || 0;
    if (lj_argv[lj_i] === '--out') lj_out.write = true;
  }
  return lj_out;
}

function lj_sleep(lj_ms) {
  return new Promise(function (r) { setTimeout(r, lj_ms); });
}

function lj_pad(lj_str, lj_len) {
  let lj_s = String(lj_str);
  let lj_w = 0;
  for (const lj_ch of lj_s) lj_w += /[\u4e00-\u9fa5\uff00-\uffef]/.test(lj_ch) ? 2 : 1;
  while (lj_w < lj_len) { lj_s += ' '; lj_w++; }
  return lj_s;
}

async function lj_main() {
  const lj_opt = lj_args();
  const lj_cases = JSON.parse(fs.readFileSync(LJ_CASE_FILE, 'utf8'));
  const lj_targets = lj_opt.limit > 0 ? lj_cases.slice(0, lj_opt.limit) : lj_cases;

  console.log('评测开始：共 ' + lj_targets.length + ' 条用例，模型 ' + (process.env.LLM_MODEL || '未配置') + '\n');

  const lj_rows = [];
  let lj_firstPass = 0;
  let lj_retried = 0;
  let lj_degraded = 0;
  let lj_totalMs = 0;

  for (const lj_case of lj_targets) {
    const lj_file = path.join(LJ_IMG_DIR, lj_case.image);
    if (!fs.existsSync(lj_file)) {
      console.log(lj_pad(lj_case.id, 6) + '跳过：图片不存在 ' + lj_case.image);
      continue;
    }

    const lj_mime = LJ_MIME[path.extname(lj_case.image).toLowerCase()] || 'image/jpeg';
    const lj_buf = fs.readFileSync(lj_file);

    const lj_res = await lj_run(lj_buf, lj_mime, { label: lj_case.image, verbose: false });
    lj_totalMs += lj_res.latencyMs;

    let lj_state = '一次通过';
    if (lj_res.degraded) { lj_state = '兜底降级'; lj_degraded++; }
    else if (lj_res.rounds > 1) { lj_state = '重试通过'; lj_retried++; }
    else { lj_firstPass++; }

    lj_rows.push({
      id: lj_case.id,
      image: lj_case.image,
      scene: lj_case.scene,
      state: lj_state,
      rounds: lj_res.rounds,
      latencyMs: lj_res.latencyMs,
      title: lj_res.data.title,
      category: lj_res.data.category,
      confidence: lj_res.data.confidence,
      needReview: lj_res.data.need_review,
      ocrLen: (lj_res.data.ocr_text || '').length,
      errors: lj_res.errors
    });

    console.log(
      lj_pad(lj_case.id, 6) + lj_pad(lj_state, 12) + lj_pad('轮次 ' + lj_res.rounds, 8) +
      lj_pad((lj_res.latencyMs / 1000).toFixed(1) + 's', 10) +
      lj_pad('conf ' + lj_res.data.confidence, 12) + 'OCR ' + (lj_res.data.ocr_text || '').length + ' 字  | ' + lj_res.data.title
    );

    if (lj_res.errors.length) {
      lj_res.errors.slice(0, 3).forEach(function (lj_e) { console.log('        └ ' + lj_e.path + '：' + lj_e.message); });
    }

    await lj_sleep(1200);
  }

  const lj_total = lj_rows.length || 1;
  const lj_rate = function (lj_n) { return (lj_n / lj_total * 100).toFixed(1) + '%'; };

  console.log('\n===== 评测汇总 =====');
  console.log('样本数：' + lj_rows.length);
  console.log('一次通过：' + lj_firstPass + '（' + lj_rate(lj_firstPass) + '）');
  console.log('重试通过：' + lj_retried + '（' + lj_rate(lj_retried) + '）');
  console.log('兜底降级：' + lj_degraded + '（' + lj_rate(lj_degraded) + '）');
  console.log('平均耗时：' + (lj_totalMs / lj_total / 1000).toFixed(1) + 's');
  console.log('结构化成功率：' + lj_rate(lj_firstPass + lj_retried) + '（一次通过 + 重试通过）');

  if (lj_opt.write) {
    const lj_lines = [];
    lj_lines.push('# 结构化输出评测报告');
    lj_lines.push('');
    lj_lines.push('- 时间：' + new Date().toLocaleString('zh-CN'));
    lj_lines.push('- 模型：' + (process.env.LLM_MODEL || ''));
    lj_lines.push('- 样本数：' + lj_rows.length);
    lj_lines.push('- 一次通过：' + lj_firstPass + '（' + lj_rate(lj_firstPass) + '）');
    lj_lines.push('- 重试通过：' + lj_retried + '（' + lj_rate(lj_retried) + '）');
    lj_lines.push('- 兜底降级：' + lj_degraded + '（' + lj_rate(lj_degraded) + '）');
    lj_lines.push('- 平均耗时：' + (lj_totalMs / lj_total / 1000).toFixed(1) + 's');
    lj_lines.push('');
    lj_lines.push('| 用例 | 图片 | 场景 | 结果 | 轮次 | 耗时 | 置信度 | OCR 字数 | 标题 |');
    lj_lines.push('|---|---|---|---|---|---|---|---|---|');
    lj_rows.forEach(function (lj_r) {
      lj_lines.push('| ' + lj_r.id + ' | ' + lj_r.image + ' | ' + lj_r.scene + ' | ' + lj_r.state + ' | ' + lj_r.rounds +
        ' | ' + (lj_r.latencyMs / 1000).toFixed(1) + 's | ' + lj_r.confidence + ' | ' + lj_r.ocrLen + ' | ' + lj_r.title + ' |');
    });
    fs.writeFileSync(LJ_REPORT_FILE, lj_lines.join('\n'), 'utf8');
    console.log('报告已写入：' + LJ_REPORT_FILE);
  }
}

lj_main().catch(function (lj_err) {
  console.error('评测脚本异常：' + lj_err.message);
  process.exit(1);
});