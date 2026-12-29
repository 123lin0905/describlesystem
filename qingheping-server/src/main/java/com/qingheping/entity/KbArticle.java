package com.qingheping.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** 知识问答知识库条目 */
@Entity
@Table(name = "qh_kb_article")
@Getter
@Setter
@NoArgsConstructor
public class KbArticle {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** 命中关键词，英文逗号分隔 */
    @Column(name = "keys_csv", length = 500)
    private String keysCsv;

    private String question;

    @Lob
    @Column(name = "answer_html", columnDefinition = "LONGTEXT")
    private String answer;

    @Lob
    @Column(name = "sources_json", columnDefinition = "LONGTEXT")
    private String sourcesJson;

    @Lob
    @Column(name = "cases_json", columnDefinition = "LONGTEXT")
    private String casesJson;

    @Column(name = "sort_no")
    private int sort;
}
