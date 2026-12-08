# linjie_interface.md · 接口文档（追加写入，禁止覆盖已有内容）

> 由 lj_interface.md 内容迁入并补全（路径 / 方法 / 请求参数 / 成功与失败响应示例）。
> 学号：24001010529　姓名：林洁
> 后端启动：`cd backend && npm i && node server.js`，端口 **8529**，
> 同时用 express.static 托管 frontend 目录的前端页面，/uploads 托管用户上传图片。
> 统一响应格式：`{ "code": 0, "msg": "提示信息", "data": ... }`，code=0 成功，非 0 失败。
> 数据层已迁移到 MySQL 8.0（库 xhs_llm），见 yuan_database.md。

---

## 1. AI 生成笔记文案

- 接口路径：`/api/lj_note_generate`
- HTTP 方法：POST（multipart/form-data）

### 请求参数
| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| lj_image | file | 是 | 笔记配图，jpg/jpeg/png/webp/gif，单文件 ≤8MB |

示例（curl）：`curl -X POST http://localhost:8529/api/lj_note_generate -F "lj_image=@note1.jpg"`

### 成功响应（HTTP 200，code=0）
```json
{
  "code": 0,
  "msg": "生成成功",
  "data": {
    "title": "周末在校园里拍到的秋日限定🍂",
    "content": "路过图书馆后面的小路，银杏全黄了……",
    "tags": ["#校园风景", "#秋日限定", "#银杏", "#随手拍", "#大连"],
    "category": "校园",
    "objects": ["银杏树", "小路", "行李箱"],
    "ocr_text": "图书馆开放时间 8:00-22:00",
    "confidence": 0.91,
    "need_review": false,
    "model": "Qwen/Qwen3-VL-8B-Instruct"
  }
}
```

### 失败响应（HTTP 200，code=1）
`{ "code": 1, "msg": "AI 生成失败：<原因>", "data": null }`
常见失败：未选图片、图片超 8MB、格式不支持、模型限流、两次 JSON 解析均失败、网络超时。

### 说明
- 后端把图片转 base64 data URI，按 OpenAI 视觉消息格式调用 .env 中
  `LLM_BASE_URL` 配置的模型服务（模型名取 `LLM_MODEL`，密钥取 `LLM_API_KEY`）；
- 系统提示词要求「只输出 JSON」，字段固定 title / content / tags / category /
  objects / ocr_text / confidence / need_review；
- 解析失败自动用 temperature 0.1 重试一次；tags 自动补 #、去重、≤8 个；
  category 不在白名单置「其他」；confidence 夹到 0~1；title 空或 confidence<0.5
  时 need_review=true；控制台完整输出发送提示词与模型原始返回。

---

## 2. 笔记列表

- 接口路径：`/api/lj_notes`
- HTTP 方法：GET
- 请求参数：无

示例（curl）：`curl http://localhost:8529/api/lj_notes`

### 成功响应（HTTP 200，code=0）
```json
{
  "code": 0,
  "msg": "查询成功",
  "data": {
    "total": 10,
    "list": [
      {
        "id": 10,
        "title": "一茶一坐的静物摆拍练习",
        "content": "茶具摆拍第三课……",
        "img": "./img/tableware.jpg",
        "tags": ["#摄影", "#静物"],
        "category": "其他",
        "ocr_text": "",
        "confidence": 0,
        "need_review": false,
        "author": "满一玛玛",
        "avatar": "./img/avatar1.jpg",
        "likeNum": "1024",
        "createTime": "2026-11-29T08:50:00.000Z"
      }
    ]
  }
}
```

### 失败响应（HTTP 200，code=1）
`{ "code": 1, "msg": "查询失败：<原因>", "data": null }`（如 MySQL 未启动、库表不存在）

### 说明
- 数据来自 MySQL `note` 表 JOIN `user` 表（author=nickname，avatar=user.avatar）；
- 按 id 倒序返回，新发布的笔记排在最前；likeNum 为演示数据（见 yuan_database.md）；
- 前端 index.html 首次加载即调用本接口，失败时回退页面内置 mockData，
  请求与响应均在浏览器 console 输出。

---

## 3. 发布笔记

- 接口路径：`/api/lj_notes`
- HTTP 方法：POST（multipart/form-data）

### 请求参数
| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| lj_image | file | 是 | 笔记配图，≤8MB |
| lj_title | string | 是 | 标题，≤40 字（超出截断；空标题拒绝） |
| lj_content | string | 否 | 正文，≤1200 字 |
| lj_tags | string | 否 | 标签数组的 JSON 字符串，如 `["#校园","#好物"]`，最多 8 个 |
| lj_category | string | 否 | 分类，不在白名单则存「其他」 |
| lj_ocr | string | 否 | 识别到的图中文字，≤800 字 |

