/**
 * 姓名：林洁 | 学号：24001010529
 * 文件说明：单次调用演示脚本——打印完整提示词与模型原始返回，供报告取证截图使用
 * 用法：cd backend 后执行 node scripts/lj_show.js [图片名，默认 note2.jpg]
 */
const fs = require('fs');
const path = require('path');
const { lj_run } = require('../utils/lj_pipeline');

const lj_name = process.argv[2] || 'note2.jpg';
const lj_file = path.join(__dirname, '..', '..', 'frontend', 'img', lj_name);

if (!fs.existsSync(lj_file)) {
  console.error('图片不存在：' + lj_file);
  process.exit(1);
}

const lj_ext = path.extname(lj_name).toLowerCase();
const lj_mime = lj_ext === '.png' ? 'image/png' : (lj_ext === '.webp' ? 'image/webp' : 'image/jpeg');

lj_run(fs.readFileSync(lj_file), lj_mime, { label: lj_name })
  .then(function (r) {
    console.log('');
    console.log('===== 本次结果 =====');
    console.log('是否通过：' + (r.ok ? '是' : '否（已兜底降级，需人工复核）'));
    console.log('轮次：' + r.rounds + '，耗时：' + (r.latencyMs / 1000).toFixed(1) + 's');
  })
  .catch(function (e) {
    console.error('调用失败：' + e.message);
  });