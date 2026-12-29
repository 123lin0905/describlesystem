package com.qingheping.emotion;

/**
 * 情绪识别接口。默认实现为 {@link LlmEmotionAnalyzer}，失败时回退 {@link RuleEmotionAnalyzer}；
 * 接入多模态大模型时新增一个实现类（如 QwenEmotionAnalyzer），用 {@link EmotionPrompt#SYSTEM} 作为系统提示词，
 * 把居民文字（语音先转写）和照片发给模型，按 JSON 解析成 {@link EmotionResult}，再把它标为 @Primary 即可，业务代码不用改。
 */
public interface EmotionAnalyzer {
    EmotionResult analyze(String text);

    /** 当前生效的识别引擎名称（社区情绪指数卡片展示） */
    default String engineName() { return RuleEmotionAnalyzer.ENGINE; }
}
