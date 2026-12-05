# 仿小红书 · AI 发布助手

> 学号：24001010529　姓名：林洁　课程：高级网页设计I
> 在原静态仿小红书（index / search / shiji / message / mine 五个页面）基础上，
> 新增「图像识别 + 结构化输出」的 AI 发布助手：上传图片自动生成标题、正文、话题标签、
> 分类，并把图片里的文字（菜单、价签、字幕、截图）一并识别出来（OCR）。
> 数据层已迁移到 MySQL 8.0（库 xhs_llm）。

## 技术栈

- 前端：原生 HTML / CSS / JavaScript，无框架、无 CDN
- 后端：Node.js + Express（**8325 端口**），cors 开跨域，multer 接图片，dotenv 管密钥
- 模型：硅基流动 `Qwen/Qwen3-VL-8B-Instruct`（视觉理解 + 中文文案生成）
- 数据：MySQL 8.0 数据库 `xhs_llm`（mysql2/promise 连接池）+ `backend/data/uploads/`（用户上传图片）

## 目录结构

```
xhs/
├── frontend/             前端静态资源（express.static 托管）
│   ├── index.html        首页（信息流，改为读取 /api/lj_notes，失败回退内置数据）
│   ├── publish.html      发布笔记页（AI 帮写 + 表单 + OCR 结果）
│   ├── search.html / shiji.html / message.html / mine.html
│   ├── lj_common.css 等样式文件
│   ├── lj_publish.js     发布页脚本（上传预览 / 调 AI / 发布）
│   └── img/  font/       图片与本地 iconfont
├── backend/
│   ├── server.js         启动文件（8325）
│   ├── app.js            中间件、静态托管（frontend + /uploads）、/api 挂载、访问拦截
│   ├── routes/lj_routes.js          路由 + multer 上传配置
│   ├── controllers/lj_noteController.js  AI 生成、笔记列表、发布（MySQL）
│   ├── utils/lj_aiClient.js         视觉模型调用（40s 超时 / 429 重试）
│   ├── utils/lj_db.js               MySQL 连接池（mysql2/promise）
│   ├── yuan_database.md  数据库文档（建库建表 SQL + 测试数据）
│   ├── yuan_interface.md 接口文档
│   └── .env              密钥与连接参数（不入库）
├── AGENTS.md             工程规范
└── yuanlei_prompt.md     提示词记录（追加写入）
```

## 运行步骤

```bash
# 0. 准备 MySQL 8.0：建库建表 + 测试数据，见 backend/yuan_database.md

# 1. 安装依赖（只需一次）
cd backend
npm config set registry https://registry.npmmirror.com
npm i

# 2. 配置密钥：backend/.env 中填写
#    LLM_API_KEY=sk-xxx
#    LLM_BASE_URL=https://api.siliconflow.cn/v1
#    LLM_MODEL=Qwen/Qwen3-VL-8B-Instruct
#    DB_HOST=127.0.0.1  DB_PORT=3306  DB_USER=root  DB_PASSWORD=xxx  DB_NAME=xhs_llm
#    XHS_PORT=8325

# 3. 启动（同时托管前端页面）
node server.js
```

浏览器打开 <http://localhost:8325/>，点底部红色「+」进入发布页。

## 功能清单

1. 图片上传：点击选择或拖拽，本地预览、格式与 8MB 大小校验、换一张；
2. AI 帮写：一次调用返回结构化 JSON —— 标题、正文、5 个话题标签、分类、主要物品、
   OCR 文字、置信度、是否需人工复核；
3. OCR：识别图中文字，可一键追加到正文；没有文字时不显示该模块；
4. 发布：图片落盘 + 笔记写入 MySQL `note` 表，返回首页后新笔记排在最前；
5. 草稿：一键存 localStorage，重新进入发布页自动恢复（图片需重传）。

## 接口一览

| 接口 | 方法 | 说明 |
|---|---|---|
| /api/lj_note_generate | POST | 图片 → 结构化 JSON 文案（含 OCR） |
| /api/lj_notes | GET | 笔记列表（MySQL note JOIN user，按 id 倒序） |
| /api/lj_notes | POST | 发布笔记（图片 + 文案字段） |

详细请求/响应示例见 `backend/yuan_interface.md`。

## 安全说明

- API Key 与数据库密码只存在于 `backend/.env`，前端与页面源码中不出现；
- `.env`、`node_modules`、`data/uploads`、`data/notes.json` 均已写入 `.gitignore`；
- `app.js` 拦截 `/backend` 与含 `.env` 的静态请求，返回 403，避免密钥被直接下载。

| 修改时间：2026-12-05（目录重构 frontend/、端口 8325、环境变量改名、数据层 MySQL 8.0）
