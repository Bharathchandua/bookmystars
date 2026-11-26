package com.example.bookmystars.model;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "chat_messages")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ChatMessage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "booking_id", nullable = true)
    private Long bookingId;

    @Column(name = "sender_id", nullable = false)
    private Long senderId;

    @Column(name = "sender_name")
    private String senderName;

    @Column(name = "sender_role")
    private String senderRole; // "DIRECTOR", "TALENT", "CLIENT", "PARTNER"

    @Column(name = "recipient_id")
    private Long recipientId;

    @Column(name = "recipient_name")
    private String recipientName;

    @Column(name = "opportunity_id")
    private Long opportunityId;

    @Column(name = "conversation_key")
    private String conversationKey;

    @Column(name = "message_text", columnDefinition = "TEXT", nullable = false)
    private String messageText;

    @Column(name = "media_url", length = 1000)
    private String mediaUrl;

    @Column(name = "media_type", length = 50)
    private String mediaType; // "IMAGE", "VIDEO", "AUDIO", "DOCUMENT", "LINK"

    @Column(name = "file_name")
    private String fileName;

    @Column(name = "file_size")
    private Long fileSize;

    @Column(name = "delivery_status", length = 20)
    @Builder.Default
    private String deliveryStatus = "SENT"; // "SENT", "DELIVERED", "SEEN"

    @Column(name = "read_at")
    private LocalDateTime readAt;

    @Column(name = "delivered_at")
    private LocalDateTime deliveredAt;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;
}