示例（curl）：
`curl -X POST http://localhost:8529/api/lj_notes -F "lj_image=@note1.jpg" -F "lj_title=测试标题" -F "lj_tags=[\"#测试\"]" -F "lj_category=其他"`

### 成功响应（HTTP 200，code=0）
```json
{
  "code": 0,
  "msg": "发布成功",
  "data": {
    "id": 11,
    "title": "测试标题",
    "img": "/uploads/note_1764700000000.jpg",
    "tags": ["#测试"],
    "category": "其他",
    "author": "林大宝😈",
    "avatar": "./img/avatar_mine.jpg",
    "likeNum": "684",
    "createTime": "2026-12-05T13:00:00.000Z"
  }
}
```

### 失败响应（HTTP 200，code=1）
| 场景 | msg |
|---|---|
| 未选图片 | 请先选择一张图片 |
| 标题为空/全空白 | 标题不能为空 |
| 图片超 8MB | 图片超过 8MB，请压缩后再试 |
| 图片格式不支持 | 只支持 jpg / png / webp / gif 图片 |
| 数据库异常 | 发布失败：<原因> |

### 说明
- 图片由 multer 落盘 `backend/data/uploads/`（文件名 note_时间戳.扩展名），
  通过 `/uploads/xxx` 静态访问；笔记插入 MySQL note 表（user_id=1）；
- 前端发布成功后清空草稿、跳回 index.html，新笔记出现在信息流首位。

---

## 4. 安全约定
- API Key 与数据库密码只写在 `backend/.env`（LLM_API_KEY、LLM_BASE_URL、LLM_MODEL、
  DB_HOST、DB_PORT、DB_USER、DB_PASSWORD、DB_NAME、XHS_PORT），
  `.env` 与 `node_modules` 已在 .gitignore 中排除；
- app.js 拦截：任何以 /backend 开头或路径含 .env 的请求直接返回 403。

| 修改时间：2026-12-05（迁入 lj_interface.md，端口 8530→8529，数据层改 MySQL）

---

## 5. 结构化输出契约（Harness Engineering，2026-12-05 新增）

字段定义、类型、取值范围与兜底值统一以 `backend/lj_schema.md` 为准，本文不再重复维护；
本节只记录接口行为的变化。

### 5.1 生成接口行为链
1. 提示词由 `backend/prompts/lj_note_prompt.js` 生成（角色 / 任务 / 输入说明 / 约束 / 输出格式 / 2 条少样本示例）；
2. 模型温度固定 0.2，`max_tokens` 1024；
3. 后端解析 JSON 后交给 `backend/utils/lj_validator.js` 严格校验：类型不符直接判失败，不做隐式转换；
4. 校验失败则把错误清单拼进提示词、温度降到 0.1 重试一次；
5. 两次仍失败 → 返回兜底对象，`code` 仍为 0，`msg` 为「已降级返回（原因）」，`data.degraded=true`、`need_review=true`。

### 5.2 响应字段（成功）

| 字段 | 类型 | 说明 |
|---|---|---|
| code | number | 0 成功 |
| msg | string | 生成成功 / 生成成功（已重试） / 已降级返回（原因） |
| data.model | string | 实际调用的模型 |
| data.degraded | boolean | 是否为兜底降级结果 |
| data.retries | number | 重试次数，0 表示一次通过 |
| data.errors | array | 仅在降级时出现，最多 5 条校验错误 |

### 5.3 日志
每次生成追加一条 `backend/data/ai_log.jsonl`：时间、图片名、模型、轮次、是否降级、耗时、错误数、错误明细、标题、置信度。

### 5.4 评测命令
```bash
cd backend
node scripts/lj_eval.js --out        # 全部 10 条用例，报告写入 test/last-report.md
node scripts/lj_eval.js --limit 3    # 只跑前 3 条
node scripts/lj_validator_test.js    # 校验器单元测试，不消耗模型额度
```

| 修改时间：2026-12-05（结构化输出契约、校验器、评测脚本落地）

---

## 6. 用户注册

接口：`POST /api/lj_user/register`
请求头：`Content-Type: application/json`

请求参数：

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| lj_phone | string | 是 | 11 位手机号，1 开头，第二位 3-9 |
| lj_password | string | 是 | 8-20 位，必须同时含字母和数字 |
| lj_nickname | string | 是 | 1-16 个字符，不得与已有昵称重复 |
| lj_code | string | 是 | 6 位短信验证码（课程演示固定填 123456） |

