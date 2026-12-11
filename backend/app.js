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

// 页面与脚本不做强缓存：改完文件刷新即生效，避免浏览器拿旧副本
app.use((req, res, next) => {
  if (/\.(html|js)$/i.test(req.path) || req.path === '/') {
    res.setHeader('Cache-Control', 'no-cache, must-revalidate');
  }
  // 接口响应一律不缓存，保证每次请求都真的打到后端
  if (/^\/api\//.test(req.path)) {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
  }
  next();
});

app.use(express.static(path.join(__dirname, '..', 'frontend')));

// 根路径重定向到首页（首页位于 frontend/html 子目录）
app.get('/', (req, res) => {
  res.redirect('/html/index.html');
});

// 容错：目录重组前的老地址（/index.html、//index.html、/list.html 等）统一跳到 /html/ 下对应页面
// 避免浏览器收藏夹、历史记录里的旧链接直接报 "Cannot GET /index.html"
const LJ_PAGES = [
  'index', 'list', 'detail', 'search', 'publish', 'mine', 'message',
  'notice', 'settings', 'creator', 'favorites', 'login', 'login-phone',
  'register', 'about'
];
app.get(/^\/(.+\.html)$/, (req, res, next) => {
  // 先把重复斜杠折叠掉，再取文件名
  const lj_page = req.path.replace(/\/+/g, '/').replace(/^\//, '');
  if (lj_page.indexOf('/') !== -1) return next();          // 已经是 html/xxx.html，交给静态托管
  const lj_name = lj_page.replace(/\.html$/i, '');
  if (LJ_PAGES.indexOf(lj_name) === -1) return next();     // 不认识的页面，保持原有的 404
  res.redirect(302, '/html/' + lj_page);
});

// 提示词记录文件（项目根目录）：单独提供访问，答辩演示用；/backend 与 .env 拦截已在上一步处理
app.get('/linjie_prompt.md', (req, res) => {
  res.type('text/markdown; charset=utf-8');
  res.sendFile(path.join(__dirname, '..', 'linjie_prompt.md'));
});

// 所有接口挂在 /api 前缀下
app.use('/api', lj_routes);

module.exports = app;