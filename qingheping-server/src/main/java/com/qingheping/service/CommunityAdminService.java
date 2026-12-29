package com.qingheping.service;

import com.qingheping.emotion.EmotionResult;
import com.qingheping.emotion.EmotionService;
import com.qingheping.entity.*;
import com.qingheping.repository.*;
import com.qingheping.security.AuthContext;
import com.qingheping.security.AuthSession;
import com.qingheping.security.ForbiddenException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.*;

/**
 * 社区端 · 社区管理员功能（只作用于本社区）与区级总评端的整改任务 / 填报审核。
 * 防自评原则：社区管理员不能修改任何得分与居民评价；客观数据填报须经区级总评端审核采纳后才写入指标得分。
 */
@Service
@RequiredArgsConstructor
public class CommunityAdminService {

    private static final DateTimeFormatter MIN = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");
    private static final DateTimeFormatter DAY = DateTimeFormatter.ofPattern("yyyy-MM-dd");

    private final RectifyTaskRepository taskRepo;
    private final CareRecordRepository careRepo;
    private final NoticeRepository noticeRepo;
    private final IndicatorReportRepository reportRepo;
    private final AccountRepository accountRepo;
    private final EvaluationRepository evalRepo;
    private final WorkOrderRepository orderRepo;
    private final SatisfactionRatingRepository ratingRepo;
    private final CommunityRepository communityRepo;
    private final IndicatorRepository indicatorRepo;
    private final CommunityIndicatorScoreRepository comIndRepo;
    private final IndicatorService indicatorService;
    private final EmotionService emotionService;
    private final AuditService audit;

    /* ====================== 社区管理员 ====================== */

    public AuthSession requireCommunityAdmin() {
        AuthSession s = AuthContext.require();
        if (!s.isCommunityAdmin()) throw new ForbiddenException("仅社区管理员账号可使用社区管理功能");
        if (s.getCid() == null || s.getCid().isBlank()) throw new ForbiddenException("当前账号未归属社区");
        return s;
    }

    /** 社区管理工作台数据：整改任务、关爱台账（含待建档线索）、公告、填报、居民名册、本社区诉求 */
    public Map<String, Object> overview() {
        AuthSession s = requireCommunityAdmin();
        String cid = s.getCid();
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("cid", cid);
        out.put("tasks", taskRepo.findByCidOrderByIdDesc(cid).stream().map(this::taskDto).toList());
        List<CareRecord> care = careRepo.findByCidOrderByIdDesc(cid);
        out.put("care", care.stream().map(this::careDto).toList());
        out.put("careLeads", careLeads(cid, care));
        out.put("notices", noticeRepo.findByCidOrderByIdDesc(cid).stream().map(this::noticeDto).toList());
        out.put("reports", reportRepo.findByCidOrderByIdDesc(cid).stream().map(this::reportDto).toList());
        out.put("residents", residents(cid));
        return out;
    }

    /** 上报中识别出关爱对象、但尚未建档的线索 */
    private List<Map<String, Object>> careLeads(String cid, List<CareRecord> care) {
        Set<String> linked = new HashSet<>();
        for (CareRecord r : care) if (r.getEvalId() != null) linked.add(r.getEvalId());
        List<Map<String, Object>> leads = new ArrayList<>();
        for (Evaluation e : evalRepo.findAllByOrderByTimeDescIdDesc()) {
            if (!cid.equals(e.getCid()) || linked.contains(e.getId())) continue;
            EmotionResult r = emotionService.resultOf(e);
            if (!r.needCare()) continue;
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("evalId", e.getId());
            m.put("loc", e.getLoc());
            m.put("text", e.getText());
            m.put("time", e.getTime());
            m.put("careTags", r.careTags());
            m.put("emotion", r.emotion());
            m.put("level", r.level());
            m.put("order", e.getOrder());
            leads.add(m);
        }
        return leads;
    }

