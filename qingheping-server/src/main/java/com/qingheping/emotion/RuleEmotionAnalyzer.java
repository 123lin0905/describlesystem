package com.qingheping.emotion;

import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * 规则版情绪识别（占位实现）：按情绪词典计分，结合程度副词、感叹号估计强度；按人群关键词识别关爱对象。
 * 仅用于演示流程，接入多模态大模型后由新的 EmotionAnalyzer 实现替换。
 */
@Component
public class RuleEmotionAnalyzer implements EmotionAnalyzer {

    public static final String ENGINE = "规则引擎 v1（占位，待接入大模型）";

    private static final Map<String, String[]> LEX = new LinkedHashMap<>();
    private static final Map<String, Integer> BASE = Map.of("求助", 62, "无助", 66, "愤怒", 58, "焦虑", 52, "不满", 40, "满意", 45, "平和", 20);

    static {
        LEX.put("求助", new String[]{"救命", "帮帮", "求助", "赶紧来", "快来", "来看看", "没人应", "出事", "怎么办才好", "能不能帮"});
        LEX.put("无助", new String[]{"绝望", "没办法", "下不了楼", "无能为力", "不知道怎么办", "走投无路", "靠人抬", "没人理"});
        LEX.put("愤怒", new String[]{"气死", "太过分", "受不了", "吵起来", "凭什么", "忍无可忍", "劝了也没用", "又被", "投诉了"});
        LEX.put("焦虑", new String[]{"担心", "害怕", "万一", "不安全", "着急", "睡不着", "心慌", "心疼", "安全隐患", "消防通道被占"});
        LEX.put("不满", new String[]{"没人管", "不方便", "不舒服", "没人清运", "来不及", "反复", "盲区", "气味很重", "全是泥", "缺失", "被踩没"});
        LEX.put("满意", new String[]{"很好", "很清楚", "齐全", "点赞", "感谢", "满意", "运行正常", "方便多了", "打卡"});
    }

    private static final String[] INTENS = {"很", "太", "真的", "一直", "好几次", "连续", "根本", "非常", "特别", "又"};

    private static final Pattern ELDER = Pattern.compile("老人|老年人|婆婆|爷爷|奶奶|大爷|大妈|老太|老伯|\\d{2}多岁");
    private static final Pattern ALONE = Pattern.compile("一个人住|独居|空巢|没有子女|子女不在|一个人在家");
    private static final Pattern LEFT = Pattern.compile("留守|(爸妈|父母)[^，。]{0,6}(外地|打工)");
    private static final Pattern CHILD = Pattern.compile("小孩|孩子|娃娃|儿童|小男孩|小女孩|学生");
    private static final Pattern DISABLED = Pattern.compile("轮椅|残疾|盲人|视障|听障|拐杖");
    private static final Pattern BABY = Pattern.compile("婴儿车|孕妇|婴幼儿");

    @Override
    public EmotionResult analyze(String text) {
        String t = text == null ? "" : text;
        List<String> cues = new ArrayList<>();
        String best = "平和";
        int bestScore = 0;
        int bestHits = 0;
        for (Map.Entry<String, String[]> e : LEX.entrySet()) {
            int hits = 0;
            for (String w : e.getValue()) {
                if (t.contains(w)) {
                    hits++;
                    if (cues.size() < 6 && !cues.contains(w)) cues.add(w);
                }
            }
            /* 负面强情绪优先：同分时词典顺序在前者胜出（求助 > 无助 > 愤怒 > 焦虑 > 不满 > 满意） */
            int score = hits * 10;
            if (score > bestScore) {
                bestScore = score;
                best = e.getKey();
                bestHits = hits;
            }
        }
        int intens = 0;
        for (String w : INTENS) if (t.contains(w)) intens++;
        int bang = (int) t.chars().filter(ch -> ch == '！' || ch == '!').count();
        int level = BASE.get(best) + Math.max(0, bestHits - 1) * 10 + Math.min(4, intens) * 5 + Math.min(3, bang) * 6;
        if ("平和".equals(best)) level = 20;
        level = Math.max(0, Math.min(100, level));

        List<String> tags = new ArrayList<>();
        boolean elder = ELDER.matcher(t).find();
        if (elder && ALONE.matcher(t).find()) tags.add("独居老人");
        else if (elder) tags.add("老年人");
        if (LEFT.matcher(t).find()) tags.add("留守儿童");
        else if (CHILD.matcher(t).find()) tags.add("儿童");
        if (DISABLED.matcher(t).find()) tags.add("残疾人");
        if (BABY.matcher(t).find()) tags.add("孕婴家庭");
        for (Pattern p : new Pattern[]{ALONE, LEFT, DISABLED}) {
            Matcher m = p.matcher(t);
            if (m.find() && cues.size() < 6 && !cues.contains(m.group())) cues.add(m.group());
        }
        return new EmotionResult(best, level, tags, cues, ENGINE);
    }
}
