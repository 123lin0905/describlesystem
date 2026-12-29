package com.qingheping.repository;

import com.qingheping.entity.Evaluation;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface EvaluationRepository extends JpaRepository<Evaluation, String> {
    /** 评价中心按采集时间倒序展示，时间相同按编号倒序 */
    List<Evaluation> findAllByOrderByTimeDescIdDesc();
}
