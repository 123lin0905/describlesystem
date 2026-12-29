package com.qingheping.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;

/**
 * 社区工作端岗位配置：网格员 / 社区工作者 / 物业人员各自的巡查（走访、巡检）打卡状态持久化。
 */
@Service
@RequiredArgsConstructor
public class WorkerRoleService {

    private final BootstrapService bootstrap;
    private final ObjectMapper mapper;
    private final AuditService audit;

    public List<Map<String, Object>> roles() {
        JsonNode node = bootstrap.config("workerRoles");
        return mapper.convertValue(node, new TypeReference<List<Map<String, Object>>>() { });
    }

    @SuppressWarnings("unchecked")
    public Map<String, Object> checkPatrol(int roleIndex, int patrolIndex) {
        List<Map<String, Object>> roles = roles();
        if (roleIndex < 0 || roleIndex >= roles.size()) throw new IllegalArgumentException("岗位不存在: " + roleIndex);
        Map<String, Object> role = roles.get(roleIndex);
        List<Map<String, Object>> patrols = (List<Map<String, Object>>) role.get("patrol");
        if (patrols == null || patrolIndex < 0 || patrolIndex >= patrols.size()) {
            throw new IllegalArgumentException("巡查点位不存在: " + patrolIndex);
        }
        patrols.get(patrolIndex).put("ok", true);
        bootstrap.saveConfig("workerRoles", roles);
        Object pt = patrols.get(patrolIndex).get("name");
        audit.log("巡查 / 走访打卡", String.valueOf(role.get("role")) + " · " + (pt == null ? "点位#" + patrolIndex : pt), "社区工作台岗位：" + role.get("name"));
        return role;
    }
}
