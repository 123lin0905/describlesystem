package com.qingheping.service;

import com.qingheping.entity.Activity;
import com.qingheping.entity.ActivitySignup;
import com.qingheping.repository.ActivityRepository;
import com.qingheping.repository.ActivitySignupRepository;
import com.qingheping.repository.CommunityRepository;
import com.qingheping.security.AuthContext;
import com.qingheping.security.AuthSession;
import com.qingheping.security.ForbiddenException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * 社区活动业务：发布、编辑、上下架、居民报名与取消报名（写入 qh_activity / qh_activity_signup）。
 * <p>
 * 活动状态按时间自动推导（对外状态见 {@link #effectiveStatus(Activity)}）：
 * 报名中（活动时间之前）→ 进行中（开始后 2 小时内）→ 已举办（开始 2 小时后）；手动下架则为「已下架」。
 * 发布 / 编辑 / 上下架仅允许「社区工作者」岗位操作且只能操作本社区活动；报名 / 取消报名仅限本社区居民本人。
 */
@Service
@RequiredArgsConstructor
public class ActivityService {

    private static final DateTimeFormatter MIN = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");
    public static final int ACTIVE_HOURS = 2;
    public static final String ST_OPEN = "报名中";
    public static final String ST_LIVE = "进行中";
    public static final String ST_DONE = "已举办";
    public static final String ST_OFF = "已下架";
    /** 只有该岗位可以发布 / 编辑 / 下架本社区活动 */
    public static final String PUBLISHER_ROLE_LABEL = "社区工作者";

    private static final Map<String, String> COVER_BY_CAT = Map.of(
            "志愿服务", "/media/activities/act-volunteer.jpg",
            "议事协商", "/media/activities/act-meeting.jpg",
            "文化节庆", "/media/activities/act-festival.jpg",
            "环境整治", "/media/activities/act-cleanup.jpg",
            "关爱服务", "/media/activities/act-elder.jpg",
            "亲子课堂", "/media/activities/act-children.jpg",
            "安全演练", "/media/activities/act-fire.jpg",
            "绿色共治", "/media/activities/act-garden.jpg",
            "商圈共治", "/media/activities/act-market.jpg");

    private final ActivityRepository activityRepo;
    private final ActivitySignupRepository signupRepo;
    private final CommunityRepository communityRepo;
    private final BootstrapService bootstrap;
    private final AuditService audit;

    /* ---------- 活动状态推导 ---------- */

    public static String effectiveStatus(Activity a) {
        return effectiveStatus(a, LocalDateTime.now());
    }

    public static String effectiveStatus(Activity a, LocalDateTime now) {
        if (Boolean.TRUE.equals(a.getCancelled())) return ST_OFF;
        LocalDateTime held = parseHeld(a.getHeldAt());
        String stored = a.getStatus() == null ? "" : a.getStatus().trim();
        if (held == null) return ST_DONE.equals(stored) ? ST_DONE : ST_OPEN;
        if (!now.isBefore(held.plusHours(ACTIVE_HOURS))) return ST_DONE;
        if (!now.isBefore(held)) return ST_LIVE;
        /* 未到活动时间但发布者手动设为已举办：提前截止报名 */
        if (ST_DONE.equals(stored)) return ST_DONE;
        return ST_OPEN;
    }

    private static LocalDateTime parseHeld(String heldAt) {
        if (heldAt == null || heldAt.isBlank()) return null;
        try {
            return LocalDateTime.parse(heldAt.trim(), MIN);
        } catch (Exception e) {
            return null;
        }
    }

    /* ---------- 居民报名 / 取消报名 ---------- */

    /** 居民报名：仅居民账号、所在社区、报名中且未下架的活动，重复报名幂等返回 */
    @Transactional
    public Map<String, Object> signup(Long activityId) {
        Activity a = activityRepo.findById(activityId)
                .orElseThrow(() -> new IllegalArgumentException("活动不存在: " + activityId));
        AuthSession s = AuthContext.require();
        if (!s.isResident()) throw new ForbiddenException("仅居民账号可以报名社区活动");
        if (s.getCid() == null || !s.getCid().equals(a.getCid())) {
            throw new IllegalArgumentException("只能报名所在社区的活动");
        }
        String eff = effectiveStatus(a);
        boolean already = signupRepo.findByActivityIdAndAccountId(activityId, s.getUid()).isPresent();
        if (!already) {
            if (ST_OFF.equals(eff)) throw new IllegalArgumentException("该活动已下架");
            if (!ST_OPEN.equals(eff)) {
                throw new IllegalArgumentException(ST_LIVE.equals(eff) ? "活动已开始，无法报名" : "该活动已结束报名，可查看活动回顾");
            }
            long count = signupRepo.countByActivityId(activityId);
            if (a.getCapacity() != null && count >= a.getCapacity()) throw new IllegalArgumentException("报名名额已满");
            ActivitySignup su = new ActivitySignup();
            su.setActivityId(activityId);
            su.setAccountId(s.getUid());
            su.setCreatedAt(LocalDateTime.now().format(MIN));
            signupRepo.save(su);
        }
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("ok", true);
        out.put("already", already);
        out.put("message", already ? "您已报名该活动，无需重复报名" : "报名成功");
        out.put("activity", bootstrap.activityDto(a));
        if (!already) audit.log("报名社区活动", "活动#" + a.getId() + " " + a.getTitle(), "社区 " + a.getCid() + " · 活动时间 " + a.getHeldAt());
        return out;
    }

    /** 居民取消本人报名：仅活动开始前（报名中）可取消 */
    @Transactional
    public Map<String, Object> cancelSignup(Long activityId) {
        Activity a = activityRepo.findById(activityId)
                .orElseThrow(() -> new IllegalArgumentException("活动不存在: " + activityId));
        AuthSession s = AuthContext.require();
        if (!s.isResident()) throw new ForbiddenException("仅居民账号可以取消报名");
        ActivitySignup su = signupRepo.findByActivityIdAndAccountId(activityId, s.getUid())
                .orElseThrow(() -> new IllegalArgumentException("您尚未报名该活动"));
        String eff = effectiveStatus(a);
        if (ST_LIVE.equals(eff) || ST_DONE.equals(eff)) throw new IllegalArgumentException("活动已开始或已结束，不能取消报名");
        if (ST_OFF.equals(eff)) throw new IllegalArgumentException("活动已下架，无法取消报名");
        signupRepo.delete(su);
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("ok", true);
        out.put("cancelled", true);
        out.put("message", "已取消报名");
        out.put("activity", bootstrap.activityDto(a));
        audit.log("取消活动报名", "活动#" + a.getId() + " " + a.getTitle(), "社区 " + a.getCid());
        return out;
    }

    /* ---------- 社区工作台：发布 / 编辑 / 上下架 ---------- */

    /** 社区工作台发布本社区活动：社区取自登录会话，仅「社区工作者」岗位可发布 */
    @Transactional
    public Map<String, Object> create(Map<String, Object> body) {
        AuthSession s = requirePublisher();
        Activity a = new Activity();
        a.setCid(s.getCid());
        applyFields(a, body, true, 0);
        String now = LocalDateTime.now().format(MIN);
        a.setCreatedAt(now);
        a.setUpdatedAt(now);
        a.setCancelled(false);
        a.setSortNo(0);
        activityRepo.save(a);
        audit.log("发布社区活动", "活动#" + a.getId() + " " + a.getTitle(), "社区 " + a.getCid() + " · " + a.getHeldAt() + " · 名额 " + a.getCapacity());
        return bootstrap.activityDto(a);
    }

    /** 编辑本社区活动：仅未结束、未下架的活动可改；名额不得小于已报名人数 */
    @Transactional
    public Map<String, Object> update(Long id, Map<String, Object> body) {
        AuthSession s = requirePublisher();
        Activity a = ownActivity(id, s);
        String eff = effectiveStatus(a);
        if (ST_DONE.equals(eff)) throw new IllegalArgumentException("活动已结束，不能再修改");
        if (ST_OFF.equals(eff)) throw new IllegalArgumentException("活动已下架，请先重新上架后再修改");
        int signupCount = (int) signupRepo.countByActivityId(id);
        applyFields(a, body, false, signupCount);
        a.setUpdatedAt(LocalDateTime.now().format(MIN));
        activityRepo.save(a);
        audit.log("编辑社区活动", "活动#" + a.getId() + " " + a.getTitle(), "社区 " + a.getCid() + " · " + a.getHeldAt() + " · 名额 " + a.getCapacity());
        return bootstrap.activityDto(a);
    }

    /** 下架本社区活动：已下架活动不出现在社区端、不计入活动参与分，历史报名记录保留 */
    @Transactional
    public Map<String, Object> offline(Long id) {
        AuthSession s = requirePublisher();
        Activity a = ownActivity(id, s);
        if (Boolean.TRUE.equals(a.getCancelled())) return bootstrap.activityDto(a);
        if (ST_DONE.equals(effectiveStatus(a))) throw new IllegalArgumentException("活动已结束，无需下架");
        a.setCancelled(true);
        a.setUpdatedAt(LocalDateTime.now().format(MIN));
        activityRepo.save(a);
        audit.log("下架社区活动", "活动#" + a.getId() + " " + a.getTitle(), "社区 " + a.getCid());
        return bootstrap.activityDto(a);
    }

    /** 重新上架本社区活动：若活动时间已过则自动回到「已举办」 */
    @Transactional
    public Map<String, Object> online(Long id) {
        AuthSession s = requirePublisher();
        Activity a = ownActivity(id, s);
        if (!Boolean.TRUE.equals(a.getCancelled())) return bootstrap.activityDto(a);
        a.setCancelled(false);
        a.setUpdatedAt(LocalDateTime.now().format(MIN));
        activityRepo.save(a);
        audit.log("重新上架活动", "活动#" + a.getId() + " " + a.getTitle(), "社区 " + a.getCid());
        return bootstrap.activityDto(a);
    }

    /* ---------- 校验与权限 ---------- */

    private AuthSession requirePublisher() {
        AuthSession s = AuthContext.require();
        if (!s.isWorker()) throw new ForbiddenException("仅社区工作台工作人员账号可管理本社区活动");
        if (!PUBLISHER_ROLE_LABEL.equals(s.getRoleLabel())) {
            throw new ForbiddenException("仅「" + PUBLISHER_ROLE_LABEL + "」岗位可发布或管理本社区活动（当前岗位：" + s.getRoleLabel() + "）");
        }
        if (s.getCid() == null || s.getCid().isBlank()) throw new ForbiddenException("当前账号未归属社区，无法管理活动");
        return s;
    }

    private Activity ownActivity(Long id, AuthSession s) {
        Activity a = activityRepo.findById(id).orElseThrow(() -> new IllegalArgumentException("活动不存在: " + id));
        if (!s.getCid().equals(a.getCid())) throw new ForbiddenException("只能管理本社区的活动");
        return a;
    }

    private void applyFields(Activity a, Map<String, Object> body, boolean creating, int signupCount) {
        String title = str(body.get("title"));
        if (title == null || title.length() < 2 || title.length() > 60) {
            throw new IllegalArgumentException("活动标题长度需为 2—60 个字符");
        }
        String summary = str(body.get("summary"));
        if (summary == null || summary.length() < 4 || summary.length() > 300) {
            throw new IllegalArgumentException("活动简介长度需为 4—300 个字符");
        }
        String heldAt = str(body.get("heldAt"));
        if (heldAt == null || !heldAt.matches("\\d{4}-\\d{2}-\\d{2} \\d{2}:\\d{2}")) {
            throw new IllegalArgumentException("请选择活动时间（格式 yyyy-MM-dd HH:mm）");
        }
        LocalDateTime heldTime;
        try {
            heldTime = LocalDateTime.parse(heldAt, MIN);
        } catch (Exception e) {
            throw new IllegalArgumentException("活动时间不是有效的日期时间");
        }
        String location = str(body.get("location"));
        if (location == null || location.length() < 2 || location.length() > 80) {
            throw new IllegalArgumentException("活动地点长度需为 2—80 个字符");
        }
        String host = str(body.get("host"));
        if (host == null || host.isEmpty()) {
            host = communityRepo.findById(a.getCid())
                    .map(c -> c.getName() + (c.getName().endsWith("社区") ? "居委会" : "社区居委会"))
                    .orElse("社区居委会");
        }
        if (host.length() > 60) throw new IllegalArgumentException("主办单位过长（最多 60 个字符）");

        String category = str(body.get("category"));
        if (category == null) category = a.getCategory() == null ? "志愿服务" : a.getCategory();
        String cover = str(body.get("cover"));
        if (cover == null || !(cover.startsWith("/media/activities/") || cover.startsWith("/uploads/"))) {
            cover = COVER_BY_CAT.getOrDefault(category, "/media/activities/act-volunteer.jpg");
        }

        int capacity = num(body.get("capacity"), creating ? 30 : (a.getCapacity() == null ? 30 : a.getCapacity()));
        if (capacity < 5 || capacity > 500) throw new IllegalArgumentException("报名名额需在 5—500 人之间");
        if (!creating && capacity < signupCount) {
            throw new IllegalArgumentException("报名名额不能小于已报名人数（" + signupCount + " 人）");
        }

        String storedStatus;
        String wanted = str(body.get("status"));
        if (ST_OPEN.equals(wanted) || ST_DONE.equals(wanted)) {
            if (ST_OPEN.equals(wanted) && !heldTime.isAfter(LocalDateTime.now())) {
                throw new IllegalArgumentException("活动时间已过，不能将状态设为「报名中」");
            }
            storedStatus = wanted;
        } else {
            /* 按活动时间自动判断：未开始记「报名中」，已开始记「已举办」 */
            storedStatus = heldTime.isAfter(LocalDateTime.now()) ? ST_OPEN : ST_DONE;
        }

        a.setTitle(title);
        a.setCategory(category.length() > 12 ? category.substring(0, 12) : category);
        a.setCover(cover);
        a.setSummary(summary);
        a.setHeldAt(heldAt);
        a.setLocation(location);
        a.setHost(host);
        a.setCapacity(capacity);
        a.setStatus(storedStatus);
    }

    private static String str(Object v) {
        if (v == null) return null;
        String s = String.valueOf(v).replace("\t", " ").replace("\n", " ").trim();
        return s.isEmpty() ? null : s;
    }

    private static int num(Object v, int def) {
        if (v instanceof Number n) return n.intValue();
        try {
            return v == null ? def : Integer.parseInt(String.valueOf(v).trim());
        } catch (Exception e) {
            return def;
        }
    }
}
