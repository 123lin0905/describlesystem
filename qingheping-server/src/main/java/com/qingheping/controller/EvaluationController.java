package com.qingheping.controller;

import com.qingheping.security.RequireRole;
import com.qingheping.service.BootstrapService;
import com.qingheping.service.EvaluationService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/** 评价中心接口 */
@RestController
@RequestMapping("/api/evals")
@RequiredArgsConstructor
public class EvaluationController {

    private final EvaluationService evaluationService;
    private final BootstrapService bootstrapService;

    @GetMapping
    public List<Map<String, Object>> list() {
        return bootstrapService.evalDtos();
    }

    /** 社区端居民随手拍 / 语音上报：生成待立案评价（上报人与社区取自登录会话） */
    @PostMapping
    @RequireRole("resident")
    public Map<String, Object> create(@RequestBody Map<String, Object> body) {
        return evaluationService.create(body);
    }

    /** 区级总评端人工修正指标映射、情感极性，或采纳评价；社区工作台仅可处理本社区评价 */
    @PutMapping("/{id}")
    @RequireRole({ "admin", "worker" })
    public Map<String, Object> update(@PathVariable String id, @RequestBody Map<String, Object> body) {
        return evaluationService.update(id, body);
    }

    /** 核实并转工单（区级总评端评价中心「转工单」、社区工作台「核实并转工单」共用） */
    @PostMapping("/{id}/convert")
    @RequireRole({ "admin", "worker" })
    public Map<String, Object> convert(@PathVariable String id, @RequestBody(required = false) Map<String, Object> body) {
        return evaluationService.convert(id, body == null ? Map.of() : body);
    }
}
