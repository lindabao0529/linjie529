# linjie_database.md · 数据库文档（仅凭本文档即可重建整个数据库）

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

---

## 五、2026-12-07 追加：user 表升级（注册 / 登录功能）

注册页与登录页需要手机号和密码字段，在原有表结构上针对已有库执行以下 SQL（本机已执行）：

```sql
-- 1) 手机号（登录账号，唯一）
ALTER TABLE user
  ADD COLUMN phone VARCHAR(20) DEFAULT NULL COMMENT '手机号，登录账号' AFTER avatar;

-- 2) 密码（scrypt 加盐哈希，格式 scrypt$盐$哈希，库中不存明文）
ALTER TABLE user
  ADD COLUMN password VARCHAR(255) DEFAULT NULL COMMENT 'scrypt盐哈希，不存明文' AFTER phone;

-- 3) 手机号唯一索引
ALTER TABLE user ADD UNIQUE KEY uk_lj_user_phone (phone);
```

升级后 user 表字段：

| 字段 | 类型 | 键 | 说明 |
|---|---|---|---|
| id | INT | PRI | 自增主键 |
| nickname | VARCHAR(50) | | 昵称，注册时校验唯一性 |
| avatar | VARCHAR(255) | | 头像相对路径 |
| phone | VARCHAR(20) | UNI | 手机号，登录账号，唯一 |
| password | VARCHAR(255) | | `scrypt$盐$哈希`，104 字符，不存明文 |

> 说明：原有 5 条测试用户的 phone 与 password 为 NULL，不影响既有的笔记列表与详情；
> 新注册用户由 `/api/lj_user/register` 写入，密码经 `crypto.scryptSync` 加盐哈希，
> 登录时用 `crypto.timingSafeEqual` 比对，数据库与接口响应中均不出现明文密码。

---

## 六、2026-12-08 追加：表名规范化与第三实体

### 6.1 表名变更

按评分要求「表名以本人姓或名拼音开头」，两张旧表已改名（结构不变，数据保留）：

```sql
RENAME TABLE note TO lj_note, user TO lj_user;
```

前端页面与接口路径不受影响，只有 SQL 里的表名变化。上文第一至五节里的 `user` / `note` 一律读作 `lj_user` / `lj_note`。

### 6.2 lj_user 增加角色字段

```sql
ALTER TABLE lj_user ADD COLUMN role TINYINT NOT NULL DEFAULT 0;
```

`role = 0` 普通用户，`role = 1` 管理员。只有 `role = 1` 的账号可以登录后台（`/api/lj_admin/login`）。

### 6.3 第三实体：评论表 lj_comment

```sql
CREATE TABLE IF NOT EXISTS lj_comment (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  note_id     INT NOT NULL,
  user_id     INT NOT NULL,
  content     VARCHAR(500) NOT NULL,
  like_num    INT NOT NULL DEFAULT 0,
  create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY lj_idx_note (note_id),
  KEY lj_idx_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

字段说明：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | INT | 主键，自增 |
| note_id | INT | 所属笔记 id，对应 lj_note.id |
| user_id | INT | 评论人 id，对应 lj_user.id |
| content | VARCHAR(500) | 评论内容 |
| like_num | INT | 点赞数，默认 0 |
| create_time | DATETIME | 评论时间，默认当前时间 |

不建外键约束，改为普通索引 + 应用层维护：删除笔记或用户时，控制器会先清理对应评论，避免出现孤儿数据。

### 6.4 三张表的关系

```text
lj_user (1) ──< (n) lj_note      一个用户发布多条笔记（lj_note.user_id）
lj_user (1) ──< (n) lj_comment   一个用户发表多条评论（lj_comment.user_id）
lj_note (1) ──< (n) lj_comment   一条笔记下有多条评论（lj_comment.note_id）
```

### 6.5 初始化脚本

| 脚本 | 作用 |
| --- | --- |
| `scripts/lj_init_admin.js` | 建 lj_comment 表、给 lj_user 加 role、创建管理员账号、插入演示评论 |
| `scripts/lj_scatter_time.js` | 把演示笔记的发布时间分散到最近 7 天，让仪表盘趋势图有正常起伏 |
| `scripts/lj_seed_channels.js` | 插入视频 / 直播 / 短剧等频道的演示笔记 |

执行方式（在 backend 目录下）：

```bash
node scripts/lj_init_admin.js
```

### 6.6 当前数据量

| 表 | 条数 |
| --- | --- |
| lj_note | 23 |
| lj_user | 6（含 1 个管理员） |
| lj_comment | 8 |
