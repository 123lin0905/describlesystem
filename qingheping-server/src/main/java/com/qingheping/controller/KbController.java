package com.qingheping.controller;

import com.qingheping.service.BootstrapService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

/** 知识问答知识库 */
@RestController
@RequestMapping("/api/kb")
@RequiredArgsConstructor
public class KbController {

    private final BootstrapService bootstrapService;

    @GetMapping
    public List<Map<String, Object>> list() {
        return bootstrapService.kbDtos();
    }
}
