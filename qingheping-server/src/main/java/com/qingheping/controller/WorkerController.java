package com.qingheping.controller;

import com.qingheping.security.AuthContext;
import com.qingheping.security.AuthSession;
import com.qingheping.security.ForbiddenException;
import com.qingheping.service.WorkerRoleService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/** 社区工作台：岗位配置与巡查打卡 */
@RestController
@RequestMapping("/api/worker-roles")
@RequiredArgsConstructor
public class WorkerController {

    private final WorkerRoleService workerRoleService;

    @GetMapping
    public List<Map<String, Object>> list() {
        return workerRoleService.roles();
    }

    /** 网格巡查 / 走访 / 物业巡检打卡（仅社区工作台工作人员账号） */
    @PostMapping("/{roleIndex}/patrol/{patrolIndex}")
    public Map<String, Object> patrol(@PathVariable int roleIndex, @PathVariable int patrolIndex) {
        AuthSession s = AuthContext.require();
        if (!s.isWorker() || s.getCid() == null) throw new ForbiddenException("仅社区工作台工作人员账号可打卡");
        return workerRoleService.checkPatrol(roleIndex, patrolIndex);
    }
}
