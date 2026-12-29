package com.qingheping.controller;

import com.qingheping.security.RequireRole;
import com.qingheping.service.AuditService;
import com.qingheping.service.BootstrapService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * 系统级接口（仅区级总评端）：
 * - PUT /api/settings/{key}  保存系统设置（模型配置、等级阈值、报告历史、指标版本）到 qh_app_config；
 * - GET /api/audit-logs      读取真实操作审计日志（qh_audit_log 最近 120 条）。
 */
@RestController
@RequiredArgsConstructor
public class SystemController {

    private static final Set<String> ALLOWED_KEYS = Set.of("modelConfig", "gradeThresholds", "reportHist", "indicatorVersion");

    private final BootstrapService bootstrap;
    private final AuditService audit;

    @PutMapping("/api/settings/{key}")
    @RequireRole("admin")
    public Map<String, Object> save(@PathVariable String key, @RequestBody Object body) {
        if (!ALLOWED_KEYS.contains(key)) throw new IllegalArgumentException("不支持保存该配置项: " + key);
        if (body == null) throw new IllegalArgumentException("配置内容不能为空");
        if ("gradeThresholds".equals(key)) validateThresholds(body);
        if ("reportHist".equals(key) && !(body instanceof List<?>)) throw new IllegalArgumentException("报告历史须为数组");
        bootstrap.saveConfig(key, body);
        audit.log("修改系统设置", key, summarize(key, body));
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("ok", true);
        out.put("key", key);
        out.put("value", body);
        out.put("savedAt", java.time.LocalDateTime.now().format(java.time.format.DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss")));
        return out;
    }

    @GetMapping("/api/audit-logs")
    @RequireRole("admin")
    public Map<String, Object> logs() {
        List<Map<String, Object>> list = audit.recent();
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("ok", true);
        out.put("total", list.size());
        out.put("list", list);
        return out;
    }

    private static void validateThresholds(Object body) {
        if (!(body instanceof Map<?, ?> m)) throw new IllegalArgumentException("阈值配置格式不正确");
        double ex = num(m.get("excellent"), 85), good = num(m.get("good"), 75), pass = num(m.get("pass"), 60);
        if (!(ex > good && good > pass && pass >= 50 && ex <= 100)) {
            throw new IllegalArgumentException("等级阈值须满足 100 ≥ 优秀 > 良好 > 合格 ≥ 50");
        }
        double uh = num(m.get("urgentHours"), 2), nh = num(m.get("normalHours"), 24), lh = num(m.get("lowHours"), 72);
        if (!(uh > 0 && nh >= uh && lh >= nh)) throw new IllegalArgumentException("工单响应时限须满足 紧急 ≤ 一般 ≤ 低风险");
        double cd = num(m.get("confirmDays"), 7);
        if (!(cd >= 1 && cd <= 30)) throw new IllegalArgumentException("居民复评期须为 1—30 天");
    }

    private static double num(Object v, double def) {
        if (v instanceof Number n) return n.doubleValue();
        try {
            return v == null ? def : Double.parseDouble(String.valueOf(v));
        } catch (NumberFormatException e) {
            return def;
        }
    }

    private static String summarize(String key, Object body) {
        try {
            if (body instanceof Map<?, ?> m) {
                if ("modelConfig".equals(key)) {
                    return "视觉模型=" + m.get("visionModel") + "；文本模型=" + m.get("textModel")
                            + "；置信度阈值=" + m.get("confThreshold") + "；API=" + m.get("apiUrl");
                }
                if ("gradeThresholds".equals(key)) {
                    return "等级：优秀≥" + m.get("excellent") + " 良好≥" + m.get("good") + " 合格≥" + m.get("pass")
                            + "；工单时限：紧急 " + m.get("urgentHours") + "h / 一般 " + m.get("normalHours")
                            + "h / 低风险 " + m.get("lowHours") + "h；复评期 " + m.get("confirmDays") + " 天";
                }
                if ("indicatorVersion".equals(key)) return "发布指标版本 " + m.get("version");
            }
            if (body instanceof List<?> list) return "报告历史版本共 " + list.size() + " 条";
        } catch (Exception ignored) {
        }
        return String.valueOf(body);
    }
}
