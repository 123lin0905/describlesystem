package com.qingheping.controller;

import com.qingheping.service.BootstrapService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

/** 复评提醒：居民端拉取待复评提醒（由工作端「提醒复评」生成并落库） */
@RestController
@RequestMapping("/api/reminders")
@RequiredArgsConstructor
public class ReviewReminderController {

    private final BootstrapService bootstrapService;

    @GetMapping
    public List<Map<String, Object>> list() {
        return bootstrapService.reminderDtos();
    }
}
