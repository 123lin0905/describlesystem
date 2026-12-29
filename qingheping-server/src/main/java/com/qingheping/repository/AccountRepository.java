package com.qingheping.repository;

import com.qingheping.entity.Account;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AccountRepository extends JpaRepository<Account, Long> {
    Optional<Account> findByAccountIgnoreCase(String account);

    boolean existsByAccountIgnoreCase(String account);

    List<Account> findByRoleOrderByIdAsc(String role);

    Optional<Account> findFirstByRoleAndEnabledTrueAndBuiltinTrueOrderByIdAsc(String role);

    Optional<Account> findFirstByRoleAndRoleLabelAndEnabledTrueAndBuiltinTrueOrderByIdAsc(String role, String roleLabel);
}
