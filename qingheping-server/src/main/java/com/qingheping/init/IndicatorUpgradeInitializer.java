package com.qingheping.init;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.qingheping.entity.AppConfig;
import com.qingheping.entity.Community;
import com.qingheping.entity.CommunityIndicatorScore;
import com.qingheping.entity.Indicator;
import com.qingheping.entity.KbArticle;
import com.qingheping.repository.AppConfigRepository;
import com.qingheping.repository.CommunityIndicatorScoreRepository;
import com.qingheping.repository.CommunityRepository;
import com.qingheping.repository.IndicatorRepository;
import com.qingheping.repository.KbArticleRepository;
import com.qingheping.service.AuditService;
import com.qingheping.service.IndicatorService;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * 指标体系 v2026.5 升级（幂等，库里已有 B7 时跳过）：
 * 对照《成都市社区发展治理促进条例》《成都市“十四五”城乡社区发展治理规划》《关于实施幸福美好生活十大工程的意见》补齐两项指标：
 * B7 住宅小区治理（条例第二十六条：“将治理情况作为评价……的重要指标”）、
 * C5 特殊群体关爱服务（条例第二十七条第二、三款；规划 34 条、（二十）社会心理危机干预；十大工程（十）全龄友好）。
 * 三章总分不变（发展 30 / 治理 40 / 服务 30），章内权重重新分配；新指标的社区得分为演示值，正式评价前须按采集模板核验。
 */
@Component
@Order(3)
@RequiredArgsConstructor
public class IndicatorUpgradeInitializer implements CommandLineRunner {

    private final IndicatorRepository indicatorRepo;
    private final CommunityRepository communityRepo;
    private final CommunityIndicatorScoreRepository comIndRepo;
    private final AppConfigRepository configRepo;
    private final KbArticleRepository kbRepo;
    private final IndicatorService indicatorService;
    private final AuditService audit;
    private final ObjectMapper mapper;

    /** 新顺序与权重（合计 100） */
    private static final String[][] ORDER = {
            {"A1", "10"}, {"A2", "8"}, {"A3", "7"}, {"A4", "5"},
            {"B1", "9"}, {"B2", "5"}, {"B3", "5"}, {"B4", "7"}, {"B5", "5"}, {"B6", "5"}, {"B7", "4"},
            {"C1", "10"}, {"C2", "6"}, {"C3", "4"}, {"C4", "4"}, {"C5", "6"}
    };

    /** 新指标的演示得分（与各社区画像一致；正式使用前须按采集模板核验） */
    private static final Map<String, double[]> DEMO = Map.of(
            "gst", new double[]{90, 85},
            "al", new double[]{86, 88},
            "yj", new double[]{80, 78},
            "xq", new double[]{74, 80},
            "hg", new double[]{70, 76},
            "hhc", new double[]{68, 66});

