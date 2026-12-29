package com.qingheping.init;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.qingheping.entity.*;
import com.qingheping.repository.*;
import com.qingheping.service.PasswordService;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * 三端调整（2026-12，幂等）：
 * 1）社区端合并居民与社区管理员：为 6 个社区各建 1 个社区管理员账号（xxx.admin / 123456）；
 * 2）工作人员端改为区级职能部门 / 街道工作人员，统一受理全部社区：新建 3 个不归属社区的工作人员账号，停用旧的荷花池工作台账号；
 * 3）写入演示用的整改任务、关爱台账、社区公告与一条待审核的数据填报。
 */
@Component
@Order(5)
@RequiredArgsConstructor
public class ThreeClientInitializer implements CommandLineRunner {

    private static final String SEED_TIME = "2026-12-21 10:05";

    private final AccountRepository accountRepo;
    private final CommunityRepository communityRepo;
    private final AppConfigRepository configRepo;
    private final RectifyTaskRepository taskRepo;
    private final CareRecordRepository careRepo;
    private final NoticeRepository noticeRepo;
    private final IndicatorReportRepository reportRepo;
    private final PasswordService passwordService;
    private final ObjectMapper mapper;

    @Override
    @Transactional
    public void run(String... args) throws Exception {
        if (communityRepo.count() == 0) return;

        String[][] admins = {
                {"gst", "gst.admin", "周静"}, {"al", "al.admin", "何平"}, {"yj", "yj.admin", "罗军"},
                {"xq", "xq.admin", "唐丽"}, {"hg", "hg.admin", "钟伟"}, {"hhc", "hhc.admin", "王芳"}};
        for (String[] a : admins) {
            Community c = communityRepo.findById(a[0]).orElse(null);
            if (c == null) continue;
            ensure(a[1], a[2], "resident", c.getShortName() + "社区管理员", a[0], a[2].substring(0, 1));
        }

        ensure("zhangmin@jnq", "张敏", "worker", "综合受理员", null, "张");
        ensure("chenxue@jnq", "陈雪", "worker", "民政关爱专员", null, "陈");
        ensure("zhanghai@jnq", "张海", "worker", "物业监管专员", null, "张");
        for (String old : new String[]{"zhangmin@hhc", "chenxue@hhc", "zhanghai@hhc"}) {
            accountRepo.findByAccountIgnoreCase(old).ifPresent(x -> {
                if (x.isEnabled()) {
                    x.setEnabled(false);
                    accountRepo.save(x);
                }
            });
        }
        patchWorkerRoles();
        seedDemo();
    }

    private void ensure(String account, String name, String role, String label, String cid, String avatar) {
        if (accountRepo.existsByAccountIgnoreCase(account)) return;
        Account a = new Account();
        a.setAccount(account);
        a.setName(name);
        a.setRole(role);
        a.setRoleLabel(label);
        a.setPasswordHash(passwordService.hash("123456"));
        a.setCid(cid);
        a.setAvatar(avatar);
        a.setBuiltin(true);
        a.setEnabled(true);
        a.setVerified(true);
        a.setCreatedAt(SEED_TIME);
        accountRepo.save(a);
    }

    /** 工作人员岗位文案改为区级职能部门口径（处置规范 tips 等沿用） */
    private void patchWorkerRoles() throws Exception {
        AppConfig cfg = configRepo.findById("workerRoles").orElse(null);
        if (cfg == null) return;
        JsonNode arr = mapper.readTree(cfg.getJsonValue());
        if (!arr.isArray()) return;
        boolean changed = false;
        String[][] map = {
                {"张敏", "综合受理员", "金牛区网格化服务管理中心", "统一受理全部社区上报 · 核实转办 · 时限督办"},
                {"陈雪", "民政关爱专员", "金牛区民政局 · 社会救助与关爱科", "独居老人 / 留守儿童 / 残疾人关爱工单 · 心理疏导转介"},
                {"张海", "物业监管专员", "金牛区住建局 · 物业监管科", "物业服务、电梯、消防通道等小区治理工单"}};
        for (JsonNode n : arr) {
            for (String[] m : map) {
                if (m[0].equals(n.path("name").asText()) && !m[1].equals(n.path("role").asText())) {
                    ObjectNode o = (ObjectNode) n;
                    o.put("role", m[1]);
                    o.put("team", m[2]);
                    o.put("unit", m[2]);
                    o.put("duty", m[3]);
                    changed = true;
                }
            }
        }
        if (changed) {
            cfg.setJsonValue(mapper.writeValueAsString(arr));
            configRepo.save(cfg);
        }
    }

