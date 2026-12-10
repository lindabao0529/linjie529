/**
 * 姓名：林洁 | 学号：24001010529
 * 文件说明：API 路由注册中心（所有接口以 /api 为前缀），
 *           同时配置 multer 图片上传：内存存储用于生成，磁盘存储用于发布
 */
const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const router = express.Router();
const lj_noteController = require('../controllers/lj_noteController');
const lj_userController = require('../controllers/lj_userController');
const lj_adminController = require('../controllers/lj_adminController');
const lj_noticeController = require('../controllers/lj_noticeController');
const { lj_auth } = require('../utils/lj_token');

// 图片格式与大小校验
const LJ_ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
function lj_fileFilter(req, file, cb) {
  if (LJ_ALLOWED.indexOf(file.mimetype) === -1) {
    return cb(new Error('只支持 jpg / png / webp / gif 图片'));
  }
  cb(null, true);
}

// 生成接口：图片只放内存，不落盘
const lj_upload_memory = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: lj_fileFilter
});

// 发布接口：图片落盘到 data/uploads
const LJ_UPLOAD_DIR = path.join(__dirname, '..', 'data', 'uploads');
fs.mkdirSync(LJ_UPLOAD_DIR, { recursive: true });
const lj_upload_disk = multer({
  storage: multer.diskStorage({
    destination: function (req, file, cb) { cb(null, LJ_UPLOAD_DIR); },
    filename: function (req, file, cb) {
      const lj_ext = (path.extname(file.originalname) || '.jpg').toLowerCase();
      cb(null, 'note_' + Date.now() + lj_ext);
    }
  }),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: lj_fileFilter
});

// 统一处理 multer 抛出的错误，保证响应仍是 { code, msg, data }
function lj_multer(field) {
  return function (req, res, next) {
    const lj_mw = field === 'disk' ? lj_upload_disk : lj_upload_memory;
    lj_mw.single('lj_image')(req, res, function (err) {
      if (err) {
        const lj_msg = err.code === 'LIMIT_FILE_SIZE' ? '图片超过 8MB，请压缩后再试' : err.message;
        return res.json({ code: 1, msg: lj_msg, data: null });
      }
      next();
    });
  };
}

// AI 生成笔记文案（图像识别 + OCR + 结构化 JSON）：发布流程的一部分，需登录
router.post('/lj_note_generate', lj_auth, lj_multer('memory'), lj_noteController.lj_generate);

// 笔记列表
router.get('/lj_notes', lj_noteController.lj_list);

// 笔记搜索（关键词 kw + 分页）
router.get('/lj_search', lj_noteController.lj_search);

// 笔记详情（注意：必须注册在 /lj_notes 之后，路径为 /lj_notes/detail）
router.get('/lj_notes/detail', lj_noteController.lj_detail);

// 发布笔记：写操作需要登录，未登录统一返回 HTTP 401
router.post('/lj_notes', lj_auth, lj_multer('disk'), lj_noteController.lj_create);

// 通知流（赞和收藏 / 新增关注 / 评论和@），数据由评论、笔记、用户三表聚合
router.get('/lj_notices', lj_noticeController.lj_notices);

// ===== 用户模块：注册 / 登录 =====
router.post('/lj_user/register', lj_userController.lj_register);
router.post('/lj_user/login', lj_userController.lj_login);
router.post('/lj_user/login_sms', lj_userController.lj_login_sms);

// ===== 后台管理模块 =====
// 登录接口不需要令牌，其余接口全部经过 lj_auth，未登录返回 HTTP 401
router.post('/lj_admin/login', lj_adminController.lj_admin_login);

// 仪表盘统计
router.get('/lj_admin/stats', lj_auth, lj_adminController.lj_stats);

// 实体一：笔记
router.get('/lj_admin/notes', lj_auth, lj_adminController.lj_note_list);
router.post('/lj_admin/notes', lj_auth, lj_adminController.lj_note_add);
router.put('/lj_admin/notes/:id', lj_auth, lj_adminController.lj_note_update);
router.delete('/lj_admin/notes/:id', lj_auth, lj_adminController.lj_note_delete);

// 实体二：用户
router.get('/lj_admin/users', lj_auth, lj_adminController.lj_user_list);
router.post('/lj_admin/users', lj_auth, lj_adminController.lj_user_add);
router.put('/lj_admin/users/:id', lj_auth, lj_adminController.lj_user_update);
router.delete('/lj_admin/users/:id', lj_auth, lj_adminController.lj_user_delete);

// 实体三：评论
router.get('/lj_admin/comments', lj_auth, lj_adminController.lj_comment_list);
router.post('/lj_admin/comments', lj_auth, lj_adminController.lj_comment_add);
router.put('/lj_admin/comments/:id', lj_auth, lj_adminController.lj_comment_update);
router.delete('/lj_admin/comments/:id', lj_auth, lj_adminController.lj_comment_delete);

module.exports = router;