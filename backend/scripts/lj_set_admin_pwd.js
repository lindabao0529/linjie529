/*
 * 学号：24001010529 姓名：林洁 时间：2026-12-08
 * 文件说明：修改后台管理员登录密码
 *           1) 只改 role = 1 的管理员账号，不动普通用户
 *           2) 哈希算法与 lj_userController 完全一致：scrypt$盐$哈希
 *           3) 账号保持不变，仅替换 password 字段
 * 运行方式：backend 目录下 node scripts/lj_set_admin_pwd.js 新密码
 *           不传参数时使用脚本内的默认新密码
 */
require('dotenv').config();
const crypto = require('crypto');
const lj_db = require('../utils/lj_db');

/* 管理员手机号（后台登录账号） */
const LJ_ADMIN_PHONE = '13800000000';

/* 新密码：优先取命令行参数，否则用默认值 */
const LJ_NEW_PWD = process.argv[2] || 'zzx1234';

/* 函数名：lj_hash_pwd
 * 功能：生成 scrypt$盐$哈希，与注册、登录校验保持同一套算法 */
function lj_hash_pwd(lj_pwd) {
  const lj_salt = crypto.randomBytes(16).toString('hex');
  const lj_hash = crypto.scryptSync(lj_pwd, lj_salt, 32).toString('hex');
  return 'scrypt$' + lj_salt + '$' + lj_hash;
}

(async function lj_main() {
  try {
    /* 先确认账号存在且是管理员 */
    const [lj_rows] = await lj_db.query(
      'SELECT id, nickname, phone, role FROM lj_user WHERE phone = ? LIMIT 1',
      [LJ_ADMIN_PHONE]
    );

    if (!lj_rows.length) {
      console.log('没有找到账号 ' + LJ_ADMIN_PHONE + '，请先执行 node scripts/lj_init_admin.js');
      process.exit(1);
    }
    if (Number(lj_rows[0].role) !== 1) {
      console.log('账号 ' + LJ_ADMIN_PHONE + ' 的 role 不是 1，拒绝修改');
      process.exit(1);
    }

    /* 只更新密码 */
    const [lj_res] = await lj_db.query(
      'UPDATE lj_user SET password = ? WHERE phone = ? AND role = 1',
      [lj_hash_pwd(LJ_NEW_PWD), LJ_ADMIN_PHONE]
    );

    console.log('影响行数：' + lj_res.affectedRows);
    console.log('管理员：' + lj_rows[0].nickname + '（id=' + lj_rows[0].id + '）');
    console.log('新密码：' + LJ_NEW_PWD);
    process.exit(0);
  } catch (lj_err) {
    console.error('修改失败：', lj_err.message);
    process.exit(1);
  }
})();