package com.qingheping.init;

import com.qingheping.emotion.EmotionResult;
import com.qingheping.emotion.EmotionService;
import com.qingheping.entity.Evaluation;
import com.qingheping.entity.WorkOrder;
import com.qingheping.repository.CommunityRepository;
import com.qingheping.repository.EvaluationRepository;
import com.qingheping.repository.WorkOrderRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.qingheping.entity.AppConfig;
import com.qingheping.repository.AppConfigRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * 情绪与关爱模块初始化（幂等）：
 * 1）为历史评价补做情绪识别；2）历史工单补写关爱对象；
 * 3）写入 3 条涉及独居老人、留守儿童、残疾人的演示上报（状态“待立案”，可在评价中心转工单查看关爱优先效果）。
 */
@Component
@Order(4)
@RequiredArgsConstructor
public class EmotionInitializer implements CommandLineRunner {

    private final EvaluationRepository evalRepo;
    private final WorkOrderRepository orderRepo;
    private final CommunityRepository communityRepo;
    private final EmotionService emotionService;
    private final AppConfigRepository configRepo;
    private final ObjectMapper mapper;

    @Override
    @Transactional
    public void run(String... args) throws Exception {
        if (communityRepo.count() == 0) return;
        demo("EV202612210013", "hhc", "荷花池社区 5 号院 1 单元", "C5", -2, 0.84, "中", "特殊群体关爱", "corridor", "随手拍",
                "隔壁 5 号院的王婆婆一个人住，八十多岁了，这两天敲门都没人应，灯也一直没开，我很担心她出事了，社区能不能赶紧来看看！",
                "检出独居高龄老人失联线索，映射「特殊群体关爱服务」，建议立即上门探视",
                "建议网格员 2 小时内联系子女并上门探视，必要时联系 120 与物业开门；探视后纳入独居老人定期巡访名单。", "2026-12-21 09:40");
        demo("EV202612210014", "hg", "工人村社区 2 号楼院坝", "C5", -1, 0.8, "低", "特殊群体关爱", "generic", "随手拍",
                "楼下有个小男孩爸妈都在外地打工，跟奶奶住，最近经常一个人在小区晃到很晚，作业也没人管，看着挺让人心疼的。",
                "检出留守儿童照护不足线索，映射「特殊群体关爱服务」",
                "建议社区儿童主任一周内入户走访，核实监护情况，链接“四点半课堂”或社工陪伴服务。", "2026-12-21 08:55");
        demo("EV202612210015", "xq", "新桥社区 7 栋电梯", "B7", -2, 0.86, "中", "物业服务", "facility", "语音",
                "电梯又坏了一个星期，我坐轮椅根本下不了楼，打了好几次电话物业都没人管，真的很绝望。",
                "检出电梯长期故障影响行动不便居民，映射「住宅小区治理 · 物业服务」",
                "建议督促物业 24 小时内维修并公示进度，维修期间安排志愿者协助该居民出行。", "2026-12-21 08:20");

        addCareScene();
        for (Evaluation e : evalRepo.findAll()) {
            if (e.getEmotion() == null) {
                emotionService.applyQuick(e);
                evalRepo.save(e);
            }
        }
        for (WorkOrder o : orderRepo.findAll()) {
            if (o.getCareTags() != null || o.getSource() == null) continue;
            Evaluation e = evalRepo.findById(o.getSource()).orElse(null);
            if (e == null) {
                o.setCareTags("");
            } else {
                EmotionResult r = emotionService.resultOf(e);
                o.setCareTags(String.join(",", r.careTags()));
                if (r.needCare()) o.setCareNote("关爱对象：" + String.join("、", r.careTags()) + " · 情绪「" + r.emotion() + "」（强度 " + r.level() + "）");
            }
            orderRepo.save(o);
        }
    }

    /** 居民端随手拍增加“关爱求助”场景模板（便于演示情绪与关爱识别） */
    private void addCareScene() throws Exception {
        AppConfig cfg = configRepo.findById("rsScenes").orElse(null);
        if (cfg == null) return;
        ArrayNode arr = (ArrayNode) mapper.readTree(cfg.getJsonValue());
        for (var n : arr) if ("care".equals(n.path("key").asText())) return;
        ObjectNode o = arr.addObject();
        o.put("key", "care");
        o.put("name", "关爱求助");
        o.put("art", "corridor");
        o.put("ind", "C5");
        o.put("loc", "荷花池社区 5 号院 1 单元");
        o.put("scene", "特殊群体关爱");
        o.put("aiScene", "独居老人失联 / 求助");
        o.put("conf", 0.84);
        o.put("ai", "检出独居高龄老人失联线索，映射「特殊群体关爱服务」，建议立即上门探视");
        o.put("suggest", "建议网格员 2 小时内联系子女并上门探视，探视后纳入独居老人定期巡访名单。");
        o.put("sample", "楼上的李爷爷一个人住，腿脚不好，这几天没见他下楼买菜，敲门也没人应，我很担心，社区能不能来看看？");
        cfg.setJsonValue(mapper.writeValueAsString(arr));
        configRepo.save(cfg);
    }

    private void demo(String id, String cid, String loc, String ind, int pol, double conf, String risk, String scene, String art,
                      String channel, String text, String ai, String suggest, String time) {
        if (evalRepo.existsById(id) || !communityRepo.existsById(cid)) return;
        Evaluation e = new Evaluation();
        e.setId(id);
        e.setCid(cid);
        e.setLoc(loc);
        e.setInd(ind);
        e.setPol(pol);
        e.setConf(conf);
        e.setRisk(risk);
        e.setScene(scene);
        e.setArt(art);
        e.setChannel(channel);
        e.setTime(time);
        e.setStatus("待立案");
        e.setText(text);
        e.setAi(ai);
        e.setSuggest(suggest);
        e.setReporter("演示居民");
        emotionService.applyQuick(e);
        evalRepo.save(e);
    }
}