    private List<Map<String, Object>> residents(String cid) {
        Map<Long, Integer> evCount = new HashMap<>();
        for (Evaluation e : evalRepo.findAll()) if (e.getUid() != null && cid.equals(e.getCid())) evCount.merge(e.getUid(), 1, Integer::sum);
        Set<Long> rated = new HashSet<>();
        for (SatisfactionRating r : ratingRepo.findAll()) if (r.getUid() != null && cid.equals(r.getCid())) rated.add(r.getUid());
        List<Map<String, Object>> list = new ArrayList<>();
        for (Account a : accountRepo.findByRoleOrderByIdAsc("resident")) {
            if (!cid.equals(a.getCid())) continue;
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", a.getId());
            m.put("name", a.getName());
            m.put("phone", maskPhone(a.getAccount()));
            m.put("roleLabel", a.getRoleLabel());
            m.put("admin", a.getRoleLabel() != null && a.getRoleLabel().endsWith("社区管理员"));
            m.put("verified", a.getVerified() == null || a.getVerified());
            m.put("enabled", a.isEnabled());
            m.put("createdAt", a.getCreatedAt());
            m.put("lastLoginAt", a.getLastLoginAt());
            m.put("reports", evCount.getOrDefault(a.getId(), 0));
            m.put("rated", rated.contains(a.getId()));
            list.add(m);
        }
        return list;
    }

    private static String maskPhone(String p) {
        if (p != null && p.matches("^1\\d{10}$")) return p.substring(0, 3) + "****" + p.substring(7);
        return p;
    }

    @Transactional
    public Map<String, Object> taskFeedback(Long id, Map<String, Object> body) {
        AuthSession s = requireCommunityAdmin();
        RectifyTask t = taskRepo.findById(id).orElseThrow(() -> new IllegalArgumentException("整改任务不存在"));
        if (!s.getCid().equals(t.getCid())) throw new ForbiddenException("只能反馈本社区的整改任务");
        if ("已确认".equals(t.getStatus())) throw new IllegalArgumentException("该任务已由区级总评端确认，无需再次反馈");
        String fb = text(body.get("feedback"), 4, 800, "整改反馈");
        t.setFeedback(fb);
        t.setFeedbackBy(s.getName());
        t.setFeedbackAt(now());
        t.setStatus("已反馈");
        taskRepo.save(t);
        audit.log("提交整改反馈", "整改任务#" + t.getId() + " " + t.getTitle(), fb);
        return taskDto(t);
    }

    @Transactional
    public Map<String, Object> addCare(Map<String, Object> body) {
        AuthSession s = requireCommunityAdmin();
        CareRecord r = new CareRecord();
        r.setCid(s.getCid());
        r.setName(text(body.get("name"), 1, 40, "关爱对象称呼"));
        String g = text(body.get("group"), 2, 20, "关爱类别");
        r.setGroup(g);
        r.setAddress(opt(body.get("address"), 120));
        r.setNote(opt(body.get("note"), 300));
        r.setLevel("重点".equals(String.valueOf(body.get("level"))) ? "重点" : "一般");
        int cycle = 7;
        try { cycle = Math.max(1, Math.min(90, Integer.parseInt(String.valueOf(body.get("visitCycle"))))); } catch (Exception ignored) { }
        r.setVisitCycle(cycle);
        r.setVisitCount(0);
        String evalId = opt(body.get("evalId"), 32);
        r.setEvalId(evalId == null || evalId.isBlank() ? null : evalId);
        r.setSource(r.getEvalId() == null ? "手动建档" : "上报识别");
        r.setCreatedAt(now());
        careRepo.save(r);
        audit.log("关爱对象建档", "关爱台账#" + r.getId(), r.getGroup() + " · " + r.getName() + (r.getEvalId() == null ? "" : " · 来源 " + r.getEvalId()));
        return careDto(r);
    }

    @Transactional
    public Map<String, Object> careVisit(Long id, Map<String, Object> body) {
        AuthSession s = requireCommunityAdmin();
        CareRecord r = careRepo.findById(id).orElseThrow(() -> new IllegalArgumentException("关爱对象不存在"));
        if (!s.getCid().equals(r.getCid())) throw new ForbiddenException("只能记录本社区的巡访");
        r.setLastVisit(now());
        r.setLastVisitNote(text(body.get("note"), 2, 300, "巡访记录"));
        r.setVisitCount((r.getVisitCount() == null ? 0 : r.getVisitCount()) + 1);
        careRepo.save(r);
        audit.log("记录关爱巡访", "关爱台账#" + r.getId() + " " + r.getName(), r.getLastVisitNote());
        return careDto(r);
    }

