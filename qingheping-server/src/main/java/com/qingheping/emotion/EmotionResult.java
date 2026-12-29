package com.qingheping.emotion;

import java.util.List;

/**
 * 情绪与关爱识别结果。
 * emotion：满意 / 平和 / 不满 / 焦虑 / 愤怒 / 求助 / 无助；level：情绪强度 0—100；
 * careTags：关爱对象（独居老人、老年人、留守儿童、儿童、残疾人、孕婴家庭）；cues：命中的线索词；engine：识别引擎。
 */
public record EmotionResult(String emotion, int level, List<String> careTags, List<String> cues, String engine) {

    public boolean negative() {
        return !("满意".equals(emotion) || "平和".equals(emotion));
    }

    /** 需要优先关爱：涉及重点关爱对象，或居民在求助 / 无助 */
    public boolean needCare() {
        boolean keyGroup = careTags.contains("独居老人") || careTags.contains("留守儿童") || careTags.contains("残疾人");
        boolean distress = "求助".equals(emotion) || "无助".equals(emotion);
        return (keyGroup && (negative() || level >= 50)) || (distress && level >= 60);
    }
}
