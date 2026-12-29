package com.qingheping.init;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.qingheping.entity.*;
import com.qingheping.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.io.InputStream;
import java.util.Iterator;
import java.util.Map;

/**
 * 首次启动时把 seed/seed.json（由旧版演示数据包整理）写入 MySQL。
 * 已存在数据时跳过，避免覆盖运行期间产生的工单、评价等变更。
 */
@Component
@Order(1)
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private final ObjectMapper mapper;
    private final ChapterRepository chapterRepo;
    private final IndicatorRepository indicatorRepo;
    private final SatIndexRepository satIndexRepo;
    private final CommunityRepository communityRepo;
    private final CommunityIndicatorScoreRepository comIndRepo;
    private final CommunitySatScoreRepository comSatRepo;
    private final CommunityChapterScoreRepository comChRepo;
    private final CommunityFactRepository factRepo;
    private final EvaluationRepository evalRepo;
    private final WorkOrderRepository orderRepo;
    private final KbArticleRepository kbRepo;
    private final AppConfigRepository configRepo;

    @Override
    @Transactional
    public void run(String... args) throws Exception {
        if (communityRepo.count() > 0) return;
        JsonNode root;
        try (InputStream in = new ClassPathResource("seed/seed.json").getInputStream()) {
            root = mapper.readTree(in);
        }

        saveConfig("meta", root.get("meta"));
        saveConfig("trend", root.get("trend"));
        saveConfig("kbSuggestions", root.get("kbSuggestions"));
        saveConfig("reportTemplates", root.get("reportTemplates"));
        saveConfig("reportHist", root.get("reportHist"));
        saveConfig("bsFocus", root.get("bsFocus"));
        saveConfig("clients", root.get("clients"));
        saveConfig("workerRoles", root.get("workerRoles"));
        saveConfig("rsScenes", root.get("rsScenes"));
        saveConfig("adviceMap", root.get("adviceMap"));

        int i = 0;
        for (JsonNode n : root.get("chapters")) {
            Chapter c = new Chapter();
            c.setKey(n.get("key").asText());
            c.setName(n.get("name").asText());
            c.setFull(n.get("full").asText());
            c.setWeight(n.get("weight").asDouble());
            c.setColor(n.get("color").asText());
            c.setSort(i++);
            chapterRepo.save(c);
        }
        i = 0;
        for (JsonNode n : root.get("indicators")) {
            Indicator it = new Indicator();
            it.setCode(n.get("code").asText());
            it.setCh(n.get("ch").asText());
            it.setName(n.get("name").asText());
            it.setShortName(n.get("short").asText());
            it.setWeight(n.get("weight").asDouble());
            it.setClause(n.get("clause").asText());
            it.setObs(n.get("obs").asText());
            it.setSrc(n.get("src").asText());
            it.setSort(i++);
            indicatorRepo.save(it);
        }
        i = 0;
        for (JsonNode n : root.get("satIndices")) {
            SatIndex s = new SatIndex();
            s.setCode(n.get("code").asText());
            s.setName(n.get("name").asText());
            s.setShortName(n.get("short").asText());
            s.setWeight(n.get("weight").asDouble());
            s.setDesc(n.get("desc").asText());
            s.setSort(i++);
            satIndexRepo.save(s);
        }

        JsonNode delta = root.get("delta");
        for (JsonNode n : root.get("communities")) {
            String cid = n.get("id").asText();
            Community c = new Community();
            c.setId(cid);
            c.setName(n.get("name").asText());
            c.setShortName(n.get("short").asText());
            c.setStreet(n.get("street").asText());
            c.setType(n.get("type").asText());
            c.setForm(n.get("form").asText());
            c.setGroup(n.get("group").asText());
            c.setHouseholds(n.get("households").asInt());
            c.setYear(n.get("year").asInt());
            c.setPub(n.get("pub").asText());
            c.setRank(n.get("rank").asInt());
            c.setObj(n.get("obj").asDouble());
            c.setSat(n.get("sat").asDouble());
            c.setComp(n.get("comp").asDouble());
            c.setGrade(n.get("grade").asText());
            c.setDelta(delta.has(cid) ? delta.get(cid).asDouble() : 0d);
            communityRepo.save(c);

            JsonNode ind = n.get("ind");
            for (Iterator<Map.Entry<String, JsonNode>> e = ind.fields(); e.hasNext(); ) {
                Map.Entry<String, JsonNode> kv = e.next();
                CommunityIndicatorScore s = new CommunityIndicatorScore();
                s.setCommunityId(cid);
                s.setCode(kv.getKey());
                s.setScore(kv.getValue().asDouble());
                comIndRepo.save(s);
            }
            JsonNode satV = n.get("satV");
            for (Iterator<Map.Entry<String, JsonNode>> e = satV.fields(); e.hasNext(); ) {
                Map.Entry<String, JsonNode> kv = e.next();
                CommunitySatScore s = new CommunitySatScore();
                s.setCommunityId(cid);
                s.setCode(kv.getKey());
                s.setScore(kv.getValue().asDouble());
                comSatRepo.save(s);
            }
            JsonNode ch = n.get("ch");
            for (Iterator<Map.Entry<String, JsonNode>> e = ch.fields(); e.hasNext(); ) {
                Map.Entry<String, JsonNode> kv = e.next();
                CommunityChapterScore s = new CommunityChapterScore();
                s.setCommunityId(cid);
                s.setChKey(kv.getKey());
                s.setScore(kv.getValue().asDouble());
                comChRepo.save(s);
            }
            int f = 0;
            for (JsonNode fn : n.get("facts")) {
                CommunityFact fact = new CommunityFact();
                fact.setCommunityId(cid);
                fact.setDate(fn.get("date").asText());
                fact.setSrc(fn.get("src").asText());
                fact.setTitle(fn.get("title").asText());
                fact.setSummary(fn.get("summary").asText());
                fact.setTag(fn.get("tag").asText());
                fact.setSort(f++);
                factRepo.save(fact);
            }
        }

        for (JsonNode n : root.get("evals")) {
            Evaluation e = new Evaluation();
            e.setId(n.get("id").asText());
            e.setCid(n.get("cid").asText());
            e.setLoc(n.get("loc").asText());
            e.setInd(n.get("ind").asText());
            e.setPol(n.get("pol").asInt());
            e.setConf(n.get("conf").asDouble());
            e.setRisk(n.get("risk").asText());
            e.setScene(n.get("scene").asText());
            e.setArt(n.get("art").asText());
            e.setChannel(n.get("channel").asText());
            e.setTime(n.get("time").asText());
            e.setStatus(n.get("status").asText());
            e.setOrder(n.hasNonNull("order") ? n.get("order").asText() : null);
            e.setText(n.get("text").asText());
            e.setAi(n.get("ai").asText());
            e.setSuggest(n.get("suggest").asText());
            evalRepo.save(e);
        }

        i = 0;
        for (JsonNode n : root.get("orders")) {
            WorkOrder o = new WorkOrder();
            o.setId(n.get("id").asText());
            o.setCid(n.get("cid").asText());
            o.setLoc(n.get("loc").asText());
            o.setInd(n.get("ind").asText());
            o.setUrgent(n.get("urgent").asText());
            o.setStatus(n.get("status").asText());
            o.setRemaining(n.get("remaining").asLong());
            o.setCreated(n.get("created").asText());
            o.setDeadline(n.get("deadline").asText());
            o.setUnit(n.get("unit").asText());
            o.setOwner(n.get("owner").asText());
            o.setGrid(n.get("grid").asText());
            o.setSource(n.get("source").asText());
            o.setScoreBefore(n.get("scoreBefore").asInt());
            o.setScoreAfter(n.get("scoreAfter").asInt());
            o.setArt(n.get("art").asText());
            o.setRawText(n.get("rawText").asText());
            o.setAiScene(n.get("aiScene").asText());
            o.setAiConf(n.get("aiConf").asDouble());
            o.setAiSuggest(n.get("aiSuggest").asText());
            o.setReply(n.hasNonNull("reply") ? n.get("reply").asText() : "");
            o.setAccepted(n.hasNonNull("accepted") ? n.get("accepted").asText() : null);
            o.setClosed(n.hasNonNull("closed") ? n.get("closed").asText() : null);
            o.setReviewed(n.hasNonNull("reviewed") ? n.get("reviewed").asText() : null);
            o.setConfirmDays(n.hasNonNull("confirmDays") ? n.get("confirmDays").asInt() : 0);
            o.setTotalDays(n.hasNonNull("totalDays") ? n.get("totalDays").asInt() : 0);
            o.setSortNo(i++);
            orderRepo.save(o);
        }

        i = 0;
        for (JsonNode n : root.get("kb")) {
            KbArticle k = new KbArticle();
            StringBuilder keys = new StringBuilder();
            for (JsonNode key : n.get("keys")) {
                if (keys.length() > 0) keys.append(',');
                keys.append(key.asText());
            }
            k.setKeysCsv(keys.toString());
            k.setQuestion(n.get("q").asText());
            k.setAnswer(n.get("answer").asText());
            k.setSourcesJson(mapper.writeValueAsString(n.get("sources")));
            k.setCasesJson(mapper.writeValueAsString(n.get("cases")));
            k.setSort(i++);
            kbRepo.save(k);
        }
    }

    private void saveConfig(String key, JsonNode value) throws Exception {
        AppConfig cfg = new AppConfig();
        cfg.setConfigKey(key);
        cfg.setJsonValue(mapper.writeValueAsString(value));
        configRepo.save(cfg);
    }
}