    @Transactional
    public Map<String, Object> addNotice(Map<String, Object> body) {
        AuthSession s = requireCommunityAdmin();
        Notice n = new Notice();
        n.setCid(s.getCid());
        n.setTitle(text(body.get("title"), 2, 60, "公告标题"));
        n.setContent(text(body.get("content"), 4, 600, "公告内容"));
        String tag = String.valueOf(body.get("tag"));
        n.setTag(List.of("通知", "提醒", "公示").contains(tag) ? tag : "通知");
        n.setAuthor(s.getName());
        n.setCreatedAt(now());
        noticeRepo.save(n);
        audit.log("发布社区公告", "公告#" + n.getId() + " " + n.getTitle(), "社区 " + n.getCid());
        return noticeDto(n);
    }

    @Transactional
    public Map<String, Object> deleteNotice(Long id) {
        AuthSession s = requireCommunityAdmin();
        Notice n = noticeRepo.findById(id).orElseThrow(() -> new IllegalArgumentException("公告不存在"));
        if (!s.getCid().equals(n.getCid())) throw new ForbiddenException("只能撤回本社区的公告");
        noticeRepo.delete(n);
        audit.log("撤回社区公告", "公告#" + id + " " + n.getTitle(), "社区 " + n.getCid());
        return Map.of("ok", true, "id", id);
    }

    @Transactional
    public Map<String, Object> submitReport(Map<String, Object> body) {
        AuthSession s = requireCommunityAdmin();
        String ind = text(body.get("ind"), 2, 8, "指标");
        if (!indicatorRepo.existsById(ind)) throw new IllegalArgumentException("指标不存在: " + ind);
        for (IndicatorReport r : reportRepo.findByCidOrderByIdDesc(s.getCid())) {
            if (ind.equals(r.getInd()) && "待审核".equals(r.getStatus())) throw new IllegalArgumentException("该指标已有一条待审核的填报，请等待区级总评端审核");
        }
        IndicatorReport r = new IndicatorReport();
        r.setCid(s.getCid());
        r.setInd(ind);
        r.setRawValue(text(body.get("rawValue"), 2, 200, "原始数据"));
        Double self = null;
        try { self = Math.max(0, Math.min(100, Double.parseDouble(String.valueOf(body.get("selfScore"))))); } catch (Exception ignored) { }
        r.setSelfScore(self);
        r.setEvidence(opt(body.get("evidence"), 300));
        r.setStatus("待审核");
        r.setSubmittedBy(s.getName());
        r.setSubmittedAt(now());
        reportRepo.save(r);
        audit.log("提交客观数据填报", "填报#" + r.getId() + " · " + ind, r.getRawValue());
        return reportDto(r);
    }

    @Transactional
    public Map<String, Object> verifyResident(Long id, Map<String, Object> body) {
        AuthSession s = requireCommunityAdmin();
        Account a = accountRepo.findById(id).orElseThrow(() -> new IllegalArgumentException("居民不存在"));
        if (!"resident".equals(a.getRole()) || !s.getCid().equals(a.getCid())) throw new ForbiddenException("只能核验本社区居民");
        boolean v = !Boolean.FALSE.equals(body.get("verified"));
        a.setVerified(v);
        accountRepo.save(a);
        audit.log(v ? "核验居民入驻" : "撤销居民核验", a.getName(), "社区 " + a.getCid());
        return Map.of("ok", true, "id", id, "verified", v);
    }

    @Transactional
    public Map<String, Object> urgeOrder(String id) {
        AuthSession s = requireCommunityAdmin();
        WorkOrder o = orderRepo.findById(id).orElseThrow(() -> new IllegalArgumentException("工单不存在"));
        if (!s.getCid().equals(o.getCid())) throw new ForbiddenException("只能催办本社区的工单");
        if ("已办结".equals(o.getStatus())) throw new IllegalArgumentException("工单已办结，无需催办");
        audit.log("社区催办工单", o.getId() + " · " + o.getLoc(), s.getName() + " 代表本社区催办 · 当前 " + o.getStatus() + " · 责任人 " + o.getOwner());
        return Map.of("ok", true, "id", id, "status", o.getStatus(), "owner", o.getOwner() == null ? "" : o.getOwner());
    }

