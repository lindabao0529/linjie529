# 提示词记录 · linjie_prompt.md

学号：24001010529　姓名：林洁　课程：高级网页设计I

> 追加写入，禁止覆盖已有内容。后续每条开发指令按「时间 | 提示词全文 | 模型名」追加到末尾。
> 原 lj_prompt.md 与早期 linjie_prompt.md 的内容已合并迁入本文件。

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

## 2026-12-07 | 模型：GLM-5.3-Flash
提示词全文：把这个页面（publish.html 发布页）背景改成黑色；随后：底部导航栏也改成黑色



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

---

## 2026-12-07 | 模型：GLM-5.3-Flash
提示词全文：

在 D:\GJWLSJ\xhs 项目里新增「笔记详情页」，前后端一起改。

【背景】
仿小红书移动端，原生 HTML/CSS/JS，禁止框架和 CDN，图标用本地 font/iconfont.css。
黑底主题：背景 #000，文字 #fff，主色 #ff2442。

【1. 后端】
新增接口 GET /api/lj_notes/detail?id=3
查 MySQL note 表 JOIN user，返回 { code:0, msg, data:单条笔记 }，字段沿用列表接口那套：
id, title, content, img, tags, category, ocr_text, author, avatar, likeNum, createTime。
id 不存在返回 { code:1, msg:'笔记不存在', data:null }。
路由加到 backend/routes/lj_routes.js，方法写在 controllers/lj_noteController.js，
复用文件里已有的 lj_row_to_note 等函数。别动数据库表结构。

【2. 页面】
新建 frontend/detail.html，375px 移动端，viewport 正确。结构：
- 页头：返回箭头、作者头像昵称、红色「关注」按钮（点击变「已关注」）
- 主体：大图、标题、正文、话题标签
- 互动栏：点赞/收藏/评论/分享（iconfont 图标），点赞收藏点击后变红并计数
- 评论区：3 条示例评论 + 底部输入框
- 相关推荐：双列 4 条笔记，点击跳 detail.html?id=x
- 底部复用 index.html 的 .lj_tabbar

新建 frontend/lj_detail.css（公共样式直接引 lj_common.css，别重复写）
新建 frontend/lj_detail.js：
用 URLSearchParams 取 id → fetch 详情接口 → 渲染；
加载中/失败都要有提示；点赞状态存 localStorage；
请求前后 console.log 地址、参数、返回值，方便答辩演示。

【3. 改首页】
index.html 的 .lj_card 加 onclick 跳 detail.html?id=对应id，并加 cursor:pointer。

【规范】
新增 CSS 类名、JS 变量函数统一 lj_ 前缀（如 lj_detail_wrap、lj_render_detail）。
detail.html 顶部注释：学号：24001010529 姓名：林洁 笔记详情页 时间：2026-12-07
css/js 文件头也写姓名、学号、时间。
不要动 publish.html、mine.html、search.html，不要加 npm 依赖。

---

## 2026-12-07 | 模型：GLM-5.3-Flash
提示词全文：

在 D:\GJWLSJ\xhs 项目里新增 4 个页面，统一小红书黑底移动端风格：
页面宽度 375px，背景 #121212，卡片 #1c1c1e，分割线 #2a2a2a，主色 #ff2442，正文 #fff，次要文字 #999。
【公共要求】原生 HTML/CSS/JS，禁止 Vue/React/jQuery，禁止任何 CDN；图标只用 frontend/font/iconfont.css 里已有的 icon-xxx 类，没有对应图标就用 CSS 画简单线条图形；所有新增 CSS 类名、JS 变量、函数统一 lj_ 前缀；每个 html 顶部写注释：学号：24001010529 姓名：林洁 页面名 时间：2026-12-07；新建 frontend/lj_login.css 管三个登录相关页，frontend/lj_settings.css 管设置页。

