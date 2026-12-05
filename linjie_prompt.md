# 提示词记录

## 2026-12-05 20:55:06 | 模型：GLM-5.3-Flash

**提示词内容：**

设定规则：从现在开始，所有CSS类名，id名、js变量都以linjie_开始，所有的提示词都在执行之前写入文件linjie_prompt.md，以附加的方式写入，不覆盖之前的内容，写入的内容包括时间、使用的模型、提示词内容。

## 2026-12-05 | 模型：GLM-5.3-Flash

**提示词内容：**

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

提交到`https://github.com/lindabao0529/linjie0529`这个仓库
