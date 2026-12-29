package com.qingheping.controller;

import com.qingheping.service.CommunityScoreService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * 社区综合评价（实时）：区级总评端与各社区端共用同一份口径。
 */
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class ScoreController {

    private final CommunityScoreService scoreService;

    @GetMapping("/community-scores")
    public Map<String, Object> scores() {
        return scoreService.scoreBoard();
    }
}
