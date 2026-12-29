package com.qingheping.controller;

import com.qingheping.service.BootstrapService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/** 页面初始化数据：一次返回评价系统所需的全部数据集与配置 */
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class BootstrapController {

    private final BootstrapService bootstrapService;

    @GetMapping("/bootstrap")
    public Map<String, Object> bootstrap() {
        return bootstrapService.bootstrap();
    }
}