    /* ====================== 区级总评端 ====================== */

    private AuthSession requireDistrict() {
        AuthSession s = AuthContext.require();
        if (!s.isAdmin()) throw new ForbiddenException("仅区级总评端可操作");
        return s;
    }

    public Map<String, Object> districtView() {
        requireDistrict();
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("tasks", taskRepo.findAllByOrderByIdDesc().stream().map(this::taskDto).toList());
        out.put("reports", reportRepo.findAllByOrderByIdDesc().stream().map(this::reportDto).toList());
        return out;
    }

    @Transactional
    public Map<String, Object> createTask(Map<String, Object> body) {
        AuthSession s = requireDistrict();
        String cid = text(body.get("cid"), 1, 16, "社区");
        if (!communityRepo.existsById(cid)) throw new IllegalArgumentException("社区不存在");
        String ind = opt(body.get("ind"), 8);
        RectifyTask t = new RectifyTask();
        t.setCid(cid);
        t.setInd(ind == null || ind.isBlank() ? null : ind);
        t.setTitle(text(body.get("title"), 2, 80, "任务标题"));
        t.setContent(text(body.get("content"), 4, 600, "整改要求"));
        String dl = opt(body.get("deadline"), 16);
        t.setDeadline(dl == null || !dl.matches("\\d{4}-\\d{2}-\\d{2}") ? LocalDate.now().plusDays(30).format(DAY) : dl);
        t.setStatus("待反馈");
        t.setCreatedBy(s.getName());
        t.setCreatedAt(now());
        taskRepo.save(t);
        audit.log("下发整改任务", "整改任务#" + t.getId() + " → " + cid, t.getTitle());
        return taskDto(t);
    }

    @Transactional
    public Map<String, Object> reviewTask(Long id, Map<String, Object> body) {
        requireDistrict();
        RectifyTask t = taskRepo.findById(id).orElseThrow(() -> new IllegalArgumentException("整改任务不存在"));
        boolean ok = !Boolean.FALSE.equals(body.get("approve"));
        t.setStatus(ok ? "已确认" : "退回");
        t.setReviewNote(opt(body.get("note"), 300));
        taskRepo.save(t);
        audit.log(ok ? "确认整改完成" : "退回整改反馈", "整改任务#" + t.getId(), t.getReviewNote() == null ? "" : t.getReviewNote());
        return taskDto(t);
    }

    /** 审核填报：采纳时按区级核定分写入该社区指标得分并重算客观本底 */
    @Transactional
    public Map<String, Object> reviewReport(Long id, Map<String, Object> body) {
        requireDistrict();
        IndicatorReport r = reportRepo.findById(id).orElseThrow(() -> new IllegalArgumentException("填报不存在"));
        if (!"待审核".equals(r.getStatus())) throw new IllegalArgumentException("该填报已审核");
        boolean ok = !Boolean.FALSE.equals(body.get("approve"));
        r.setReviewNote(opt(body.get("note"), 300));
        r.setReviewedAt(now());
        if (ok) {
            double score;
            try { score = Double.parseDouble(String.valueOf(body.get("score"))); } catch (Exception e) { throw new IllegalArgumentException("请填写区级核定分（0—100）"); }
            score = Math.max(0, Math.min(100, score));
            r.setAdoptedScore(score);
            r.setStatus("已采纳");
            CommunityIndicatorScore cs = comIndRepo.findByCommunityId(r.getCid()).stream()
                    .filter(x -> r.getInd().equals(x.getCode())).findFirst().orElseGet(() -> {
                        CommunityIndicatorScore n = new CommunityIndicatorScore();
                        n.setCommunityId(r.getCid());
                        n.setCode(r.getInd());
                        return n;
                    });
            cs.setScore(score);
            comIndRepo.save(cs);
            reportRepo.save(r);
            String sum = indicatorService.recomputeBases();
            audit.log("采纳客观数据填报", "填报#" + r.getId() + " · " + r.getCid() + " · " + r.getInd(), "核定分 " + score + " · " + sum);
        } else {
            r.setStatus("退回");
            reportRepo.save(r);
            audit.log("退回客观数据填报", "填报#" + r.getId() + " · " + r.getCid() + " · " + r.getInd(), r.getReviewNote() == null ? "" : r.getReviewNote());
        }
        return reportDto(r);
    }

