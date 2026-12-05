/**
 * 姓名：林洁 | 学号：24001010529
 * 文件说明：结构化生成管线——提示词 → 视觉模型 → JSON 解析 → 严格校验 →
 *           失败带错误重试一次（降温）→ 仍失败则降级兜底；全过程写 ai_log.jsonl
 *           控制器与评测脚本共用本管线，避免两套逻辑不一致
 */
const fs = require('fs');
const path = require('path');
const { lj_vision, lj_extract_json } = require('./lj_aiClient');
const { lj_validate, lj_fallback } = require('./lj_validator');
const { lj_build_prompt } = require('../prompts/lj_note_prompt');

const LJ_LOG_FILE = path.join(__dirname, '..', 'data', 'ai_log.jsonl');
const LJ_MAX_ROUNDS = 2;

/**
 * 函数名：lj_write_log
 * 功能：追加一条 JSONL 日志（时间、模型、轮次、耗时、错误明细）
 */
function lj_write_log(lj_entry) {
  try {
    fs.mkdirSync(path.dirname(LJ_LOG_FILE), { recursive: true });
    fs.appendFileSync(LJ_LOG_FILE, JSON.stringify(lj_entry) + '\n', 'utf8');
  } catch (lj_err) {
    console.error('写 ai_log 失败：' + lj_err.message);
  }
}

/**
 * 函数名：lj_run
 * 功能：执行一次完整的结构化生成（含重试与降级）
 * 参数：
 *   lj_imageBuffer —— 图片二进制
 *   lj_mime        —— 图片 MIME
 *   lj_options     —— { label: 用于日志的图片名, verbose: 是否打印提示词与原文 }
 * 返回：{ ok, degraded, data, model, rounds, errors, latencyMs }
 */
async function lj_run(lj_imageBuffer, lj_mime, lj_options) {
  const lj_opts = lj_options || {};
  const lj_start = Date.now();
  const lj_image_uri = 'data:' + (lj_mime || 'image/jpeg') + ';base64,' + lj_imageBuffer.toString('base64');

  let lj_errors = [];
  let lj_model = '';
  let lj_result = null;
  let lj_rounds = 0;

  for (let lj_round = 1; lj_round <= LJ_MAX_ROUNDS; lj_round++) {
    lj_rounds = lj_round;
    const lj_temperature = lj_round === 1 ? 0.2 : 0.1;
    const lj_prompt = lj_build_prompt(lj_errors);

    if (lj_opts.verbose !== false) {
      console.log('===== 第 ' + lj_round + ' 轮：发送给视觉模型的提示词 =====');
      console.log('模型：' + (process.env.LLM_MODEL || 'Qwen/Qwen3-VL-8B-Instruct') + '，温度：' + lj_temperature);
      console.log('图片：' + (lj_opts.label || 'image') + '（base64 已省略）');
      console.log(lj_prompt);
    }

    try {
      const lj_out = await lj_vision(lj_image_uri, lj_prompt, lj_temperature);
      lj_model = lj_out.model || lj_model;

      if (lj_opts.verbose !== false) {
        console.log('===== 第 ' + lj_round + ' 轮：模型返回的原始内容 =====');
        console.log(lj_out.text);
      }

      const lj_parsed = lj_extract_json(lj_out.text);
      const lj_checked = lj_validate(lj_parsed);

      if (lj_checked.ok) {
        lj_result = {
          ok: true,
          degraded: false,
          data: lj_checked.data,
          model: lj_model,
          rounds: lj_round,
          errors: [],
          warnings: lj_checked.warnings,
          latencyMs: Date.now() - lj_start
        };
        break;
      }

      lj_errors = lj_checked.errors;
      console.error('第 ' + lj_round + ' 轮校验未通过，错误 ' + lj_errors.length + ' 条：');
      lj_errors.forEach(function (lj_e) { console.error('  - ' + lj_e.path + '：' + lj_e.message); });
    } catch (lj_err) {
      lj_errors = [{ path: '$', message: lj_err.message, got: null }];
      console.error('第 ' + lj_round + ' 轮调用或解析失败：' + lj_err.message);
    }
  }

  if (!lj_result) {
    lj_result = {
      ok: false,
      degraded: true,
      data: lj_fallback(),
      model: lj_model,
      rounds: lj_rounds,
      errors: lj_errors,
      warnings: [],
      latencyMs: Date.now() - lj_start
    };
  }

  lj_write_log({
    time: new Date().toISOString(),
    image: lj_opts.label || '',
    model: lj_result.model,
    rounds: lj_result.rounds,
    ok: lj_result.ok,
    degraded: lj_result.degraded,
    latencyMs: lj_result.latencyMs,
    errorCount: lj_result.errors.length,
    errors: lj_result.errors.slice(0, 5),
    title: lj_result.data ? lj_result.data.title : '',
    confidence: lj_result.data ? lj_result.data.confidence : 0
  });

  return lj_result;
}

module.exports = { lj_run: lj_run, LJ_LOG_FILE: LJ_LOG_FILE };