请求示例：

```json
{ "lj_phone": "13900001001", "lj_password": "ljTest123", "lj_nickname": "林大宝", "lj_code": "123456" }
```

成功响应（code=0，注册即登录，直接返回 token）：

```json
{
  "code": 0,
  "msg": "注册成功",
  "data": {
    "id": 7,
    "nickname": "林大宝",
    "avatar": "./img/avatar1.jpg",
    "token": "eyJpZCI6Nywibmlja25hbWUiOi...（HMAC-SHA256 签名，7 天有效）"
  }
}
```

失败响应（均为 HTTP 200，code=1）：

```json
{ "code": 1, "msg": "该手机号已注册，请直接登录", "data": null }
{ "code": 1, "msg": "昵称已被占用，换一个试试", "data": null }
{ "code": 1, "msg": "密码需 8-20 位，且必须同时包含字母和数字", "data": null }
{ "code": 1, "msg": "手机号格式不正确", "data": null }
```

## 7. 用户登录

接口：`POST /api/lj_user/login`
请求头：`Content-Type: application/json`

请求参数：

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| lj_phone | string | 是 | 注册时使用的手机号 |
| lj_password | string | 是 | 明文密码，后端用 scrypt 比对 |

请求示例：

```json
{ "lj_phone": "13900001001", "lj_password": "ljTest123" }
```

成功响应：

```json
{
  "code": 0,
  "msg": "登录成功",
  "data": { "id": 7, "nickname": "林大宝", "avatar": "./img/avatar1.jpg", "token": "eyJpZCI6..." }
}
```

失败响应：

```json
{ "code": 1, "msg": "该手机号尚未注册", "data": null }
{ "code": 1, "msg": "密码不正确", "data": null }
```

## 8. 鉴权说明（token）

- token 结构：`base64url(payload).HMAC-SHA256签名`，payload 含 `id`、`nickname`、`exp`（7 天）；
- 签发与校验实现在 `backend/utils/lj_token.js`，仅用 Node 内置 crypto，无第三方依赖；
- 需要登录的接口由 `lj_auth` 中间件拦截，校验失败返回 HTTP 401 与 `{ "code": 401, "msg": "未登录", "data": null }`；
- 前端登录成功后把 token 存入 `localStorage.lj_token`，请求时通过 `Authorization: Bearer <token>` 携带。

## 9. 验证码登录（2026-12-07 追加）

- 请求地址：`POST /api/lj_user/login_sms`
- Content-Type：`application/json`
- 说明：课程项目未接入短信服务商，验证码由服务端固定为 `123456`（常量 `LJ_SMS_DEMO_CODE`），仅用于演示「登录即注册」的产品链路；真实项目应改为服务端随机生成、限时有效、一次性校验。

请求参数：

| 参数名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| lj_phone | string | 是 | 11 位手机号，须已注册 |
| lj_code | string | 是 | 6 位短信验证码，演示值固定 123456 |

请求示例：

```json
{ "lj_phone": "13900001001", "lj_code": "123456" }
```

成功响应：

```json
{
  "code": 0,
  "msg": "登录成功",
  "data": { "id": 7, "nickname": "林大宝", "avatar": "./img/avatar1.jpg", "token": "eyJpZCI6..." }
}
```

失败响应：

```json
{ "code": 1, "msg": "手机号格式不正确", "data": null }
{ "code": 1, "msg": "请输入 6 位验证码", "data": null }
{ "code": 1, "msg": "验证码不正确（课程演示固定为 123456）", "data": null }
{ "code": 1, "msg": "该手机号尚未注册，请先注册", "data": null }
```

前端调用位置：`frontend/login-phone.html` 的「验证码登录」模式（默认模式），切换按钮文案为「⇄ 密码登录」。

## 10. 笔记列表接口新增参数（2026-12-08 追加）

`GET /api/lj_notes` 在原基础上支持分类筛选、关键词搜索与分页，**不传参数时行为与旧版一致**（返回全部笔记），因此首页 `index.html` 无需修改。

请求参数（全部可选，query string）：

| 参数名 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| category | string | 空 | 分类筛选，取值与 note.category 一致：美妆 / 旅行 / 校园 / 数码 / 家居 / 其他；传「全部」或留空表示不筛选 |
| keyword | string | 空 | 关键词，模糊匹配标题、正文、标签三个字段 |
| page | number | 1 | 页码，从 1 开始 |
| pageSize | number | 9 | 每页条数，最大 50 |

