package com.qingheping.service;

import com.qingheping.entity.AuditLog;
import com.qingheping.repository.AuditLogRepository;
import com.qingheping.security.AuthContext;
import com.qingheping.security.AuthSession;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * 操作审计：登录、注册、评价、工单、活动、满意度、指标与系统设置等写操作统一写入 qh_audit_log。
 * 日志页读取真实记录（最近 120 条），不再使用前端写死的数据。
 */
@Service
@RequiredArgsConstructor
public class AuditService {

    private static final DateTimeFormatter TS = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    private final AuditLogRepository repo;

    /** 使用当前登录会话记录操作 */
    public void log(String action, String target, String detail) {
        AuthSession s = AuthContext.get();
        logAs(s == null ? "系统" : s.getName(), s == null ? "系统" : s.getRoleLabel(), action, target, detail, "成功");
    }

    /** 指定操作人记录（登录 / 注册等尚未形成会话的场景） */
    public void logAs(String operator, String role, String action, String target, String detail, String result) {
        try {
            AuditLog a = new AuditLog();
            a.setLogTime(LocalDateTime.now().format(TS));
            a.setOperator(cut(operator, 60));
            a.setRole(cut(role, 60));
            a.setAction(cut(action, 60));
            a.setTarget(cut(target, 150));
            a.setDetail(cut(detail, 560));
            a.setResult(cut(result == null ? "成功" : result, 12));
            repo.save(a);
        } catch (Exception ignored) {
            /* 审计日志失败不影响主业务 */
        }
    }

    public List<Map<String, Object>> recent() {
        List<Map<String, Object>> out = new ArrayList<>();
        for (AuditLog a : repo.findTop120ByOrderByIdDesc()) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", a.getId());
            m.put("time", a.getLogTime());
            m.put("operator", a.getOperator());
            m.put("role", a.getRole());
            m.put("action", a.getAction());
            m.put("target", a.getTarget());
            m.put("detail", a.getDetail());
            m.put("result", a.getResult());
            out.add(m);
        }
        return out;
    }

    private static String cut(String s, int max) {
        if (s == null) return "";
        return s.length() <= max ? s : s.substring(0, max);
    }
}
