package com.qingheping.controller;

import com.qingheping.security.RequireRole;
import com.qingheping.service.BootstrapService;
import com.qingheping.service.WorkOrderService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/** 工单中心接口 */
@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class WorkOrderController {

    private final WorkOrderService workOrderService;
    private final BootstrapService bootstrapService;

    @GetMapping
    public List<Map<String, Object>> list() {
        return bootstrapService.orderDtos();
    }

    /** 工单动作：accept 接单 / close 拍照办结（可附整改后照片 photos 与处置回复 reply）/ confirm 居民确认 / urge 催办 */
    @PostMapping("/{id}/action")
    @RequireRole({ "admin", "worker", "resident" })
    public Map<String, Object> action(@PathVariable String id, @RequestBody Map<String, Object> body) {
        return workOrderService.action(id, body == null ? Map.of() : body);
    }
}
