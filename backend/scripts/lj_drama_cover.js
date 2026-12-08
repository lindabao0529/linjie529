/*
 * 学号：24001010529 姓名：林洁 时间：2026-12-08
 * 文件说明：把短剧频道的三条演示数据封面换成新生成的竖版剧照
 * 运行方式：backend 目录下 node scripts/lj_drama_cover.js
 */
require('dotenv').config();
const lj_db = require('../utils/lj_db');

const LJ_MAP = {
  '春风别后': './img/lj_drama1.jpg',
  '长夜微光': './img/lj_drama2.jpg',
  '山茶花开时': './img/lj_drama3.jpg'
};

(async () => {
  try {
    for (const lj_title of Object.keys(LJ_MAP)) {
      const [lj_res] = await lj_db.query(
        'UPDATE lj_note SET img = ? WHERE title = ?',
        [LJ_MAP[lj_title], lj_title]
      );
      console.log(lj_title + ' → ' + LJ_MAP[lj_title] + '（更新 ' + lj_res.affectedRows + ' 行）');
    }

    const [lj_rows] = await lj_db.query(
      "SELECT id, title, img FROM lj_note WHERE category = '短剧' ORDER BY id"
    );
    console.log('\n短剧频道当前数据：');
    lj_rows.forEach(r => console.log('  ' + r.id + ' ' + r.title + ' ← ' + r.img));
    process.exit(0);
  } catch (lj_err) {
    console.error('更新失败：', lj_err.message);
    process.exit(1);
  }
})();