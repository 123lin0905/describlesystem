package com.qingheping.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.qingheping.entity.Account;
import com.qingheping.entity.SatisfactionRating;
import com.qingheping.repository.AccountRepository;
import com.qingheping.repository.SatisfactionRatingRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.Map;

/** 居民满意度六微指数打星提交，落库留痕 */
@Service
@RequiredArgsConstructor
public class SatisfactionService {

    private static final DateTimeFormatter MIN = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");

    private final SatisfactionRatingRepository ratingRepo;
    private final AccountRepository accountRepo;
    private final ObjectMapper mapper;
    private final AuditService audit;

    @Transactional
    public Map<String, Object> submit(String cid, Object scores, Long uid) {
        if (!(scores instanceof Map<?, ?> sm) || sm.isEmpty()) {
            throw new IllegalArgumentException("请先为六微指数打星后再提交");
        }
        Account user = null;
        if (uid != null) {
            user = accountRepo.findById(uid).orElse(null);
            if (user == null || !"resident".equals(user.getRole())) {
                throw new IllegalArgumentException("请先登录居民账号后再提交满意度评价");
            }
            if (user.getCid() != null && !user.getCid().isBlank()) cid = user.getCid();
        }
        try {
            String realCid = cid == null || cid.isBlank() ? "hhc" : cid;
            SatisfactionRating r = null;
            boolean updated = false;
            if (uid != null) {
                r = ratingRepo.findFirstByUidAndCidOrderByIdDesc(uid, realCid).orElse(null);
                updated = r != null;
            }
            if (r == null) r = new SatisfactionRating();
            r.setCid(realCid);
            r.setUid(uid);
            r.setScoresJson(mapper.writeValueAsString(scores));
            r.setCreatedAt(LocalDateTime.now().format(MIN));
            /* 社区管理员是被评价方：评价留痕但不计入本社区得分（防自评） */
            com.qingheping.security.AuthSession sess = com.qingheping.security.AuthContext.get();
            r.setExcluded(sess != null && sess.isCommunityAdmin());
            ratingRepo.save(r);
            audit.log(updated ? "更新满意度评价" : "提交满意度评价", "社区 " + realCid + " · 记录#" + r.getId(),
                    user == null ? "居民 uid=" + uid : user.getName() + " · 六微指数 " + r.getScoresJson());
            Map<String, Object> out = new LinkedHashMap<>();
            out.put("ok", true);
            out.put("id", r.getId());
            out.put("uid", r.getUid());
            out.put("cid", r.getCid());
            out.put("createdAt", r.getCreatedAt());
            out.put("updated", updated);
            out.put("excluded", Boolean.TRUE.equals(r.getExcluded()));
            return out;
        } catch (Exception e) {
            throw new IllegalStateException("满意度评价保存失败", e);
        }
    }
}
