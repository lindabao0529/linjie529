/**
 * 姓名：林洁 | 学号：24001010529
 * 文件说明：Express 应用入口，挂载中间件、托管前端静态资源、注册 /api 路由
 */
const express = require('express');
const cors = require('cors');
const path = require('path');
const lj_routes = require('./routes/lj_routes');

const app = express();

// 课程作业：开放全部跨域
app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

// 安全：禁止通过静态资源访问 backend 目录与 .env
app.use((req, res, next) => {
  if (/^\/backend(\/|$)/i.test(req.path) || /\.env/i.test(req.path)) {
    return res.status(403).json({ code: 403, msg: '禁止访问', data: null });
  }
  next();
});

// 托管前端静态资源（frontend 目录）与用户上传图片（backend/data/uploads → /uploads/xxx.jpg）
// 页面在 frontend/html、样式在 frontend/css、脚本在 frontend/js，均由本静态托管提供服务
app.use('/uploads', express.static(path.join(__dirname, 'data', 'uploads')));
app.use(express.static(path.join(__dirname, '..', 'frontend')));

// 根路径重定向到首页（首页位于 frontend/html 子目录）
app.get('/', (req, res) => {
  res.redirect('/html/index.html');
});

// 提示词记录文件（项目根目录）：单独提供访问，答辩演示用；/backend 与 .env 拦截已在上一步处理
app.get('/linjie_prompt.md', (req, res) => {
  res.type('text/markdown; charset=utf-8');
  res.sendFile(path.join(__dirname, '..', 'linjie_prompt.md'));
});

// 所有接口挂在 /api 前缀下
app.use('/api', lj_routes);

module.exports = app;