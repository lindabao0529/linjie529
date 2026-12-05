/**
 * 姓名：林洁 | 学号：24001010529
 * 文件说明：服务启动文件，端口 8325（统一约定，与课程其他项目区分）
 */
require('dotenv').config();
const app = require('./app');

const PORT = process.env.XHS_PORT || 8325;

app.listen(PORT, () => {
  console.log(`仿小红书后端已启动：http://localhost:${PORT}`);
  console.log(`发布页：http://localhost:${PORT}/publish.html`);
});