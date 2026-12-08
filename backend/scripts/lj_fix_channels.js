/*
 * 学号：24001010529 姓名：林洁 时间：2026-12-08
 * 文件说明：修正「视频 / 直播」频道演示数据的标题与配图对应关系
 *           按标题定位后更新，不新增记录
 * 运行方式：backend 目录下 node scripts/lj_fix_channels.js
 */
require('dotenv').config();
const lj_db = require('../utils/lj_db');

// [原标题, 新标题, 新图片, 新标签]
const LJ_FIX = [
  ['pov：当我试着用备忘录拍照', '睫毛这样贴，10 秒就搞定', './img/lashes.jpg', ['视频', '00:12']],
  ['大连海边日落，10 秒看完', '起飞瞬间，4K 直出', './img/3.jpg', ['视频', '00:28']],
  ['手冲咖啡入门，三步就会', '海岛清晨，3 分钟看完', './img/1.jpg', ['视频', '01:05']],

  ['苹果备用机大甩卖', '海滨小城夜市直播', './img/5.jpg', ['直播', '126']],
  ['双十二 ccd 直降 80', '机票捡漏，特价直飞', './img/2.jpg', ['直播', '52']],
  ['年终大促现场，手慢无', '海边日落，一起来看', './img/6.jpg', ['直播', '14']]
];

(async () => {
  try {
    for (const [lj_old, lj_new, lj_img, lj_tags] of LJ_FIX) {
      const [lj_res] = await lj_db.query(
        'UPDATE lj_note SET title = ?, img = ?, tags = ?, content = ? WHERE title = ?',
        [lj_new, lj_img, JSON.stringify(lj_tags), lj_new + '（演示数据）', lj_old]
      );
      console.log((lj_res.affectedRows ? '已更新：' : '未找到：') + lj_old + ' → ' + lj_new);
    }

    const [lj_rows] = await lj_db.query(
      "SELECT id, category, title, img FROM lj_note WHERE category IN ('视频','直播','短剧') ORDER BY category, id"
    );
    console.log('\n当前三类频道数据：');
    lj_rows.forEach(r => console.log('  ' + r.id + ' [' + r.category + '] ' + r.title + '  ←  ' + r.img));
    process.exit(0);
  } catch (lj_err) {
    console.error('更新失败：', lj_err.message);
    process.exit(1);
  }
})();