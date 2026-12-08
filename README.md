# 仿小红书 · AI 发布助手与后台管理系统

> 学号：24001010529　姓名：林洁　课程：高级网页设计I　三级项目
> 移动端仿小红书网站，包含图文信息流、频道切换、详情页、搜索、发布（AI 帮写 + OCR）、
> 个人中心、创作者中心，以及一套带 ECharts 仪表盘的后台管理系统。
> 数据层使用 MySQL 8.0（库 xhs_llm），表名统一以 `lj_` 开头。

## 技术栈

- 前端：原生 HTML / CSS / JavaScript，无框架、无 CDN，图标为本地 SVG symbol，图表为本地 ECharts 5.5.1
- 后端：Node.js + Express（**8529 端口**），cors 跨域，multer 接图片，dotenv 管密钥
- 模型：硅基流动 `Qwen/Qwen3-VL-8B-Instruct`（视觉理解 + 中文文案生成）
- 数据：MySQL 8.0 `xhs_llm`，三张表 `lj_note` / `lj_user` / `lj_comment`，mysql2/promise 连接池

## 页面清单

### 前台（移动端，16 个页面）

| 页面 | 文件 | 说明 |
| --- | --- | --- |
| 首页 | `index.html` | 顶部关注/发现/大连三 tab，11 个频道点击就地切换，瀑布流卡片 |
| 列表页 | `list.html` | 按分类浏览，分页加载 |
| 详情页 | `detail.html` | 笔记正文、图片、作者信息、互动数据 |
| 搜索页 | `search.html` | 关键词搜索接 `/api/lj_search?kw=`，含搜索历史、分页加载更多、空状态 |
| 发布页 | `publish.html` | 上传图片 → AI 生成标题正文标签 → 发布入库 |
| 登录页 | `login.html` / `login-phone.html` | 登录引导页与手机号登录 |
| 注册页 | `register.html` | 手机号注册，canvas 图形验证码 |
| 个人中心 | `mine.html` | 我的笔记、收藏、点赞，侧边抽屉入口 |
| 创作者中心 | `creator.html` | 作者权益、近 7 日数据、全部服务、创作灵感 |
| 消息页 | `message.html` | 评论、赞和收藏、新增关注 |
| 设置页 | `settings.html` | 账号、隐私、通知设置 |
| 视界页 | `shiji.html` | 视频类内容竖屏流 |
| 关于页 | `about.html` | 项目信息、版本、协议入口，从设置页进入 |
| 收藏页 | `favorites.html` | 双列瀑布流展示本地收藏，可单条取消或一键清空，从个人中心「收藏」进入 |
| 通知页 | `notice.html` | 赞和收藏 / 新增关注 / 评论和@ 三分类 tab，接 `/api/lj_notices`，带未读标记，从消息页进入 |

### 后台（PC 端，5 个页面）

| 页面 | 文件 | 说明 |
| --- | --- | --- |
| 登录 | `admin/login.html` | 管理员账号登录，校验 role=1 |
| 仪表盘 | `admin/index.html` | 三张 ECharts 图：近 7 日趋势折线、分类饼图、评论 Top5 柱状 |
| 笔记管理 | `admin/note.html` | 列表 / 搜索 / 分页 / 新增 / 编辑 / 删除 |
| 用户管理 | `admin/user.html` | 同上，可设角色，不显示密码 |
| 评论管理 | `admin/comment.html` | 同上，联表显示所属笔记与评论人 |

后台演示账号：`13800000000` / `zzx1234`

## 目录结构

```
xhs/
├── frontend/                     前端静态资源（express.static 托管）
│   ├── index.html                首页（频道就地切换）
│   ├── list.html / detail.html / search.html
│   ├── publish.html              发布页（AI 帮写 + OCR）
│   ├── login.html / login-phone.html / register.html
│   ├── mine.html / creator.html / message.html / settings.html / shiji.html
│   ├── about.html / favorites.html / notice.html
│   ├── lj_icons.js               本地 SVG 图标 symbol 集合
│   ├── lj_drawer.js / .css       侧边抽屉菜单组件（首页与个人中心共用）
│   ├── lj_pages.css / lj_pages.js
│   ├── admin/                    后台五页 + admin.css + admin.js
│   ├── lib/echarts.min.js        本地 ECharts 5.5.1
│   └── img/                      本地图片与头像
├── backend/
│   ├── server.js                 启动文件（8529）
│   ├── app.js                    中间件、静态托管、/api 挂载、访问拦截
│   ├── routes/lj_routes.js       全部路由注册 + multer 上传配置
│   ├── controllers/
│   │   ├── lj_noteController.js  笔记列表、详情、发布、AI 生成
│   │   ├── lj_userController.js  注册、登录、短信验证码登录
│   │   └── lj_adminController.js 后台登录、统计、三实体 CRUD
│   ├── utils/
│   │   ├── lj_db.js              MySQL 连接池
│   │   ├── lj_token.js           令牌签发与校验
│   │   ├── lj_auth.js            鉴权中间件（未登录返回 401）
│   │   ├── lj_aiClient.js        视觉模型调用（40s 超时 / 429 重试）
│   │   ├── lj_pipeline.js        结构化生成管线
│   │   └── lj_validator.js       字段校验器 + 兜底对象
│   ├── prompts/lj_note_prompt.js 提示词模块（角色 / 任务 / 约束 / 少样本）
│   ├── scripts/                  建表、造数、评测等一次性脚本
│   ├── linjie_interface.md       接口文档（含第十一节后台接口）
│   ├── linjie_database.md        数据库文档（建表 SQL + 表关系 + 变更记录）
│   ├── linjie_schema.md          AI 结构化输出契约
│   └── .env                      密钥与连接参数（不入库）
├── linjie_prompt.md              提示词记录（17 条，追加写入）
├── AGENTS.md                     工程规范
└── README.md
```

