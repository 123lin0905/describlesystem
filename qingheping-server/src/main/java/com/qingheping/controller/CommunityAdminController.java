package com.qingheping.controller;

import com.qingheping.service.CommunityAdminService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 * 社区端 · 社区管理员接口（/api/cadmin/**，仅本社区）与区级总评端的整改任务 / 填报审核接口（/api/district/**）。
 * 权限在 CommunityAdminService 内按登录会话校验。
 */
@RestController
@RequiredArgsConstructor
public class CommunityAdminController {

    private final CommunityAdminService service;

    @GetMapping("/api/cadmin/overview")
    public Map<String, Object> overview() { return service.overview(); }

    @PostMapping("/api/cadmin/tasks/{id}/feedback")
    public Map<String, Object> feedback(@PathVariable Long id, @RequestBody Map<String, Object> body) { return service.taskFeedback(id, body); }

    @PostMapping("/api/cadmin/care")
    public Map<String, Object> addCare(@RequestBody Map<String, Object> body) { return service.addCare(body); }

    @PostMapping("/api/cadmin/care/{id}/visit")
    public Map<String, Object> visit(@PathVariable Long id, @RequestBody Map<String, Object> body) { return service.careVisit(id, body); }

    @PostMapping("/api/cadmin/notices")
    public Map<String, Object> addNotice(@RequestBody Map<String, Object> body) { return service.addNotice(body); }

    @DeleteMapping("/api/cadmin/notices/{id}")
    public Map<String, Object> delNotice(@PathVariable Long id) { return service.deleteNotice(id); }

    @PostMapping("/api/cadmin/reports")
    public Map<String, Object> report(@RequestBody Map<String, Object> body) { return service.submitReport(body); }

    @PutMapping("/api/cadmin/residents/{id}/verify")
    public Map<String, Object> verify(@PathVariable Long id, @RequestBody Map<String, Object> body) { return service.verifyResident(id, body); }

    @PostMapping("/api/cadmin/orders/{id}/urge")
    public Map<String, Object> urge(@PathVariable String id) { return service.urgeOrder(id); }

    @GetMapping("/api/district/rectify")
    public Map<String, Object> district() { return service.districtView(); }

    @PostMapping("/api/district/tasks")
    public Map<String, Object> createTask(@RequestBody Map<String, Object> body) { return service.createTask(body); }

    @PutMapping("/api/district/tasks/{id}/review")
    public Map<String, Object> reviewTask(@PathVariable Long id, @RequestBody Map<String, Object> body) { return service.reviewTask(id, body); }

    @PutMapping("/api/district/reports/{id}/review")
    public Map<String, Object> reviewReport(@PathVariable Long id, @RequestBody Map<String, Object> body) { return service.reviewReport(id, body); }
}
