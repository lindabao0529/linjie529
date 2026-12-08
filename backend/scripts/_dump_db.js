// 临时脚本：导出三张表的结构与前 6 行数据，用于报告截图
// 学号：24001010529 姓名：林洁 时间：2026-12-08
require('dotenv').config({ path: 'D:/GJWLSJ/xhs/backend/.env' });
const mysql = require('mysql2/promise');

(async () => {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST, port: +process.env.DB_PORT,
    user: process.env.DB_USER, password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  });
  const out = {};
  for (const t of ['lj_note', 'lj_user', 'lj_comment']) {
    const [cols] = await conn.query(`SHOW FULL COLUMNS FROM ${t}`);
    const [rows] = await conn.query(`SELECT * FROM ${t} ORDER BY id DESC LIMIT 6`);
    const [[cnt]] = await conn.query(`SELECT COUNT(*) AS c FROM ${t}`);
    out[t] = {
      count: cnt.c,
      columns: cols.map((c) => ({ Field: c.Field, Type: c.Type, Null: c.Null, Key: c.Key, Comment: c.Comment })),
      rows: rows.map((r) => {
        const o = {};
        for (const k of Object.keys(r)) {
          let v = r[k];
          if (v instanceof Date) v = v.toISOString().slice(0, 19).replace('T', ' ');
          if (typeof v === 'string' && v.length > 60) v = v.slice(0, 60) + '…';
          o[k] = v;
        }
        return o;
      }),
    };
  }
  require('fs').writeFileSync('D:/GJWLSJ/xhs/docs/_db.json', JSON.stringify(out, null, 2), 'utf8');
  console.log('done', Object.keys(out).map((k) => k + ':' + out[k].count).join(' '));
  await conn.end();
})().catch((e) => { console.error(e.message); process.exit(1); });