## 运行步骤

```bash
# 0. 准备 MySQL 8.0：建库建表 + 初始数据，见 backend/linjie_database.md

# 1. 安装依赖（只需一次）
cd backend
npm config set registry https://registry.npmmirror.com
npm i

# 2. 配置 backend/.env
#    LLM_API_KEY=sk-xxx
#    LLM_BASE_URL=https://api.siliconflow.cn/v1
#    LLM_MODEL=Qwen/Qwen3-VL-8B-Instruct
#    DB_HOST=127.0.0.1  DB_PORT=3306  DB_USER=root  DB_PASSWORD=xxx  DB_NAME=xhs_llm
#    XHS_PORT=8529

# 3. 初始化管理员与演示数据（只需一次）
node scripts/lj_init_admin.js

# 4. 启动（同时托管前端页面）
node server.js
```

- 前台：<http://localhost:8529/>
- 后台：<http://localhost:8529/admin/login.html>

## 接口一览

### 前台接口

| 接口 | 方法 | 说明 |
| --- | --- | --- |
| /api/lj_notes | GET | 笔记列表，支持 category / keyword / page / pageSize |
| /api/lj_search | GET | 笔记搜索，参数 kw / page / pageSize，命中标题、正文与标签 |
| /api/lj_notes/detail | GET | 笔记详情，参数 id |
| /api/lj_notes | POST | 发布笔记（multipart，图片 + 文案） |
| /api/lj_note_generate | POST | 图片 → 结构化 JSON 文案（含 OCR） |
| /api/lj_user/register | POST | 注册 |
| /api/lj_user/login | POST | 手机号 + 密码登录 |
| /api/lj_user/login_sms | POST | 手机号 + 短信验证码登录 |
| /api/lj_notices | GET | 通知流，type=like/follow/comment，数据由评论、笔记、用户三表聚合 |

### 后台接口（前缀 /api/lj_admin，除登录外需 Bearer token）

| 接口 | 方法 | 说明 |
| --- | --- | --- |
| /login | POST | 管理员登录，校验 role=1 |
| /stats | GET | 仪表盘统计（总量 / 分类 / 近 7 日 / 评论 Top5） |
| /notes | GET · POST | 笔记列表（关键词 + 分类 + 分页）/ 新增 |
| /notes/:id | PUT · DELETE | 修改 / 删除（连带清评论） |
| /users | GET · POST | 用户列表 / 新增 |
| /users/:id | PUT · DELETE | 修改 / 删除（不允许删自己） |
| /comments | GET · POST | 评论列表 / 新增 |
| /comments/:id | PUT · DELETE | 修改 / 删除 |

统一返回 `{ code, msg, data }`，列表数据在 `data.list`，分页信息为 `data.total / page / pageSize / totalPage`。

详细请求/响应示例见 `backend/linjie_interface.md`。

## 评测与自测

```bash
cd backend
node scripts/lj_validator_test.js    # 校验器单元测试，不消耗模型额度
node scripts/lj_eval.js --out        # 用例全量评测，报告写入 test/last-report.md
node scripts/lj_eval.js --limit 3    # 只跑前 3 条，快速自测
```

## 安全说明

- API Key 与数据库密码只存在于 `backend/.env`，前端与页面源码中不出现；
- `.env`、`node_modules`、`data/uploads` 均已写入 `.gitignore`；
- `app.js` 拦截 `/backend` 与含 `.env` 的静态请求，返回 403；
- 后台接口未携带有效令牌时返回 HTTP 401，前端自动清除登录态并跳转登录页。

| 修改时间：2026-12-05（目录重构 frontend/、端口 8529、环境变量改名、数据层 MySQL 8.0）
| 修改时间：2026-12-08（新增后台管理系统 5 页 + 14 个接口、表名统一 lj_ 前缀、第三实体 lj_comment、文档统一 linjie 前缀；新增收藏页与通知页 + /api/lj_notices）