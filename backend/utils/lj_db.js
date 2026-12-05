/**
 * 姓名：林洁 | 学号：24001010529
 * 文件说明：MySQL 8.0 连接池（mysql2/promise），
 *           连接参数全部来自 backend/.env，不在代码中硬编码密钥
 */
const mysql = require('mysql2/promise');

const lj_pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'xhs_llm',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: 'utf8mb4_unicode_ci',
  timezone: '+08:00'
});

module.exports = lj_pool;
