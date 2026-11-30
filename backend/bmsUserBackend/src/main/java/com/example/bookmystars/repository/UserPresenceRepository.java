package com.example.bookmystars.repository;

import com.example.bookmystars.model.UserPresence;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface UserPresenceRepository extends JpaRepository<UserPresence, Long> {

    @Modifying
    @Query("UPDATE UserPresence u SET u.lastHeartbeat = 0, u.activeThread = null, u.lastTyping = 0 WHERE u.userId = :userId")
    void markOffline(@Param("userId") Long userId);

    @Query("SELECT u.userId, u.lastHeartbeat FROM UserPresence u WHERE u.userId IN :userIds")
    List<Object[]> findHeartbeatsByUserIds(@Param("userIds") List<Long> userIds);
}
