/**
 * 姓名：林洁 | 学号：24001010529
 * 文件说明：公共 AI 客户端——封装硅基流动 OpenAI 兼容 chat/completions 调用，
 *           API Key 只从 .env 读取，前端永远接触不到；
 *           提供 40 秒超时与 429 限流递增重试（最多 3 次）
 */
require('dotenv').config();

const LJ_BASE = process.env.LLM_BASE_URL || 'https://api.siliconflow.cn/v1';
const LJ_KEY = process.env.LLM_API_KEY;
const LJ_VISION_MODEL = process.env.LLM_MODEL || 'Qwen/Qwen3-VL-8B-Instruct';

/**
 * 函数名：lj_chat_once
 * 功能：发起一次 chat/completions 请求，40 秒后自动中断
 */
function lj_chat_once(lj_body) {
  const lj_controller = new AbortController();
  const lj_timer = setTimeout(() => lj_controller.abort(), 40000);
  return fetch(LJ_BASE + '/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + LJ_KEY
    },
    body: JSON.stringify(lj_body),
    signal: lj_controller.signal
  }).finally(() => clearTimeout(lj_timer));
}

/**
 * 函数名：lj_vision
 * 功能：传入图片 dataURI 与提示词，返回模型原始文本；
 *       429 限流按 2s / 4s 递增等待重试，超时或网络错误抛出
 */
async function lj_vision(lj_data_uri, lj_prompt, lj_temperature) {
  const lj_body = {
    model: LJ_VISION_MODEL,
    temperature: typeof lj_temperature === 'number' ? lj_temperature : 0.3,
    max_tokens: 1024,
    messages: [
      {
        role: 'user',
        content: [
          { type: 'image_url', image_url: { url: lj_data_uri } },
          { type: 'text', text: lj_prompt }
        ]
      }
    ]
  };

  for (let lj_attempt = 1; lj_attempt <= 3; lj_attempt++) {
    try {
      const lj_resp = await lj_chat_once(lj_body);

      if (lj_resp.status === 429) {
        console.error('视觉模型限流（第 ' + lj_attempt + ' 次尝试）');
        if (lj_attempt < 3) {
          await new Promise(function (r) { setTimeout(r, lj_attempt * 2000); });
          continue;
        }
        throw new Error('当前生成人数较多，请稍后再试');
      }

      const lj_result = await lj_resp.json();

      if (!lj_resp.ok || !lj_result.choices || !lj_result.choices[0]) {
        console.error('视觉模型返回异常：', JSON.stringify(lj_result).slice(0, 500));
        throw new Error('AI 服务返回异常：' + (lj_result.message || lj_resp.status));
      }

      const lj_msg = lj_result.choices[0].message;
      const lj_text = (lj_msg.content && lj_msg.content.trim()) || lj_msg.reasoning_content || '';
      if (!lj_text) throw new Error('AI 没有返回内容');

      console.log('AI 生成成功（模型：' + lj_result.model + '），文本长度 ' + lj_text.length);
      return { text: lj_text, model: lj_result.model };
    } catch (lj_err) {
      console.error('调用视觉模型失败（第 ' + lj_attempt + ' 次尝试）：', lj_err.message);
      if (lj_err.name === 'AbortError') throw new Error('AI 响应超时，请稍后再试');
      if (lj_attempt < 3) continue;
      throw lj_err;
    }
  }
}

/**
 * 函数名：lj_extract_json
 * 功能：从模型回复中抠出 JSON——去掉代码块围栏，
 *       按第一个 { 到最后一个 } 截取，再解析
 */
function lj_extract_json(lj_text) {
  let lj_clean = String(lj_text).trim();
  lj_clean = lj_clean.replace(/^```(json)?/i, '').replace(/```$/, '').trim();
  const lj_start = lj_clean.indexOf('{');
  const lj_end = lj_clean.lastIndexOf('}');
  if (lj_start === -1 || lj_end === -1) throw new Error('回复中没有 JSON');
  return JSON.parse(lj_clean.slice(lj_start, lj_end + 1));
}

module.exports = { lj_vision: lj_vision, lj_extract_json: lj_extract_json, LJ_VISION_MODEL: LJ_VISION_MODEL };