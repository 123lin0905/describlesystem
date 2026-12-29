package com.qingheping.repository;

import com.qingheping.entity.CommunityIndicatorScore;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CommunityIndicatorScoreRepository extends JpaRepository<CommunityIndicatorScore, Long> {
    List<CommunityIndicatorScore> findByCommunityId(String communityId);
}
