/*
 * 学号：24001010529 姓名：林洁 时间：2026-12-08
 * 文件说明：单个标题的修正（视频频道的配图与文案对齐）
 * 运行方式：backend 目录下 node scripts/lj_fix_title.js
 */
require('dotenv').config();
const lj_db = require('../utils/lj_db');

(async () => {
  try {
    const [lj_res] = await lj_db.query(
      'UPDATE lj_note SET title = ?, content = ? WHERE title = ?',
      ['夜色古镇，4K 延时', '夜色古镇，4K 延时（演示数据）', '起飞瞬间，4K 直出']
    );
    console.log('更新行数：' + lj_res.affectedRows);
    process.exit(0);
  } catch (lj_err) {
    console.error('更新失败：', lj_err.message);
    process.exit(1);
  }
})();