【页面1 frontend/login.html 登录引导页】页头右上角灰色「帮助」；主体居中大号红色「小红书」文字 logo（CSS 字体样式实现，不从截图抠图）；下方灰色小字「登录后展示自己」；页脚区：绿色圆角胶囊按钮「微信登录（上次登录）」#07c160、白色「手机号登录」带手机图标点击跳 login-phone.html、「其他登录方式 >」灰色小字、最底部圆形复选框 + 协议文字，未勾选时点击登录按钮给提示；底部复用 .lj_tabbar 当前高亮「我」。

【页面2 frontend/login-phone.html 手机号登录页】页头左 X 关闭 history.back()，右上「帮助」，居中标题「手机号登录」；主体「+86 ▾」区号+手机号输入框下划线样式、「⇄ 密码登录」点击切换成密码输入框（display 切换）、「验证并登录」白色圆角按钮手机号不合法时置灰禁用；页脚圆形复选框+协议文字，底部微信圆形图标、⋯ 圆形图标、「账号找回」胶囊按钮；校验 /^1[3-9]\d{9}$/，不通过按钮禁用并 toast 提示；协议上方加「没有账号？去注册」跳 register.html。

【页面3 frontend/register.html 注册页】版式配色页头页脚完全沿用 login-phone.html，复用 lj_login.css；字段：手机号/验证码（右侧「获取验证码」60 秒倒计时）/设置密码（8-20 位，必须含字母和数字）/确认密码/昵称；「注册」按钮五项校验全通过才可点击，两次密码不一致单独提示；底部小字「已有账号？去登录」跳 login.html。

【页面4 frontend/settings.html 设置页】页头左 < 返回，居中标题「设置」；主体三组深色圆角卡片，每行左侧图标+文字+右侧「>」，行间细分隔线：第一组账号与安全、通用设置、通知设置、隐私设置；第二组存储空间（右侧 2.50 GB）、内容偏好调节、收货地址、添加小组件、未成年人模式（右侧「未开启」）；第三组新功能体验、帮助与客服、关于小红书；第四组卡片两行「切换账号」「退出登录」居中文字中间分割线；最底部两行灰色协议链接。「退出登录」清空 localStorage 里的 token 并跳 login.html。

【改 mine.html】右上角加一个设置图标，点击跳 settings.html。
【不要做】不改 publish.html、search.html、shiji.html、message.html；不改数据库表结构；不新增 npm 依赖；不用任何截图或位图充当 logo、图标和文字。

## 2026-12-08 | 大模型：Doubao
指令：首页频道栏要像小红书那样点击就地切换内容，不是跳到新页面。频道：推荐/视频/直播/短剧/旅行/彩妆/护肤/美甲/校园/数码/家居，右侧加「▾ 更多频道」面板。
结果：index.html 改为 fetch 调 /api/lj_notes?category=xxx 就地替换信息流，选中项放大加粗，11 个频道全部可用。

## 2026-12-08 | 大模型：Doubao
指令：视频、直播、短剧三个频道没有内容，补上；护肤、美甲也一起补。
结果：新增 backend/scripts/lj_seed_channels.js 插入 13 条笔记（视频 3、直播 3、短剧 3、护肤 2、美甲 2）；卡片按类型区分——视频/短剧右上角播放标，直播左上角「直播中」+ 人数，短剧显示「全 x 集｜x 万播放」。

## 2026-12-08 | 大模型：Doubao
指令：做这个侧边抽屉菜单（附小红书截图），六组卡片 + 底部扫一扫/帮助与客服/设置。
结果：抽成组件 frontend/lj_drawer.js + lj_drawer.css，首页与个人中心各引一行即复用；新增 12 个本地 SVG 图标。

## 2026-12-08 | 大模型：Doubao
指令：做这个页面（附创作者中心截图）。
结果：creator.html + lj_creator.css，含认证徽章、9 项作者权益卡、粉丝进度条、近 7 日数据、全部服务五项、创作灵感瀑布流；互动数取真实点赞求和，无埋点的指标不编假数据。

