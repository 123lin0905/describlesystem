package com.qingheping.controller;

import com.qingheping.service.BootstrapService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/** 社区画像接口 */
@RestController
@RequestMapping("/api/communities")
@RequiredArgsConstructor
public class CommunityController {

    private final BootstrapService bootstrapService;

    @GetMapping
    public List<Map<String, Object>> list() {
        return bootstrapService.communities();
    }

    @GetMapping("/{id}")
    public Map<String, Object> one(@PathVariable String id) {
        return bootstrapService.communities().stream()
                .filter(c -> id.equals(c.get("id"))).findFirst()
                .orElseThrow(() -> new IllegalArgumentException("社区不存在: " + id));
    }
}
