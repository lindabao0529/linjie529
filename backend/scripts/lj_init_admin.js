/*
 * 学号：24001010529 姓名：林洁 时间：2026-12-08
 * 文件说明：后台管理初始化脚本
 *           1) 给 lj_user 增加 role 字段（0 普通用户 / 1 管理员）
 *           2) 创建第三个数据实体表 lj_comment（笔记评论）
 *           3) 写入演示管理员账号，供后台登录页使用
 *           4) 给已有笔记补一批演示评论，便于后台列表与分页演示
 * 运行方式：backend 目录下 node scripts/lj_init_admin.js
 *           脚本可重复执行，已存在的字段 / 表 / 账号会跳过
 */
require('dotenv').config();
const crypto = require('crypto');
const lj_db = require('../utils/lj_db');

//密码哈希，与 lj_userController 保持一致：scrypt$盐$哈希
function lj_hash_pwd(lj_pwd) {
  const lj_salt = crypto.randomBytes(16).toString('hex');
  const lj_hash = crypto.scryptSync(lj_pwd, lj_salt, 32).toString('hex');
  return 'scrypt$' + lj_salt + '$' + lj_hash;
}

//演示管理员账号
const LJ_ADMIN_PHONE = '13800000000';
const LJ_ADMIN_PWD = 'zzx1234';
const LJ_ADMIN_NAME = '管理员林洁';

//演示评论文案
const LJ_COMMENTS = [
  '这个真的有用，已收藏',
  '求链接，姐妹',
  '太真实了，我也是这样',
  '拍得好有氛围感',
  '按这个方法试了一周，确实有变化',
  '请问是在哪家店做的呀',
  '学到了，谢谢博主',
  '第一张图也太好看了吧'
];

(async () => {
  try {
    // ===== 1. lj_user 增加 role 字段 =====
    const [lj_cols] = await lj_db.query(
      "SHOW COLUMNS FROM lj_user LIKE 'role'"
    );
    if (lj_cols.length === 0) {
      await lj_db.query('ALTER TABLE lj_user ADD COLUMN role TINYINT NOT NULL DEFAULT 0');
      console.log('已为 lj_user 增加 role 字段');
    } else {
      console.log('lj_user.role 已存在，跳过');
    }

    // ===== 2. 创建评论表 lj_comment =====
    await lj_db.query(
      'CREATE TABLE IF NOT EXISTS lj_comment (' +
      '  id INT AUTO_INCREMENT PRIMARY KEY,' +
      '  note_id INT NOT NULL,' +
      '  user_id INT NOT NULL,' +
      '  content VARCHAR(500) NOT NULL,' +
      '  like_num INT NOT NULL DEFAULT 0,' +
      '  create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,' +
      '  KEY lj_idx_note (note_id),' +
      '  KEY lj_idx_user (user_id)' +
      ') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4'
    );
    console.log('已确保 lj_comment 表存在');

    // ===== 3. 演示管理员账号 =====
    const [lj_exist] = await lj_db.query(
      'SELECT id FROM lj_user WHERE phone = ? LIMIT 1',
      [LJ_ADMIN_PHONE]
    );
    if (lj_exist.length === 0) {
      await lj_db.query(
        'INSERT INTO lj_user (nickname, avatar, phone, password, role) VALUES (?, ?, ?, ?, 1)',
        [LJ_ADMIN_NAME, './img/avatar_mine.jpg', LJ_ADMIN_PHONE, lj_hash_pwd(LJ_ADMIN_PWD)]
      );
      console.log('已创建管理员账号：' + LJ_ADMIN_PHONE + ' / ' + LJ_ADMIN_PWD);
    } else {
      //存在就把 role 提上去，保证能进后台
      await lj_db.query('UPDATE lj_user SET role = 1 WHERE phone = ?', [LJ_ADMIN_PHONE]);
      console.log('管理员账号已存在，已确认 role = 1');
    }

    // ===== 4. 演示评论 =====
    const [lj_count] = await lj_db.query('SELECT COUNT(*) AS c FROM lj_comment');
    if (lj_count[0].c > 0) {
      console.log('lj_comment 已有 ' + lj_count[0].c + ' 条数据，跳过种子');
    } else {
      const [lj_notes] = await lj_db.query('SELECT id, user_id FROM lj_note ORDER BY id LIMIT 8');
      const [lj_users] = await lj_db.query('SELECT id FROM lj_user ORDER BY id LIMIT 4');
      if (!lj_notes.length || !lj_users.length) {
        console.log('笔记或用户为空，跳过评论种子');
      } else {
        let lj_n = 0;
        for (let lj_i = 0; lj_i < LJ_COMMENTS.length; lj_i++) {
          const lj_note = lj_notes[lj_i % lj_notes.length];
          const lj_user = lj_users[lj_i % lj_users.length];
          await lj_db.query(
            'INSERT INTO lj_comment (note_id, user_id, content, like_num) VALUES (?, ?, ?, ?)',
            [lj_note.id, lj_user.id, LJ_COMMENTS[lj_i], (lj_i * 37 + 12) % 260]
          );
          lj_n++;
        }
        console.log('已插入 ' + lj_n + ' 条演示评论');
      }
    }

    // ===== 收尾统计 =====
    const [lj_t] = await lj_db.query('SELECT COUNT(*) AS c FROM lj_note');
    const [lj_u] = await lj_db.query('SELECT COUNT(*) AS c FROM lj_user');
    const [lj_c] = await lj_db.query('SELECT COUNT(*) AS c FROM lj_comment');
    console.log('\n当前数据量：笔记 ' + lj_t[0].c + ' 条，用户 ' + lj_u[0].c + ' 个，评论 ' + lj_c[0].c + ' 条');
    process.exit(0);
  } catch (lj_err) {
    console.error('初始化失败：', lj_err.message);
    process.exit(1);
  }
})();