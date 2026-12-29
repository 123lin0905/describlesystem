package com.qingheping.repository;

import com.qingheping.entity.ActivitySignup;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ActivitySignupRepository extends JpaRepository<ActivitySignup, Long> {
    List<ActivitySignup> findByActivityIdOrderByIdAsc(Long activityId);

    long countByActivityId(Long activityId);

    Optional<ActivitySignup> findByActivityIdAndAccountId(Long activityId, Long accountId);
}
