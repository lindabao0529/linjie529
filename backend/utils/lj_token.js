/**
 * 姓名：林洁 | 学号：24001010529
 * 文件说明：登录令牌（token）签发与校验工具
 *           使用 Node 内置 crypto 的 HMAC-SHA256 签名，不依赖 jsonwebtoken 等第三方库
 *           令牌结构：base64url(payload).签名，payload 内含 id、nickname、exp
 */
const crypto = require('crypto');

// 签名密钥：优先读环境变量，未配置时用固定串兜底（课程项目可接受）
const LJ_SECRET = process.env.LJ_TOKEN_SECRET || 'lj_xhs_24001010529_token_secret';

// 有效期：7 天
const LJ_EXPIRE = 7 * 24 * 60 * 60 * 1000;

/**
 * 函数名：lj_sign
 * 功能：把用户信息签成 token
 * 参数：lj_payload 形如 { id: 1, nickname: 'xxx' }
 */
function lj_sign(lj_payload) {
  const lj_body = Buffer.from(JSON.stringify(Object.assign({}, lj_payload, {
    exp: Date.now() + LJ_EXPIRE
  }))).toString('base64url');

  const lj_sig = crypto.createHmac('sha256', LJ_SECRET).update(lj_body).digest('base64url');
  return lj_body + '.' + lj_sig;
}

/**
 * 函数名：lj_verify
 * 功能：校验 token 并返回载荷，非法或过期返回 null
 */
function lj_verify(lj_token) {
  if (typeof lj_token !== 'string' || lj_token.indexOf('.') === -1) return null;

  const lj_parts = lj_token.split('.');
  if (lj_parts.length !== 2) return null;

  const lj_expect = crypto.createHmac('sha256', LJ_SECRET).update(lj_parts[0]).digest('base64url');
  if (lj_expect !== lj_parts[1]) return null;

  try {
    const lj_p = JSON.parse(Buffer.from(lj_parts[0], 'base64url').toString('utf8'));
    if (!lj_p.exp || lj_p.exp < Date.now()) return null;
    return lj_p;
  } catch (lj_err) {
    return null;
  }
}

/**
 * 函数名：lj_auth
 * 功能：Express 中间件，从 Authorization 头或 token 字段取令牌，
 *       校验失败统一返回 { code: 401, msg: '未登录', data: null }
 */
function lj_auth(req, res, next) {
  const lj_header = req.headers.authorization || '';
  const lj_token = lj_header.replace(/^Bearer\s+/i, '') || req.headers.token || req.query.token || '';
  const lj_user = lj_verify(lj_token);

  if (!lj_user) {
    return res.status(401).json({ code: 401, msg: '未登录', data: null });
  }

  req.lj_user = lj_user;
  next();
}

module.exports = { lj_sign, lj_verify, lj_auth };