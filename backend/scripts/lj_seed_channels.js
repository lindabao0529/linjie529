/*
 * 学号：24001010529 姓名：林洁 时间：2026-12-08
 * 文件说明：为首页补全「视频 / 直播 / 短剧 / 护肤 / 美甲」五个频道的演示数据
 *           只做插入，不改动已有 10 条笔记；执行前会检查标题是否已存在，避免重复插入
 * 运行方式：模块目录下 node scripts/lj_seed_channels.js
 */
require('dotenv').config();
const lj_db = require('../utils/lj_db');

const LJ_SEED = [
  // ===== 视频频道：卡片右上角播放图标 =====
  { title: 'pov：当我试着用备忘录拍照', img: './img/lashes.jpg', category: '视频', tags: ['视频', '00:12'], user: 2 },
  { title: '大连海边日落，10 秒看完', img: './img/header_bg.jpg', category: '视频', tags: ['视频', '00:28'], user: 3 },
  { title: '手冲咖啡入门，三步就会', img: './img/3.jpg', category: '视频', tags: ['视频', '01:05'], user: 4 },

  // ===== 直播频道：左上角「直播中」，底部显示在看人数 =====
  { title: '苹果备用机大甩卖', img: './img/4.jpg', category: '直播', tags: ['直播', '126'], user: 2 },
  { title: '双十二 ccd 直降 80', img: './img/5.jpg', category: '直播', tags: ['直播', '52'], user: 5 },
  { title: '年终大促现场，手慢无', img: './img/2.jpg', category: '直播', tags: ['直播', '14'], user: 3 },

  // ===== 短剧频道：标题下显示「全 xx 集｜xx 万播放」 =====
  { title: '春风别后', img: './img/1.jpg', category: '短剧', tags: ['短剧', '全56集', '47万播放'], user: 2 },
  { title: '长夜微光', img: './img/6.jpg', category: '短剧', tags: ['短剧', '全100集', '329万播放'], user: 4 },
  { title: '山茶花开时', img: './img/3.jpg', category: '短剧', tags: ['短剧', '全44集', '877万播放'], user: 5 },

  // ===== 护肤 / 美甲频道 =====
  { title: '油皮换季维稳清单', img: './img/perfume.jpg', category: '护肤', tags: ['护肤', '换季'], user: 3 },
  { title: '早 C 晚 A 一个月记录', img: './img/eyeshadow.jpg', category: '护肤', tags: ['护肤', '成分'], user: 2 },
  { title: '短甲也能做的猫眼', img: './img/note4.jpg', category: '美甲', tags: ['美甲', '猫眼'], user: 4 },
  { title: '秋冬显白奶茶色', img: './img/lashes.jpg', category: '美甲', tags: ['美甲', '显白'], user: 5 }
];

(async () => {
  try {
    let lj_added = 0;
    let lj_skip = 0;

    for (const lj_item of LJ_SEED) {
      // 标题已存在就跳过，保证脚本可以重复执行而不会插重复数据
      const [lj_old] = await lj_db.query('SELECT id FROM lj_note WHERE title = ? LIMIT 1', [lj_item.title]);
      if (lj_old.length) {
        console.log('跳过（已存在）：' + lj_item.title);
        lj_skip++;
        continue;
      }
      await lj_db.query(
        'INSERT INTO lj_note (user_id, title, content, img, tags, category, ocr_text, confidence, need_review) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          lj_item.user,
          lj_item.title,
          lj_item.title + '（演示数据：' + lj_item.category + '频道）',
          lj_item.img,
          JSON.stringify(lj_item.tags),
          lj_item.category,
          '',
          0,
          0
        ]
      );
      console.log('已插入：' + lj_item.category + ' / ' + lj_item.title);
      lj_added++;
    }

    const [lj_stat] = await lj_db.query('SELECT category, COUNT(*) c FROM lj_note GROUP BY category ORDER BY c DESC');
    console.log('\n插入 ' + lj_added + ' 条，跳过 ' + lj_skip + ' 条');
    console.log('当前各分类数量：');
    lj_stat.forEach(r => console.log('  ' + r.category + '：' + r.c + ' 条'));

    process.exit(0);
  } catch (lj_err) {
    console.error('插入失败：', lj_err.message);
    process.exit(1);
  }
})();