-- MySQL dump 10.13  Distrib 8.0.13, for Win64 (x86_64)
--
-- Host: localhost    Database: qingheping
-- ------------------------------------------------------
-- Server version	8.0.13

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
 SET NAMES utf8mb4 ;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Current Database: `qingheping`
--

/*!40000 DROP DATABASE IF EXISTS `qingheping`*/;

CREATE DATABASE /*!32312 IF NOT EXISTS*/ `qingheping` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci */;

USE `qingheping`;

--
-- Table structure for table `qh_app_config`
--

DROP TABLE IF EXISTS `qh_app_config`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
 SET character_set_client = utf8mb4 ;
CREATE TABLE `qh_app_config` (
  `config_key` varchar(64) NOT NULL,
  `json_value` longtext,
  PRIMARY KEY (`config_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `qh_app_config`
--

LOCK TABLES `qh_app_config` WRITE;
/*!40000 ALTER TABLE `qh_app_config` DISABLE KEYS */;
INSERT INTO `qh_app_config` VALUES ('adviceMap','{\"A1\":\"对接老旧院落改造与适老化改造项目，优先解决无障碍坡道、楼道堆物等居民高频诉求，并公示改造工期。\",\"A2\":\"梳理社区商业网点缺口，优先补齐便民业态；引导商户参与社区消费场景营造。\",\"A3\":\"加密保洁清运频次，建立绿地养护与垃圾分类巡查台账，对垃圾满溢、黄土裸露点位挂图销号。\",\"A4\":\"挖掘社区历史文化与非遗资源，常态化开展公共文化活动，更新陈旧的展示墙与宣传阵地。\",\"B1\":\"提高议事协商频次，扩大居民议事参与面，规范居民公约与居务公开，把议事结果落到具体项目。\",\"B2\":\"完善人民调解组织覆盖，前移矛盾纠纷排查关口，提高化解率并做好回访记录。\",\"B3\":\"丰富新时代文明实践活动，建立邻里评议与诚信激励机制，对商户纠纷等反复问题建立长效公约。\",\"B4\":\"拓宽社会组织、驻区单位与社区基金参与渠道，推动资源开放与项目化运作。\",\"B5\":\"补齐智慧安防与服务场景覆盖盲区，完善设备台账并接入街道城运平台。\",\"B6\":\"加强消防通道、地下车库等重点点位排查，建立网格事件闭环处置与定期复查机制。\",\"C1\":\"对照十五分钟生活圈补齐养老托幼、助餐等服务时段与供给，公示服务清单与预约方式。\",\"C2\":\"增加便民网点与家政维修、再生资源回收可达性，推动便民服务清单线上化。\",\"C3\":\"培育社区美空间与特色街区，打造常态化社群活动项目，形成可持续运营机制。\",\"C4\":\"壮大志愿服务队伍，提高人均服务时长，保障志愿服务站常态化运行。\"}'),('bsFocus','[\"hhc\",\"gst\",\"xq\",\"yj\",\"hg\",\"al\"]'),('clients','{\"admin\":{\"key\":\"admin\",\"name\":\"管理端\",\"home\":\"dashboard\",\"shell\":\"社区治理评价系统\",\"user\":{\"name\":\"林晓\",\"role\":\"区级管理员\",\"avatar\":\"LY\"},\"account\":\"admin@jinniucn\",\"pwd\":\"qinghe2026\",\"sub\":\"管理端 · 数据驾驶舱 / 评价中心 / 指标与报告\",\"btn\":\"登录管理端\",\"hint\":\"已填入区级管理员演示账号，可直接登录\",\"eyebrow\":\"管理端 · 区级评价中心\",\"title\":\"让每一条评价<br>都有<em>回音</em>\",\"desc\":\"多模态识别、指标化评价、工单化整改、复评闭环——用一套可信的口径，把社区治理的“体感”和“数据”对齐。\",\"points\":[\"三章十四项客观指标\",\"满意度六微指数\",\"评价—整改—复评闭环\"],\"lvAi\":[\"AI 结构化 · 置信度 0.90\",\"垃圾满溢 · 已映射 A3 生态优化\"],\"lvWo\":[\"工单 WO20261221-0042 已分派\",\"2 小时时限 · 荷花池市场环卫班组\"]},\"resident\":{\"key\":\"resident\",\"name\":\"居民端\",\"home\":\"resident\",\"shell\":\"居民服务平台\",\"user\":{\"name\":\"李慧\",\"role\":\"荷花池社区居民\",\"avatar\":\"李\"},\"account\":\"13800006621\",\"pwd\":\"123456\",\"sub\":\"居民端 · 随手拍 / 满意度评价 / 进度查询\",\"btn\":\"进入居民端\",\"hint\":\"已填入居民李慧演示账号，可直接登录\",\"eyebrow\":\"居民端 · 居民服务平台\",\"title\":\"你的每一条反馈<br>都在<em>改变</em>社区\",\"desc\":\"随手拍下身边的问题，给社区治理打星评价，跟踪整改进度并在办结后确认——你的每一次参与都会进入评价口径，成为社区改进的依据。\",\"points\":[\"随手拍 + AI 预识别\",\"六微指数满意度评价\",\"进度查询与办结确认\"],\"lvAi\":[\"随手拍已提交 · AI 置信度 0.90\",\"垃圾满溢 → A3 生态优化 · 待立案\"],\"lvWo\":[\"你的上报已办结\",\"荷花池市场北侧垃圾收集点 · 待你确认\"]},\"worker\":{\"key\":\"worker\",\"name\":\"社区工作端\",\"home\":\"worker\",\"shell\":\"社区工作台\",\"user\":{\"name\":\"陈雪\",\"role\":\"网格员\",\"avatar\":\"陈\"},\"account\":\"chenxue@hhc\",\"pwd\":\"123456\",\"sub\":\"社区工作端 · 接单处置 / 拍照办结 / 网格巡查\",\"btn\":\"进入社区工作端\",\"hint\":\"已填入网格员陈雪演示账号，可直接登录\",\"eyebrow\":\"社区工作端 · 网格处置工作台\",\"title\":\"让每一条工单<br>都有<em>闭环</em>\",\"desc\":\"面向社区工作者、网格员与物业人员：接单响应、到场处置、拍照办结、提醒复评——一格一格巡到位，把居民反馈落成看得见的整改。\",\"points\":[\"待办工单与时限提醒\",\"拍照办结与复评提醒\",\"今日网格巡查打卡\"],\"lvAi\":[\"AI 预识别 · 置信度 0.90\",\"垃圾满溢 → A3 生态优化 · 建议 2 小时清运\"],\"lvWo\":[\"工单 WO20261221-0042 已分派\",\"紧急 · 2 小时时限 · 环卫班组待接单\"]}}'),('kbSuggestions','[\"综合得分是怎么计算的？\",\"客观指标权重怎么分配？\",\"六微指数包含哪些维度？\",\"当前数据能用于真实排名吗？\"]'),('meta','{\"brand\":\"青禾评\",\"system\":\"社区治理评价系统\",\"region\":\"成都市金牛区\",\"batch\":\"2026 年第四季度\",\"updated\":\"2026-12-21 10:05\",\"version\":\"v2026.4\",\"totalEvals\":2486,\"evalDelta\":12.4}'),('reportHist','[{\"id\":\"v3\",\"name\":\"2026Q4 季度报告\",\"time\":\"2026-12-21 10:05\",\"note\":\"当前版本 · 演示快照\"},{\"id\":\"v2\",\"name\":\"2026Q4 季度报告\",\"time\":\"2026-12-15 17:20\",\"note\":\"草稿 · 未含满意度合成\"},{\"id\":\"v1\",\"name\":\"2026Q3 季度报告\",\"time\":\"2026-10-08 09:30\",\"note\":\"历史归档\"}]'),('reportTemplates','[{\"id\":\"quarter\",\"name\":\"季度综合评价报告\",\"desc\":\"总体 + 维度 + 问题 + 整改建议\"},{\"id\":\"profile\",\"name\":\"社区画像专报\",\"desc\":\"单社区得分、短板与公开事实\"},{\"id\":\"weak\",\"name\":\"指标短板分析\",\"desc\":\"14 项指标横向对比与成因\"}]'),('rsScenes','[{\"key\":\"trash\",\"name\":\"垃圾满溢\",\"art\":\"trash\",\"ind\":\"A3\",\"loc\":\"荷花池市场北侧垃圾收集点\",\"scene\":\"环境卫生\",\"aiScene\":\"暴露垃圾 / 垃圾桶满溢\",\"conf\":0.9,\"ai\":\"检出暴露垃圾与垃圾桶满溢，判定「生态优化 · 环境卫生」不达标\",\"suggest\":\"建议 2 小时内完成清运并冲洗地面，同步核查保洁清运频次。\",\"sample\":\"市场北侧垃圾收集点的垃圾桶已经装满外溢，地上散落菜叶和包装袋，气味很重。\"},{\"key\":\"corridor\",\"name\":\"楼道堆物\",\"art\":\"corridor\",\"ind\":\"A1\",\"loc\":\"荷花池社区 5 号院 2 单元楼道\",\"scene\":\"安全隐患\",\"aiScene\":\"楼道堆物占用疏散通道\",\"conf\":0.86,\"ai\":\"检出楼道堆物占用疏散通道，判定「形态改善 · 院落整治」不达标\",\"suggest\":\"建议 2 小时内上门告知并组织清理，清理后拍照回传比对。\",\"sample\":\"楼道里堆了不少纸箱和旧家具，老人上下楼很不方便，也不安全。\"},{\"key\":\"car\",\"name\":\"消防通道被占\",\"art\":\"car\",\"ind\":\"B6\",\"loc\":\"荷花池社区 3 号院消防通道\",\"scene\":\"停车秩序\",\"aiScene\":\"车辆占用消防通道\",\"conf\":0.84,\"ai\":\"检出车辆占用消防通道，判定「综治 · 消防安全」不达标\",\"suggest\":\"建议 2 小时内联系车主挪车，增设禁停标识并纳入网格巡查。\",\"sample\":\"消防通道上停了两辆私家车，万一出事消防车根本进不来。\"},{\"key\":\"facility\",\"name\":\"设施破损\",\"art\":\"facility\",\"ind\":\"C2\",\"loc\":\"荷花池社区便民服务点\",\"scene\":\"设施损坏\",\"aiScene\":\"公共设施破损\",\"conf\":0.82,\"ai\":\"检出公共设施破损，判定「便民生活服务 · 设施维护」不达标\",\"suggest\":\"建议 24 小时内现场核查并安排维修，完成后拍照回传。\",\"sample\":\"便民服务点的座椅坏了，健身器材也有松动，老人小孩用着不安全。\"}]'),('trend','{\"m6\":{\"labels\":[\"7月\",\"8月\",\"9月\",\"10月\",\"11月\",\"12月\"],\"comp\":[78.2,78.5,78.8,79,79.3,79.6],\"obj\":[79,79.2,79.6,79.8,80.1,80.3],\"sat\":[76.4,76.8,77.1,77.4,77.7,78]},\"w12\":{\"labels\":[\"W1\",\"W2\",\"W3\",\"W4\",\"W5\",\"W6\",\"W7\",\"W8\",\"W9\",\"W10\",\"W11\",\"W12\"],\"comp\":[78.4,78.6,78.5,78.8,79,78.9,79.1,79.2,79.2,79.4,79.5,79.6],\"obj\":[79.1,79.3,79.3,79.6,79.8,79.7,79.9,80,80,80.1,80.2,80.3],\"sat\":[76.6,76.9,76.8,77.1,77.3,77.2,77.4,77.5,77.5,77.7,77.8,78]},\"delta\":{\"comp\":1.4,\"obj\":1.3,\"sat\":1.6,\"prev\":78.2}}'),('workerRoles','[{\"key\":\"grid\",\"name\":\"陈雪\",\"role\":\"网格员\",\"team\":\"荷花池社区 · 商圈网格 01\",\"color\":\"linear-gradient(135deg,#0B6FA8,#38BDF8)\",\"unit\":\"荷花池社区居委会 · 商圈共治小组\",\"duty\":\"巡格巡查 · 隐患排查 · 工单核实处置 · 网格事件上报\",\"orderNav\":\"我的工单\",\"orderTitle\":\"我的网格工单\",\"orderSub\":\"责任网格：商圈网格 01、荷花池网格 01—02\",\"patrolNav\":\"网格巡查\",\"patrolTitle\":\"今日网格巡查\",\"patrolSub\":\"荷花池社区 · 商圈网格 01\",\"patrolWord\":\"巡查\",\"itemWord\":\"个点位\",\"doneLabel\":\"已打卡\",\"btnLabel\":\"打卡\",\"patrolToast\":\"巡格打卡成功\",\"kpis\":[{\"tone\":\"coral\",\"ic\":\"alert\",\"label\":\"待响应\",\"src\":\"待响应\",\"hint\":\"网格新分派，2 小时内到场\"},{\"tone\":\"sky\",\"ic\":\"tool\",\"label\":\"办理中\",\"src\":\"办理中\",\"hint\":\"现场处置并拍照办结\"},{\"tone\":\"amber\",\"ic\":\"clock\",\"label\":\"待复评\",\"src\":\"待复评\",\"hint\":\"等待居民确认办结\"},{\"tone\":\"teal\",\"ic\":\"pin\",\"label\":\"今日巡查\",\"src\":\"patrol\",\"hintDone\":\"今日巡格已完成\",\"hintLeft\":\"还有 {n} 个点位待打卡\"}],\"patrol\":[{\"name\":\"荷花池市场东门\",\"tag\":\"消防通道\",\"ok\":true},{\"name\":\"荷花池社区 5 号院 2 单元\",\"tag\":\"老旧楼道\",\"ok\":true},{\"name\":\"荷花池商圈 2 楼公共通道\",\"tag\":\"商户消防\",\"ok\":true},{\"name\":\"日间照料中心\",\"tag\":\"独居老人\",\"ok\":false},{\"name\":\"市场北侧垃圾收集点\",\"tag\":\"环境卫生\",\"ok\":false}],\"notes\":[{\"tone\":\"coral\",\"t\":\"新工单已分派到网格\",\"d\":\"WO20261221-0044 荷花池社区 5 号院 2 单元楼道堆物，请 2 小时内到场核实。\",\"time\":\"刚刚\"},{\"tone\":\"amber\",\"t\":\"居民复评待确认\",\"d\":\"WO20261220-0046 飞线充电已办结，等待 5 号院居民确认。\",\"time\":\"2 小时前\"},{\"tone\":\"sky\",\"t\":\"巡查点位未打卡\",\"d\":\"日间照料中心、市场北侧垃圾收集点今日尚未巡查打卡。\",\"time\":\"今天 09:00\"}],\"tips\":[{\"tone\":\"coral\",\"ic\":\"clock\",\"t\":\"网格工单 2 小时内到场\",\"d\":\"接到分派后先到场核实，再按流程接单处置\"},{\"tone\":\"sky\",\"ic\":\"camera\",\"t\":\"办结须上传整改后照片\",\"d\":\"AI 前后比对通过后才提交居民复评\"},{\"tone\":\"teal\",\"ic\":\"pin\",\"t\":\"巡查点位每日至少巡查 2 次\",\"d\":\"重点点位：消防通道、老旧楼道、垃圾收集点\"}]},{\"key\":\"community\",\"name\":\"张敏\",\"role\":\"社区工作者\",\"team\":\"荷花池社区居委会 · 服务站\",\"color\":\"linear-gradient(135deg,#0B8377,#2CC6B4)\",\"unit\":\"荷花池社区居委会 · 服务站\",\"duty\":\"评价核实 · 居民走访 · 议事调解 · 满意度样本\",\"orderNav\":\"条线工单\",\"orderTitle\":\"我的条线工单\",\"orderSub\":\"条线：养老助餐、商户调解、院落自治\",\"patrolNav\":\"走访清单\",\"patrolTitle\":\"今日走访清单\",\"patrolSub\":\"荷花池社区居委会 · 服务站\",\"patrolWord\":\"走访\",\"itemWord\":\"项\",\"doneLabel\":\"已记录\",\"btnLabel\":\"记录\",\"patrolToast\":\"走访记录已保存\",\"evals\":true,\"kpis\":[{\"tone\":\"amber\",\"ic\":\"shield\",\"label\":\"待核实评价\",\"src\":\"pendingEvals\",\"hint\":\"AI 低置信度转人工复核\"},{\"tone\":\"coral\",\"ic\":\"alert\",\"label\":\"待响应工单\",\"src\":\"待响应\",\"hint\":\"24 小时内联系居民处置\"},{\"tone\":\"sky\",\"ic\":\"tool\",\"label\":\"办理中\",\"src\":\"办理中\",\"hint\":\"走访调解并留存记录\"},{\"tone\":\"teal\",\"ic\":\"users\",\"label\":\"今日走访\",\"src\":\"patrol\",\"hintDone\":\"今日走访全部完成\",\"hintLeft\":\"还有 {n} 项走访待完成\"}],\"patrol\":[{\"name\":\"日间照料中心独居老人走访\",\"tag\":\"独居老人 · 助餐回访\",\"ok\":true},{\"name\":\"荷花池商圈 2 楼商户回访\",\"tag\":\"商户调解 · 7 日回访\",\"ok\":true},{\"name\":\"5 号院院落议事会筹备\",\"tag\":\"居民议事 · 周四 14:00\",\"ok\":false},{\"name\":\"2026Q4 满意度样本电话回访\",\"tag\":\"满意度样本 · 12 户\",\"ok\":false}],\"notes\":[{\"tone\":\"coral\",\"t\":\"待响应工单：助浴预约不便\",\"d\":\"WO20261221-0047 日间照料中心助浴无法当日预约，请 24 小时内联系运营方。\",\"time\":\"刚刚\"},{\"tone\":\"amber\",\"t\":\"居民复评待确认\",\"d\":\"WO20261219-0033 养老助餐已办结，等待居民李慧确认。\",\"time\":\"2 小时前\"},{\"tone\":\"sky\",\"t\":\"低置信度评价待核实\",\"d\":\"EV202612210008 商户纠纷（置信度 0.71）转人工复核，核实后转工单。\",\"time\":\"今天 08:40\"}],\"tips\":[{\"tone\":\"amber\",\"ic\":\"shield\",\"t\":\"低置信度评价 24 小时内核实\",\"d\":\"核实成立即转工单，不成立需写明理由后归档\"},{\"tone\":\"sky\",\"ic\":\"users\",\"t\":\"走访与调解须留存记录\",\"d\":\"走访不少于 2 名居民在场，调解签订书面承诺\"},{\"tone\":\"teal\",\"ic\":\"check\",\"t\":\"居民 7 天未确认自动办结\",\"d\":\"复评通过后指标分回写社区季度得分\"}]},{\"key\":\"property\",\"name\":\"张海\",\"role\":\"物业人员\",\"team\":\"荷花池市场管理方 · 环卫班组\",\"color\":\"linear-gradient(135deg,#C2621B,#F0A22E)\",\"unit\":\"荷花池市场管理方 · 环卫班组\",\"duty\":\"环卫保洁 · 设施维修 · 消防通道管护 · 市场秩序\",\"orderNav\":\"物业工单\",\"orderTitle\":\"我的物业工单\",\"orderSub\":\"处置单位：荷花池市场管理方 · 环卫班组 / 物业维修组\",\"patrolNav\":\"物业巡检\",\"patrolTitle\":\"今日物业巡检\",\"patrolSub\":\"荷花池市场管理方 · 环卫班组\",\"patrolWord\":\"巡检\",\"itemWord\":\"个点位\",\"doneLabel\":\"已打卡\",\"btnLabel\":\"打卡\",\"patrolToast\":\"物业巡检打卡成功\",\"kpis\":[{\"tone\":\"coral\",\"ic\":\"alert\",\"label\":\"待接单\",\"src\":\"待响应\",\"hint\":\"尽快接单，避免超时\"},{\"tone\":\"sky\",\"ic\":\"tool\",\"label\":\"处置中\",\"src\":\"办理中\",\"hint\":\"到场维修并拍照办结\"},{\"tone\":\"amber\",\"ic\":\"check\",\"label\":\"已办结\",\"src\":\"已办结\",\"hint\":\"居民确认后完成回写\"},{\"tone\":\"teal\",\"ic\":\"pin\",\"label\":\"今日巡检\",\"src\":\"patrol\",\"hintDone\":\"今日物业巡检已完成\",\"hintLeft\":\"还有 {n} 个点位待巡检\"}],\"patrol\":[{\"name\":\"市场北侧垃圾收集点清运\",\"tag\":\"环卫保洁 · 满溢点位\",\"ok\":false},{\"name\":\"商圈 1 楼消防通道畅通\",\"tag\":\"消防安全 · 每日两次\",\"ok\":true},{\"name\":\"市场东门地砖维修围挡\",\"tag\":\"设施维修 · 施工点位\",\"ok\":false},{\"name\":\"商圈 2 楼公共卫生间保洁\",\"tag\":\"公厕管护 · 每 2 小时\",\"ok\":true},{\"name\":\"市场垃圾房冲洗除臭\",\"tag\":\"环境卫生 · 每日收市后\",\"ok\":false}],\"notes\":[{\"tone\":\"coral\",\"t\":\"紧急工单即将超时\",\"d\":\"WO20261221-0042 市场北侧垃圾收集点满溢，距超时不足 2 小时，请立即接单。\",\"time\":\"刚刚\"},{\"tone\":\"amber\",\"t\":\"新工单待接单\",\"d\":\"WO20261221-0043 商圈 1 楼消防通道被货物占用，请 6 小时内清理并反馈。\",\"time\":\"1 小时前\"},{\"tone\":\"sky\",\"t\":\"巡检点位未打卡\",\"d\":\"市场北侧垃圾收集点、市场垃圾房今日尚未巡检打卡。\",\"time\":\"今天 09:00\"}],\"tips\":[{\"tone\":\"coral\",\"ic\":\"clock\",\"t\":\"紧急工单 2 小时内响应\",\"d\":\"超时前 2 小时自动提醒，接单后进入处置中\"},{\"tone\":\"sky\",\"ic\":\"camera\",\"t\":\"办结须上传整改后照片\",\"d\":\"AI 前后比对通过后提交居民复评\"},{\"tone\":\"amber\",\"ic\":\"fire\",\"t\":\"消防通道与环卫点位每日巡检\",\"d\":\"发现占用、满溢立即处置并同步网格员\"}]}]');
/*!40000 ALTER TABLE `qh_app_config` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `qh_chapter`
--

DROP TABLE IF EXISTS `qh_chapter`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
 SET character_set_client = utf8mb4 ;
CREATE TABLE `qh_chapter` (
  `chapter_key` varchar(8) NOT NULL,
  `color` varchar(255) DEFAULT NULL,
  `full_name` varchar(255) DEFAULT NULL,
  `name` varchar(255) DEFAULT NULL,
  `sort_no` int(11) DEFAULT NULL,
  `weight` double NOT NULL,
  PRIMARY KEY (`chapter_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `qh_chapter`
--

LOCK TABLES `qh_chapter` WRITE;
/*!40000 ALTER TABLE `qh_chapter` DISABLE KEYS */;
INSERT INTO `qh_chapter` VALUES ('A','#0E9E8C','社区发展','发展',0,30),('B','#3B82F6','社区治理','治理',1,40),('C','#8B5CF6','社区服务','服务',2,30);
/*!40000 ALTER TABLE `qh_chapter` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `qh_community`
--

DROP TABLE IF EXISTS `qh_community`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
 SET character_set_client = utf8mb4 ;
CREATE TABLE `qh_community` (
  `id` varchar(16) NOT NULL,
  `comp` double NOT NULL,
  `delta` double NOT NULL,
  `form_name` varchar(255) DEFAULT NULL,
  `grade` varchar(255) DEFAULT NULL,
  `group_name` varchar(255) DEFAULT NULL,
  `households` int(11) NOT NULL,
  `name` varchar(255) DEFAULT NULL,
  `obj` double NOT NULL,
  `pub_info` varchar(500) DEFAULT NULL,
  `rank_no` int(11) DEFAULT NULL,
  `sat` double NOT NULL,
  `short_name` varchar(255) DEFAULT NULL,
  `street` varchar(255) DEFAULT NULL,
  `type_name` varchar(255) DEFAULT NULL,
  `built_year` int(11) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `qh_community`
--

LOCK TABLES `qh_community` WRITE;
/*!40000 ALTER TABLE `qh_community` DISABLE KEYS */;
INSERT INTO `qh_community` VALUES ('al',83.5,0.8,'商品房','良好','商品房类',4150,'奥林社区',86.6,'本次未找到可靠公开数值',2,76.3,'奥林','茶店子街道','多元共治型',2008),('gst',85.7,0.6,'新建更新','优秀','商品房类',3680,'高笋塘社区',90.2,'本次未找到可靠公开数值',1,75.1,'高笋塘','驷马桥街道','智慧科技型',2016),('hg',76.7,-0.3,'老旧院落','良好','老旧院落类',2860,'工人村社区',76.5,'本次未找到可靠公开数值',5,77.2,'工人村','驷马桥街道','自治互助型',1985),('hhc',73.4,-0.9,'商圈混合','合格','老旧院落类',5230,'荷花池社区',70.3,'本次未找到可靠公开数值',6,80.5,'荷花池','荷花池街道','慈善友邻型',1992),('xq',77.4,0.4,'安置混合','良好','老旧院落类',3420,'新桥社区',76.3,'8747 户（四川省政府网站 2023 报道；另一来源写 8700 余户）',4,80.1,'新桥','沙河源街道','贴心关爱型',2001),('yj',80.8,1.2,'涉农转型','良好','涉农转型类',1980,'跃进社区',81.7,'本次未找到可靠公开数值',3,78.6,'跃进','西华街道','人文生态型',1998);
/*!40000 ALTER TABLE `qh_community` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `qh_community_chapter`
--

DROP TABLE IF EXISTS `qh_community_chapter`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
 SET character_set_client = utf8mb4 ;
CREATE TABLE `qh_community_chapter` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `chapter_key` varchar(4) DEFAULT NULL,
  `community_id` varchar(16) DEFAULT NULL,
  `score` double NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UKqoeia5ovfimncxtwofyy7xw1v` (`community_id`,`chapter_key`)
) ENGINE=InnoDB AUTO_INCREMENT=19 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `qh_community_chapter`
--

LOCK TABLES `qh_community_chapter` WRITE;
/*!40000 ALTER TABLE `qh_community_chapter` DISABLE KEYS */;
INSERT INTO `qh_community_chapter` VALUES (1,'A','gst',91.8),(2,'B','gst',91),(3,'C','gst',87.6),(4,'A','al',83.2),(5,'B','al',86.5),(6,'C','al',90.2),(7,'A','yj',85.5),(8,'B','yj',81.7),(9,'C','yj',78),(10,'A','xq',77.1),(11,'B','xq',76.1),(12,'C','xq',75.7),(13,'A','hg',74.5),(14,'B','hg',77.1),(15,'C','hg',77.5),(16,'A','hhc',70.4),(17,'B','hhc',72),(18,'C','hhc',67.9);
/*!40000 ALTER TABLE `qh_community_chapter` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `qh_community_fact`
--

DROP TABLE IF EXISTS `qh_community_fact`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
 SET character_set_client = utf8mb4 ;
CREATE TABLE `qh_community_fact` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `community_id` varchar(16) DEFAULT NULL,
  `fact_date` varchar(16) DEFAULT NULL,
  `sort_no` int(11) DEFAULT NULL,
  `source_name` varchar(255) DEFAULT NULL,
  `summary` varchar(600) DEFAULT NULL,
  `tag` varchar(255) DEFAULT NULL,
  `title` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `qh_community_fact`
--

LOCK TABLES `qh_community_fact` WRITE;
/*!40000 ALTER TABLE `qh_community_fact` DISABLE KEYS */;
INSERT INTO `qh_community_fact` VALUES (1,'gst','2024-12-26',0,'四川经济网','2024 年 6 月实现议事驿站覆盖；各点月均收集民情 24 条，直接协调解决率超过 92%；全年活动 100 余场、志愿者 200 余名、8 支队伍。','自治 · 共治 · 服务 · 问题处置 · 形态改善','“笋宝”新型宜居社区治理五大路径'),(2,'al','2024-03-21',0,'人民网四川频道','上世纪 90 年代建成；聚集 30 余位传统手艺人、20 余家特色美食商家；2023 年底“春风五礼”销售额近 30 万元。','共治 · 业态 · 特色服务 · 文态','“春风五礼”与商居共治联盟'),(3,'yj','2024-03-15',0,'人民网四川频道','2018 年入选四川首批“创特色”；推进有机更新、天府艺术公园、党群服务中心、友谊食堂、一刻钟便民生活圈与“四事四共”议事平台。','形态 · 生态 · 文态 · 公共服务','老城新生再启芳华'),(4,'xq','2023-03-14',0,'四川省人民政府网站','服务面积 1.04 平方公里，5 个小区／院落，3 条河道合计约 3 公里；建立河长工作室、巡查和志愿机制。','生态 · 综治 · 志愿服务','基层河湖管护看新桥社区'),(5,'xq','2023-09-14',1,'共产党员网','常住居民 8700 余户、2.2 万余人；5 座公园；5 大类 21 项直接办理、8 大类 66 项协助办理，月均服务 6000 余人次。','公共服务 · 生态 · 共治','坚持党建引领、深化多方共融'),(6,'hg','2023-06-12',0,'人民网四川频道','59 人参加仪式，5 个联盟单位、50 名个人成员／协调者；以工作坊、坝坝会、茶话会等形式收集居民意见。','自治 · 共治 · 居民参与','“四大关系”韧性社区共同行动'),(7,'hhc','2022-02-16',0,'搜狐转载（来源：成都民政）','2021 年筹款活动 9 场、参与 3200 余人次、社区慈善基金 76100 余元，实施 30 多个微项目。','共治 · 志愿服务 · 特色项目','“荷花公益”慈善行动'),(8,'hhc','2023-12-28',1,'金台资讯（搜狐页面）','单场活动 70 余家企业／商家／组织参与，现场募集超 10 万元，宣传志愿服务和慈善友邻创建。','共治 · 志愿服务 · 特色项目','社商联手献爱心，共建慈善友邻型社区');
/*!40000 ALTER TABLE `qh_community_fact` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `qh_community_indicator`
--

DROP TABLE IF EXISTS `qh_community_indicator`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
 SET character_set_client = utf8mb4 ;
CREATE TABLE `qh_community_indicator` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `ind_code` varchar(8) DEFAULT NULL,
  `community_id` varchar(16) DEFAULT NULL,
  `score` double NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UK1hpsmm274o9kwve59ijs5jork` (`community_id`,`ind_code`)
) ENGINE=InnoDB AUTO_INCREMENT=85 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `qh_community_indicator`
--

LOCK TABLES `qh_community_indicator` WRITE;
/*!40000 ALTER TABLE `qh_community_indicator` DISABLE KEYS */;
INSERT INTO `qh_community_indicator` VALUES (1,'A1','gst',90),(2,'A2','gst',95),(3,'A3','gst',92),(4,'A4','gst',90),(5,'B1','gst',88),(6,'B2','gst',89),(7,'B3','gst',90),(8,'B4','gst',91),(9,'B5','gst',98),(10,'B6','gst',93),(11,'C1','gst',86),(12,'C2','gst',87),(13,'C3','gst',91),(14,'C4','gst',89),(15,'A1','al',81),(16,'A2','al',87),(17,'A3','al',83),(18,'A4','al',82),(19,'B1','al',90),(20,'B2','al',91),(21,'B3','al',81),(22,'B4','al',87),(23,'B5','al',83),(24,'B6','al',84),(25,'C1','al',88),(26,'C2','al',93),(27,'C3','al',90),(28,'C4','al',91),(29,'A1','yj',82),(30,'A2','yj',83),(31,'A3','yj',90),(32,'A4','yj',90),(33,'B1','yj',80),(34,'B2','yj',81),(35,'B3','yj',82),(36,'B4','yj',83),(37,'B5','yj',81),(38,'B6','yj',85),(39,'C1','yj',78),(40,'C2','yj',75),(41,'C3','yj',80),(42,'C4','yj',81),(43,'A1','xq',79),(44,'A2','xq',78),(45,'A3','xq',79),(46,'A4','xq',69),(47,'B1','xq',75),(48,'B2','xq',76),(49,'B3','xq',80),(50,'B4','xq',76),(51,'B5','xq',79),(52,'B6','xq',69),(53,'C1','xq',77),(54,'C2','xq',74),(55,'C3','xq',75),(56,'C4','xq',76),(57,'A1','hg',70),(58,'A2','hg',77),(59,'A3','hg',75),(60,'A4','hg',79),(61,'B1','hg',79),(62,'B2','hg',75),(63,'B3','hg',80),(64,'B4','hg',77),(65,'B5','hg',72),(66,'B6','hg',79),(67,'C1','hg',83),(68,'C2','hg',73),(69,'C3','hg',74),(70,'C4','hg',75),(71,'A1','hhc',67),(72,'A2','hhc',73),(73,'A3','hhc',69),(74,'A4','hhc',75),(75,'B1','hhc',70),(76,'B2','hhc',71),(77,'B3','hhc',74),(78,'B4','hhc',73),(79,'B5','hhc',74),(80,'B6','hhc',71),(81,'C1','hhc',65),(82,'C2','hhc',69),(83,'C3','hhc',70),(84,'C4','hhc',71);
/*!40000 ALTER TABLE `qh_community_indicator` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `qh_community_sat`
--

DROP TABLE IF EXISTS `qh_community_sat`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
 SET character_set_client = utf8mb4 ;
CREATE TABLE `qh_community_sat` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `sat_code` varchar(8) DEFAULT NULL,
  `community_id` varchar(16) DEFAULT NULL,
  `score` double NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UK9v0k3og43o5dhb1npk92dmv1k` (`community_id`,`sat_code`)
) ENGINE=InnoDB AUTO_INCREMENT=37 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `qh_community_sat`
--

LOCK TABLES `qh_community_sat` WRITE;
/*!40000 ALTER TABLE `qh_community_sat` DISABLE KEYS */;
INSERT INTO `qh_community_sat` VALUES (1,'S1','gst',84),(2,'S2','gst',79),(3,'S3','gst',74),(4,'S4','gst',69),(5,'S5','gst',64),(6,'S6','gst',80.6),(7,'S1','al',77),(8,'S2','al',72),(9,'S3','al',67),(10,'S4','al',62),(11,'S5','al',93),(12,'S6','al',88),(13,'S1','yj',67),(14,'S2','yj',62),(15,'S3','yj',93),(16,'S4','yj',88),(17,'S5','yj',83),(18,'S6','yj',78),(19,'S1','xq',80.6),(20,'S2','xq',90),(21,'S3','xq',85),(22,'S4','xq',80),(23,'S5','xq',75),(24,'S6','xq',70),(25,'S1','hg',73),(26,'S2','hg',68),(27,'S3','hg',63),(28,'S4','hg',86.8),(29,'S5','hg',89),(30,'S6','hg',84),(31,'S1','hhc',93),(32,'S2','hhc',88),(33,'S3','hhc',83),(34,'S4','hhc',78),(35,'S5','hhc',73),(36,'S6','hhc',68);
/*!40000 ALTER TABLE `qh_community_sat` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `qh_evaluation`
--

DROP TABLE IF EXISTS `qh_evaluation`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
 SET character_set_client = utf8mb4 ;
CREATE TABLE `qh_evaluation` (
  `id` varchar(32) NOT NULL,
  `ai` varchar(500) DEFAULT NULL,
  `art` varchar(255) DEFAULT NULL,
  `channel` varchar(255) DEFAULT NULL,
  `cid` varchar(16) DEFAULT NULL,
  `conf` double NOT NULL,
  `ind_code` varchar(8) DEFAULT NULL,
  `loc` varchar(255) DEFAULT NULL,
  `order_id` varchar(32) DEFAULT NULL,
  `pol` int(11) NOT NULL,
  `risk` varchar(255) DEFAULT NULL,
  `scene` varchar(255) DEFAULT NULL,
  `status` varchar(255) DEFAULT NULL,
  `suggest` varchar(500) DEFAULT NULL,
  `content` varchar(1000) DEFAULT NULL,
  `time_str` varchar(24) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `qh_evaluation`
--

LOCK TABLES `qh_evaluation` WRITE;
/*!40000 ALTER TABLE `qh_evaluation` DISABLE KEYS */;
INSERT INTO `qh_evaluation` VALUES ('EV202612190037','助餐服务时段覆盖不足，判定「基本公共服务 · 养老助餐」不达标','facility','随手拍','hhc',0.78,'C1','荷花池社区日间照料中心','WO20261219-0033',-2,'中','其他','已转工单','建议增设晚餐时段或引入配送，5 个工作日内给出方案。','日间照料中心的助餐只在中午开一个小时，晚上下班的子女根本来不及给老人打饭。','2026-12-19 09:15'),('EV202612190038','识别到助餐、助浴、康复 3 类服务，判定「基本公共服务」达标','facility','随手拍','xq',0.8,'C1','新桥社区日间照料中心',NULL,1,'低','其他','已采纳','建议同步在线上公开服务时段与预约方式。','日间照料中心把助餐、助浴、康复 3 类服务项目都公示上墙了，很清楚。','2026-12-19 10:40'),('EV202612190039','设备覆盖低于标准，判定「智治 · 安防覆盖」部分达标','facility','巡查上报','hg',0.8,'B5','工人村社区 5 号院主出入口','WO20261220-0035',-1,'中','设施损坏','已转工单','建议 5 个工作日内补点并完善设备台账，接入街道城运平台。','智慧安防设备台账缺失，摄像头只覆盖了主出入口，院落后侧基本是盲区。','2026-12-19 16:20'),('EV202612200043','植被覆盖不足，判定「生态优化 · 绿地养护」部分达标','tree','随手拍','yj',0.8,'A3','跃进社区天府艺术公园东侧绿地',NULL,-1,'中','环境卫生','待复核','建议 5 个工作日内补植草皮并设置汀步，避免再次踩踏。','公园东侧有一片绿地黄土裸露，草皮被踩没了，下雨天全是泥，看起很不舒服。','2026-12-20 11:05'),('EV202612200044','识别到农耕文化元素，判定「文态塑造」达标','poster','随手拍','yj',0.8,'A4','跃进社区川西林盘文化走廊',NULL,2,'低','其他','已采纳','可作为社区文化场景案例，纳入下季度共建计划。','林盘边上的农耕文化展示墙做得很好，周末很多家长带娃娃来拍照打卡。','2026-12-20 14:26'),('EV202612200045','识别到 12 类便民服务，判定「便民生活服务」达标','generic','巡查上报','al',0.9,'C2','奥林社区便民服务一条街',NULL,1,'低','其他','已采纳','建议补充线上预约入口，提升可达性。','社区商业网点公示了便民服务清单，涵盖维修、家政、缝纫等 12 类服务。','2026-12-20 15:02'),('EV202612200046','识别到平台与 6 类感知设备，判定「智治」达标','facility','巡查上报','gst',0.9,'B5','高笋塘社区智慧治理中心',NULL,2,'低','其他','已采纳','建议整理为「智治」典型案例，供其他社区参考。','智慧社区综合平台大屏运行正常，安防、消防、环境等 6 类感知设备均已接入。','2026-12-20 16:10'),('EV202612200047','识别到便利店、药店、洗衣店，判定「业态提升」达标','generic','巡查上报','gst',0.9,'A2','高笋塘社区商业综合体一层',NULL,2,'低','其他','已采纳','可作为「业态提升」正面案例纳入季度报告。','社区商业综合体一层便民业态齐全，便利店、药店、洗衣店都在步行 5 分钟范围内。','2026-12-20 17:30'),('EV202612210008','文本分类为邻里（商户）纠纷，判定「德治 · 邻里关系」部分达标；置信度偏低，建议人工复核','generic','语音','hhc',0.71,'B3','荷花池商圈 2 楼公共通道',NULL,-1,'中','其他','待复核','建议人工复核并转交社区调解室，7 日内回访一次。','两家商户因为门口堆货吵起来了，社区来调解过，但最近又有反复，希望有个长效的办法。','2026-12-21 08:40'),('EV202612210009','未识别到坡道与扶手，判定「形态改善 · 无障碍改造」不达标','rail','随手拍','xq',0.8,'A1','新桥丽景 7 栋 1 单元入口','WO20261221-0041',-2,'中','设施损坏','已转工单','建议 24 小时内现场勘测，纳入老旧院落适老化改造清单并公示工期。','单元门口只有台阶没有坡道，推婴儿车和坐轮椅的老年人进出都要靠人抬，希望能加装无障碍坡道。','2026-12-21 08:55'),('EV202612210010','连续 3 帧检出车辆占用消防通道，判定「综治 · 消防安全」不达标','car','随手拍','al',0.82,'B6','奥林春天小区地下车库 B1 入口','WO20261221-0040',-2,'高','停车秩序','已转工单','建议 2 小时内联系车主挪车并设置禁停标识，纳入网格日常巡查。','地下车库出口的消防通道又被两辆私家车占起停了，物业劝了也没用，万一出事消防车根本进不来。','2026-12-21 09:20'),('EV202612210011','检出楼道堆物占用疏散通道，判定「形态改善 · 院落整治」不达标','corridor','随手拍','hg',0.86,'A1','工人村 3 号院 2 单元楼道',NULL,-2,'高','安全隐患','待立案','建议 2 小时内上门告知并组织清理，清理后拍照回传比对。','3 号楼 2 单元楼道纸箱和旧家具堆在楼道，消防通道被占，老人上下楼很不方便。','2026-12-21 09:48'),('EV202612210012','检出暴露垃圾与垃圾桶满溢，判定「生态优化 · 环境卫生」不达标','trash','随手拍','hhc',0.9,'A3','荷花池市场北侧垃圾收集点','WO20261221-0042',-2,'高','环境卫生','已转工单','建议 2 小时内完成清运并冲洗地面，同步核查市场保洁清运频次。','市场北侧垃圾收集点的桶已经装满外溢，地上散落菜叶和包装袋，气味很重，连续三天没人清运。','2026-12-21 10:12');
/*!40000 ALTER TABLE `qh_evaluation` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `qh_indicator`
--

DROP TABLE IF EXISTS `qh_indicator`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
 SET character_set_client = utf8mb4 ;
CREATE TABLE `qh_indicator` (
  `code` varchar(8) NOT NULL,
  `chapter_key` varchar(4) DEFAULT NULL,
  `clause_text` varchar(255) DEFAULT NULL,
  `name` varchar(255) DEFAULT NULL,
  `obs` varchar(1000) DEFAULT NULL,
  `short_name` varchar(255) DEFAULT NULL,
  `sort_no` int(11) DEFAULT NULL,
  `data_source` varchar(255) DEFAULT NULL,
  `weight` double NOT NULL,
  PRIMARY KEY (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `qh_indicator`
--

LOCK TABLES `qh_indicator` WRITE;
/*!40000 ALTER TABLE `qh_indicator` DISABLE KEYS */;
INSERT INTO `qh_indicator` VALUES ('A1','A','第十二条','形态改善','老旧院落改造完成率；公共空间与绿道可达性；无障碍与适老化改造；背街小巷与特色街区整治','形态改善',0,'住建/城管部门台账 + 现场核验',10),('A2','A','第十三条','业态提升','社区商业网点密度；生活性服务业项目数；社区消费场景营造','业态提升',1,'商务部门台账 + 现场走访',8),('A3','A','第十四条','生态优化','垃圾分类准确率；绿地养护完好率；环境卫生达标率','生态优化',2,'城管巡查 + 多模态证据',7),('A4','A','第十五条','文态塑造','历史建筑与非遗传习；公共文化活动场次；天府文化场景','文态塑造',3,'文旅部门台账 + 活动记录',5),('B1','B','第二十条','自治','议事协商开展频次；居民议事参与率；居民公约与居务公开','自治',4,'社区议事台账 + 居务公开记录',10),('B2','B','第二十一条','法治','人民调解组织覆盖率；矛盾纠纷化解率；法治宣传场次','法治',5,'司法所台账 + 调解卷宗',6),('B3','B','第二十二条','德治','新时代文明实践活动场次；道德评议与诚信激励；邻里关系和谐度','德治',6,'文明实践站记录 + 居民评价',6),('B4','B','第二十三条','共治','社会组织与社会企业参与；驻区单位资源开放；社区基金运行','共治',7,'社会组织台账 + 社区基金账目',8),('B5','B','第二十四条','智治','智慧服务场景覆盖；智慧安防设备覆盖；数据平台接入与隐私保护','智治',8,'街道城运中心 + 设备台账',6),('B6','B','第二十五条','综治','消防安全达标；网格事件处置效率；风险隐患排查','综治',9,'网格事件系统 + 消防检查记录',4),('C1','C','第二十七条','基本公共服务','十五分钟生活圈完备率；社区综合体服务项目；养老托幼服务供给','基本公共服务',10,'民政/教育/卫健部门数据',12),('C2','C','第三十一条','便民生活服务','便民网点密度；家政维修可及性；再生资源回收点','便民服务',11,'商务部门台账 + 现场走访',8),('C3','C','第三十二条','特色项目服务','社区美空间；特色街区运营；社群活动项目','特色服务',12,'社区项目台账 + 现场核验',5),('C4','C','第三十三条','社区志愿服务','志愿服务队伍数；人均服务时长；志愿服务站运行','志愿服务',13,'志愿服务信息系统',5);
/*!40000 ALTER TABLE `qh_indicator` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `qh_kb_article`
--

DROP TABLE IF EXISTS `qh_kb_article`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
 SET character_set_client = utf8mb4 ;
CREATE TABLE `qh_kb_article` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `answer_html` longtext,
  `cases_json` longtext,
  `keys_csv` varchar(500) DEFAULT NULL,
  `question` varchar(255) DEFAULT NULL,
  `sort_no` int(11) DEFAULT NULL,
  `sources_json` longtext,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `qh_kb_article`
--

LOCK TABLES `qh_kb_article` WRITE;
/*!40000 ALTER TABLE `qh_kb_article` DISABLE KEYS */;
INSERT INTO `qh_kb_article` VALUES (1,'综合得分采用「客观 + 满意度」双轨合成口径：<strong>综合分 = 0.7 × 客观分 + 0.3 × 满意度分</strong>。客观分由 14 项指标加权求和（合计 100 分），满意度分由六微指数加权求和（合计 100 分）。<br><br>以高笋塘社区为例：客观分 90.2、满意度分 75.1，综合分 = 0.7 × 90.2 + 0.3 × 75.1 = <strong>85.7</strong>，为本次唯一「优秀」档。<i class=\"cite-ref\" data-src=\"s1\">[1]</i><i class=\"cite-ref\" data-src=\"s2\">[2]</i>','[\"高笋塘社区客观分 90.2（第 1），满意度 75.1（第 6）——硬件强、体感弱\",\"新桥社区客观 76.3（第 5），满意度 80.1（第 2）——体感优于硬件\"]','综合,怎么算,计算,口径,公式,得分','综合得分是怎么计算的？',0,'[{\"id\":\"s1\",\"no\":\"01\",\"title\":\"青禾评数据包 · 先看这里\",\"meta\":\"评分口径说明\",\"rel\":\"直接依据\",\"text\":\"综合分 = 0.7×客观分 + 0.3×满意度；客观 14 项合计 100 分；满意度六微指数合计 100 分。\"},{\"id\":\"s2\",\"no\":\"02\",\"title\":\"演示总览 · 社区评分快照\",\"meta\":\"2026Q4 批次\",\"rel\":\"直接依据\",\"text\":\"高笋塘 90.2 / 75.1 / 85.7；奥林 86.6 / 76.3 / 83.5；跃进 81.7 / 78.6 / 80.8；新桥 76.3 / 80.1 / 77.4；工人村 76.5 / 77.2 / 76.7；荷花池 70.3 / 80.5 / 73.4。\"}]'),(2,'客观评价共 <strong>3 章 14 项、合计 100 分</strong>，依据《成都市社区发展治理促进条例》设置：<br><br>· <strong>发展（30 分）</strong>：形态改善 10、业态提升 8、生态优化 7、文态塑造 5<br>· <strong>治理（40 分）</strong>：自治 10、法治 6、德治 6、共治 8、智治 6、综治 4<br>· <strong>服务（30 分）</strong>：基本公共服务 12、便民生活服务 8、特色项目服务 5、社区志愿服务 5<br><br>其中权重最高的是「基本公共服务」（12 分）、「形态改善」和「自治」（各 10 分）。<i class=\"cite-ref\" data-src=\"s1\">[1]</i>','[\"14 项指标区均分最低：形态改善 78.2、便民生活服务 78.5、基本公共服务 79.5\",\"荷花池社区基本公共服务仅 65 分，为全部社区×指标中的最低值\"]','14项,指标,权重,客观,三章,发展,治理,服务','客观评价指标有哪些，权重怎么分配？',1,'[{\"id\":\"s1\",\"no\":\"01\",\"title\":\"客观指标 14 项 · 权重表\",\"meta\":\"青禾评数据包\",\"rel\":\"直接依据\",\"text\":\"A1 10 / A2 8 / A3 7 / A4 5；B1 10 / B2 6 / B3 6 / B4 8 / B5 6 / B6 4；C1 12 / C2 8 / C3 5 / C4 5，权重合计 100 分。\"}]'),(3,'满意度采用六微指数，参考成华区「美好社区」指数公开报道，合计 100 分：<strong>安全（16）、健康（17）、便利（17）、舒适（17）、活力（16）、亲和（17）</strong>。六项均通过居民统一问卷采集，反映就医、办事、环境、文化活动、邻里关系等主观感受。<br><br>需要说明的是，当前系统内的分值为<strong>合成演示值</strong>，并非问卷回收结果；正式评分应使用同周期统一问卷并记录有效样本数。<i class=\"cite-ref\" data-src=\"s1\">[1]</i>','[\"区均最低：健康微指数 76.5、舒适 77.3、便利 77.5\",\"跃进社区健康微指数 62 分最低，但便利微指数 93 分最高\"]','六微,满意度,微指数,问卷,居民','居民满意度「六微指数」包含哪些维度？',2,'[{\"id\":\"s1\",\"no\":\"01\",\"title\":\"满意度六微指数表\",\"meta\":\"权重 16 / 17 / 17 / 17 / 16 / 17\",\"rel\":\"直接依据\",\"text\":\"当前系统分数为合成演示值；正式评分应使用同周期统一问卷。\"}]'),(4,'按综合得分分为四档：<strong>优秀 ≥ 85，良好 75—85，合格 60—75，待提升 &lt; 60</strong>。本次 2026Q4 演示快照中：优秀 1 个（高笋塘 85.7）、良好 4 个（奥林 83.5、跃进 80.8、新桥 77.4、工人村 76.7）、合格 1 个（荷花池 73.4），暂无「待提升」社区；区均综合分 <strong>79.6</strong>。<i class=\"cite-ref\" data-src=\"s1\">[1]</i>','[\"荷花池社区综合分 73.4，为唯一「合格」档\",\"奥林社区与跃进社区相差 2.7 分，均处「良好」中段\"]','等级,优秀,良好,合格,分档,排名','综合评价等级如何划分？本次结果如何？',3,'[{\"id\":\"s1\",\"no\":\"01\",\"title\":\"演示总览 · 综合分与档次\",\"meta\":\"2026Q4 演示快照\",\"rel\":\"直接依据\",\"text\":\"高笋塘 85.7 优秀；奥林 83.5、跃进 80.8、新桥 77.4、工人村 76.7 良好；荷花池 73.4 合格。\"}]'),(5,'<strong>不能。</strong>工作簿明确说明：当前评分快照由本地系统以确定性种子程序生成，属于<strong>演示数据</strong>，基础户数、建成年份亦为未核实的演示填充值，禁止作为真实社区排名或论文实证结论。<br><br>「公开事实」页的 11 条资料为历史公开报道摘录，只用于支撑社区画像与采集设计，不能直接换算为本季度得分。正式使用前，需按采集模板填报原始值、分母、采集日期与来源，并完成人工核验。<i class=\"cite-ref\" data-src=\"s1\">[1]</i><i class=\"cite-ref\" data-src=\"s2\">[2]</i>','[\"客观采集模板 84 行（6 社区 × 14 项）当前均待采集\",\"满意度采集模板 36 行（6 社区 × 6 项）当前均待采集\"]','数据,真实,演示,核实,能不能,可靠,来源','当前数据真实吗？能否用于真实排名或论文结论？',4,'[{\"id\":\"s1\",\"no\":\"01\",\"title\":\"先看这里 · 真实性标记\",\"meta\":\"数据包说明\",\"rel\":\"直接依据\",\"text\":\"当前评分数据为演示种子值，禁止作为真实社区排名或论文实证结论。\"},{\"id\":\"s2\",\"no\":\"02\",\"title\":\"客观数据采集模板 / 满意度采集模板\",\"meta\":\"84 行 + 36 行，状态均为待采集\",\"rel\":\"直接依据\",\"text\":\"正式采集需填原始值、单位、分母、采集日期与来源；无数据标「未公开/待采集」，不要补造。\"}]');
/*!40000 ALTER TABLE `qh_kb_article` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `qh_sat_index`
--

DROP TABLE IF EXISTS `qh_sat_index`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
 SET character_set_client = utf8mb4 ;
CREATE TABLE `qh_sat_index` (
  `code` varchar(8) NOT NULL,
  `descr` varchar(255) DEFAULT NULL,
  `name` varchar(255) DEFAULT NULL,
  `short_name` varchar(255) DEFAULT NULL,
  `sort_no` int(11) DEFAULT NULL,
  `weight` double NOT NULL,
  PRIMARY KEY (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `qh_sat_index`
--

LOCK TABLES `qh_sat_index` WRITE;
/*!40000 ALTER TABLE `qh_sat_index` DISABLE KEYS */;
INSERT INTO `qh_sat_index` VALUES ('S1','夜间出行、治安、消防等居民感受','安全微指数','安全',0,16),('S2','就医、健身、卫生服务感受','健康微指数','健康',1,17),('S3','办事、购物、交通和生活服务便利度','便利微指数','便利',2,17),('S4','环境、噪声、公共空间感受','舒适微指数','舒适',3,17),('S5','文化活动、商业和社区活动情况','活力微指数','活力',4,16),('S6','邻里关系、归属感和社区参与感','亲和微指数','亲和',5,17);
/*!40000 ALTER TABLE `qh_sat_index` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `qh_satisfaction_rating`
--

DROP TABLE IF EXISTS `qh_satisfaction_rating`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
 SET character_set_client = utf8mb4 ;
CREATE TABLE `qh_satisfaction_rating` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `cid` varchar(16) DEFAULT NULL,
  `created_at` varchar(24) DEFAULT NULL,
  `scores_json` longtext,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `qh_satisfaction_rating`
--

LOCK TABLES `qh_satisfaction_rating` WRITE;
/*!40000 ALTER TABLE `qh_satisfaction_rating` DISABLE KEYS */;
/*!40000 ALTER TABLE `qh_satisfaction_rating` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `qh_work_order`
--

DROP TABLE IF EXISTS `qh_work_order`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
 SET character_set_client = utf8mb4 ;
CREATE TABLE `qh_work_order` (
  `id` varchar(32) NOT NULL,
  `accepted_at` varchar(24) DEFAULT NULL,
  `ai_conf` double DEFAULT NULL,
  `ai_scene` varchar(255) DEFAULT NULL,
  `ai_suggest` varchar(500) DEFAULT NULL,
  `art` varchar(255) DEFAULT NULL,
  `cid` varchar(16) DEFAULT NULL,
  `closed_at` varchar(24) DEFAULT NULL,
  `confirm_days` int(11) NOT NULL,
  `created_at` varchar(24) DEFAULT NULL,
  `deadline_at` varchar(24) DEFAULT NULL,
  `grid_name` varchar(255) DEFAULT NULL,
  `ind_code` varchar(8) DEFAULT NULL,
  `loc` varchar(255) DEFAULT NULL,
  `owner` varchar(255) DEFAULT NULL,
  `raw_text` varchar(1000) DEFAULT NULL,
  `remaining` bigint(20) NOT NULL,
  `reply_text` varchar(1000) DEFAULT NULL,
  `reviewed_at` varchar(24) DEFAULT NULL,
  `score_after` int(11) NOT NULL,
  `score_before` int(11) NOT NULL,
  `sort_no` int(11) DEFAULT NULL,
  `source` varchar(255) DEFAULT NULL,
  `status` varchar(255) DEFAULT NULL,
  `total_days` int(11) NOT NULL,
  `unit` varchar(255) DEFAULT NULL,
  `urgent` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `qh_work_order`
--

LOCK TABLES `qh_work_order` WRITE;
/*!40000 ALTER TABLE `qh_work_order` DISABLE KEYS */;
INSERT INTO `qh_work_order` VALUES ('WO20261215-0026','2026-12-13 09:10',0.82,'公厕设施破损 + 保洁不足','维修隔间门锁与下水管道，保洁频次提高到每 2 小时一次。','facility','hhc','2026-12-14 16:40',0,'2026-12-13 08:50','2026-12-15 08:50','市场网格 03','A3','荷花池市场西侧公共卫生间','张海','市场西侧公厕两个隔间门锁坏了，洗手台下水也不通，保洁跟不上。',0,'已更换门锁 2 套、疏通下水管道，保洁调整为每 2 小时巡回一次并上墙公示记录。','2026-12-16 09:00',71,66,11,'12345 转办','已办结',7,'荷花池市场管理方 · 环卫班组','一般'),('WO20261217-0027','2026-12-08 10:30',0.81,'助餐配送缺位','组建志愿送餐队伍，覆盖 80 岁以上独居老人。','facility','yj','2026-12-11 14:00',7,'2026-12-08 09:40','2026-12-11 09:40','跃进社区网格 02','C1','跃进社区友谊食堂','周宁','友谊食堂对高龄、失能老人没有送餐上门服务，部分老人中午就餐困难。',0,'已组建 12 人志愿送餐队，为 23 位 80 岁以上独居老人提供工作日午餐配送。','2026-12-17 09:20',80,77,18,'居民议事厅','已办结',7,'跃进社区居委会 · 友谊食堂','一般'),('WO20261217-0028','2026-12-12 10:00',0.83,'消防车通道被占用','施划黄色网格禁停线并增设隔离桩。','car','hhc','2026-12-14 16:10',0,'2026-12-12 09:30','2026-12-14 09:30','商圈网格 01','B6','荷花池商圈东侧消防车通道','陈雪','商圈东侧消防车通道地面上划着禁停线，但常年停满私家车，投诉过多次。',0,'已重新施划黄色禁停网格线 60 米，增设隔离桩 8 根，违停车辆已全部清理。','2026-12-16 09:20',76,72,10,'12345 转办','已办结',7,'荷花池社区居委会 · 商圈共治小组','一般'),('WO20261218-0029','2026-12-12 11:20',0.79,'公共文化空间开放不足','延长周末开放时段并开放线上预约。','poster','xq','2026-12-15 09:30',7,'2026-12-12 10:00','2026-12-15 10:00','新桥社区网格 03','A4','新桥社区新时代文明实践站','李敏','文明实践站周末开放时段偏少，居民文化活动场地预约困难。',0,'自 12 月 14 日起周末开放时间延长至 9:00—20:00，并上线场地预约二维码。','2026-12-17 20:10',69,67,17,'居民议事厅','已办结',7,'新桥社区居委会 · 文明实践站','低'),('WO20261218-0031','2026-12-14 10:40',0.79,'院落停车与晾晒空间矛盾','组织院落议事会，形成居民公约并公示。','generic','hhc','2026-12-16 17:00',0,'2026-12-14 10:10','2026-12-17 10:10','荷花池网格 01','B1','荷花池社区 5 号院议事亭','张敏','5 号院停车位和晾晒区没有明确划分，居民经常为抢位置起争执，希望社区组织大家商量个办法。',0,'已组织 2 场院落议事会，32 户居民参与，形成《5 号院停车与晾晒公约》并上墙公示，重新划设晾晒区 2 处。','2026-12-18 10:30',73,68,9,'居民议事厅','已办结',7,'荷花池社区居委会 · 院落自治小组','一般'),('WO20261219-0033','2026-12-17 10:30',0.78,'养老助餐时段不足','增设晚餐时段或引入配送。','facility','hhc','2026-12-19 15:20',2,'2026-12-17 09:10','2026-12-19 09:10','荷花池网格 02','C1','荷花池社区日间照料中心','张敏','日间照料中心助餐仅中午开放 1 小时，晚间无人值守。',0,'已协调第三方运营方增设 17:00—18:30 晚餐时段，并为行动不便老人提供配送。',NULL,69,65,16,'EV202612190037','待复评',7,'荷花池社区居委会 · 养老服务站','一般'),('WO20261220-0035','2026-12-20 09:15',0.8,'智慧安防覆盖不足','补点并完善设备台账，接入街道城运平台。','facility','hg',NULL,0,'2026-12-19 16:30','2026-12-22 16:30','工人村网格 01','B5','工人村社区 5 号院主出入口','赵强','智慧安防设备台账缺失，摄像头仅覆盖主出入口，院落后侧存在盲区。',96000,'已完成盲区点位勘测，设备采购申请已提交街道，预计 12 月 24 日前完成安装。',NULL,76,72,15,'EV202612190039','办理中',0,'工人村社区居委会 · 街道城运中心','低'),('WO20261220-0036','2026-12-16 10:05',0.8,'绿地黄土裸露','补植草皮并设置汀步。','tree','yj','2026-12-18 16:40',3,'2026-12-16 09:30','2026-12-18 09:30','艺术公园网格 01','A3','跃进社区天府艺术公园东侧绿地','周宁','公园东侧一片绿地黄土裸露，草皮被踩踏退化。',0,'已完成草皮补植 120 平方米，并沿人流方向铺设汀步 18 块。',NULL,91,88,14,'EV202612160031','待复评',7,'跃进社区居委会 · 公园管护单位','一般'),('WO20261220-0037','2026-12-20 09:30',0.84,'路面破损积水','更换破损地砖并做好排水坡度，施工期间设置围挡与临时通道。','facility','hhc',NULL,0,'2026-12-20 09:15','2026-12-22 09:15','市场网格 03','A1','荷花池市场东门入口通道','张海','市场东门入口通道地砖破损了 8 块，雨天积水，推车和老人进出容易绊倒。',46800,'已现场勘查并采购同色防滑砖，12 月 21 日下午进场施工，目前先铺设临时钢板并设置警示围挡。',NULL,76,72,8,'12345 转办','办理中',0,'荷花池市场管理方 · 物业维修组','一般'),('WO20261220-0046','2026-12-17 15:00',0.85,'飞线充电','上门告知并拆除飞线，引导至集中充电点。','generic','hhc','2026-12-19 17:20',5,'2026-12-17 14:10','2026-12-19 14:10','荷花池网格 01','B6','荷花池社区 5 号院 1 单元院墙','陈雪','5 号院 1 单元有住户从楼上飞线给电动车充电，电线挂在燃气管道旁边，下雨天很危险。',0,'已联合物业拆除飞线 3 处，在院墙外侧安装集中充电插座 6 个，并逐户张贴安全告知书。',NULL,74,70,7,'网格巡查','待复评',7,'荷花池社区居委会 · 院落自治小组','一般'),('WO20261221-0038','2026-12-20 14:10',0.71,'邻里（商户）纠纷','转交社区调解室，7 日内回访并签订门前三包承诺。','generic','hhc',NULL,0,'2026-12-20 11:20','2026-12-23 11:20','商圈网格 01','B3','荷花池商圈 2 楼公共通道','张敏','两家商户因门口堆货反复发生争执，此前调解后仍有反弹。',186000,'已约谈双方商户，拟于 12 月 22 日签订门前三包承诺书并明确公共通道界线。',NULL,78,74,13,'居民议事厅','办理中',0,'荷花池社区居委会 · 人民调解室','低'),('WO20261221-0039','2026-12-20 16:05',0.86,'楼道堆物','上门告知并组织清理，清理后拍照回传比对。','corridor','hg',NULL,0,'2026-12-20 15:40','2026-12-22 15:40','工人村网格 02','A1','工人村 3 号院 2 单元楼道','赵强','3 号院 2 单元楼道堆放纸箱和旧家具，占用疏散通道，老人上下楼不便。',51600,'已联系堆放住户并约定 12 月 21 日下午集中清运，同步在楼道张贴清理告知书。',NULL,75,70,12,'12345 转办','办理中',0,'工人村社区居委会 · 院落自治小组','一般'),('WO20261221-0040',NULL,0.82,'车辆占用消防通道','联系车主挪车，增设禁停标识并纳入日常巡查。','car','al',NULL,0,'2026-12-21 09:22','2026-12-21 11:22','奥林春天网格 02','B6','奥林春天小区地下车库 B1 入口','王磊','地下车库出口的消防通道被两辆私家车占用，物业劝阻无效。',4620,'',NULL,88,84,1,'EV202612210010','待响应',0,'奥林社区居委会 · 物业服务中心','紧急'),('WO20261221-0041',NULL,0.8,'无障碍坡道缺失','24 小时内现场勘测，纳入适老化改造清单。','rail','xq',NULL,0,'2026-12-21 08:58','2026-12-22 08:58','新桥丽景网格 01','A1','新桥丽景 7 栋 1 单元入口','李敏','单元门口只有台阶没有坡道，轮椅和婴儿车进出都要靠人抬。',72000,'',NULL,83,79,2,'EV202612210009','待响应',0,'新桥社区居委会 · 适老化改造专班','一般'),('WO20261221-0042',NULL,0.9,'暴露垃圾 / 垃圾桶满溢','2 小时内完成清运并冲洗地面，核查清运频次。','trash','hhc',NULL,0,'2026-12-21 10:15','2026-12-21 12:15','市场网格 03','A3','荷花池市场北侧垃圾收集点','张海','市场北侧垃圾收集点的桶已经装满外溢，地上散落菜叶和包装袋，气味很重。',5580,'',NULL,74,69,0,'EV202612210012','待响应',0,'荷花池市场管理方 · 环卫班组','紧急'),('WO20261221-0043',NULL,0.88,'消防通道被占用','立即清理通道并施划禁停标线，2 小时内反馈现场照片。','corridor','hhc',NULL,0,'2026-12-21 11:05','2026-12-21 17:05','市场网格 03','B6','荷花池商圈 1 楼消防通道','张海','商圈 1 楼消防通道被商户堆放的货物和 3 辆电动车占用，防火门无法完全打开，物业劝了几次没效果。',21600,'',NULL,75,71,3,'12345 转办','待响应',0,'荷花池市场管理方 · 物业安保组','一般'),('WO20261221-0044',NULL,0.84,'楼道堆物 + 照明缺失','当日清理楼道堆物并更换楼道灯，清理后拍照回传比对。','corridor','hhc',NULL,0,'2026-12-21 11:40','2026-12-21 19:40','荷花池网格 01','A1','荷花池社区 5 号院 2 单元楼道','陈雪','5 号院 2 单元 3 楼楼道堆着旧沙发和纸箱，晚上楼道灯也坏了，老人上下楼要打手电。',28800,'',NULL,78,74,5,'12345 转办','待响应',0,'荷花池社区居委会 · 院落自治小组','一般'),('WO20261221-0045','2026-12-21 09:05',0.86,'非机动车乱停占压盲道','施划非机动车泊位并现场劝离，纳入每日巡查。','generic','hhc',NULL,0,'2026-12-21 08:30','2026-12-22 08:30','商圈网格 01','A1','荷花池商圈北门外非机动车停放区','陈雪','商圈北门外电动车、共享单车乱停，占压盲道和人行通道，行人只能绕到机动车道。',25200,'已联系商圈物业完成泊位勘划，现场劝离违停车辆 12 辆，今日下午补划标线并设置引导牌。',NULL,77,73,6,'网格巡查','办理中',0,'荷花池社区居委会 · 商圈共治小组','一般'),('WO20261221-0047',NULL,0.76,'养老服务预约不便','开放当日预约名额并公示助浴时段，3 个工作日内反馈方案。','facility','hhc',NULL,0,'2026-12-21 09:05','2026-12-22 09:05','荷花池网格 02','C1','荷花池社区日间照料中心','张敏','几位老人反映日间照料中心助浴要提前一天预约，临时过去洗不了，希望开放当日预约名额。',43200,'',NULL,69,65,4,'居民议事厅','待响应',0,'荷花池社区居委会 · 养老服务站','一般');
/*!40000 ALTER TABLE `qh_work_order` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-22  9:18:50
