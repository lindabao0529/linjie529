/**
 * 姓名：林洁 | 学号：24001010529
 * 文件说明：静态演示模式启动脚本
 *           只托管前端页面（html/css/js/img），不挂载任何业务接口。
 *           用途：演示「接口不可用时，页面结构与样式照常展示，数据由前端本地兜底」
 *           启动：node server_static.js        （端口与正式服务一致，都是 8529）
 *           注意：与 server.js 不能同时启动，会抢同一个端口。
 */
const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(cors());

// 托管前端静态资源（frontend 目录）
app.use('/uploads', express.static(path.join(__dirname, 'data', 'uploads')));

// 页面与脚本不做强缓存：改完文件刷新即生效，避免浏览器拿旧副本
app.use((req, res, next) => {
  if (/\.(html|js)$/i.test(req.path) || req.path === '/') {
    res.setHeader('Cache-Control', 'no-cache, must-revalidate');
  }
  next();
});

app.use(express.static(path.join(__dirname, '..', 'frontend')));

// 根路径重定向到首页
app.get('/', (req, res) => {
  res.redirect('/html/index.html');
});

// 老地址容错：/index.html、//index.html 等统一跳到 /html/ 下
const LJ_PAGES = [
  'index', 'list', 'detail', 'search', 'publish', 'mine', 'message',
  'notice', 'settings', 'creator', 'favorites', 'login', 'login-phone',
  'register', 'about'
];
app.get(/^\/(.+\.html)$/, (req, res, next) => {
  const lj_page = req.path.replace(/\/+/g, '/').replace(/^\//, '');
  if (lj_page.indexOf('/') !== -1) return next();
  const lj_name = lj_page.replace(/\.html$/i, '');
  if (LJ_PAGES.indexOf(lj_name) === -1) return next();
  res.redirect(302, '/html/' + lj_page);
});

// 接口位置：本模式不做业务处理，统一回 200 + code:503，
// 前端据 code 走本地兜底数据。这里不用 404，是因为浏览器会把 404 请求记成红色报错，
// 演示时控制台会一片红，看起来像程序出错
app.use('/api', (req, res) => {
  /*接口响应一律不缓存：否则浏览器会拿以前的成功响应顶替，看起来像接口还是通的*/
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.status(200).json({
    code: 503,
    msg: '静态演示模式：接口未启用，前端使用本地示例数据',
    data: null
  });
});

const LJ_PORT = process.env.XHS_PORT || 8529;
app.listen(LJ_PORT, () => {
  console.log('==============================================');
  console.log('静态演示模式已启动：http://localhost:' + LJ_PORT + '/');
  console.log('仅托管页面，/api 接口全部返回 404 JSON');
  console.log('页面可正常浏览，数据由前端本地兜底提供');
  console.log('==============================================');
});