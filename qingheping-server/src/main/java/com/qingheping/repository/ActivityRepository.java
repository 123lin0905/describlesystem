package com.qingheping.repository;

import com.qingheping.entity.Activity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ActivityRepository extends JpaRepository<Activity, Long> {
    List<Activity> findAllByOrderByHeldAtDescIdDesc();

    List<Activity> findByCidOrderByHeldAtDescIdDesc(String cid);
}
