package com.qingheping.repository;

import com.qingheping.entity.Notice;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface NoticeRepository extends JpaRepository<Notice, Long> {
    List<Notice> findByCidOrderByIdDesc(String cid);

    List<Notice> findAllByOrderByIdDesc();
}