    @Override
    @Transactional
    public void run(String... args) throws Exception {
        if (communityRepo.count() == 0 || indicatorRepo.existsById("B7")) return;

        Indicator b7 = new Indicator();
        b7.setCode("B7");
        b7.setCh("B");
        b7.setName("住宅小区治理");
        b7.setShortName("小区治理");
        b7.setClause("第二十六条");
        b7.setObs("小区（院落）党建“四有一化”完成率；业委会 / 院委会等自治组织覆盖率；物业服务覆盖与物业矛盾化解率；老旧院落自管长效机制");
        b7.setSrc("社区小区台账 + 业委会 / 物业记录 + 现场核验");
        indicatorRepo.save(b7);

        Indicator c5 = new Indicator();
        c5.setCode("C5");
        c5.setCh("C");
        c5.setName("特殊群体关爱服务");
        c5.setShortName("特殊群体关爱");
        c5.setClause("第二十七条第二、三款");
        c5.setObs("空巢独居老人、留守 / 困境儿童、残疾人等特殊群体台账与定期巡访率；未成年人保护工作点与专人专岗；日间照料与助餐服务；社区心理咨询室与心理疏导服务；监护缺失时临时照料机制");
        c5.setSrc("民政 / 妇联 / 残联台账 + 巡访记录 + 心理服务记录");
        indicatorRepo.save(c5);

        Map<String, String> obsPatch = new LinkedHashMap<>();
        obsPatch.put("B2", "人民调解组织覆盖率；矛盾纠纷化解率；法治宣传场次；“一社区一法律顾问”运行");
        obsPatch.put("B4", "居（村）民议事会等多方协商机制；社会组织与社会企业参与；驻区单位资源开放；社区基金运行");
        obsPatch.put("B6", "消防安全达标；网格事件处置效率；风险隐患排查；社区应急预案与应急响应队伍");
        obsPatch.put("C1", "十五分钟生活圈完备率；社区综合体服务项目；养老托幼服务供给；基本公共服务清单公开");

        for (int i = 0; i < ORDER.length; i++) {
            Indicator it = indicatorRepo.findById(ORDER[i][0]).orElse(null);
            if (it == null) continue;
            it.setWeight(Double.parseDouble(ORDER[i][1]));
            it.setSort(i);
            if (obsPatch.containsKey(it.getCode())) it.setObs(obsPatch.get(it.getCode()));
            indicatorRepo.save(it);
        }

        for (Community c : communityRepo.findAll()) {
            double[] v = DEMO.getOrDefault(c.getId(), new double[]{75, 75});
            saveScore(c.getId(), "B7", v[0]);
            saveScore(c.getId(), "C5", v[1]);
        }

        patchAdviceMap();
        patchMetaVersion();
        patchKnowledge();

        String summary = indicatorService.recomputeBases();
        audit.logAs("系统", "系统", "指标体系升级", "v2026.5 · 16 项指标",
                "新增 B7 住宅小区治理（条例第二十六条）、C5 特殊群体关爱服务（条例第二十七条第二、三款）；章内权重重分配；客观本底：" + summary, "成功");
    }

    private void saveScore(String cid, String code, double score) {
        boolean exists = comIndRepo.findByCommunityId(cid).stream().anyMatch(s -> code.equals(s.getCode()));
        if (exists) return;
        CommunityIndicatorScore s = new CommunityIndicatorScore();
        s.setCommunityId(cid);
        s.setCode(code);
        s.setScore(score);
        comIndRepo.save(s);
    }

    private void patchAdviceMap() throws Exception {
        AppConfig cfg = configRepo.findById("adviceMap").orElse(null);
        if (cfg == null) return;
        ObjectNode node = (ObjectNode) mapper.readTree(cfg.getJsonValue());
        node.put("B7", "推进小区（院落）党建“四有一化”，推动业委会 / 院委会应建尽建，建立物业协调联动与老旧院落自管机制，公开物业服务与收支。");
        node.put("C5", "建立空巢独居老人、留守 / 困境儿童、残疾人等特殊群体台账并定期巡访，配齐未成年人保护工作点与专人专岗，开设社区心理咨询室，链接社工与心理志愿者提供疏导。");
        cfg.setJsonValue(mapper.writeValueAsString(node));
        configRepo.save(cfg);
    }

    private void patchMetaVersion() throws Exception {
        AppConfig cfg = configRepo.findById("meta").orElse(null);
        if (cfg == null) return;
        ObjectNode node = (ObjectNode) mapper.readTree(cfg.getJsonValue());
        node.put("version", "v2026.5");
        cfg.setJsonValue(mapper.writeValueAsString(node));
        configRepo.save(cfg);
    }

