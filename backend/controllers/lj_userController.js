/**
 * 姓名：林洁 | 学号：24001010529
 * 文件说明：用户控制器——注册 / 登录
 *           密码使用 crypto.scrypt 加盐哈希存储，数据库中不出现明文
 */
const crypto = require('crypto');
const lj_db = require('../utils/lj_db');
const { lj_sign } = require('../utils/lj_token');

// 手机号：11 位，1 开头，第二位 3-9
const LJ_PHONE_REG = /^1[3-9]\d{9}$/;
// 密码：8-20 位，必须同时含字母和数字
const LJ_PWD_REG = /^(?=.*[A-Za-z])(?=.*\d).{8,20}$/;
// 课程演示用固定短信验证码（未接入短信服务商）
const LJ_SMS_DEMO_CODE = '123456';

/**
 * 函数名：lj_hash_pwd
 * 功能：生成密码哈希，存储格式 scrypt$盐$哈希
 */
function lj_hash_pwd(lj_pwd) {
  const lj_salt = crypto.randomBytes(16).toString('hex');
  const lj_hash = crypto.scryptSync(lj_pwd, lj_salt, 32).toString('hex');
  return 'scrypt$' + lj_salt + '$' + lj_hash;
}

/**
 * 函数名：lj_check_pwd
 * 功能：比对明文密码与数据库中的哈希，使用 timingSafeEqual 防止时序攻击
 */
function lj_check_pwd(lj_pwd, lj_saved) {
  const lj_parts = String(lj_saved || '').split('$');
  if (lj_parts.length !== 3 || lj_parts[0] !== 'scrypt') return false;

  const lj_hash = crypto.scryptSync(lj_pwd, lj_parts[1], 32);
  const lj_saved_buf = Buffer.from(lj_parts[2], 'hex');

  if (lj_hash.length !== lj_saved_buf.length) return false;
  return crypto.timingSafeEqual(lj_hash, lj_saved_buf);
}

/**
 * 接口：POST /api/lj_user/register
 * 参数（JSON）：lj_phone、lj_password、lj_nickname、lj_code（短信验证码，课程演示校验 6 位数字）
 * 功能：校验唯一性后写库，返回 token 与用户信息，注册即登录
 */
exports.lj_register = async (req, res) => {
  try {
    const lj_phone = String(req.body.lj_phone || '').trim();
    const lj_password = String(req.body.lj_password || '');
    const lj_nickname = String(req.body.lj_nickname || '').trim();
    const lj_code = String(req.body.lj_code || '').trim();

    if (!LJ_PHONE_REG.test(lj_phone)) {
      return res.json({ code: 1, msg: '手机号格式不正确', data: null });
    }
    if (!/^\d{6}$/.test(lj_code)) {
      return res.json({ code: 1, msg: '短信验证码需为 6 位数字', data: null });
    }
    if (!LJ_PWD_REG.test(lj_password)) {
      return res.json({ code: 1, msg: '密码需 8-20 位，且必须同时包含字母和数字', data: null });
    }
    if (!lj_nickname || lj_nickname.length > 16) {
      return res.json({ code: 1, msg: '昵称需为 1-16 个字符', data: null });
    }

    // 唯一性：手机号不能重复注册
    const [lj_same_phone] = await lj_db.query('SELECT id FROM lj_user WHERE phone = ? LIMIT 1', [lj_phone]);
    if (lj_same_phone.length) {
      return res.json({ code: 1, msg: '该手机号已注册，请直接登录', data: null });
    }

    // 唯一性：昵称不能重复
    const [lj_same_name] = await lj_db.query('SELECT id FROM lj_user WHERE nickname = ? LIMIT 1', [lj_nickname]);
    if (lj_same_name.length) {
      return res.json({ code: 1, msg: '昵称已被占用，换一个试试', data: null });
    }

    const lj_avatar = './img/avatar1.jpg';
    const [lj_result] = await lj_db.query(
      'INSERT INTO lj_user (nickname, avatar, phone, password) VALUES (?, ?, ?, ?)',
      [lj_nickname, lj_avatar, lj_phone, lj_hash_pwd(lj_password)]
    );

    const lj_id = lj_result.insertId;
    const lj_token = lj_sign({ id: lj_id, nickname: lj_nickname });

    console.log('新用户注册成功：#' + lj_id + ' ' + lj_nickname + '（' + lj_phone + '）');

    res.json({
      code: 0,
      msg: '注册成功',
      data: { id: lj_id, nickname: lj_nickname, avatar: lj_avatar, token: lj_token }
    });
  } catch (lj_err) {
    console.error('注册失败：', lj_err.message);
    // 表结构未升级时给出明确提示，方便定位
    if (lj_err.code === 'ER_BAD_FIELD_ERROR') {
      return res.json({ code: 1, msg: '数据库缺少 phone / password 字段，请先执行升级 SQL', data: null });
    }
    res.json({ code: 1, msg: '注册失败：' + lj_err.message, data: null });
  }
};

