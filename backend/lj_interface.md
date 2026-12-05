# 接口记录（追加写入，禁止覆盖已有内容）

## 2026-12-03 新增：AI 发布助手（图像识别 + OCR + 结构化输出）

后端启动：`cd backend && npm i && node server.js`，端口 8530，同时用 express.static 托管项目根目录的前端页面。
统一响应格式：`{ "code": 0, "msg": "提示信息", "data": { } }`，code=0 成功，非 0 失败。

---

接口路径：/api/lj_note_generate | HTTP 方法：POST（multipart/form-data）
请求参数：表单字段 `lj_image`，笔记配图，支持 jpg/jpeg/png/webp/gif，单文件 ≤8MB。
示例（表单）：`lj_image=@note1.jpg`

响应格式（成功，code=0）：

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

响应格式（失败，code=1）：
`{ "code": 1, "msg": "AI 生成失败：<原因>", "data": null }`，
如未选图片、图片超 8MB、格式不支持、模型限流、两次 JSON 解析均失败。

说明：
- 后端把图片转成 base64 data URI，按 OpenAI 视觉消息格式调用硅基流动
  `Qwen/Qwen3-VL-8B-Instruct`（.env 的 SILICONFLOW_API_KEY / SILICONFLOW_VISION_MODEL）；
- 系统提示词要求「只输出 JSON」，字段固定为 title / content / tags / category /
  objects / ocr_text / confidence / need_review；
- 后端先去掉 ```json 围栏、按首个 { 到末个 } 截取再 JSON.parse，解析失败时用
  temperature 0.1 重试一次；仍失败则返回 code=1；
- 字段校验与归一化：tags 自动补 `#`、去重、最多 8 个；category 不在白名单则置「其他」；
  confidence 夹到 0~1；title 为空或 confidence<0.5 时 need_review 置 true；
- ocr_text 为图像识别附带能力：把画面中的文字（菜单、价签、字幕、包装、截图）原样转写，
  无文字时返回空字符串；
- 控制台完整输出发送给模型的提示词（图片以占位符代替）与模型返回的原始内容。

---

接口路径：/api/lj_notes | HTTP 方法：GET
请求参数：无
响应格式（成功，code=0）：

```json
{
  "code": 0,
  "msg": "查询成功",
  "data": {
    "total": 5,
    "list": [
      {
        "id": 5,
        "title": "周末在校园里拍到的秋日限定🍂",
        "content": "路过图书馆后面的小路……",
        "img": "./data/uploads/note_1764700000000.jpg",
        "tags": ["#校园风景", "#秋日限定"],
        "category": "校园",
        "ocr_text": "图书馆开放时间 8:00-22:00",
        "author": "林大宝😈",
        "avatar": "./img/avatar_mine.jpg",
        "likeNum": "0",
        "createTime": "2026-12-03T07:20:00.000Z"
      }
    ]
  }
}
```

说明：数据来自 `backend/data/notes.json`；首次运行自动用 4 条默认笔记初始化；
按 id 倒序返回，新建的笔记排在最前。前端 index.html 首次加载即调用本接口，
失败时回退到页面内置的 mockData，保证直接双击打开 html 也能看到内容。

---

接口路径：/api/lj_notes | HTTP 方法：POST（multipart/form-data）
请求参数：

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| lj_image | file | 是 | 笔记配图，≤8MB |
| lj_title | string | 是 | 标题，≤40 字 |
| lj_content | string | 否 | 正文，≤1200 字 |
| lj_tags | string | 否 | 标签数组的 JSON 字符串，如 `["#校园","#好物"]`，最多 8 个 |
| lj_category | string | 否 | 分类，不在白名单则存「其他」 |
| lj_ocr | string | 否 | 识别到的图中文字，≤800 字 |

响应格式（成功，code=0）：

```json
{
  "code": 0,
  "msg": "发布成功",
  "data": { "id": 5, "title": "周末在校园里拍到的秋日限定🍂", "img": "./data/uploads/note_1764700000000.jpg" }
}
```

响应格式（失败，code=1）：未选图片、标题为空、图片超限时返回对应提示。
说明：图片落盘到 `backend/data/uploads/`（文件名 note_时间戳.扩展名），
笔记追加到 `backend/data/notes.json`，前端发布成功后跳回 index.html 并出现在信息流首位。
| 修改时间：2026-12-03

---

## 安全约定
- API Key 只写在 `backend/.env`（SILICONFLOW_API_KEY、SILICONFLOW_BASE_URL、
  SILICONFLOW_VISION_MODEL、XHS_PORT），`.env` 与 `node_modules` 已在 .gitignore 中排除；
- app.js 增加拦截：任何以 /backend 开头或路径含 .env 的请求直接返回 403，
  避免静态托管把后端目录与密钥暴露出去。