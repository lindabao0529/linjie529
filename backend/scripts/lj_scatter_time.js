/*
 * 学号：24001010529 姓名：林洁 时间：2026-12-08
 * 文件说明：把演示笔记的发布时间分散到最近 6 天
 *           目的：仪表盘的「近 7 日发布趋势」如果全部堆在同一天会成为一根竖线，
 *                 分散后折线才有正常的起伏，演示时更容易讲解
 *           说明：只调整 create_time，不动标题、图片等内容字段
 * 运行方式：backend 目录下 node scripts/lj_scatter_time.js
 */
require('dotenv').config();
const lj_db = require('../utils/lj_db');

(async () => {
  try {
    //按 id 顺序取出全部笔记，id 越小越早
    const [lj_rows] = await lj_db.query('SELECT id FROM lj_note ORDER BY id ASC');
    if (!lj_rows.length) {
      console.log('没有笔记，无需处理');
      process.exit(0);
    }

    //把笔记均匀铺到 D-6 到 D-0 这 7 天，每天的条数按顺序循环分配
    const lj_total = lj_rows.length;
    const lj_days = 7;
    let lj_done = 0;

    for (let lj_i = 0; lj_i < lj_total; lj_i++) {
      const lj_id = lj_rows[lj_i].id;
      //越靠后的笔记越新：第 i 条落在 (i / total * 6) 天前
      const lj_back = Math.round((lj_i / Math.max(1, lj_total - 1)) * (lj_days - 1));
      const lj_date = new Date();
      lj_date.setDate(lj_date.getDate() - (lj_days - 1 - lj_back));
      //同一天内错开小时，避免时间完全一样
      lj_date.setHours(9 + (lj_i % 9), (lj_i * 7) % 60, 0, 0);

      await lj_db.query('UPDATE lj_note SET create_time = ? WHERE id = ?', [lj_date, lj_id]);
      lj_done++;
    }

    console.log('已调整 ' + lj_done + ' 条笔记的发布时间');

    //输出每天的条数，方便核对
    const [lj_stat] = await lj_db.query(
      'SELECT DATE_FORMAT(create_time, "%Y-%m-%d") AS d, COUNT(*) AS c FROM lj_note ' +
      'GROUP BY d ORDER BY d'
    );
    console.log('分布：');
    lj_stat.forEach(r => console.log('  ' + r.d + '  ' + r.c + ' 条'));
    process.exit(0);
  } catch (lj_err) {
    console.error('调整失败：', lj_err.message);
    process.exit(1);
  }
})();