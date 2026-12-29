package com.qingheping.service;

import com.qingheping.entity.Community;
import com.qingheping.entity.CommunityChapterScore;
import com.qingheping.entity.CommunityIndicatorScore;
import com.qingheping.entity.Indicator;
import com.qingheping.repository.CommunityChapterScoreRepository;
import com.qingheping.repository.CommunityIndicatorScoreRepository;
import com.qingheping.repository.CommunityRepository;
import com.qingheping.repository.IndicatorRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * 指标配置业务：保存指标名称、条款、观测点、数据来源与权重；
 * 权重保存后立即按新权重重算全部社区的客观本底（qh_community.obj）与三章得分（qh_community_chapter），
 * 保证指标配置、实时综评、报告与排名一致。
 */
@Service
@RequiredArgsConstructor
public class IndicatorService {

    private final IndicatorRepository indicatorRepo;
    private final CommunityRepository communityRepo;
    private final CommunityIndicatorScoreRepository comIndRepo;
    private final CommunityChapterScoreRepository comChRepo;
    private final BootstrapService bootstrap;
    private final AuditService audit;

    @Transactional
    public Map<String, Object> update(String code, Map<String, Object> body) {
        Indicator it = indicatorRepo.findById(code).orElseThrow(() -> new IllegalArgumentException("指标不存在: " + code));
        double oldWeight = it.getWeight();
        if (body.get("name") != null && !String.valueOf(body.get("name")).isBlank()) it.setName(String.valueOf(body.get("name")).trim());
        if (body.get("clause") != null && !String.valueOf(body.get("clause")).isBlank()) it.setClause(String.valueOf(body.get("clause")).trim());
        if (body.get("src") != null && !String.valueOf(body.get("src")).isBlank()) it.setSrc(String.valueOf(body.get("src")).trim());
        if (body.get("obs") != null && !String.valueOf(body.get("obs")).isBlank()) it.setObs(String.valueOf(body.get("obs")).trim());
        if (body.get("weight") instanceof Number n) it.setWeight(n.doubleValue());
        indicatorRepo.save(it);

        boolean weightChanged = Math.abs(it.getWeight() - oldWeight) > 1e-9;
        if (weightChanged) {
            String summary = recomputeBases();
            audit.log("修改指标权重", code + " " + it.getName(),
                    "权重 " + fmt(oldWeight) + " → " + fmt(it.getWeight()) + " 分；已重算客观本底：" + summary);
        } else {
            audit.log("修改指标配置", code + " " + it.getName(), "更新指标名称 / 条款 / 观测点 / 数据来源");
        }
        return bootstrap.indicatorDto(it);
    }

    /** 按当前指标权重重算所有社区的客观本底与三章得分并写回数据库 */
    public String recomputeBases() {
        List<Indicator> inds = indicatorRepo.findAllByOrderBySortAsc();
        Map<String, Indicator> map = new LinkedHashMap<>();
        for (Indicator i : inds) map.put(i.getCode(), i);
        StringBuilder sb = new StringBuilder();
        for (Community c : communityRepo.findAll()) {
            double sumSW = 0, sumW = 0;
            Map<String, double[]> chAcc = new LinkedHashMap<>();
            for (CommunityIndicatorScore s : comIndRepo.findByCommunityId(c.getId())) {
                Indicator it = map.get(s.getCode());
                if (it == null) continue;
                double w = it.getWeight();
                sumSW += s.getScore() * w;
                sumW += w;
                double[] acc = chAcc.computeIfAbsent(it.getCh(), k -> new double[2]);
                acc[0] += s.getScore() * w;
                acc[1] += w;
            }
            double oldObj = c.getObj();
            double newObj = sumW > 0 ? round1(sumSW / sumW) : oldObj;
            c.setObj(newObj);
            communityRepo.save(c);

            List<CommunityChapterScore> rows = comChRepo.findByCommunityId(c.getId());
            for (CommunityChapterScore row : rows) {
                double[] acc = chAcc.get(row.getChKey());
                if (acc != null && acc[1] > 0) {
                    row.setScore(round1(acc[0] / acc[1]));
                    comChRepo.save(row);
                }
            }
            if (sb.length() > 0) sb.append("；");
            sb.append(c.getShortName()).append(" ").append(fmt(oldObj)).append("→").append(fmt(newObj));
        }
        return sb.toString();
    }

    private static double round1(double v) {
        return Math.round(v * 10) / 10.0;
    }

    private static String fmt(double v) {
        return v == Math.rint(v) ? String.valueOf((long) v) : String.valueOf(v);
    }
}
