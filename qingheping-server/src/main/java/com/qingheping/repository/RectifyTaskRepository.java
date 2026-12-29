package com.qingheping.repository;

import com.qingheping.entity.RectifyTask;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface RectifyTaskRepository extends JpaRepository<RectifyTask, Long> {
    List<RectifyTask> findByCidOrderByIdDesc(String cid);

    List<RectifyTask> findAllByOrderByIdDesc();
}
