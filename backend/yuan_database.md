# yuan_database.md · 数据库文档（仅凭本文档即可重建整个数据库）

> 数据库：MySQL 8.0（本机实测 8.0.30）　库名：xhs_llm　字符集 utf8mb4
> 连接参数存放于 backend/.env（DB_HOST / DB_PORT / DB_USER / DB_PASSWORD / DB_NAME），
> 后端通过 mysql2/promise 连接池（backend/utils/lj_db.js）访问。
> 学号：24001010529　姓名：林洁

## 一、建库建表 SQL（可直接整段执行）

```sql
-- 建库
CREATE DATABASE IF NOT EXISTS xhs_llm DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE xhs_llm;

-- 用户表
CREATE TABLE IF NOT EXISTS user (
  id       INT AUTO_INCREMENT PRIMARY KEY,
  nickname VARCHAR(50) NOT NULL COMMENT '昵称',
  avatar   VARCHAR(255) NOT NULL DEFAULT '' COMMENT '头像路径'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户表';

-- 笔记表
CREATE TABLE IF NOT EXISTS note (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  user_id     INT NOT NULL DEFAULT 1 COMMENT '发布人，关联 user.id',
  title       VARCHAR(60) NOT NULL COMMENT '标题（后端截断到40字）',
  content     TEXT COMMENT '正文',
  img         VARCHAR(255) NOT NULL DEFAULT '' COMMENT '配图路径，上传图片为 /uploads/xxx',
  tags        JSON COMMENT '话题标签数组，如 ["#校园","#好物"]',
  category    VARCHAR(20) NOT NULL DEFAULT '其他' COMMENT '分类（白名单见接口文档）',
  ocr_text    TEXT COMMENT '图中识别出的文字（OCR）',
  confidence  DECIMAL(4,3) NOT NULL DEFAULT 0 COMMENT 'AI 生成置信度 0~1',
  need_review TINYINT(1) NOT NULL DEFAULT 0 COMMENT '是否需要人工复核 0/1',
  create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  FOREIGN KEY (user_id) REFERENCES user(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='笔记表';
```

## 二、字段说明

### user 表
| 字段 | 类型 | 说明 |
|---|---|---|
| id | INT 自增主键 | 用户 id，user_id=1 固定为发布页默认用户「林大宝😈」 |
| nickname | VARCHAR(50) | 昵称，列表接口中映射为 author 字段 |
| avatar | VARCHAR(255) | 头像相对路径（./img/avatar1.jpg 等），映射为 avatar 字段 |

### note 表
| 字段 | 类型 | 说明 |
|---|---|---|
| id | INT 自增主键 | 笔记 id，列表按它倒序返回 |
| user_id | INT 外键→user.id | 发布人 |
| title | VARCHAR(60) | 标题，必填（接口层已截断 40 字、空标题拒绝） |
| content | TEXT | 正文，最长 1200 字 |
| img | VARCHAR(255) | 种子笔记为 ./img/xxx，用户发布为 /uploads/note_时间戳.扩展名 |
| tags | JSON | 标签数组，最多 8 个，以 # 开头 |
| category | VARCHAR(20) | 分类白名单：美妆/穿搭/美食/旅行/家居/数码/校园/母婴/健身/其他 |
| ocr_text | TEXT | 图中文字原样转写，无文字为空串 |
| confidence | DECIMAL(4,3) | 0~1，手动发布的笔记为 0 |
| need_review | TINYINT(1) | 1=需人工复核 |
| create_time | DATETIME | 默认当前时间 |

> 说明：首页展示的 likeNum（点赞数）不在表结构中，由后端按 id 确定性生成（前 4 条
> 与原种子数据一致：917/980/201/1547），仅作界面演示。

## 三、测试数据（共 5 个用户 + 10 条笔记，少于下列条数可补插）

```sql
USE xhs_llm;

INSERT INTO user (id, nickname, avatar) VALUES
  (1,'林大宝😈','./img/avatar_mine.jpg'),
  (2,'木木','./img/avatar1.jpg'),
  (3,'怪我太天真','./img/avatar2.jpg'),
  (4,'小米求职','./img/avatar3.jpg'),
  (5,'满一玛玛','./img/avatar1.jpg');

INSERT INTO note (user_id, title, content, img, tags, category, ocr_text, confidence, need_review, create_time) VALUES
  (2,'每天打开ipad跟选妃一样','把ipad屏幕摆满软件,像选妃一样翻牌子。','./img/note1.jpg','["#数码","#日常"]','数码','',0.95,0,'2026-11-20 09:30:00'),
  (3,'难怪大家都不注销校园卡。。。','毕业后才发现校园卡优惠有多香,食堂图书馆全靠它。','./img/note2.jpg','["#校园","#生活"]','校园','',0.92,0,'2026-11-21 12:10:00'),
  (4,'泡泡玛特招聘岗位','泡泡玛特校招开启,运营、设计、数据分析都有岗位。','./img/note3.jpg','["#求职","#校招"]','校园','招聘岗位:运营专员/视觉设计/数据分析',0.88,0,'2026-11-22 15:40:00'),
  (5,'做的好喜欢这次的美甲','这次猫眼黑胶美甲也太出片了,配上毛绒家居服绝了。','./img/note4.jpg','["#美甲","#美妆"]','美妆','',0.96,0,'2026-11-23 18:20:00'),
  (1,'周末逛了趟海之韵步道','大连的海之韵步道秋天真的美,海风配上木栈道,随手一拍都是屏保。','./img/6.jpg','["#大连","#徒步","#旅行"]','旅行','',0.90,0,'2026-11-24 10:05:00'),
  (1,'眼影盘新色试色分享','这盘大地色眼影日常通勤绝了,肿眼泡也不怕。','./img/eyeshadow.jpg','["#眼影","#美妆","#试色"]','美妆','眼影盘 焦糖大地色',0.93,0,'2026-11-25 14:00:00'),
  (2,'被问爆了的餐具盲盒开箱','9.9一箱的餐具盲盒,开出两个盘子一个杯子,血赚!','./img/tableware.jpg','["#好物","#开箱","#平价"]','家居','',0.87,0,'2026-11-26 19:30:00'),
  (3,'海盐菠萝香水真的太上头了','前调海盐后调菠萝,夏天喷它就是行走的热带水果。','./img/perfume.jpg','["#香水","#香氛"]','美妆','海盐菠萝 鲜甜果香调',0.91,0,'2026-11-27 20:45:00'),
  (4,'旅行拍照姿势万能模板','背身回眸、侧脸看海、举杯遮脸,三招解决拍照尴尬。','./img/1.jpg','["#旅行","#拍照姿势"]','旅行','',0.89,0,'2026-11-28 08:15:00'),
  (5,'一茶一坐的静物摆拍练习','茶具摆拍第三课:侧逆光+浅景深,氛围感直接拉满。','./img/tableware.jpg','["#摄影","#静物"]','其他','',0.85,0,'2026-11-29 16:50:00');
```

## 四、重建步骤（全新机器）

1. 安装 MySQL 8.0 并启动服务（默认端口 3306）；
2. 用 root 执行「一、建库建表 SQL」整段脚本；
3. 执行「三、测试数据」整段脚本；
4. 在 backend/.env 中填入 DB_HOST / DB_PORT / DB_USER / DB_PASSWORD / DB_NAME；
5. `cd backend && npm i && node server.js`，访问 <http://localhost:8529/> 验证首页出现 10 条笔记。

| 建档时间：2026-12-05（数据层由 notes.json 迁移到 MySQL 8.0）