    /** 知识问答：更新“客观评价指标有哪些”，新增“指标依据哪些文件”“特殊群体与心理关爱” */
    private void patchKnowledge() throws Exception {
        List<KbArticle> all = kbRepo.findAllByOrderBySortAsc();
        int maxSort = 0;
        boolean hasRefs = false, hasCare = false;
        for (KbArticle k : all) {
            maxSort = Math.max(maxSort, k.getSort());
            String q = k.getQuestion() == null ? "" : k.getQuestion();
            if (q.contains("客观评价指标有哪些")) {
                k.setAnswer(KB_IND);
                k.setSourcesJson(sources(new String[][]{
                        {"s1", "01", "成都市社区发展治理促进条例", "2020-12-01 施行", "直接依据", "第二章社区发展（第十二至十五条）、第三章社区治理（第二十至二十六条）、第四章社区服务（第二十七至三十三条）。"},
                        {"s2", "02", "成都市“十四五”城乡社区发展治理规划", "2022-05", "观测点依据", "专栏1 主要指标：“四有一化”完成率、未成年人关爱保护服务阵地覆盖率、心理咨询室覆盖率等。"}}));
                kbRepo.save(k);
            }
            if (q.contains("指标依据哪些文件")) hasRefs = true;
            if (q.contains("特殊群体")) hasCare = true;
        }
        if (!hasRefs) {
            KbArticle k = new KbArticle();
            k.setKeysCsv("依据,文件,政策,条例,规划,出处,引用,来源,真实");
            k.setQuestion("评价指标依据哪些文件？是真实的吗？");
            k.setAnswer(KB_REFS);
            k.setSourcesJson(sources(new String[][]{
                    {"s1", "01", "成都市社区发展治理促进条例", "成都市人大常委会 · 2020", "直接依据", "全国首部以社区发展治理为主题的地方性法规，共 7 章 52 条。"},
                    {"s2", "02", "成都市“十四五”城乡社区发展治理规划", "市委社治委 · 2022-05", "观测点依据", "专栏1 “十四五”主要指标；专栏2 城镇公园社区评价指标。"},
                    {"s3", "03", "关于实施幸福美好生活十大工程的意见", "成都市委 市政府 · 2021", "补充依据", "（十）全龄友好包容社会营建工程。"},
                    {"s4", "04", "成华区“美好社区”指数（六微指数）", "每日经济新闻 · 2018-08-31", "满意度依据", "安全、健康、便利、舒适、活力、亲和六大微指数。"}}));
            k.setCasesJson("[\"在「指标配置」页点「依据文件」可直接打开 5 份原文与对照说明\",\"每项指标的编辑面板下方列出对应条款原文\"]");
            k.setSort(++maxSort);
            kbRepo.save(k);
        }
        if (!hasCare) {
            KbArticle k = new KbArticle();
            k.setKeysCsv("特殊群体,留守儿童,老人,空巢,独居,残疾人,心理,情绪,关爱,一老一小");
            k.setQuestion("特殊群体关爱与心理服务怎么评价？");
            k.setAnswer(KB_CARE);
            k.setSourcesJson(sources(new String[][]{
                    {"s1", "01", "成都市社区发展治理促进条例 · 第二十七条", "第二、三款", "直接依据", "鼓励并支持发展适应儿童、老年人、妇女、残疾人和优抚对象等需要的托幼、养老、助残、照护、教育培训等各类社区服务。"},
                    {"s2", "02", "成都市“十四五”城乡社区发展治理规划", "34 条 / （二十）", "观测点依据", "社区未成年人关爱保护服务阵地覆盖率 100%；村（社区）心理咨询室覆盖率 100%。"},
                    {"s3", "03", "关于实施幸福美好生活十大工程的意见", "（十）全龄友好", "补充依据", "聚焦“一老一小”和特殊群体。"}}));
            k.setCasesJson("[\"C5 区均最低的社区应优先建立特殊群体巡访台账\",\"居民上报中检出焦虑、求助等情绪时，可提高工单紧急度并转介心理服务\"]");
            k.setSort(++maxSort);
            kbRepo.save(k);
        }
    }

