package com.qingheping.controller;

import com.qingheping.security.RequireRole;
import com.qingheping.service.ActivityService;
import com.qingheping.service.BootstrapService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * 社区活动接口：
 * - 查询：登录后可见（社区端只展示本社区活动由前端按账号社区过滤）；
 * - 发布 / 编辑 / 上下架：仅社区端的社区管理员，且只能操作本社区活动；
 * - 报名 / 取消报名：仅社区端居民账号本人。
 */
@RestController
@RequestMapping("/api/activities")
@RequiredArgsConstructor
public class ActivityController {

    private final ActivityService activityService;
    private final BootstrapService bootstrap;

    @GetMapping
    public Map<String, Object> list(@RequestParam(value = "cid", required = false) String cid) {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("ok", true);
        out.put("list", cid == null || cid.isBlank() ? bootstrap.activityDtos() : bootstrap.activityDtos(cid));
        return out;
    }

    @PostMapping
    @RequireRole("resident")
    public Map<String, Object> create(@RequestBody Map<String, Object> body) {
        return activityService.create(body);
    }

    @PutMapping("/{id}")
    @RequireRole("resident")
    public Map<String, Object> update(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        return activityService.update(id, body);
    }

    @PostMapping("/{id}/offline")
    @RequireRole("resident")
    public Map<String, Object> offline(@PathVariable Long id) {
        return activityService.offline(id);
    }

    @PostMapping("/{id}/online")
    @RequireRole("resident")
    public Map<String, Object> online(@PathVariable Long id) {
        return activityService.online(id);
    }

    @PostMapping("/{id}/signup")
    @RequireRole("resident")
    public Map<String, Object> signup(@PathVariable Long id) {
        return activityService.signup(id);
    }

    @DeleteMapping("/{id}/signup")
    @RequireRole("resident")
    public Map<String, Object> cancelSignup(@PathVariable Long id) {
        return activityService.cancelSignup(id);
    }
}
