package com.beluga.beluga.repository;

import com.beluga.beluga.domain.entity.User;
import com.beluga.beluga.domain.enums.AccountStatus;
import com.beluga.beluga.domain.enums.UserRole;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmailIgnoreCase(String email);
    Optional<User> findByUsernameIgnoreCase(String username);
    boolean existsByEmailIgnoreCase(String email);
    boolean existsByUsernameIgnoreCase(String username);
    long countByRoleAndStatus(UserRole role, AccountStatus status);
}
