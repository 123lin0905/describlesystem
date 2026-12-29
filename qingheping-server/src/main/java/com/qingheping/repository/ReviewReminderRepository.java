package com.qingheping.repository;

import com.qingheping.entity.ReviewReminder;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ReviewReminderRepository extends JpaRepository<ReviewReminder, Long> {
    List<ReviewReminder> findAllByOrderByIdDesc();

    List<ReviewReminder> findByOrderIdAndStatus(String orderId, String status);
}
