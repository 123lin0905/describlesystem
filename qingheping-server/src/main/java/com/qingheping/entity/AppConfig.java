package com.qingheping.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** 系统配置（趋势序列、客户端配置、岗位工作清单、报告模板等 JSON 配置） */
@Entity
@Table(name = "qh_app_config")
@Getter
@Setter
@NoArgsConstructor
public class AppConfig {
    @Id
    @Column(name = "config_key", length = 64)
    private String configKey;

    @Lob
    @Column(name = "json_value", columnDefinition = "LONGTEXT")
    private String jsonValue;
}