/**
 * 接口：POST /api/lj_user/login
 * 参数（JSON）：lj_phone、lj_password
 * 功能：校验手机号与密码，成功返回 token
 */
exports.lj_login = async (req, res) => {
  try {
    const lj_phone = String(req.body.lj_phone || '').trim();
    const lj_password = String(req.body.lj_password || '');

    if (!LJ_PHONE_REG.test(lj_phone)) {
      return res.json({ code: 1, msg: '手机号格式不正确', data: null });
    }
    if (!lj_password) {
      return res.json({ code: 1, msg: '请输入密码', data: null });
    }

    const [lj_rows] = await lj_db.query(
      'SELECT id, nickname, avatar, password FROM lj_user WHERE phone = ? LIMIT 1',
      [lj_phone]
    );

    if (!lj_rows.length) {
      return res.json({ code: 1, msg: '该手机号尚未注册', data: null });
    }

    const lj_row = lj_rows[0];
    if (!lj_check_pwd(lj_password, lj_row.password)) {
      return res.json({ code: 1, msg: '密码不正确', data: null });
    }

    const lj_token = lj_sign({ id: lj_row.id, nickname: lj_row.nickname });

    res.json({
      code: 0,
      msg: '登录成功',
      data: { id: lj_row.id, nickname: lj_row.nickname, avatar: lj_row.avatar, token: lj_token }
    });
  } catch (lj_err) {
    console.error('登录失败：', lj_err.message);
    if (lj_err.code === 'ER_BAD_FIELD_ERROR') {
      return res.json({ code: 1, msg: '数据库缺少 phone / password 字段，请先执行升级 SQL', data: null });
    }
    res.json({ code: 1, msg: '登录失败：' + lj_err.message, data: null });
  }
};

/**
 * 接口：POST /api/lj_user/login_sms
 * 参数（JSON）：lj_phone、lj_code
 * 功能：验证码登录。课程项目未接入短信服务商，验证码固定为 123456，
 *       报告中须说明这是演示实现，真实项目应改为服务端下发并校验一次性验证码
 */
exports.lj_login_sms = async (req, res) => {
  try {
    const lj_phone = String(req.body.lj_phone || '').trim();
    const lj_code = String(req.body.lj_code || '').trim();

    if (!LJ_PHONE_REG.test(lj_phone)) {
      return res.json({ code: 1, msg: '手机号格式不正确', data: null });
    }
    if (!/^\d{6}$/.test(lj_code)) {
      return res.json({ code: 1, msg: '请输入 6 位验证码', data: null });
    }
    if (lj_code !== LJ_SMS_DEMO_CODE) {
      return res.json({ code: 1, msg: '验证码不正确（课程演示固定为 123456）', data: null });
    }

    const [lj_rows] = await lj_db.query(
      'SELECT id, nickname, avatar FROM lj_user WHERE phone = ? LIMIT 1',
      [lj_phone]
    );

    if (!lj_rows.length) {
      return res.json({ code: 1, msg: '该手机号尚未注册，请先注册', data: null });
    }

    const lj_row = lj_rows[0];
    const lj_token = lj_sign({ id: lj_row.id, nickname: lj_row.nickname });

    console.log('验证码登录成功：#' + lj_row.id + ' ' + lj_row.nickname);

    res.json({
      code: 0,
      msg: '登录成功',
      data: { id: lj_row.id, nickname: lj_row.nickname, avatar: lj_row.avatar, token: lj_token }
    });
  } catch (lj_err) {
    console.error('验证码登录失败：', lj_err.message);
    if (lj_err.code === 'ER_BAD_FIELD_ERROR') {
      return res.json({ code: 1, msg: '数据库缺少 phone / password 字段，请先执行升级 SQL', data: null });
    }
    res.json({ code: 1, msg: '登录失败：' + lj_err.message, data: null });
  }
};

exports.lj_hash_pwd = lj_hash_pwd;
exports.lj_check_pwd = lj_check_pwd;