    private String sources(String[][] rows) throws Exception {
        ArrayNode arr = mapper.createArrayNode();
        for (String[] r : rows) {
            ObjectNode o = arr.addObject();
            o.put("id", r[0]);
            o.put("no", r[1]);
            o.put("title", r[2]);
            o.put("meta", r[3]);
            o.put("rel", r[4]);
            o.put("text", r[5]);
        }
        return mapper.writeValueAsString(arr);
    }

    private static final String KB_IND = "客观评价共 <strong>3 章 16 项、合计 100 分</strong>，依据《成都市社区发展治理促进条例》设置，观测点参照《成都市“十四五”城乡社区发展治理规划》专栏指标：<br><br>"
            + "· <strong>发展（30 分）</strong>：形态改善 10、业态提升 8、生态优化 7、文态塑造 5（第十二至十五条）<br>"
            + "· <strong>治理（40 分）</strong>：自治 9、法治 5、德治 5、共治 7、智治 5、综治 5、住宅小区治理 4（第二十至二十六条）<br>"
            + "· <strong>服务（30 分）</strong>：基本公共服务 10、便民生活服务 6、特色项目服务 4、社区志愿服务 4、特殊群体关爱服务 6（第二十七至三十三条）<br><br>"
            + "v2026.5 对照原文补齐了两项：条例第二十六条明确要求把住宅小区治理情况“作为评价……的重要指标”（B7）；第二十七条第二款要求发展适应儿童、老年人、妇女、残疾人和优抚对象需要的社区服务（C5）。<i class=\"cite-ref\" data-src=\"s1\">[1]</i><i class=\"cite-ref\" data-src=\"s2\">[2]</i>";

    private static final String KB_REFS = "全部指标均来自成都市现行公开文件，原文已收录在系统内（指标配置 → 依据文件）：<br><br>"
            + "1. <strong>《成都市社区发展治理促进条例》</strong>（2020 年 12 月 1 日施行）：三章框架与 16 项指标的条款依据；第四条要求建立“以居民满意度为主的考核评价机制”。<br>"
            + "2. <strong>《成都市“十四五”城乡社区发展治理规划》</strong>（2022 年 5 月）：各指标观测点与量化目标，如“四有一化”完成率 100%、心理咨询室覆盖率 100%。<br>"
            + "3. <strong>《关于实施幸福美好生活十大工程的意见》</strong>（2021 年）：全龄友好包容社会营建工程，支撑特殊群体关爱指标。<br>"
            + "4. <strong>成华区“美好社区”指数</strong>（2018 年，成华区委社治委与中山大学）：满意度六微指数的出处；报道未公布权重，系统权重为自定近似等权。<br><br>"
            + "需要说明：各社区得分为本系统 2026Q4 评价结果，不是官方测评结论。<i class=\"cite-ref\" data-src=\"s1\">[1]</i><i class=\"cite-ref\" data-src=\"s2\">[2]</i><i class=\"cite-ref\" data-src=\"s3\">[3]</i><i class=\"cite-ref\" data-src=\"s4\">[4]</i>";

    private static final String KB_CARE = "特殊群体关爱作为服务章第 5 项指标 <strong>C5 特殊群体关爱服务（6 分）</strong> 计入客观本底，观测点包括："
            + "空巢独居老人、留守 / 困境儿童、残疾人台账与定期巡访率；未成年人保护工作点与专人专岗；日间照料与助餐；社区心理咨询室与心理疏导；监护缺失时的临时照料。<br><br>"
            + "情绪与心理方面，规划（二十）“强化社会心理危机干预”要求推动村（社区）心理咨询室、情绪疏通工具等建设，并对“生活失意、心态失衡、行为反常的特殊人群”提供心理疏导。"
            + "系统中可由多模态模型从居民上报的文字 / 语音中识别情绪（如焦虑、愤怒、求助），作为工单紧急度与满意度分析的辅助信号。<i class=\"cite-ref\" data-src=\"s1\">[1]</i><i class=\"cite-ref\" data-src=\"s2\">[2]</i><i class=\"cite-ref\" data-src=\"s3\">[3]</i>";
}