响应结构（data 新增 page / pageSize / totalPage / category / keyword 五个字段）：

```json
{
  "code": 0,
  "msg": "查询成功",
  "data": {
    "total": 10,
    "page": 1,
    "pageSize": 6,
    "totalPage": 2,
    "category": "美妆",
    "keyword": "",
    "list": [ { "id": 10, "title": "...", "img": "...", "author": "...", "likeNum": 1769 } ]
  }
}
```

请求示例：

```
GET /api/lj_notes?page=2&pageSize=6
GET /api/lj_notes?category=美妆&pageSize=6
GET /api/lj_notes?keyword=旅行
```

实现说明：WHERE 条件用 `?` 占位符动态拼接（防 SQL 注入），先 `COUNT(*)` 取总数再按 `LIMIT ? OFFSET ?` 取当前页。

### 10.1 独立搜索接口 `GET /api/lj_search`（2026-12-08 追加）

列表接口虽然支持 keyword 参数，但评分要求"列表、详情、搜索"三个接口各自独立，因此单独提供搜索接口。它与列表接口共用同一个查询函数 `lj_query_notes`，只在入参和返回文案上区分，避免重复写 SQL。

请求参数（query string）：

| 参数名 | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| kw | string | 是 | — | 搜索关键词，模糊匹配标题、正文、标签；也兼容 keyword 写法 |
| page | number | 否 | 1 | 页码，从 1 开始 |
| pageSize | number | 否 | 9 | 每页条数，最大 50 |

请求示例：

```
GET /api/lj_search?kw=美甲&page=1&pageSize=10
GET /api/lj_search?kw=旅行&page=2
```

成功响应（HTTP 200，code=0）：

```json
{
  "code": 0,
  "msg": "搜索成功",
  "data": {
    "total": 3,
    "page": 1,
    "pageSize": 10,
    "totalPage": 1,
    "category": "",
    "keyword": "美甲",
    "list": [ { "id": 34, "title": "秋冬显白奶茶色", "img": "/uploads/lj_nail1.jpg", "author": "满一玛玛", "likeNum": 1457 } ]
  }
}
```

关键词为空时（HTTP 200，code=0，返回空列表而不是报错，方便前端直接渲染空态）：

```json
{
  "code": 0,
  "msg": "请输入搜索关键词",
  "data": { "keyword": "", "total": 0, "page": 1, "pageSize": 9, "totalPage": 1, "list": [] }
}
```

数据库异常时（code=1）：

```json
{ "code": 1, "msg": "搜索失败：xxx", "data": null }
```

测试结果：`kw=美甲` 返回 3 条；`kw=咖啡` 返回 0 条（库中暂无该词，属正常空结果）；不传 kw 返回空列表与提示文案。前端 `search.html` 已改为调用本接口，搜索页的翻页、加载更多、搜索历史与空状态逻辑不变。

前端调用位置：`frontend/list.html`（栏目/列表页，分类筛选 + 关键词防抖搜索 + 上一页/下一页）。

---

## 十一、后台管理接口（2026-12-08 追加）

### 11.1 通用约定

- 统一前缀：`/api/lj_admin`，响应格式仍为 `{ code, msg, data }`。
- 除登录接口外，全部经过 `lj_auth` 中间件：请求头必须带 `Authorization: Bearer <token>`。
- 未登录或令牌失效：HTTP 状态码 **401**，响应体 `{ "code": 401, "msg": "未登录", "data": null }`。
- 后台令牌与前台同一套 HMAC-SHA256 方案（`backend/utils/lj_token.js`），有效期 7 天。
- 列表接口统一支持 `keyword` 搜索与 `page` / `pageSize` 分页，返回结构：

```json
{ "code": 0, "msg": "查询成功", "data": { "total": 23, "page": 1, "pageSize": 10, "totalPage": 3, "list": [] } }
```

### 11.2 管理员登录

路径：`/api/lj_admin/login` | 方法：POST（application/json）

请求：`{ "lj_phone": "13800000000", "lj_password": "zzx1234" }`

- 校验 `lj_user.role = 1`，普通用户返回 `code=1, msg="该账号没有后台权限"`。
- 成功返回 `data.token` 与 `data.admin`（id / nickname / avatar / phone）。

### 11.3 仪表盘统计

路径：`/api/lj_admin/stats` | 方法：GET

返回 `data`：

