# 提示词记录（追加写入，禁止覆盖已有内容）

时间：2026-12-03 | 大模型：Qwen3-VL-8B-Instruct / 开发助手 Claude
提示词全文：
在仿小红书项目（D:\GJWLSJ\xhs，纯静态 index/search/shiji/message/mine）上增加"图像识别 → 智能发布助手"：
上传图片后调用视觉大模型，返回结构化 JSON（标题、正文、5 个话题标签、分类、主要物品、ocr_text、confidence、need_review），
在前端自动填充发布表单，并支持一键发布写回首页信息流；OCR 作为图像识别的附带能力。
要求：后端 Node.js + Express，API Key 只放 .env；前端原生 JS 不加框架；接口统一 { code, msg, data }；
后端必须做 JSON 解析、字段与类型校验、失败重试与兜底，不能直接信任模型返回。

---

时间：2026-12-03 | 大模型：Qwen3-VL-8B-Instruct
提示词全文（运行时系统提示词，写在 controllers/lj_noteController.js 的 lj_build_prompt）：
你是小红书图文笔记的文案助手。请根据用户上传的图片，写一条可以直接发布的笔记草稿。
只输出一个 JSON 对象，不要输出任何解释文字，不要使用 markdown 代码块，不要加注释。
JSON 结构：{"title":"","content":"","tags":[],"category":"","objects":[],"ocr_text":"","confidence":0,"need_review":false}
要求：title 12~20 字、第一人称带情绪；content 80~150 字口语化、只写画面里看得到的细节、不编造价格品牌地点；
tags 5 个 × 以 # 开头、不要泛标签；category 限定白名单；objects 1~5 个名词；
ocr_text 原样转写画面中的文字、没有则空字符串；confidence 0~1；信息不足或矛盾时 need_review 置 true。

---

时间：2026-12-03 | 大模型：Qwen3-VL-8B-Instruct
实测记录（接口 /api/lj_note_generate，图片 img/note1.jpg）：
返回 title="高铁上刷平板的治愈时刻"，category="旅行"，tags 4 个，confidence=0.95，need_review=false，
一次通过、JSON 解析正常，未触发重试分支。