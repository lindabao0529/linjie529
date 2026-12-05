# 提示词记录（追加写入，禁止覆盖已有内容）
# 本文件由 lj_prompt.md 与 linjie_prompt.md 合并迁入，后续每条开发指令按
# 「时间 | 提示词全文 | 模型名」追加到文件末尾。

---

## 2026-12-03 | 大模型：Qwen3-VL-8B-Instruct / 开发助手 Claude
提示词全文：
在仿小红书项目（D:\GJWLSJ\xhs，纯静态 index/search/shiji/message/mine）上增加"图像识别 → 智能发布助手"：
上传图片后调用视觉大模型，返回结构化 JSON（标题、正文、5 个话题标签、分类、主要物品、ocr_text、confidence、need_review），
在前端自动填充发布表单，并支持一键发布写回首页信息流；OCR 作为图像识别的附带能力。
要求：后端 Node.js + Express，API Key 只放 .env；前端原生 JS 不加框架；接口统一 { code, msg, data }；
后端必须做 JSON 解析、字段与类型校验、失败重试与兜底，不能直接信任模型返回。

---

## 2026-12-03 | 大模型：Qwen3-VL-8B-Instruct
提示词全文（运行时系统提示词，写在 controllers/lj_noteController.js 的 lj_build_prompt）：
你是小红书图文笔记的文案助手。请根据用户上传的图片，写一条可以直接发布的笔记草稿。
只输出一个 JSON 对象，不要输出任何解释文字，不要使用 markdown 代码块，不要加注释。
JSON 结构：{"title":"","content":"","tags":[],"category":"","objects":[],"ocr_text":"","confidence":0,"need_review":false}
要求：title 12~20 字、第一人称带情绪；content 80~150 字口语化、只写画面里看得到的细节、不编造价格品牌地点；
tags 5 个 × 以 # 开头、不要泛标签；category 限定白名单；objects 1~5 个名词；
ocr_text 原样转写画面中的文字、没有则空字符串；confidence 0~1；信息不足或矛盾时 need_review 置 true。

---

## 2026-12-03 | 大模型：Qwen3-VL-8B-Instruct
实测记录（接口 /api/lj_note_generate，图片 img/note1.jpg）：
返回 title="高铁上刷平板的治愈时刻"，category="旅行"，tags 4 个，confidence=0.95，need_review=false，
一次通过、JSON 解析正常，未触发重试分支。

---

## 2026-12-05 20:55:06 | 模型：GLM-5.3-Flash
提示词内容：

设定规则：从现在开始，所有CSS类名，id名、js变量都以linjie_开始，所有的提示词都在执行之前写入文件linjie_prompt.md，以附加的方式写入，不覆盖之前的内容，写入的内容包括时间、使用的模型、提示词内容。

---

## 2026-12-05 | 模型：GLM-5.3-Flash
提示词全文：

1. 目录与工程规范
- 新建 frontend/，把 index/search/shiji/message/mine/publish 六个 html 及 lj_*.css、lj_*.js、message.css、search.css、shiji.css、img/、font/ 全部移入；同步修正 HTML 内的相对路径。
- backend/app.js 的 express.static 指向 frontend，/uploads 静态托管保持不变。
- 新建 AGENTS.md：写清目录职责、命名前缀（lj_）、端口、接口统一响应 {code,msg,data}、Key 只放 .env、禁止引入第三方框架与 CDN。
- 确认 .gitignore 已排除 node_modules、backend/.env、backend/data/uploads、backend/data/notes.json；然后 git init 并完成首次提交。
- 端口统一改为 8325（server.js、README、接口文档同步）。

2. 环境变量改名
- backend/.env 改为 LLM_API_KEY、LLM_BASE_URL、LLM_MODEL，代码中引用同步替换；旧变量名不留。

3. 数据层换 MySQL 8.0
- 新建库 xhs_llm，表：user（id, nickname, avatar）、note（id, user_id, title, content, img, tags JSON, category, ocr_text, confidence, need_review, create_time）。
- 用 mysql2/promise 改造 controllers/lj_noteController.js 的列表与发布，保留原有字段与返回结构；连接参数走 .env。
- 写入不少于 8 条测试数据（原 4 条种子 + 补充）。

4. 文档（追加式，禁止覆盖旧内容）
- backend/yuan_database.md：建库建表 SQL + 测试数据 + 字段说明，保证仅凭此文档可重建库。
- backend/yuan_interface.md：现有 lj_interface.md 内容迁入，补路径/方法/请求参数/成功与失败响应示例，端口改 8325。
- 根目录 yuanlei_prompt.md：把 lj_prompt.md、linjie_prompt.md 内容合并迁入，后续每条开发指令按「时间 | 提示词全文 | 模型名」追加。

5. 测试
- 覆盖空输入、超长标题、特殊字符、连续快速点击、断网与超时；前端所有请求与响应 console 输出。
- 用 curl 或 Apifox 直接打后端接口，核对状态码与 {code,msg,data} 结构。
- Chrome、Edge 各跑一遍，另测 375px 与 1440px 视口自适应。

完成后输出：改动文件清单、启动命令、数据库初始化命令、每项验收的自测结果。

---

## 2026-12-05 | 模型：GLM-5.3-Flash
提示词全文：

提交到`https://gitee.com/lin-jie0529/linjie529.git`仓库里


---

时间：2026-12-05 21:40 | 大模型：Qwen/Qwen3-VL-8B-Instruct（开发助手：Claude）
提示词全文：
按 Harness Engineering 规范把结构、校验、评测补成可验收的样子：新建 lj_schema.md 定义字段类型/约束/兜底值；把提示词抽到 prompts/lj_note_prompt.js，按角色/任务/输入/约束/输出格式/示例五段组织，补两条 few-shot；新建 lj_validator.js 做严格校验（不隐式转换），失败把错误清单回灌提示词并降温重试一次，两次失败返回兜底对象；新增 lj_pipeline.js 统一管线并写 data/ai_log.jsonl；新增 test/cases.json 十条用例与 scripts/lj_eval.js 输出一次通过率/重试率/兜底率；补 scripts/lj_validator_test.js 单元测试；更新 yuan_interface.md 与 README。

实测结果（2026-12-05）：
- 校验器单元测试 10 条全部通过，confidence 字符串、category 越界、tags 缺 #、need_review 字符串、缺字段、title 过短、objects 混入数字、confidence 超界、顶层非对象均被拦截；
- 10 条图片用例全量评测：一次通过 10/10，重试 0，兜底 0，平均耗时 9.3s，报告见 backend/test/last-report.md。

---

## 2026-12-05 | 模型：GLM-5.3-Flash
提示词全文：

提交到`https://github.com/lindabao0529/linjie0529`这个仓库
