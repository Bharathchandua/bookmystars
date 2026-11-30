package com.example.bookmystars.repository;

import com.example.bookmystars.model.ChatMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ChatMessageRepository extends JpaRepository<ChatMessage, Long> {

    List<ChatMessage> findByBookingIdOrderByCreatedAtAsc(Long bookingId);

    List<ChatMessage> findByConversationKeyOrderByCreatedAtAsc(String conversationKey);

    Optional<ChatMessage> findFirstByBookingIdOrderByCreatedAtDesc(Long bookingId);

    Optional<ChatMessage> findFirstByConversationKeyOrderByCreatedAtDesc(String conversationKey);

    @Query("SELECT m FROM ChatMessage m WHERE m.conversationKey = :key OR (m.bookingId IS NOT NULL AND :bookingId IS NOT NULL AND m.bookingId = :bookingId) ORDER BY m.createdAt ASC")
    List<ChatMessage> findMessagesForThread(@Param("key") String key, @Param("bookingId") Long bookingId);

    @Query("SELECT m FROM ChatMessage m WHERE m.senderId = :userId OR m.recipientId = :userId ORDER BY m.createdAt DESC")
    List<ChatMessage> findAllByUserId(@Param("userId") Long userId);

    @Query("SELECT m FROM ChatMessage m WHERE ((m.senderId = :u1 AND m.recipientId = :u2) OR (m.senderId = :u2 AND m.recipientId = :u1)) AND m.bookingId IS NULL AND m.opportunityId IS NULL ORDER BY m.createdAt ASC")
    List<ChatMessage> findDirectMessagesBetweenUsers(@Param("u1") Long u1, @Param("u2") Long u2);

    @Query("SELECT m FROM ChatMessage m WHERE m.recipientId = :userId AND (m.deliveryStatus = 'SENT' OR m.deliveryStatus IS NULL)")
    List<ChatMessage> findUndeliveredMessagesForUser(@Param("userId") Long userId);

    @org.springframework.data.jpa.repository.Modifying
    @Query("UPDATE ChatMessage m SET m.deliveryStatus = 'DELIVERED', m.deliveredAt = :now WHERE m.recipientId = :userId AND (m.deliveryStatus = 'SENT' OR m.deliveryStatus IS NULL)")
    int markDeliveredForRecipient(@Param("userId") Long userId, @Param("now") java.time.LocalDateTime now);

    @org.springframework.data.jpa.repository.Modifying
    @Query("UPDATE ChatMessage m SET m.deliveryStatus = 'SEEN', m.readAt = :now, m.deliveredAt = COALESCE(m.deliveredAt, :now) WHERE ((m.conversationKey = :key) OR (m.bookingId IS NOT NULL AND :bookingId IS NOT NULL AND m.bookingId = :bookingId)) AND (m.recipientId = :readerId OR (m.recipientId IS NULL AND m.senderId != :readerId)) AND (m.deliveryStatus != 'SEEN' OR m.deliveryStatus IS NULL)")
    int markThreadSeen(@Param("key") String key, @Param("bookingId") Long bookingId, @Param("readerId") Long readerId, @Param("now") java.time.LocalDateTime now);

    @org.springframework.data.jpa.repository.Modifying
    @Query("UPDATE ChatMessage m SET m.deliveryStatus = 'SEEN', m.readAt = :now, m.deliveredAt = COALESCE(m.deliveredAt, :now) WHERE (((m.senderId = :otherId AND m.recipientId = :readerId)) OR m.conversationKey = :key) AND (m.deliveryStatus != 'SEEN' OR m.deliveryStatus IS NULL)")
    int markDirectMessagesSeen(@Param("key") String key, @Param("otherId") Long otherId, @Param("readerId") Long readerId, @Param("now") java.time.LocalDateTime now);

    @Query("SELECT COUNT(m) FROM ChatMessage m WHERE m.bookingId = :bookingId AND m.recipientId = :userId AND (m.deliveryStatus != 'SEEN' OR m.deliveryStatus IS NULL)")
    int countUnreadByBookingId(@Param("bookingId") Long bookingId, @Param("userId") Long userId);
}
