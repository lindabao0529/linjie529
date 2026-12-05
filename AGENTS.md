# AGENTS.md · 仿小红书项目工程规范

> 学号：24001010529　姓名：林洁　课程：高级网页设计I
> 本文件约束本项目的目录职责与编码规范，任何改动（包括 AI 助手）都必须遵守。

## 一、目录职责

```
xhs/
├── frontend/          前端静态资源（全部由后端 express.static 托管）
│   ├── index.html     首页信息流（读取 /api/lj_notes，失败回退内置数据）
│   ├── publish.html   发布笔记页（AI 帮写 + 表单 + OCR）
│   ├── search.html / shiji.html / message.html / mine.html
│   ├── lj_*.css       前端样式（lj_common 为公共样式）
│   ├── message.css / search.css / shiji.css   对应页面专属样式
│   ├── lj_publish.js  发布页脚本
│   ├── img/           图片资源
│   └── font/          本地 iconfont 字体图标
├── backend/           Node.js + Express 后端
│   ├── server.js      启动文件（端口 8529）
│   ├── app.js         中间件、静态托管、/api 挂载、后端目录访问拦截
│   ├── routes/        路由注册（lj_routes.js，multer 上传配置）
│   ├── controllers/   控制器（lj_noteController.js：AI 生成、列表、发布）
│   ├── utils/         lj_aiClient.js（LLM 调用）、lj_db.js（MySQL 连接池）
│   ├── data/          运行时数据（uploads/ 用户上传图片；不入库）
│   ├── .env           密钥与连接参数（禁止提交，已入 .gitignore）
│   └── *.md           数据库文档（yuan_database.md）、接口文档（yuan_interface.md）
├── AGENTS.md          本文件：工程规范
├── yuanlei_prompt.md  提示词记录（追加写入，禁止覆盖）
├── README.md          项目说明
└── .gitignore
```

## 二、命名规范

- 所有前端/后端自定义 CSS 类名、id 名、JS 变量、函数名统一以 `lj_` 前缀命名
  （如 lj_header、lj_card_wrap、lj_vision、lj_db），避免与原生类名冲突；
- HTML 文件名小写无空格；图片等静态资源放 frontend/img，字体放 frontend/font。

## 三、端口与启动

- 后端统一使用 **8529** 端口（backend/.env 的 `XHS_PORT`），前端页面由同一服务托管；
- 启动命令：`cd backend && node server.js`，访问 <http://localhost:8529/>。

## 四、接口约定

- 所有 API 以 `/api` 为前缀；
- 响应统一为 `{ "code": 0, "msg": "提示信息", "data": ... }`，code=0 成功、非 0 失败；
- 详见 backend/yuan_interface.md。

## 五、安全约定

- API Key、数据库密码等敏感信息**只放在 backend/.env**，代码中只引用环境变量，
  前端与页面源码中不得出现任何密钥；
- `.env`、`node_modules`、`backend/data/uploads`、`backend/data/notes.json`
  均已在 .gitignore 中排除；
- app.js 拦截 `/backend` 开头及含 `.env` 的静态请求，返回 403。

## 六、禁止事项

- **禁止引入第三方前端框架**（Vue / React / jQuery 等），前端只用原生 HTML / CSS / JS；
- **禁止使用任何 CDN 资源**，字体图标用本地 font/iconfont，图片用本地 img；
- 后端依赖仅限：express、cors、multer、dotenv、mysql2（新增依赖需先说明理由）；
- 文档类文件（yuanlei_prompt.md、yuan_interface.md 等）一律**追加写入，禁止覆盖历史内容**。
