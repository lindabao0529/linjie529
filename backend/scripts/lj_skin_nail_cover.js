/*
 * 学号：24001010529 姓名：林洁 时间：2026-12-08
 * 文件说明：把「护肤 / 美甲」频道的配图换成新生成的无文字图片
 *           原图（perfume.jpg / eyeshadow.jpg 等）是带促销文字的广告图，
 *           指导书要求不得使用带文字的图片充当页面配图，故替换
 * 运行方式：backend 目录下 node scripts/lj_skin_nail_cover.js
 */
require('dotenv').config();
const lj_db = require('../utils/lj_db');

const LJ_MAP = {
  '油皮换季维稳清单': './img/lj_skin1.jpg',
  '早 C 晚 A 一个月记录': './img/lj_skin2.jpg',
  '短甲也能做的猫眼': './img/lj_nail1.jpg',
  '秋冬显白奶茶色': './img/lj_nail2.jpg'
};

(async () => {
  try {
    for (const lj_title of Object.keys(LJ_MAP)) {
      const [lj_res] = await lj_db.query(
        'UPDATE lj_note SET img = ? WHERE title = ?',
        [LJ_MAP[lj_title], lj_title]
      );
      console.log(lj_title + ' → ' + LJ_MAP[lj_title] + '（' + lj_res.affectedRows + ' 行）');
    }

    const [lj_rows] = await lj_db.query(
      "SELECT id, category, title, img FROM lj_note WHERE category IN ('护肤','美甲') ORDER BY category, id"
    );
    console.log('\n护肤 / 美甲当前数据：');
    lj_rows.forEach(r => console.log('  ' + r.id + ' [' + r.category + '] ' + r.title + ' ← ' + r.img));
    process.exit(0);
  } catch (lj_err) {
    console.error('更新失败：', lj_err.message);
    process.exit(1);
  }
})();