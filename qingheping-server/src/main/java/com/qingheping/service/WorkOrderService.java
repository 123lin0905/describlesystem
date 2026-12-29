package com.qingheping.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.qingheping.entity.AppConfig;
import com.qingheping.entity.ReviewReminder;
import com.qingheping.entity.WorkOrder;
import com.qingheping.repository.AppConfigRepository;
import com.qingheping.repository.ReviewReminderRepository;
import com.qingheping.repository.WorkOrderRepository;
import com.qingheping.security.AuthContext;
import com.qingheping.security.AuthSession;
import com.qingheping.security.ForbiddenException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Map;

/**
 * 工单中心业务：接单响应、拍照办结（必须回传整改后照片）、居民确认办结、催办提醒。
 */
@Service
@RequiredArgsConstructor
public class WorkOrderService {

    private static final DateTimeFormatter MIN = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");

    private final WorkOrderRepository orderRepo;
    private final ReviewReminderRepository reminderRepo;
    private final BootstrapService bootstrap;
    private final ObjectMapper mapper;
    private final AppConfigRepository configRepo;
    private final AuditService audit;
    private final com.qingheping.ai.RecognizeService recognizer;

    @Transactional
    public Map<String, Object> action(String id, Map<String, Object> body) {
        WorkOrder o = orderRepo.findById(id).orElseThrow(() -> new IllegalArgumentException("工单不存在: " + id));
        String action = body.get("action") == null ? "" : String.valueOf(body.get("action"));
        /* 数据级权限：工作人员端统一处置全部社区工单；社区端账号仅可确认本社区工单办结；区级总评端不受限 */
        AuthSession session = AuthContext.require();
        if (session.isResident()) {
            if (!"confirm".equals(action)) throw new ForbiddenException("居民账号仅可确认工单办结");
            if (!java.util.Objects.equals(session.getCid(), o.getCid())) throw new ForbiddenException("只能确认本社区的工单");
        }
        String now = LocalDateTime.now().format(MIN);
        switch (action) {
            case "accept" -> {
                o.setStatus("办理中");
                o.setAccepted(now);
            }
            case "close" -> {
                String photos = photoJson(body.get("photos"));
                if (photos == null) {
                    throw new IllegalArgumentException("办结前请先上传至少 1 张整改后现场照片");
                }
                o.setAfterPhotos(photos);
                Object reply = body.get("reply");
                if (reply != null && !String.valueOf(reply).isBlank()) {
                    o.setReply(String.valueOf(reply).trim());
                } else if (o.getReply() == null || o.getReply().isBlank()) {
                    o.setReply("已完成现场处置，整改后照片已上传，问题点位已清理到位。");
                }
                /* 整改前后照片比对（视觉模型），结论随工单展示，最终以居民复评为准 */
                try {
                    List<String> before = o.getPhotos() == null ? List.of() : mapper.readValue(o.getPhotos(), new com.fasterxml.jackson.core.type.TypeReference<List<String>>() { });
                    List<String> after = mapper.readValue(photos, new com.fasterxml.jackson.core.type.TypeReference<List<String>>() { });
                    Map<String, Object> chk = recognizer.verifyRectify(before, after, o.getLoc() + "：" + (o.getRawText() == null ? "" : o.getRawText()), o.getReply());
                    o.setAfterCheck(String.valueOf(chk.get("conclusion")));
                    o.setAfterCheckPassed((Boolean) chk.get("passed"));
                    o.setAfterCheckEngine(String.valueOf(chk.get("engine")));
                } catch (Exception ignored) {
                }
                o.setStatus("待复评");
                o.setClosed(now);
                int cd = confirmDays();
                o.setConfirmDays(cd);
                o.setTotalDays(cd);
                o.setRemaining(0);
            }
            case "confirm" -> {
                o.setStatus("已办结");
                o.setReviewed(now);
                o.setConfirmDays(0);
                // 居民确认后，该工单的待确认复评提醒自动标记为已确认
                List<ReviewReminder> pending = reminderRepo.findByOrderIdAndStatus(o.getId(), "待确认");
                for (ReviewReminder r : pending) {
                    r.setStatus("已确认");
                    r.setHandledAt(now);
                }
                if (!pending.isEmpty()) reminderRepo.saveAll(pending);
            }
            case "urge" -> {
                // 催办 / 复评提醒不改变工单状态；待复评工单的「提醒复评」落库为居民端可见的复评提醒
                if ("待复评".equals(o.getStatus())) {
                    String by = body.get("by") == null ? "" : String.valueOf(body.get("by")).trim();
                    String role = body.get("role") == null ? "" : String.valueOf(body.get("role")).trim();
                    List<ReviewReminder> exists = reminderRepo.findByOrderIdAndStatus(o.getId(), "待确认");
                    ReviewReminder r = exists.isEmpty() ? new ReviewReminder() : exists.get(0);
                    if (r.getId() == null) {
                        r.setOrderId(o.getId());
                        r.setCid(o.getCid() == null ? "hhc" : o.getCid());
                    }
                    r.setFromName(by.isEmpty() ? "社区工作者" : by);
                    r.setFromRole(role.isEmpty() ? "社区工作者" : role);
                    r.setNote("工单 " + o.getId() + " 已整改完成，请查看整改后照片并确认办结（复评期剩 " + o.getConfirmDays() + " 天）");
                    r.setCreatedAt(now);
                    r.setStatus("待确认");
                    r.setHandledAt(null);
                    reminderRepo.save(r);
                }
            }
            default -> throw new IllegalArgumentException("未知工单动作: " + action);
        }
        orderRepo.save(o);
        String actName = switch (action) {
            case "accept" -> "工单接单";
            case "close" -> "工单拍照办结";
            case "confirm" -> "居民确认办结";
            case "urge" -> "提醒复评";
            default -> "工单操作";
        };
        audit.log(actName, o.getId(), "社区 " + o.getCid() + " · 状态 " + o.getStatus() + " · 指标 " + o.getInd() + " · 操作 " + action);
        return bootstrap.orderDto(o);
    }

    private int confirmDays() {
        try {
            AppConfig cfg = configRepo.findById("gradeThresholds").orElse(null);
            if (cfg != null) {
                var n = mapper.readTree(cfg.getJsonValue());
                if (n.path("confirmDays").isNumber()) return Math.max(1, n.path("confirmDays").asInt());
            }
        } catch (Exception ignored) {
        }
        return 7;
    }

    /** 校验并序列化整改后照片路径（仅接受 /api/files 返回的 /uploads/** 相对路径，最多 4 张） */
    private String photoJson(Object raw) {
        if (!(raw instanceof Collection<?> col)) return null;
        List<String> list = new ArrayList<>();
        for (Object o : col) {
            String u = o == null ? "" : String.valueOf(o).trim();
            if (u.startsWith("/uploads/") && !u.contains("..") && u.length() <= 200 && list.size() < 4) {
                list.add(u);
            }
        }
        if (list.isEmpty()) return null;
        try {
            return mapper.writeValueAsString(list);
        } catch (Exception ex) {
            return null;
        }
    }
}
