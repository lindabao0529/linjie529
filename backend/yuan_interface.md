# yuan_interface.md · 接口文档（追加写入，禁止覆盖已有内容）

> 由 lj_interface.md 内容迁入并补全（路径 / 方法 / 请求参数 / 成功与失败响应示例）。
> 学号：24001010529　姓名：林洁
> 后端启动：`cd backend && npm i && node server.js`，端口 **8325**，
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

示例（curl）：`curl -X POST http://localhost:8325/api/lj_note_generate -F "lj_image=@note1.jpg"`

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

示例（curl）：`curl http://localhost:8325/api/lj_notes`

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
`curl -X POST http://localhost:8325/api/lj_notes -F "lj_image=@note1.jpg" -F "lj_title=测试标题" -F "lj_tags=[\"#测试\"]" -F "lj_category=其他"`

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

| 修改时间：2026-12-05（迁入 lj_interface.md，端口 8530→8325，数据层改 MySQL）
