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

// AI 生成笔记文案（图像识别 + OCR + 结构化 JSON）
router.post('/lj_note_generate', lj_multer('memory'), lj_noteController.lj_generate);

// 笔记列表
router.get('/lj_notes', lj_noteController.lj_list);

// 发布笔记
router.post('/lj_notes', lj_multer('disk'), lj_noteController.lj_create);

module.exports = router;