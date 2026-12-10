-- MySQL dump 10.13  Distrib 8.0.30, for Win64 (x86_64)
--
-- Host: localhost    Database: xhs_llm
-- ------------------------------------------------------
-- Server version	8.0.30

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Current Database: `xhs_llm`
--

CREATE DATABASE /*!32312 IF NOT EXISTS*/ `xhs_llm` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci */ /*!80016 DEFAULT ENCRYPTION='N' */;

USE `xhs_llm`;

--
-- Table structure for table `lj_comment`
--

DROP TABLE IF EXISTS `lj_comment`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `lj_comment` (
  `id` int NOT NULL AUTO_INCREMENT,
  `note_id` int NOT NULL,
  `user_id` int NOT NULL,
  `content` varchar(500) NOT NULL,
  `like_num` int NOT NULL DEFAULT '0',
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `lj_idx_note` (`note_id`),
  KEY `lj_idx_user` (`user_id`)
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `lj_comment`
--

LOCK TABLES `lj_comment` WRITE;
/*!40000 ALTER TABLE `lj_comment` DISABLE KEYS */;
INSERT INTO `lj_comment` VALUES (1,1,1,'这个真的有用，已收藏',12,'2026-12-08 13:23:47'),(2,2,2,'求链接，姐妹',49,'2026-12-08 13:23:47'),(3,3,3,'太真实了，我也是这样',86,'2026-12-08 13:23:47'),(4,4,4,'拍得好有氛围感',123,'2026-12-08 13:23:47'),(5,5,1,'按这个方法试了一周，确实有变化',160,'2026-12-08 13:23:47'),(6,6,2,'请问是在哪家店做的呀',197,'2026-12-08 13:23:47'),(7,7,3,'学到了，谢谢博主',234,'2026-12-08 13:23:47'),(8,8,4,'第一张图也太好看了吧',11,'2026-12-08 13:23:47');
/*!40000 ALTER TABLE `lj_comment` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `lj_note`
--

DROP TABLE IF EXISTS `lj_note`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `lj_note` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL DEFAULT '1',
  `title` varchar(60) NOT NULL,
  `content` text,
  `img` varchar(255) NOT NULL DEFAULT '',
  `tags` json DEFAULT NULL,
  `category` varchar(20) NOT NULL DEFAULT '其他',
  `ocr_text` text,
  `confidence` decimal(4,3) NOT NULL DEFAULT '0.000',
  `need_review` tinyint(1) NOT NULL DEFAULT '0',
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `lj_note_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `lj_user` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=38 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `lj_note`
--

LOCK TABLES `lj_note` WRITE;
/*!40000 ALTER TABLE `lj_note` DISABLE KEYS */;
INSERT INTO `lj_note` VALUES (1,2,'每天打开ipad跟选妃一样','把ipad屏幕摆满软件,像选妃一样翻牌子。','/img/note1.jpg','[\"#数码\", \"#日常\"]','数码','',0.950,0,'2026-12-02 09:00:00'),(2,3,'难怪大家都不注销校园卡。。。','毕业后才发现校园卡优惠有多香,食堂图书馆全靠它。','/img/note2.jpg','[\"#校园\", \"#生活\"]','校园','',0.920,0,'2026-12-02 10:07:00'),(3,4,'泡泡玛特招聘岗位','泡泡玛特校招开启,运营、设计、数据分析都有岗位。','/img/note3.jpg','[\"#求职\", \"#校招\"]','校园','招聘岗位:运营专员/视觉设计/数据分析',0.880,0,'2026-12-03 11:14:00'),(4,5,'做的好喜欢这次的美甲','这次猫眼黑胶美甲也太出片了,配上毛绒家居服绝了。','/img/note4.jpg','[\"#美甲\", \"#美妆\"]','美妆','',0.960,0,'2026-12-03 12:21:00'),(5,1,'周末逛了趟海之韵步道','大连的海之韵步道秋天真的美,海风配上木栈道,随手一拍都是屏保。','/img/6.jpg','[\"#大连\", \"#徒步\", \"#旅行\"]','旅行','',0.900,0,'2026-12-03 13:28:00'),(6,1,'眼影盘新色试色分享','这盘大地色眼影日常通勤绝了,肿眼泡也不怕。','/img/eyeshadow.jpg','[\"#眼影\", \"#美妆\", \"#试色\"]','美妆','眼影盘 焦糖大地色',0.930,0,'2026-12-03 14:35:00'),(7,2,'被问爆了的餐具盲盒开箱','9.9一箱的餐具盲盒,开出两个盘子一个杯子,血赚!','/img/tableware.jpg','[\"#好物\", \"#开箱\", \"#平价\"]','家居','',0.870,0,'2026-12-04 15:42:00'),(8,3,'海盐菠萝香水真的太上头了','前调海盐后调菠萝,夏天喷它就是行走的热带水果。','/img/perfume.jpg','[\"#香水\", \"#香氛\"]','美妆','海盐菠萝 鲜甜果香调',0.910,0,'2026-12-04 16:49:00'),(9,4,'旅行拍照姿势万能模板','背身回眸、侧脸看海、举杯遮脸,三招解决拍照尴尬。','/img/1.jpg','[\"#旅行\", \"#拍照姿势\"]','旅行','',0.890,0,'2026-12-04 17:56:00'),(10,5,'一茶一坐的静物摆拍练习','茶具摆拍第三课:侧逆光+浅景深,氛围感直接拉满。','/img/tableware.jpg','[\"#摄影\", \"#静物\"]','其他','',0.850,0,'2026-12-04 09:03:00'),(22,2,'睫毛这样贴，10 秒就搞定','睫毛这样贴，10 秒就搞定（演示数据）','/img/lashes.jpg','[\"视频\", \"00:12\"]','视频','',0.000,0,'2026-12-05 10:10:00'),(23,3,'夜色古镇，4K 延时','夜色古镇，4K 延时（演示数据）','/img/3.jpg','[\"视频\", \"00:28\"]','视频','',0.000,0,'2026-12-05 11:17:00'),(24,4,'海岛清晨，3 分钟看完','海岛清晨，3 分钟看完（演示数据）','/img/1.jpg','[\"视频\", \"01:05\"]','视频','',0.000,0,'2026-12-05 12:24:00'),(25,2,'海滨小城夜市直播','海滨小城夜市直播（演示数据）','/img/5.jpg','[\"直播\", \"126\"]','直播','',0.000,0,'2026-12-06 13:31:00'),(26,5,'机票捡漏，特价直飞','机票捡漏，特价直飞（演示数据）','/img/2.jpg','[\"直播\", \"52\"]','直播','',0.000,0,'2026-12-06 14:38:00'),(27,3,'海边日落，一起来看','海边日落，一起来看（演示数据）','/img/6.jpg','[\"直播\", \"14\"]','直播','',0.000,0,'2026-12-06 15:45:00'),(28,2,'春风别后','春风别后（演示数据：短剧频道）','/img/lj_drama1.jpg','[\"短剧\", \"全56集\", \"47万播放\"]','短剧','',0.000,0,'2026-12-06 16:52:00'),(29,4,'长夜微光','长夜微光（演示数据：短剧频道）','/img/lj_drama2.jpg','[\"短剧\", \"全100集\", \"329万播放\"]','短剧','',0.000,0,'2026-12-07 17:59:00'),(30,5,'山茶花开时','山茶花开时（演示数据：短剧频道）','/img/lj_drama3.jpg','[\"短剧\", \"全44集\", \"877万播放\"]','短剧','',0.000,0,'2026-12-07 09:06:00'),(31,3,'油皮换季维稳清单','油皮换季维稳清单（演示数据：护肤频道）','/img/lj_skin1.jpg','[\"护肤\", \"换季\"]','护肤','',0.000,0,'2026-12-07 10:13:00'),(32,2,'早 C 晚 A 一个月记录','早 C 晚 A 一个月记录（演示数据：护肤频道）','/img/lj_skin2.jpg','[\"护肤\", \"成分\"]','护肤','',0.000,0,'2026-12-07 11:20:00'),(33,4,'短甲也能做的猫眼','短甲也能做的猫眼（演示数据：美甲频道）','/img/lj_nail1.jpg','[\"美甲\", \"猫眼\"]','美甲','',0.000,0,'2026-12-08 12:27:00'),(34,5,'秋冬显白奶茶色','秋冬显白奶茶色（演示数据：美甲频道）','/img/lj_nail2.jpg','[\"美甲\", \"显白\"]','美甲','',0.000,0,'2026-12-08 13:34:00'),(37,1,'泡泡玛特招人啦！薪资6k起','泡泡玛特招聘岗位，综合月薪6000-8000元，五险二金福利齐全。岗位涵盖文员、内勤、网络安全等，应届生也能投！','/uploads/note_1796716506142.jpg','[\"#泡泡玛特\", \"#招聘\", \"#求职\", \"#打工人\", \"#工作\"]','其他','泡泡玛特招聘岗位\r\n\r\n薪资情况\r\n综合月薪：6000-8000元左右、五险二金\r\n朝九晚五、周末双休、法定假日休息\r\n节假日福利、带薪年假、年底奖金、员工体检\r\n\r\n招聘要求\r\n全日制大专及以上学历起报\r\n男女不限 应往届不限\r\n体检合格、政审合格\r\n年龄在22周岁-35周岁以内毕业生\r\n\r\n岗位专业\r\n岗位：文员岗、内勤岗、网络安全、大数据分析、管理岗\r\n专业：部分岗位专业不限，以下专业优先：\r\n经济学、信息安全、市场营销、统计学、人力资源\r\n商业分析、计算机科学、网络工程、广告学、工商管理\r\n电子信息、行政管理、数据科学、网络空间安全、应用数学、计算机等\r\n\r\n报名地点\r\n佛山、深圳、北京、上海、沈阳、杭州、合肥、天津、武汉、\r\n长沙、郑州、苏州（包括东三省）等',0.000,0,'2026-12-08 15:55:06');
/*!40000 ALTER TABLE `lj_note` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `lj_user`
--

DROP TABLE IF EXISTS `lj_user`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `lj_user` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nickname` varchar(50) NOT NULL,
  `avatar` varchar(255) NOT NULL DEFAULT '',
  `phone` varchar(20) DEFAULT NULL COMMENT '手机号，登录账号',
  `password` varchar(255) DEFAULT NULL COMMENT 'scrypt盐哈希',
  `role` tinyint NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_lj_user_phone` (`phone`)
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `lj_user`
--

LOCK TABLES `lj_user` WRITE;
/*!40000 ALTER TABLE `lj_user` DISABLE KEYS */;
INSERT INTO `lj_user` VALUES (1,'林大宝😈','/img/avatar_mine.jpg','13900000001','scrypt$dfa99ca9eb4d897f852848b4f7fd773d$4746ecbcc05035c50d5d924fe101dfdac11e75d02026f438534d17156e8b7803',0),(2,'木木','/img/avatar1.jpg',NULL,NULL,0),(3,'怪我太天真','/img/avatar2.jpg',NULL,NULL,0),(4,'小米求职','/img/avatar3.jpg',NULL,NULL,0),(5,'满一玛玛','/img/avatar1.jpg',NULL,NULL,0),(8,'管理员林洁','/img/avatar_mine.jpg','13800000000','scrypt$cc2f6b50b71ca2c94c5e0f0935b9331d$1f2c47e2a0fdd1c99864c72c58fd0d4872310bc6397d3a8516373860df490c27',1);
/*!40000 ALTER TABLE `lj_user` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-10 14:34:52