| 字段 | 说明 |
| --- | --- |
| total.note / total.user / total.comment | 三个实体的总量 |
| category | 分类分布，`[{ name, value }]`，供饼图 |
| trend.days / trend.counts | 近 7 天日期与每天发布量，供折线 |
| hotNote | 评论最多的前 5 条笔记，`[{ name, value }]`，供柱状图 |

### 11.4 实体一：笔记 lj_note

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/lj_admin/notes?keyword=&category=&page=&pageSize=` | 列表，关键词匹配标题 / 正文 / 标签 |
| POST | `/api/lj_admin/notes` | 新增，字段 `lj_title`、`lj_content`、`lj_img`、`lj_category`、`lj_tags`（逗号分隔） |
| PUT | `/api/lj_admin/notes/:id` | 修改，只更新请求里出现的字段 |
| DELETE | `/api/lj_admin/notes/:id` | 删除，同时清掉该笔记下的评论 |

### 11.5 实体二：用户 lj_user

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/lj_admin/users?keyword=&role=&page=&pageSize=` | 列表，关键词匹配昵称 / 手机号 |
| POST | `/api/lj_admin/users` | 新增，字段 `lj_nickname`、`lj_phone`、`lj_avatar`、`lj_role`、`lj_password`（可空） |
| PUT | `/api/lj_admin/users/:id` | 修改昵称 / 头像 / 手机号 / 角色 |
| DELETE | `/api/lj_admin/users/:id` | 删除，同时清掉该用户的评论；不允许删除当前登录账号 |

列表响应不返回 `password` 字段。

### 11.6 实体三：评论 lj_comment

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/lj_admin/comments?keyword=&page=&pageSize=` | 列表，联表带出笔记标题与评论人昵称 |
| POST | `/api/lj_admin/comments` | 新增，字段 `lj_note_id`、`lj_user_id`、`lj_content`、`lj_like_num` |
| PUT | `/api/lj_admin/comments/:id` | 修改内容或点赞数 |
| DELETE | `/api/lj_admin/comments/:id` | 删除 |

### 11.7 后台页面

| 页面 | 路径 |
| --- | --- |
| 登录 | `/admin/login.html` |
| 仪表盘 | `/admin/index.html`（ECharts 三张图，数据来自 stats 接口） |
| 笔记管理 | `/admin/note.html` |
| 用户管理 | `/admin/user.html` |
| 评论管理 | `/admin/comment.html` |

演示管理员：`13800000000 / zzx1234`（由 `backend/scripts/lj_init_admin.js` 创建）。

## 十二、前台通知接口（2026-12-08 追加）

### 12.1 接口说明

- 路径：`GET /api/lj_notices`
- 用途：通知页 `notice.html` 的三分类通知流，数据由 `lj_comment`、`lj_note`、`lj_user` 三张表关联聚合
- 是否需要登录：否

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| type | string | 否 | `like`（赞和收藏，默认）/ `follow`（新增关注）/ `comment`（评论和@） |
| limit | number | 否 | 返回条数，默认 20，最大 50 |

### 12.2 请求示例

```
GET http://localhost:8529/api/lj_notices?type=comment&limit=20
```

### 12.3 响应示例（type=comment）

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "type": "comment",
    "total": 8,
    "list": [
      {
        "id": "comment_8",
        "type": "comment",
        "nickname": "小米求职",
        "avatar": "./img/avatar3.jpg",
        "text": "小米求职 评论了《海盐菠萝香水真的太上头了》",
        "subText": "第一张图也太好看了吧",
        "noteId": 1,
        "noteTitle": "海盐菠萝香水真的太上头了",
        "noteImg": "./img/lj_perfume.jpg",
        "time": "12-08 13:23"
      }
    ]
  }
}
```

### 12.4 三类通知的数据来源

| type | 数据来源 | 排序方式 | 额外字段 |
| --- | --- | --- | --- |
| `like` | `lj_comment` JOIN `lj_note` JOIN `lj_user` | `like_num` 倒序 | `likeNum` |
| `comment` | 同上 | `create_time` 倒序 | `subText`（评论原文） |
| `follow` | `lj_user` | `id` 倒序 | 无 | 

说明：`follow` 类型只读取 `lj_user` 表中真实存在的用户昵称与头像；`like` / `comment` 的昵称、头像、笔记标题、封面、时间全部取自数据库真实行。前端按 `noteId` 跳转 `detail.html?id=`。

### 12.5 测试结果

| 请求 | 结果 |
| --- | --- |
| `/api/lj_notices?type=like` | code=0，返回 8 条 |
| `/api/lj_notices?type=comment` | code=0，返回 8 条 |
| `/api/lj_notices?type=follow` | code=0，返回 6 条 |
