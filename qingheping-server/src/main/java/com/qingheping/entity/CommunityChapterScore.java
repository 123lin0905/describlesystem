package com.qingheping.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** 社区三章得分（发展 / 治理 / 服务） */
@Entity
@Table(name = "qh_community_chapter", uniqueConstraints = @UniqueConstraint(columnNames = {"community_id", "chapter_key"}))
@Getter
@Setter
@NoArgsConstructor
public class CommunityChapterScore {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "community_id", length = 16)
    private String communityId;

    @Column(name = "chapter_key", length = 4)
    private String chKey;

    private double score;
}