    private void seedDemo() {
        if (taskRepo.count() == 0) {
            task("hhc", "C1", "日间照料中心助餐时段延长", "荷花池社区 C1 基本公共服务低于区均。请在 30 日内将日间照料中心助餐服务延长至晚间，并公示服务清单。", "2027-01-20", "待反馈", null);
            task("hhc", "A3", "市场北侧垃圾收集点清运机制", "A3 生态优化为本社区短板。请会同环卫建立日清运台账，并在社区公告栏公示清运时间。", "2027-01-15", "已反馈",
                    "已与环卫所签订日清运协议，每日 7:00、17:00 两次清运，台账已建立并公示，附照片 3 张。");
            task("hg", "B5", "院落智慧安防补盲", "工人村社区智慧安防覆盖不足（院落后侧盲区）。请补充摄像头点位并建立设备台账。", "2027-01-31", "待反馈", null);
        }
        if (careRepo.count() == 0) {
            care("hhc", "李爷爷", "独居老人", "5 号院 2 单元", "腿脚不便，子女在外地，需每周上门", "重点", 7, "2026-12-26 10:20", "身体状况良好，已帮忙代购药品", 6);
            care("hhc", "刘奶奶", "独居老人", "市场东侧 3 号楼", "高龄，助餐对象", "一般", 14, "2026-12-10 15:00", "已登记助餐，晚间送餐需求待落实", 3);
            care("hhc", "小宇", "留守儿童", "5 号院 1 单元", "父母在外务工，与外婆同住", "重点", 7, null, null, 0);
            care("hg", "陈叔", "残疾人", "2 号楼 1 单元", "下肢残疾，使用轮椅", "一般", 14, "2026-12-20 09:30", "已联系物业修复单元门坡道", 2);
        }
        if (noticeRepo.count() == 0) {
            notice("hhc", "提醒", "冬季燃气安全入户检查", "12 月 28 日至 1 月 5 日，社区联合燃气公司入户检查，请家中留人；独居老人家庭由网格员陪同。", "王芳", "2026-12-26 09:00");
            notice("hhc", "公示", "2026 年第四季度整改进展公示", "市场北侧垃圾收集点已建立日清运机制；日间照料中心助餐时段延长方案正在征求意见，欢迎在社区端留言。", "王芳", "2026-12-24 16:30");
            notice("gst", "通知", "社区议事会召开通知", "12 月 30 日 19:00 在邻里中心召开居民议事会，议题：增设电动自行车充电棚。", "周静", "2026-12-25 11:00");
        }
        if (reportRepo.count() == 0) {
            IndicatorReport r = new IndicatorReport();
            r.setCid("hhc");
            r.setInd("B7");
            r.setRawValue("辖区 20 个居民小区（院落）中 15 个完成党建“四有一化”，12 个组建业委会 / 院委会");
            r.setSelfScore(72.0);
            r.setEvidence("小区治理台账（2026Q4）、业委会备案回执 12 份");
            r.setStatus("待审核");
            r.setSubmittedBy("王芳");
            r.setSubmittedAt("2026-12-27 14:10");
            reportRepo.save(r);
        }
    }

    private void task(String cid, String ind, String title, String content, String deadline, String status, String feedback) {
        RectifyTask t = new RectifyTask();
        t.setCid(cid);
        t.setInd(ind);
        t.setTitle(title);
        t.setContent(content);
        t.setDeadline(deadline);
        t.setStatus(status);
        t.setCreatedBy("林晓");
        t.setCreatedAt("2026-12-22 10:00");
        if (feedback != null) {
            t.setFeedback(feedback);
            t.setFeedbackBy("王芳");
            t.setFeedbackAt("2026-12-27 17:20");
        }
        taskRepo.save(t);
    }

    private void care(String cid, String name, String group, String addr, String note, String level, int cycle,
                      String lastVisit, String lastNote, int count) {
        CareRecord r = new CareRecord();
        r.setCid(cid);
        r.setName(name);
        r.setGroup(group);
        r.setAddress(addr);
        r.setNote(note);
        r.setLevel(level);
        r.setVisitCycle(cycle);
        r.setLastVisit(lastVisit);
        r.setLastVisitNote(lastNote);
        r.setVisitCount(count);
        r.setSource("手动建档");
        r.setCreatedAt("2026-12-01 09:00");
        careRepo.save(r);
    }

    private void notice(String cid, String tag, String title, String content, String author, String time) {
        Notice n = new Notice();
        n.setCid(cid);
        n.setTag(tag);
        n.setTitle(title);
        n.setContent(content);
        n.setAuthor(author);
        n.setCreatedAt(time);
        noticeRepo.save(n);
    }
}
