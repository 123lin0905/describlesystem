package com.qingheping.repository;

import com.qingheping.entity.CommunityChapterScore;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CommunityChapterScoreRepository extends JpaRepository<CommunityChapterScore, Long> {
    List<CommunityChapterScore> findByCommunityId(String communityId);
}