## 2026-12-08 | 大模型：Doubao
指令：先补后台管理器。
结果：新建 lj_comment 表与 role 字段，backend/controllers/lj_adminController.js 提供 14 个接口，frontend/admin 下 5 个页面（登录/仪表盘/笔记/用户/评论），仪表盘三张 ECharts 图数据全部来自 /api/lj_admin/stats，未登录返回 401 并跳登录页。

## 2026-12-08 | 大模型：Doubao
指令：表名要按评分要求加本人拼音前缀。
结果：RENAME TABLE note TO lj_note, user TO lj_user，同步替换 7 个后端文件共 20 处 SQL，重启后列表/详情/登录回归通过。

## 2026-12-08 | 大模型：Doubao
指令：文档命名统一用 linjie 前缀，重复的删掉。
结果：yuan_interface.md → linjie_interface.md（追加第十一节后台管理接口），yuan_database.md → linjie_database.md（追加第六节表名与第三实体），lj_schema.md → linjie_schema.md，删除重复的 lj_interface.md，提示词记录合并为根目录 linjie_prompt.md。

## 2026-12-08 | 大模型：Doubao
指令：先接搜索页（补最后一个点名接口）。
结果：search.html 由静态页改为真实搜索——输入框接 /api/lj_notes?keyword= 匹配标题/正文/标签，结果走双列瀑布流（三种图片比例错落），带搜索历史（localStorage 最近 10 条）、猜你想搜与热点榜点击即搜、分页「加载更多」、空结果与请求失败两种状态；结果态自动隐藏底部导航。搜索页现为第 5 个真正接接口的前台页面。

## 2026-12-08 | 大模型：Doubao
指令：美化一下（附后台笔记管理页窄窗口截图：侧栏挤压、表格被裁、搜索控件堆叠）。
结果：admin.css 追加约 200 行响应式规则——窗口 ≤980px 时侧栏由左侧竖栏改为顶部横条（导航横向排列、隐藏「当前：账号」文字只留两个链接），内容区恢复全宽；≤640px 时标题区与搜索区改为纵向；搜索输入框改为 flex 弹性（min 120 / max 420）不再把按钮挤成多行；表格加斑马纹、吸顶表头、更紧凑的操作按钮与缩略图描边；笔记表窄屏隐藏「标签」列、评论表窄屏隐藏「所属笔记」与「点赞」列，标题与评论内容改为最多两行，三张表均消除横向裁切。

## 2026-12-08 | 大模型：Doubao
指令：美化后窗口再拉窄（截图 570px 宽）用户表整列竖排、手机号与昵称重叠、删除按钮消失。
结果：定位为定宽表格在窄容器里把弹性列压成 0 宽（文字逐字竖排）。改为窄屏走自动表格布局，并在 ≤720px 只保留关键四列——笔记表留 ID/封面/标题/操作，用户表留 ID/头像/昵称/操作，评论表留 ID/评论内容/评论人/操作；操作列设 position:sticky 固定右侧，任何滚动位置都能点到编辑/删除；同时给五个后台页的 admin.css 加上版本号参数，避免改样式后浏览器读缓存看到旧效果。

## 2026-12-08 | 大模型：Doubao
指令：实验任务符合吗 / 修改。
结果：对照指导书任务 4「必须包含列表、详情、搜索」补齐独立搜索接口——新建 GET /api/lj_search（参数 kw/page/pageSize），把列表与搜索共用的 SQL 抽成 lj_query_notes，两接口只差入参与返回文案，空关键词返回空列表而不是报错；search.html 改调新接口，搜索历史、加载更多、空态逻辑不变。同时按任务 3「每页结构完整（页头、主体、页脚）」给 13 个缺页脚的页面统一补 <footer class="lj_pg_footer">，内容由 lj_pages.js 的 lj_lib.footer 统一渲染，样式在 lj_pages.css（深色底 #141414、11px、居中三行），并用 body:has(.lj_tabbar) 给有底部导航的页面多留 88px，避免被导航遮住。README、about.html、linjie_interface.md（新增 10.1 节）同步更新接口数量与说明。
