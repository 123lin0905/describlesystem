package com.qingheping.repository;

import com.qingheping.entity.SatisfactionRating;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface SatisfactionRatingRepository extends JpaRepository<SatisfactionRating, Long> {
    /** 同一居民在同一社区只保留一份有效样本：重复提交时取最新记录覆盖 */
    Optional<SatisfactionRating> findFirstByUidAndCidOrderByIdDesc(Long uid, String cid);
}
