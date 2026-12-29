package com.qingheping.controller;

import com.qingheping.security.RequireRole;
import com.qingheping.service.BootstrapService;
import com.qingheping.service.IndicatorService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/** 指标配置接口 */
@RestController
@RequestMapping("/api/indicators")
@RequiredArgsConstructor
public class IndicatorController {

    private final IndicatorService indicatorService;
    private final BootstrapService bootstrapService;

    @GetMapping
    public List<Map<String, Object>> list() {
        return bootstrapService.indicators();
    }

    @PutMapping("/{code}")
    @RequireRole("admin")
    public Map<String, Object> update(@PathVariable String code, @RequestBody Map<String, Object> body) {
        return indicatorService.update(code, body);
    }
}
