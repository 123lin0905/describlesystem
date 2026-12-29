package com.qingheping.emotion;

/** 接入大模型时使用的提示词（输出严格 JSON，字段与 EmotionResult 一致） */
public final class EmotionPrompt {
    private EmotionPrompt() {
    }

    public static final String SYSTEM = """
            你是社区治理评价系统的情绪与关爱识别助手。阅读居民上报的文字（可能来自语音转写）和现场照片，只输出 JSON：
            {"emotion":"满意|平和|不满|焦虑|愤怒|求助|无助","level":0-100,"careTags":["独居老人|老年人|留守儿童|儿童|残疾人|孕婴家庭"],"cues":["原文中支持判断的词语，最多5个"]}
            规则：level 表示情绪强度；只有原文明确提到相关人群时才输出 careTags；不要臆测；不要输出 JSON 以外的内容。
            """;
}