    /* ====================== DTO ====================== */

    private String indName(String code) {
        if (code == null) return "";
        return indicatorRepo.findById(code).map(Indicator::getName).orElse(code);
    }

    private String comShort(String cid) {
        return communityRepo.findById(cid).map(Community::getShortName).orElse(cid);
    }

    public Map<String, Object> taskDto(RectifyTask t) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", t.getId());
        m.put("cid", t.getCid());
        m.put("community", comShort(t.getCid()));
        m.put("ind", t.getInd());
        m.put("indName", indName(t.getInd()));
        m.put("title", t.getTitle());
        m.put("content", t.getContent());
        m.put("deadline", t.getDeadline());
        m.put("status", t.getStatus());
        m.put("feedback", t.getFeedback());
        m.put("feedbackBy", t.getFeedbackBy());
        m.put("feedbackAt", t.getFeedbackAt());
        m.put("reviewNote", t.getReviewNote());
        m.put("createdBy", t.getCreatedBy());
        m.put("createdAt", t.getCreatedAt());
        long left = 0;
        try { left = ChronoUnit.DAYS.between(LocalDate.now(), LocalDate.parse(t.getDeadline(), DAY)); } catch (Exception ignored) { }
        m.put("daysLeft", left);
        return m;
    }

    public Map<String, Object> careDto(CareRecord r) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", r.getId());
        m.put("name", r.getName());
        m.put("group", r.getGroup());
        m.put("address", r.getAddress());
        m.put("note", r.getNote());
        m.put("level", r.getLevel());
        m.put("visitCycle", r.getVisitCycle());
        m.put("lastVisit", r.getLastVisit());
        m.put("lastVisitNote", r.getLastVisitNote());
        m.put("visitCount", r.getVisitCount() == null ? 0 : r.getVisitCount());
        m.put("source", r.getSource());
        m.put("evalId", r.getEvalId());
        m.put("createdAt", r.getCreatedAt());
        boolean overdue = true;
        if (r.getLastVisit() != null) {
            try {
                long d = ChronoUnit.DAYS.between(LocalDateTime.parse(r.getLastVisit(), MIN).toLocalDate(), LocalDate.now());
                overdue = d > (r.getVisitCycle() == null ? 7 : r.getVisitCycle());
            } catch (Exception ignored) { }
        }
        m.put("overdue", overdue);
        return m;
    }

    public Map<String, Object> noticeDto(Notice n) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", n.getId());
        m.put("cid", n.getCid());
        m.put("title", n.getTitle());
        m.put("content", n.getContent());
        m.put("tag", n.getTag());
        m.put("author", n.getAuthor());
        m.put("createdAt", n.getCreatedAt());
        return m;
    }

    public Map<String, Object> reportDto(IndicatorReport r) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", r.getId());
        m.put("cid", r.getCid());
        m.put("community", comShort(r.getCid()));
        m.put("ind", r.getInd());
        m.put("indName", indName(r.getInd()));
        m.put("rawValue", r.getRawValue());
        m.put("selfScore", r.getSelfScore());
        m.put("evidence", r.getEvidence());
        m.put("status", r.getStatus());
        m.put("reviewNote", r.getReviewNote());
        m.put("adoptedScore", r.getAdoptedScore());
        m.put("submittedBy", r.getSubmittedBy());
        m.put("submittedAt", r.getSubmittedAt());
        m.put("reviewedAt", r.getReviewedAt());
        return m;
    }

    /** 社区公告（公开，供社区端首页展示） */
    public List<Map<String, Object>> allNotices() {
        return noticeRepo.findAllByOrderByIdDesc().stream().map(this::noticeDto).toList();
    }

    private static String now() {
        return LocalDateTime.now().format(MIN);
    }

    private static String text(Object v, int min, int max, String label) {
        String s = v == null ? "" : String.valueOf(v).trim();
        if (s.length() < min || s.length() > max) throw new IllegalArgumentException(label + "长度需为 " + min + "—" + max + " 个字符");
        return s;
    }

    private static String opt(Object v, int max) {
        if (v == null) return null;
        String s = String.valueOf(v).trim();
        if (s.equals("null")) return null;
        return s.length() > max ? s.substring(0, max) : s;
    }
}
