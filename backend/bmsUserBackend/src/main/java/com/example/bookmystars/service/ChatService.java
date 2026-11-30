package com.example.bookmystars.service;

import com.example.bookmystars.dto.*;
import com.example.bookmystars.model.*;
import com.example.bookmystars.repository.*;
import com.example.bookmystars.util.UploadStorageUtil;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class ChatService {

    private final ChatMessageRepository chatMessageRepository;
    private final ChatConnectionRequestRepository chatConnectionRequestRepository;
    private final UserRepository userRepository;
    private final ProfileRepository profileRepository;
    private final BookingRequestRepository bookingRequestRepository;
    private final ProfileAccessRequestRepository profileAccessRequestRepository;
    private final CastingCallRepository castingCallRepository;
    private final UserPresenceRepository userPresenceRepository;
    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private org.springframework.jdbc.core.JdbcTemplate jdbcTemplate;
    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private org.springframework.messaging.simp.SimpMessagingTemplate messagingTemplate;

    @Transactional(readOnly = true)
    public List<ChatMessageDTO> getMessagesForBooking(Long bookingId) {
        return chatMessageRepository.findByBookingIdOrderByCreatedAtAsc(bookingId)
                .stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<ChatMessageDTO> getMessagesForThread(String threadKey) {
        if (threadKey == null || threadKey.trim().isEmpty()) {
            return Collections.emptyList();
        }
        Long bookingId = null;
        if (threadKey.startsWith("book-")) {
            try {
                bookingId = Long.parseLong(threadKey.substring(5));
            } catch (NumberFormatException ignored) {}
        }

        List<ChatMessage> messages = new ArrayList<>(chatMessageRepository.findMessagesForThread(threadKey, bookingId));

        // If threadKey is chatreq-X, fetch all direct messages between the two users
        if (threadKey.startsWith("chatreq-")) {
            try {
                Long reqId = Long.parseLong(threadKey.substring(8));
                Optional<ChatConnectionRequest> reqOpt = chatConnectionRequestRepository.findById(reqId);
                if (reqOpt.isPresent()) {
                    ChatConnectionRequest req = reqOpt.get();
                    if (req.getSender() != null && req.getRecipient() != null) {
                        Long u1Id = req.getSender().getId();
                        Long u2Id = req.getRecipient().getId();
                        List<ChatMessage> directMsgs = chatMessageRepository.findDirectMessagesBetweenUsers(u1Id, u2Id);
                        for (ChatMessage dm : directMsgs) {
                            if (messages.stream().noneMatch(m -> m.getId().equals(dm.getId()))) {
                                messages.add(dm);
                            }
                        }
                    }
                }
            } catch (Exception ignored) {}
        } else if (threadKey.startsWith("user-")) {
            // Also check if any direct messages exist between these two users (including legacy chatreq keys)
            String[] parts = threadKey.split("-");
            if (parts.length == 3) {
                try {
                    Long u1Id = Long.parseLong(parts[1]);
                    Long u2Id = Long.parseLong(parts[2]);
                    List<ChatMessage> directMsgs = chatMessageRepository.findDirectMessagesBetweenUsers(u1Id, u2Id);
                    for (ChatMessage dm : directMsgs) {
                        if (messages.stream().noneMatch(m -> m.getId().equals(dm.getId()))) {
                            messages.add(dm);
                        }
                    }
                } catch (Exception ignored) {}
            }
        }

        messages.sort(Comparator.comparing(ChatMessage::getCreatedAt, Comparator.nullsLast(Comparator.naturalOrder())));

        return messages.stream().map(this::toDTO).collect(Collectors.toList());
    }

    @Transactional
    public Map<String, Object> deleteMessage(Long messageId, String userEmail) {
        User currentUser = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("User not found: " + userEmail));
        Optional<ChatMessage> msgOpt = chatMessageRepository.findById(messageId);
        if (msgOpt.isPresent()) {
            ChatMessage msg = msgOpt.get();
            if (msg.getSenderId().equals(currentUser.getId()) || (msg.getRecipientId() != null && msg.getRecipientId().equals(currentUser.getId()))) {
                chatMessageRepository.delete(msg);
            }
        }
        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        response.put("message", "Message deleted successfully");
        return response;
    }

    @Transactional
    public ChatMessageDTO sendMessage(Long bookingId, String userEmail, String text) {
        return sendMessageForThread(bookingId != null ? "book-" + bookingId : null, bookingId, null, null, userEmail, text);
    }

    @Transactional
    public ChatMessageDTO sendMessageForThread(String conversationKey, Long bookingId, Long recipientId, Long opportunityId, String userEmail, String text) {
        return sendMessageForThread(conversationKey, bookingId, recipientId, opportunityId, userEmail, text, null, null, null, null);
    }

    @Transactional
    public ChatMessageDTO sendMessageForThread(
            String conversationKey,
            Long bookingId,
            Long recipientId,
            Long opportunityId,
            String userEmail,
            String text,
            String mediaUrl,
            String mediaType,
            String fileName,
            Long fileSize
    ) {
        User sender = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("User not found: " + userEmail));

        // Auto-resolve booking if conversationKey is book-XX
        if (bookingId == null && conversationKey != null && conversationKey.startsWith("book-")) {
            try {
                bookingId = Long.parseLong(conversationKey.substring(5));
            } catch (NumberFormatException ignored) {}
        }

        User recipient = null;
        if (bookingId != null) {
            Optional<BookingRequest> bookingOpt = bookingRequestRepository.findById(bookingId);
            if (bookingOpt.isPresent()) {
                BookingRequest b = bookingOpt.get();
                if (b.getProfessional().getId().equals(sender.getId())) {
                    recipient = b.getTalent();
                } else {
                    recipient = b.getProfessional();
                }
                if (conversationKey == null || conversationKey.trim().isEmpty()) {
                    conversationKey = "book-" + bookingId;
                }
            }
        }

        // Auto-resolve from chatreq-XX
        if (recipient == null && conversationKey != null && conversationKey.startsWith("chatreq-")) {
            try {
                Long reqId = Long.parseLong(conversationKey.substring(8));
                Optional<ChatConnectionRequest> reqOpt = chatConnectionRequestRepository.findById(reqId);
                if (reqOpt.isPresent()) {
                    ChatConnectionRequest req = reqOpt.get();
                    if (req.getSender().getId().equals(sender.getId())) {
                        recipient = req.getRecipient();
                    } else {
                        recipient = req.getSender();
                    }
                    if (req.getStatus() == ChatRequestStatus.ACCEPTED) {
                        long minId = Math.min(req.getSender().getId(), req.getRecipient().getId());
                        long maxId = Math.max(req.getSender().getId(), req.getRecipient().getId());
                        conversationKey = "user-" + minId + "-" + maxId;
                    }
                }
            } catch (Exception ignored) {}
        }

        if (recipient == null && recipientId != null) {
            recipient = userRepository.findById(recipientId).orElse(null);
        }

        // Auto-resolve recipient from direct user-minId-maxId conversationKey
        if (recipient == null && conversationKey != null && conversationKey.startsWith("user-")) {
            String[] parts = conversationKey.split("-");
            if (parts.length == 3) {
                try {
                    long id1 = Long.parseLong(parts[1]);
                    long id2 = Long.parseLong(parts[2]);
                    long targetId = (sender.getId().equals(id1)) ? id2 : id1;
                    recipient = userRepository.findById(targetId).orElse(null);
                } catch (Exception ignored) {}
            }
        }

        // Auto construct conversation key if missing
        if ((conversationKey == null || conversationKey.trim().isEmpty()) && recipient != null) {
            long minId = Math.min(sender.getId(), recipient.getId());
            long maxId = Math.max(sender.getId(), recipient.getId());
            if (opportunityId != null) {
                conversationKey = "opp-" + opportunityId + "-" + minId + "-" + maxId;
            } else {
                conversationKey = "user-" + minId + "-" + maxId;
            }
        }

        // Verify not blocked
        if (recipient != null) {
            List<ChatConnectionRequest> reqs = chatConnectionRequestRepository.findBetweenUsers(sender, recipient);
            for (ChatConnectionRequest r : reqs) {
                if (r.getStatus() == ChatRequestStatus.BLOCKED) {
                    throw new IllegalStateException("Messaging is blocked with this user.");
                }
            }
        }

        String finalText = (text != null && !text.trim().isEmpty()) ? text.trim() : "";
        if (finalText.isEmpty() && mediaUrl != null && !mediaUrl.trim().isEmpty()) {
            finalText = (fileName != null && !fileName.trim().isEmpty()) ? fileName.trim() : "Shared " + (mediaType != null ? mediaType.toLowerCase() : "media");
        }

        Long targetRecipId = recipient != null ? recipient.getId() : recipientId;
        boolean isRecipientOnline = (targetRecipId != null && isUserOnline(targetRecipId));

        ChatMessage msg = ChatMessage.builder()
                .bookingId(bookingId)
                .conversationKey(conversationKey)
                .opportunityId(opportunityId)
                .senderId(sender.getId())
                .senderName(sender.getFullName())
                .senderRole(sender.getAccountType() != null ? sender.getAccountType().name() : "USER")
                .recipientId(targetRecipId)
                .recipientName(recipient != null ? recipient.getFullName() : null)
                .messageText(finalText)
                .mediaUrl(mediaUrl)
                .mediaType(mediaType)
                .fileName(fileName)
                .fileSize(fileSize)
                .deliveryStatus(isRecipientOnline ? "DELIVERED" : "SENT")
                .deliveredAt(isRecipientOnline ? LocalDateTime.now() : null)
                .createdAt(LocalDateTime.now())
                .build();

        ChatMessage saved = chatMessageRepository.save(msg);
        ChatMessageDTO dto = toDTO(saved);
        if (messagingTemplate != null) {
            try {
                String broadcastKey = canonicalizeThreadKey(saved.getConversationKey());
                messagingTemplate.convertAndSend("/topic/thread/" + broadcastKey, (Object) Map.of(
                        "type", "NEW_MESSAGE",
                        "message", dto
                ));
            } catch (Exception e) {
                log.warn("WebSocket message broadcast failed: {}", e.getMessage());
            }
        }
        return dto;
    }

    @Transactional
    public ChatMessageDTO uploadChatMedia(
            String conversationKey,
            Long bookingId,
            Long recipientId,
            Long opportunityId,
            String userEmail,
            MultipartFile file,
            String caption
    ) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Cannot upload empty file");
        }

        try {
            Path chatUploadDir = UploadStorageUtil.getCategoryUploadDir("chat");
            String origName = file.getOriginalFilename();
            String ext = "";
            if (origName != null && origName.contains(".")) {
                ext = origName.substring(origName.lastIndexOf(".")).toLowerCase();
            }

            String uniqueName = UUID.randomUUID().toString() + ext;
            Path targetPath = chatUploadDir.resolve(uniqueName);
            Files.copy(file.getInputStream(), targetPath, StandardCopyOption.REPLACE_EXISTING);

            String mediaUrl = "/uploads/chat/" + uniqueName;

            String contentType = file.getContentType();
            String mediaType = "DOCUMENT";
            if (contentType != null) {
                if (contentType.startsWith("image/")) {
                    mediaType = "IMAGE";
                } else if (contentType.startsWith("video/")) {
                    mediaType = "VIDEO";
                } else if (contentType.startsWith("audio/")) {
                    mediaType = "AUDIO";
                }
            } else {
                if (ext.matches("\\.(jpg|jpeg|png|gif|webp|bmp)")) {
                    mediaType = "IMAGE";
                } else if (ext.matches("\\.(mp4|webm|mov|mkv|avi)")) {
                    mediaType = "VIDEO";
                } else if (ext.matches("\\.(mp3|wav|ogg|m4a|aac)")) {
                    mediaType = "AUDIO";
                }
            }

            return sendMessageForThread(
                    conversationKey,
                    bookingId,
                    recipientId,
                    opportunityId,
                    userEmail,
                    caption,
                    mediaUrl,
                    mediaType,
                    origName,
                    file.getSize()
            );
        } catch (Exception e) {
            log.error("Failed to upload chat file: {}", e.getMessage(), e);
            throw new RuntimeException("Failed to upload file: " + e.getMessage());
        }
    }

    // =========================================================================
    // CHAT CONNECTION REQUESTS
    // =========================================================================

    @Transactional
    public ChatRequestDto sendChatRequest(String userEmail, Long recipientId, String message) {
        User sender = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("Sender not found: " + userEmail));

        if (recipientId == null) {
            throw new IllegalArgumentException("Recipient ID must be provided");
        }

        if (sender.getId().equals(recipientId)) {
            throw new IllegalArgumentException("You cannot send a chat request to yourself");
        }

        User recipient = userRepository.findById(recipientId)
                .orElseThrow(() -> new RuntimeException("Recipient not found with id: " + recipientId));

        // Check for existing request between these two users
        List<ChatConnectionRequest> existingList = chatConnectionRequestRepository.findBetweenUsers(sender, recipient);
        ChatConnectionRequest targetReq;

        long minId = Math.min(sender.getId(), recipient.getId());
        long maxId = Math.max(sender.getId(), recipient.getId());
        String canonicalUserKey = "user-" + minId + "-" + maxId;

        // If communication is blocked, neither party can send another request until unblocked
        for (ChatConnectionRequest req : existingList) {
            if (req.getStatus() == ChatRequestStatus.BLOCKED) {
                boolean isBlocker = req.getSender().getId().equals(sender.getId());
                if (isBlocker) {
                    throw new IllegalStateException("You have blocked this user. Unblock them first before sending a request.");
                } else {
                    throw new IllegalStateException("Cannot send request: You cannot send requests to this user.");
                }
            }
        }

        if (!existingList.isEmpty()) {
            targetReq = existingList.get(0);
            if (targetReq.getStatus() == ChatRequestStatus.ACCEPTED) {
                targetReq.setConversationKey(canonicalUserKey);
                targetReq = chatConnectionRequestRepository.save(targetReq);
                return toChatRequestDto(targetReq);
            }
            if (targetReq.getStatus() == ChatRequestStatus.PENDING) {
                // If the other user already sent a pending request to me, auto-accept it!
                if (targetReq.getSender().getId().equals(recipient.getId())) {
                    targetReq.setStatus(ChatRequestStatus.ACCEPTED);
                    targetReq.setConversationKey(canonicalUserKey);
                    targetReq = chatConnectionRequestRepository.save(targetReq);
                    return toChatRequestDto(targetReq);
                }
                // If I already sent it, update message and return
                if (message != null && !message.trim().isEmpty()) {
                    targetReq.setMessage(message.trim());
                    targetReq.setConversationKey(canonicalUserKey);
                    targetReq = chatConnectionRequestRepository.save(targetReq);
                }
                return toChatRequestDto(targetReq);
            }
            // If DECLINED or CANCELLED, check attempt limit (max 3 requests)
            int currentAttempts = targetReq.getAttemptCount() != null ? targetReq.getAttemptCount() : 1;
            if (currentAttempts >= 3) {
                throw new IllegalStateException("Maximum limit of 3 connection requests to this user has been reached.");
            }

            targetReq.setSender(sender);
            targetReq.setRecipient(recipient);
            targetReq.setStatus(ChatRequestStatus.PENDING);
            targetReq.setConversationKey(canonicalUserKey);
            targetReq.setMessage(message != null ? message.trim() : "");
            targetReq.setAttemptCount(currentAttempts + 1);
            targetReq = chatConnectionRequestRepository.save(targetReq);
        } else {
            targetReq = ChatConnectionRequest.builder()
                    .sender(sender)
                    .recipient(recipient)
                    .status(ChatRequestStatus.PENDING)
                    .conversationKey(canonicalUserKey)
                    .message(message != null ? message.trim() : "")
                    .attemptCount(1)
                    .build();
            targetReq = chatConnectionRequestRepository.save(targetReq);
        }

        // Save introductory message in chat history
        if (message != null && !message.trim().isEmpty()) {
            ChatMessage introMsg = ChatMessage.builder()
                    .conversationKey(canonicalUserKey)
                    .senderId(sender.getId())
                    .senderName(sender.getFullName())
                    .senderRole(sender.getAccountType() != null ? sender.getAccountType().name() : "USER")
                    .recipientId(recipient.getId())
                    .recipientName(recipient.getFullName())
                    .messageText(message.trim())
                    .createdAt(LocalDateTime.now())
                    .build();
            chatMessageRepository.save(introMsg);
        }

        return toChatRequestDto(targetReq);
    }

    @Transactional
    public ChatRequestDto respondToChatRequest(String userEmail, Long requestId, boolean accept) {
        User currentUser = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("User not found: " + userEmail));

        ChatConnectionRequest req = chatConnectionRequestRepository.findById(requestId)
                .orElseThrow(() -> new RuntimeException("Chat request not found: " + requestId));

        if (!req.getRecipient().getId().equals(currentUser.getId())) {
            throw new IllegalStateException("Only the recipient can respond to this chat request");
        }

        if (accept) {
            req.setStatus(ChatRequestStatus.ACCEPTED);
            long minId = Math.min(req.getSender().getId(), req.getRecipient().getId());
            long maxId = Math.max(req.getSender().getId(), req.getRecipient().getId());
            String unifiedKey = "user-" + minId + "-" + maxId;
            req.setConversationKey(unifiedKey);

            // Add confirmation message in chat
            ChatMessage acceptMsg = ChatMessage.builder()
                    .conversationKey(unifiedKey)
                    .senderId(currentUser.getId())
                    .senderName(currentUser.getFullName())
                    .senderRole(currentUser.getAccountType() != null ? currentUser.getAccountType().name() : "USER")
                    .recipientId(req.getSender().getId())
                    .recipientName(req.getSender().getFullName())
                    .messageText("🤝 Chat request accepted! You can now freely message each other.")
                    .createdAt(LocalDateTime.now())
                    .build();
            chatMessageRepository.save(acceptMsg);
        } else {
            req.setStatus(ChatRequestStatus.DECLINED);
        }

        ChatConnectionRequest updated = chatConnectionRequestRepository.save(req);
        return toChatRequestDto(updated);
    }

    @Transactional(readOnly = true)
    public ChatRequestStatusResponse getChatRequestStatus(String userEmail, Long targetUserId) {
        User currentUser = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("User not found: " + userEmail));

        if (targetUserId == null || currentUser.getId().equals(targetUserId)) {
            return ChatRequestStatusResponse.builder()
                    .status("SELF")
                    .build();
        }

        User targetUser = userRepository.findById(targetUserId).orElse(null);
        if (targetUser == null) {
            return ChatRequestStatusResponse.builder()
                    .status("NONE")
                    .build();
        }

        List<ChatConnectionRequest> list = chatConnectionRequestRepository.findBetweenUsers(currentUser, targetUser);
        if (list.isEmpty()) {
            return ChatRequestStatusResponse.builder()
                    .status("NONE")
                    .build();
        }

        for (ChatConnectionRequest req : list) {
            if (req.getStatus() == ChatRequestStatus.BLOCKED) {
                boolean isBlocker = req.getSender().getId().equals(currentUser.getId());
                return ChatRequestStatusResponse.builder()
                        .status(isBlocker ? "BLOCKED_BY_ME" : "BLOCKED")
                        .requestId(req.getId())
                        .conversationKey(req.getConversationKey())
                        .message(isBlocker ? "You have blocked this user" : "You cannot message this user")
                        .build();
            }
        }

        ChatConnectionRequest latest = list.get(0);

        if (latest.getStatus() == ChatRequestStatus.CANCELLED) {
            return ChatRequestStatusResponse.builder()
                    .status("NONE")
                    .attemptCount(latest.getAttemptCount() != null ? latest.getAttemptCount() : 1)
                    .build();
        }

        if (latest.getStatus() == ChatRequestStatus.ACCEPTED) {
            long minId = Math.min(currentUser.getId(), targetUser.getId());
            long maxId = Math.max(currentUser.getId(), targetUser.getId());
            return ChatRequestStatusResponse.builder()
                    .status("ACCEPTED")
                    .requestId(latest.getId())
                    .conversationKey("user-" + minId + "-" + maxId)
                    .message(latest.getMessage())
                    .attemptCount(latest.getAttemptCount() != null ? latest.getAttemptCount() : 1)
                    .build();
        }

        if (latest.getStatus() == ChatRequestStatus.PENDING) {
            if (latest.getSender().getId().equals(currentUser.getId())) {
                return ChatRequestStatusResponse.builder()
                        .status("OUTGOING_PENDING")
                        .requestId(latest.getId())
                        .conversationKey("chatreq-" + latest.getId())
                        .message(latest.getMessage())
                        .attemptCount(latest.getAttemptCount() != null ? latest.getAttemptCount() : 1)
                        .build();
            } else {
                return ChatRequestStatusResponse.builder()
                        .status("INCOMING_PENDING")
                        .requestId(latest.getId())
                        .conversationKey("chatreq-" + latest.getId())
                        .message(latest.getMessage())
                        .attemptCount(latest.getAttemptCount() != null ? latest.getAttemptCount() : 1)
                        .build();
            }
        }

        return ChatRequestStatusResponse.builder()
                .status(latest.getStatus().name())
                .requestId(latest.getId())
                .conversationKey(latest.getConversationKey())
                .message(latest.getMessage())
                .attemptCount(latest.getAttemptCount() != null ? latest.getAttemptCount() : 1)
                .build();
    }

    @Transactional(readOnly = true)
    public List<ChatRequestDto> getIncomingChatRequests(String userEmail) {
        User currentUser = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("User not found: " + userEmail));
        return chatConnectionRequestRepository.findByRecipientAndStatusOrderByCreatedAtDesc(currentUser, ChatRequestStatus.PENDING)
                .stream()
                .map(this::toChatRequestDto)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<ChatRequestDto> getOutgoingChatRequests(String userEmail) {
        User currentUser = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("User not found: " + userEmail));
        return chatConnectionRequestRepository.findBySenderOrderByCreatedAtDesc(currentUser)
                .stream()
                .map(this::toChatRequestDto)
                .collect(Collectors.toList());
    }

    @Transactional
    public Map<String, Object> cancelChatRequest(String userEmail, Long requestId) {
        User currentUser = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("User not found: " + userEmail));

        ChatConnectionRequest req = chatConnectionRequestRepository.findById(requestId)
                .orElseThrow(() -> new RuntimeException("Chat request not found: " + requestId));

        if (!req.getSender().getId().equals(currentUser.getId()) && !req.getRecipient().getId().equals(currentUser.getId())) {
            throw new IllegalStateException("You are not authorized to cancel this chat request");
        }

        req.setStatus(ChatRequestStatus.CANCELLED);
        chatConnectionRequestRepository.save(req);

        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        response.put("message", "Chat request cancelled successfully");
        return response;
    }

    @Transactional
    public Map<String, Object> disconnectChat(String userEmail, Long targetUserId) {
        User currentUser = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("User not found: " + userEmail));

        User targetUser = userRepository.findById(targetUserId)
                .orElseThrow(() -> new RuntimeException("Target user not found: " + targetUserId));

        List<ChatConnectionRequest> existing = chatConnectionRequestRepository.findBetweenUsers(currentUser, targetUser);
        for (ChatConnectionRequest req : existing) {
            req.setStatus(ChatRequestStatus.CANCELLED);
        chatConnectionRequestRepository.save(req);
        }

        long minId = Math.min(currentUser.getId(), targetUser.getId());
        long maxId = Math.max(currentUser.getId(), targetUser.getId());
        String convKey = "user-" + minId + "-" + maxId;

        // Add system message
        ChatMessage sysMsg = ChatMessage.builder()
                .conversationKey(convKey)
                .senderId(currentUser.getId())
                .senderName(currentUser.getFullName())
                .senderRole(currentUser.getAccountType() != null ? currentUser.getAccountType().name() : "USER")
                .recipientId(targetUser.getId())
                .recipientName(targetUser.getFullName())
                .messageText("⚠️ Chat connection was disconnected. A new request must be sent and approved to chat again.")
                .createdAt(LocalDateTime.now())
                .build();
        chatMessageRepository.save(sysMsg);

        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        response.put("message", "Connection disconnected. To chat again, send a new request.");
        return response;
    }

    @Transactional
    public Map<String, Object> blockUser(String userEmail, Long targetUserId) {
        User currentUser = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("User not found: " + userEmail));

        User targetUser = userRepository.findById(targetUserId)
                .orElseThrow(() -> new RuntimeException("Target user not found: " + targetUserId));

        List<ChatConnectionRequest> existing = chatConnectionRequestRepository.findBetweenUsers(currentUser, targetUser);
        ChatConnectionRequest blockReq;
        if (!existing.isEmpty()) {
            blockReq = existing.get(0);
            blockReq.setSender(currentUser);
            blockReq.setRecipient(targetUser);
            blockReq.setStatus(ChatRequestStatus.BLOCKED);
        } else {
            blockReq = ChatConnectionRequest.builder()
                    .sender(currentUser)
                    .recipient(targetUser)
                    .status(ChatRequestStatus.BLOCKED)
                    .build();
        }
        chatConnectionRequestRepository.save(blockReq);

        long minId = Math.min(currentUser.getId(), targetUser.getId());
        long maxId = Math.max(currentUser.getId(), targetUser.getId());
        String convKey = "user-" + minId + "-" + maxId;

        ChatMessage blockMsg = ChatMessage.builder()
                .conversationKey(convKey)
                .senderId(currentUser.getId())
                .senderName(currentUser.getFullName())
                .senderRole(currentUser.getAccountType() != null ? currentUser.getAccountType().name() : "USER")
                .recipientId(targetUser.getId())
                .recipientName(targetUser.getFullName())
                .messageText("🚫 User was blocked.")
                .createdAt(LocalDateTime.now())
                .build();
        chatMessageRepository.save(blockMsg);

        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        response.put("message", "User blocked successfully");
        return response;
    }

    @Transactional
    public Map<String, Object> unblockUser(String userEmail, Long targetUserId) {
        User currentUser = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("User not found: " + userEmail));

        User targetUser = userRepository.findById(targetUserId)
                .orElseThrow(() -> new RuntimeException("Target user not found: " + targetUserId));

        List<ChatConnectionRequest> existing = chatConnectionRequestRepository.findBetweenUsers(currentUser, targetUser);
        for (ChatConnectionRequest req : existing) {
            if (req.getStatus() == ChatRequestStatus.BLOCKED && req.getSender().getId().equals(currentUser.getId())) {
                req.setStatus(ChatRequestStatus.CANCELLED);
        chatConnectionRequestRepository.save(req);
            }
        }

        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        response.put("message", "User unblocked successfully");
        return response;
    }

    // =========================================================================
    // GET MY CONVERSATIONS
    // =========================================================================

    @Transactional
    public List<ConversationSummaryDTO> getMyConversations(String userEmail) {
        User currentUser = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("User not found: " + userEmail));

        // Mark incoming SENT messages as DELIVERED because user is online/active
        markMessagesAsDeliveredForUser(currentUser.getId());

        Map<String, ConversationSummaryDTO> convMap = new LinkedHashMap<>();

        // 1. Booking Requests (both sent and received)
        List<BookingRequest> sentBookings = bookingRequestRepository.findByProfessionalOrderByCreatedAtDesc(currentUser);
        for (BookingRequest b : sentBookings) {
            String key = "book-" + b.getId();
            User talent = b.getTalent();
            Optional<ChatMessage> latestMsg = chatMessageRepository.findFirstByBookingIdOrderByCreatedAtDesc(b.getId());

            String lastText = latestMsg.map(ChatMessage::getMessageText).orElse(
                    b.getStatus() == BookingRequestStatus.PENDING
                            ? "⏳ Request Pending: " + b.getProjectTitle()
                            : b.getStatus() == BookingRequestStatus.ACCEPTED
                            ? "✅ Offer Accepted: " + b.getProjectTitle()
                            : "❌ Offer Declined: " + b.getProjectTitle()
            );
            LocalDateTime lastTime = latestMsg.map(ChatMessage::getCreatedAt).orElse(b.getCreatedAt());

            String avatarUrl = getUserPhotoUrl(talent);
            int unreadCount = chatMessageRepository.countUnreadByBookingId(b.getId(), currentUser.getId());

            convMap.put(key, ConversationSummaryDTO.builder()
                    .id(key)
                    .conversationKey(key)
                    .targetUserId(talent != null ? talent.getId() : null)
                    .name(talent != null ? talent.getFullName() : "Talent")
                    .role("Talent")
                    .company(b.getProjectTitle())
                    .avatar(avatarUrl)
                    .email(talent != null ? talent.getEmail() : "")
                    .phone(talent != null ? talent.getMobileNumber() : "")
                    .lastMsg(lastText)
                    .lastMsgTime(lastTime)
                    .unreadCount(unreadCount)
                    .bookingId(b.getId())
                    .bookingRequest(toBookingResponse(b))
                    .build());
        }

        List<BookingRequest> incomingBookings = bookingRequestRepository.findByTalentOrderByCreatedAtDesc(currentUser);
        for (BookingRequest b : incomingBookings) {
            String key = "book-" + b.getId();
            User professional = b.getProfessional();
            Optional<ChatMessage> latestMsg = chatMessageRepository.findFirstByBookingIdOrderByCreatedAtDesc(b.getId());

            String lastText = latestMsg.map(ChatMessage::getMessageText).orElse(
                    b.getStatus() == BookingRequestStatus.PENDING
                            ? "🎬 Shoot Request: " + b.getProjectTitle()
                            : b.getStatus() == BookingRequestStatus.ACCEPTED
                            ? "✅ Shoot Confirmed: " + b.getProjectTitle()
                            : "❌ Offer Declined: " + b.getProjectTitle()
            );
            LocalDateTime lastTime = latestMsg.map(ChatMessage::getCreatedAt).orElse(b.getCreatedAt());

            String avatarUrl = getUserPhotoUrl(professional);
            int unreadCount = chatMessageRepository.countUnreadByBookingId(b.getId(), currentUser.getId());

            convMap.put(key, ConversationSummaryDTO.builder()
                    .id(key)
                    .conversationKey(key)
                    .targetUserId(professional != null ? professional.getId() : null)
                    .name(professional != null ? professional.getFullName() : "Casting Director")
                    .role("Casting Director")
                    .company(b.getProjectTitle())
                    .avatar(avatarUrl)
                    .email(professional != null ? professional.getEmail() : "")
                    .phone(professional != null ? professional.getMobileNumber() : "")
                    .lastMsg(lastText)
                    .lastMsgTime(lastTime)
                    .unreadCount(unreadCount)
                    .bookingId(b.getId())
                    .bookingRequest(toBookingResponse(b))
                    .build());
        }

        // 2. Profile Access Requests
        List<ProfileAccessRequest> accessRequests = profileAccessRequestRepository.findByTalentOrderByCreatedAtDesc(currentUser);
        for (ProfileAccessRequest req : accessRequests) {
            String key = "req-" + req.getId();
            Optional<ChatMessage> latestMsg = chatMessageRepository.findFirstByConversationKeyOrderByCreatedAtDesc(key);

            String lastText = latestMsg.map(ChatMessage::getMessageText).orElse(
                    req.getStatus() == AccessRequestStatus.PENDING
                            ? "🔒 Requested access to view your private portfolio"
                            : req.getStatus() == AccessRequestStatus.APPROVED
                            ? "✅ Profile access approved"
                            : "❌ Profile access declined"
            );
            LocalDateTime lastTime = latestMsg.map(ChatMessage::getCreatedAt).orElse(req.getCreatedAt());

            convMap.put(key, ConversationSummaryDTO.builder()
                    .id(key)
                    .conversationKey(key)
                    .targetUserId(req.getRequester() != null ? req.getRequester().getId() : null)
                    .name(req.getRequesterName() != null ? req.getRequesterName() : "Casting Director")
                    .role(req.getRequesterRole() != null ? req.getRequesterRole() : "Casting Director")
                    .company("Profile View Request")
                    .email(req.getRequesterEmail() != null ? req.getRequesterEmail() : "")
                    .lastMsg(lastText)
                    .lastMsgTime(lastTime)
                    .accessRequest(toAccessRequestDto(req))
                    .build());
        }

        // 3. Chat Connection Requests (New Peer-to-Peer Craft Requests)
        List<ChatConnectionRequest> chatReqs = chatConnectionRequestRepository.findAllByUser(currentUser);
        for (ChatConnectionRequest cr : chatReqs) {
            boolean isSender = cr.getSender().getId().equals(currentUser.getId());
            User otherUser = isSender ? cr.getRecipient() : cr.getSender();
            if (otherUser == null) continue;

            long minId = Math.min(currentUser.getId(), otherUser.getId());
            long maxId = Math.max(currentUser.getId(), otherUser.getId());
            String key = "user-" + minId + "-" + maxId;

            Optional<ChatMessage> latestMsg = chatMessageRepository.findFirstByConversationKeyOrderByCreatedAtDesc(key);
            if (!latestMsg.isPresent()) {
                String altKey = "chatreq-" + cr.getId();
                latestMsg = chatMessageRepository.findFirstByConversationKeyOrderByCreatedAtDesc(altKey);
            }

            String lastText;
            if (latestMsg.isPresent()) {
                lastText = latestMsg.get().getMessageText();
            } else if (cr.getStatus() == ChatRequestStatus.PENDING) {
                lastText = isSender
                        ? "⏳ Request Pending: Waiting for " + otherUser.getFullName() + " to accept"
                        : "📩 New Chat Request: " + (cr.getMessage() != null && !cr.getMessage().isEmpty() ? cr.getMessage() : "Wants to connect with you");
            } else if (cr.getStatus() == ChatRequestStatus.ACCEPTED) {
                lastText = "🤝 Connection accepted! Say hi to " + otherUser.getFullName();
            } else {
                lastText = "❌ Connection request declined";
            }

            LocalDateTime lastTime = latestMsg.map(ChatMessage::getCreatedAt)
                    .orElse(cr.getUpdatedAt() != null ? cr.getUpdatedAt() : cr.getCreatedAt());
            String otherCraft = getUserCraft(otherUser);
            String avatarUrl = getUserPhotoUrl(otherUser);

            int unread = (!isSender && cr.getStatus() == ChatRequestStatus.PENDING) ? 1 : 0;

            convMap.put(key, ConversationSummaryDTO.builder()
                    .id(key)
                    .conversationKey(key)
                    .targetUserId(otherUser.getId())
                    .name(otherUser.getFullName())
                    .role(otherCraft)
                    .company("Direct Connection")
                    .avatar(avatarUrl)
                    .email(otherUser.getEmail())
                    .phone(otherUser.getMobileNumber())
                    .lastMsg(lastText)
                    .lastMsgTime(lastTime)
                    .unreadCount(unread)
                    .chatRequest(toChatRequestDto(cr))
                    .build());
        }

        // 4. Direct chats and opportunity chats
        List<ChatMessage> userMessages = chatMessageRepository.findAllByUserId(currentUser.getId());
        for (ChatMessage m : userMessages) {
            if (m.getBookingId() != null) {
                continue; // Already handled by booking request above
            }
            if (m.getOpportunityId() != null) {
                String oppKey = m.getConversationKey();
                if (oppKey == null || oppKey.trim().isEmpty()) {
                    Long otherId = m.getSenderId().equals(currentUser.getId()) ? m.getRecipientId() : m.getSenderId();
                    if (otherId == null) continue;
                    oppKey = "opp-" + m.getOpportunityId() + "-" + otherId;
                }
                if (!convMap.containsKey(oppKey)) {
                    Long otherUserId = m.getSenderId().equals(currentUser.getId()) ? m.getRecipientId() : m.getSenderId();
                    User otherUser = (otherUserId != null) ? userRepository.findById(otherUserId).orElse(null) : null;
                    String otherName = otherUser != null ? otherUser.getFullName() : (m.getSenderId().equals(currentUser.getId()) ? m.getRecipientName() : m.getSenderName());
                    String otherRole = getUserCraft(otherUser);
                    String avatarUrl = getUserPhotoUrl(otherUser);
                    String company = "Inquiry";
                    Optional<CastingCall> oppOpt = castingCallRepository.findById(m.getOpportunityId());
                    if (oppOpt.isPresent()) {
                        company = "Inquiry: " + oppOpt.get().getTitle();
                    }
                    convMap.put(oppKey, ConversationSummaryDTO.builder()
                            .id(oppKey)
                            .conversationKey(oppKey)
                            .targetUserId(otherUserId)
                            .name(otherName != null ? otherName : "User")
                            .role(otherRole)
                            .company(company)
                            .avatar(avatarUrl)
                            .email(otherUser != null ? otherUser.getEmail() : "")
                            .phone(otherUser != null ? otherUser.getMobileNumber() : "")
                            .lastMsg(m.getMessageText())
                            .lastMsgTime(m.getCreatedAt())
                            .opportunityId(m.getOpportunityId())
                            .build());
                }
                continue;
            }

            // Direct user-to-user conversation (NO booking, NO opportunity)
            Long otherUserId = m.getSenderId().equals(currentUser.getId()) ? m.getRecipientId() : m.getSenderId();
            if (otherUserId == null && m.getConversationKey() != null && m.getConversationKey().startsWith("chatreq-")) {
                try {
                    Long rId = Long.parseLong(m.getConversationKey().substring(8));
                    Optional<ChatConnectionRequest> crOpt = chatConnectionRequestRepository.findById(rId);
                    if (crOpt.isPresent()) {
                        ChatConnectionRequest cr = crOpt.get();
                        otherUserId = cr.getSender().getId().equals(currentUser.getId()) ? cr.getRecipient().getId() : cr.getSender().getId();
                    }
                } catch (Exception ignored) {}
            }
            if (otherUserId == null || otherUserId.equals(currentUser.getId())) {
                continue;
            }

            String canonicalKey = "user-" + Math.min(currentUser.getId(), otherUserId) + "-" + Math.max(currentUser.getId(), otherUserId);

            boolean isUnreadForMe = m.getRecipientId() != null
                    && m.getRecipientId().equals(currentUser.getId())
                    && !"SEEN".equalsIgnoreCase(m.getDeliveryStatus());

            ConversationSummaryDTO existing = convMap.get(canonicalKey);
            if (existing != null) {
                if (m.getCreatedAt() != null && (existing.getLastMsgTime() == null || m.getCreatedAt().isAfter(existing.getLastMsgTime()))) {
                    existing.setLastMsg(m.getMessageText());
                    existing.setLastMsgTime(m.getCreatedAt());
                }
                if (isUnreadForMe) {
                    existing.setUnreadCount(existing.getUnreadCount() + 1);
                }
            } else {
                User otherUser = userRepository.findById(otherUserId).orElse(null);
                String otherName = otherUser != null ? otherUser.getFullName() : (m.getSenderId().equals(currentUser.getId()) ? m.getRecipientName() : m.getSenderName());
                String otherRole = getUserCraft(otherUser);
                String avatarUrl = getUserPhotoUrl(otherUser);

                convMap.put(canonicalKey, ConversationSummaryDTO.builder()
                        .id(canonicalKey)
                        .conversationKey(canonicalKey)
                        .targetUserId(otherUserId)
                        .name(otherName != null ? otherName : "User")
                        .role(otherRole)
                        .company("Direct Conversation")
                        .avatar(avatarUrl)
                        .email(otherUser != null ? otherUser.getEmail() : "")
                        .phone(otherUser != null ? otherUser.getMobileNumber() : "")
                        .lastMsg(m.getMessageText())
                        .lastMsgTime(m.getCreatedAt())
                        .unreadCount(isUnreadForMe ? 1 : 0)
                        .build());
            }
        }

        // Guarantee: deduplicate direct conversations by target user ID so only 1 conversation entry exists per account
        Map<Long, ConversationSummaryDTO> userDirectMap = new HashMap<>();
        List<ConversationSummaryDTO> deduplicatedList = new ArrayList<>();

        for (ConversationSummaryDTO conv : convMap.values()) {
            if (conv.getBookingId() != null || conv.getOpportunityId() != null) {
                deduplicatedList.add(conv);
            } else if (conv.getTargetUserId() != null) {
                if (!userDirectMap.containsKey(conv.getTargetUserId())) {
                    userDirectMap.put(conv.getTargetUserId(), conv);
                    deduplicatedList.add(conv);
                } else {
                    // Update existing entry with newer message or request info
                    ConversationSummaryDTO existing = userDirectMap.get(conv.getTargetUserId());
                    if (conv.getLastMsgTime() != null && (existing.getLastMsgTime() == null || conv.getLastMsgTime().isAfter(existing.getLastMsgTime()))) {
                        existing.setLastMsg(conv.getLastMsg());
                        existing.setLastMsgTime(conv.getLastMsgTime());
                    }
                    if (existing.getChatRequest() == null && conv.getChatRequest() != null) {
                        existing.setChatRequest(conv.getChatRequest());
                    }
                    existing.setUnreadCount(existing.getUnreadCount() + conv.getUnreadCount());
                }
            } else {
                deduplicatedList.add(conv);
            }
        }

        // Populate isOnline status for deduplicated conversations
        for (ConversationSummaryDTO conv : deduplicatedList) {
            if (conv.getTargetUserId() != null) {
                conv.setIsOnline(isUserOnline(conv.getTargetUserId()));
            } else {
                conv.setIsOnline(false);
            }
        }

        // Sort conversations by latest message / update time descending
        return deduplicatedList.stream()
                .sorted((a, b) -> {
                    LocalDateTime t1 = a.getLastMsgTime() != null ? a.getLastMsgTime() : LocalDateTime.MIN;
                    LocalDateTime t2 = b.getLastMsgTime() != null ? b.getLastMsgTime() : LocalDateTime.MIN;
                    return t2.compareTo(t1);
                })
                .collect(Collectors.toList());
    }

    private String getUserCraft(User user) {
        if (user == null) return "User";
        return profileRepository.findByUser(user)
                .map(p -> {
                    if (p.getPrimaryProfession() != null && !p.getPrimaryProfession().trim().isEmpty()) {
                        return p.getPrimaryProfession();
                    }
                    if (p.getCustomProfession() != null && !p.getCustomProfession().trim().isEmpty()) {
                        return p.getCustomProfession();
                    }
                    if (p.getTalentCategory() != null && !p.getTalentCategory().trim().isEmpty()) {
                        return p.getTalentCategory();
                    }
                    return user.getAccountType() != null ? user.getAccountType().name() : "Talent";
                })
                .orElse(user.getAccountType() != null ? user.getAccountType().name() : "Talent");
    }

    private String getUserPhotoUrl(User user) {
        if (user == null) return null;
        return profileRepository.findByUser(user)
                .map(Profile::getProfilePhoto)
                .orElse(null);
    }

    public ChatRequestDto toChatRequestDto(ChatConnectionRequest req) {
        if (req == null) return null;
        User s = req.getSender();
        User r = req.getRecipient();

        return ChatRequestDto.builder()
                .id(req.getId())
                .senderId(s != null ? s.getId() : null)
                .senderName(s != null ? s.getFullName() : "User")
                .senderRole(s != null && s.getAccountType() != null ? s.getAccountType().name() : "USER")
                .senderCraft(getUserCraft(s))
                .senderAvatar(getUserPhotoUrl(s))
                .senderEmail(s != null ? s.getEmail() : "")
                .recipientId(r != null ? r.getId() : null)
                .recipientName(r != null ? r.getFullName() : "User")
                .recipientRole(r != null && r.getAccountType() != null ? r.getAccountType().name() : "USER")
                .recipientAvatar(getUserPhotoUrl(r))
                .recipientEmail(r != null ? r.getEmail() : "")
                .status(req.getStatus())
                .message(req.getMessage())
                .conversationKey(req.getConversationKey())
                .attemptCount(req.getAttemptCount() != null ? req.getAttemptCount() : 1)
                .createdAt(req.getCreatedAt())
                .updatedAt(req.getUpdatedAt())
                .build();
    }

    private ChatMessageDTO toDTO(ChatMessage m) {
        return ChatMessageDTO.builder()
                .id(m.getId())
                .bookingId(m.getBookingId())
                .senderId(m.getSenderId())
                .senderName(m.getSenderName())
                .senderRole(m.getSenderRole())
                .recipientId(m.getRecipientId())
                .recipientName(m.getRecipientName())
                .opportunityId(m.getOpportunityId())
                .conversationKey(m.getConversationKey())
                .messageText(m.getMessageText())
                .mediaUrl(m.getMediaUrl())
                .mediaType(m.getMediaType())
                .fileName(m.getFileName())
                .fileSize(m.getFileSize())
                .deliveryStatus(m.getDeliveryStatus() != null ? m.getDeliveryStatus() : "SENT")
                .readAt(m.getReadAt())
                .deliveredAt(m.getDeliveredAt())
                .createdAt(m.getCreatedAt())
                .build();
    }

    @Transactional
    public Map<String, Object> markThreadMessagesAsSeen(String threadKey, String readerEmail) {
        Map<String, Object> response = new HashMap<>();
        if (threadKey == null || threadKey.trim().isEmpty() || readerEmail == null) {
            response.put("success", false);
            return response;
        }

        User reader = userRepository.findByEmail(readerEmail).orElse(null);
        if (reader == null) {
            response.put("success", false);
            return response;
        }

        Long bookingId = null;
        if (threadKey.startsWith("book-")) {
            try {
                bookingId = Long.parseLong(threadKey.substring(5));
            } catch (NumberFormatException ignored) {}
        }

        String canonicalKey = canonicalizeThreadKey(threadKey);
        int updatedCount = chatMessageRepository.markThreadSeen(threadKey, bookingId, reader.getId(), LocalDateTime.now());
        if (canonicalKey != null && !canonicalKey.equals(threadKey)) {
            updatedCount += chatMessageRepository.markThreadSeen(canonicalKey, bookingId, reader.getId(), LocalDateTime.now());
        }

        if (canonicalKey != null && canonicalKey.startsWith("user-")) {
            String[] parts = canonicalKey.split("-");
            if (parts.length == 3) {
                try {
                    long id1 = Long.parseLong(parts[1]);
                    long id2 = Long.parseLong(parts[2]);
                    long otherId = (reader.getId().equals(id1)) ? id2 : id1;
                    updatedCount += chatMessageRepository.markDirectMessagesSeen(canonicalKey, otherId, reader.getId(), LocalDateTime.now());
                } catch (Exception ignored) {}
            }
        }

        if (messagingTemplate != null) {
            try {
                messagingTemplate.convertAndSend("/topic/thread/" + canonicalKey, (Object) Map.of(
                        "type", "READ_RECEIPT",
                        "threadKey", canonicalKey,
                        "readerId", reader.getId(),
                        "deliveryStatus", "SEEN"
                ));
            } catch (Exception e) {
                log.warn("WebSocket read receipt broadcast failed: {}", e.getMessage());
            }
        }

        response.put("success", true);
        response.put("updatedCount", updatedCount);
        return response;
    }

    @Transactional
    public void markMessagesAsDeliveredForUser(Long userId) {
        if (userId == null) return;
        try {
            List<ChatMessage> undelivered = chatMessageRepository.findUndeliveredMessagesForUser(userId);
            if (undelivered != null && !undelivered.isEmpty()) {
                chatMessageRepository.markDeliveredForRecipient(userId, LocalDateTime.now());
                if (messagingTemplate != null) {
                    Set<String> broadcastKeys = new HashSet<>();
                    for (ChatMessage m : undelivered) {
                        String key = canonicalizeThreadKey(m.getConversationKey());
                        if (key != null && broadcastKeys.add(key)) {
                            try {
                                messagingTemplate.convertAndSend("/topic/thread/" + key, (Object) Map.of(
                                        "type", "DELIVERY_RECEIPT",
                                        "threadKey", key,
                                        "recipientId", userId,
                                        "deliveryStatus", "DELIVERED"
                                ));
                            } catch (Exception wsEx) {
                                log.warn("Failed to send DELIVERY_RECEIPT for thread {}: {}", key, wsEx.getMessage());
                            }
                        }
                    }
                }
            }
        } catch (Exception e) {
            log.warn("Failed to mark messages as delivered for user {}: {}", userId, e.getMessage());
        }
    }

    private BookingRequestResponse toBookingResponse(BookingRequest b) {
        if (b == null) return null;
        return BookingRequestResponse.builder()
                .id(b.getId())
                .professionalId(b.getProfessional() != null ? b.getProfessional().getId() : null)
                .professionalName(b.getProfessional() != null ? b.getProfessional().getFullName() : null)
                .professionalCompany(b.getProfessional() != null ? b.getProfessional().getStageName() : null)
                .talentId(b.getTalent() != null ? b.getTalent().getId() : null)
                .talentName(b.getTalent() != null ? b.getTalent().getFullName() : null)
                .projectTitle(b.getProjectTitle())
                .projectType(b.getProjectType())
                .bookingDate(b.getBookingDate())
                .location(b.getLocation())
                .offeredRate(b.getOfferedRate())
                .message(b.getMessage())
                .status(b.getStatus())
                .createdAt(b.getCreatedAt())
                .build();
    }

    private ProfileAccessRequestDto toAccessRequestDto(ProfileAccessRequest req) {
        if (req == null) return null;
        return ProfileAccessRequestDto.builder()
                .id(req.getId())
                .talentId(req.getTalent() != null ? req.getTalent().getId() : null)
                .talentName(req.getTalent() != null ? req.getTalent().getFullName() : null)
                .requesterId(req.getRequester() != null ? req.getRequester().getId() : null)
                .requesterName(req.getRequesterName())
                .requesterEmail(req.getRequesterEmail())
                .requesterRole(req.getRequesterRole())
                .requesterMessage(req.getRequesterMessage())
                .status(req.getStatus())
                .createdAt(req.getCreatedAt())
                .build();
    }

    // =========================================================================
    // REAL-TIME PRESENCE & TYPING METHODS
    // =========================================================================

    private static final Map<Long, Long> onlineHeartbeats = new java.util.concurrent.ConcurrentHashMap<>();
    private static final Map<String, Map<Long, Long>> threadTypingStatus = new java.util.concurrent.ConcurrentHashMap<>();

    private static final long ONLINE_TIMEOUT_MS = 20_000L;
    private static final long TYPING_TIMEOUT_MS = 6_000L;

    @jakarta.annotation.PostConstruct
    public void initPresenceTable() {
        if (jdbcTemplate != null) {
            try {
                jdbcTemplate.execute(
                    "CREATE TABLE IF NOT EXISTS user_presence (" +
                    "user_id BIGINT PRIMARY KEY, " +
                    "last_heartbeat BIGINT, " +
                    "active_thread VARCHAR(255), " +
                    "last_typing BIGINT)"
                );
                log.info("Ensured user_presence table exists in database.");
            } catch (Exception e) {
                log.warn("Could not ensure user_presence table exists: {}", e.getMessage());
            }
        }
    }

    public String canonicalizeThreadKey(String threadKey) {
        if (threadKey == null) return null;
        String trimmed = threadKey.trim();
        if (trimmed.startsWith("user-")) {
            String[] parts = trimmed.split("-");
            if (parts.length == 3) {
                try {
                    long id1 = Long.parseLong(parts[1]);
                    long id2 = Long.parseLong(parts[2]);
                    return "user-" + Math.min(id1, id2) + "-" + Math.max(id1, id2);
                } catch (NumberFormatException ignored) {}
            }
        }
        return trimmed;
    }

    public void recordHeartbeat(String userEmail) {
        if (userEmail == null || userEmail.trim().isEmpty()) return;
        User user = userRepository.findByEmail(userEmail.trim()).orElse(null);
        if (user != null) {
            long now = System.currentTimeMillis();
            onlineHeartbeats.put(user.getId(), now);
            if (userPresenceRepository != null) {
                try {
                    UserPresence up = userPresenceRepository.findById(user.getId())
                            .orElse(UserPresence.builder().userId(user.getId()).build());
                    up.setLastHeartbeat(now);
                    userPresenceRepository.save(up);
                } catch (Exception e) {
                    log.warn("Failed to persist heartbeat in userPresenceRepository: {}", e.getMessage());
                }
            }

            if (messagingTemplate != null) {
                try {
                    messagingTemplate.convertAndSend("/topic/presence", (Object) Map.of(
                            "type", "USER_ONLINE",
                            "userId", user.getId(),
                            "userEmail", user.getEmail()
                    ));
                } catch (Exception ignored) {}
            }

            // Immediately mark pending messages for this user as DELIVERED and notify senders
            try {
                markMessagesAsDeliveredForUser(user.getId());
            } catch (Exception e) {
                log.warn("Failed to auto-deliver messages on heartbeat for user {}: {}", user.getId(), e.getMessage());
            }
        }
    }

    public void recordOfflineByUserId(Long userId) {
        if (userId == null) return;
        onlineHeartbeats.remove(userId);
        if (userPresenceRepository != null) {
            try {
                UserPresence up = userPresenceRepository.findById(userId)
                        .orElse(UserPresence.builder().userId(userId).build());
                up.setLastHeartbeat(0L);
                up.setActiveThread(null);
                up.setLastTyping(0L);
                userPresenceRepository.save(up);
            } catch (Exception e) {
                log.warn("Failed to update offline in userPresenceRepository: {}", e.getMessage());
            }
        }

        if (messagingTemplate != null) {
            try {
                messagingTemplate.convertAndSend("/topic/presence", (Object) Map.of(
                        "type", "USER_OFFLINE",
                        "userId", userId
                ));
            } catch (Exception ignored) {}
        }
    }

    public void recordOffline(String userEmail) {
        if (userEmail == null || userEmail.trim().isEmpty()) return;
        User user = userRepository.findByEmail(userEmail.trim()).orElse(null);
        if (user != null) {
            recordOfflineByUserId(user.getId());
        }
    }

    public boolean isUserOnline(Long userId) {
        if (userId == null) return false;
        long now = System.currentTimeMillis();
        Long localLastSeen = onlineHeartbeats.get(userId);
        if (localLastSeen != null && (now - localLastSeen) < ONLINE_TIMEOUT_MS) {
            return true;
        }
        if (userPresenceRepository != null) {
            try {
                Optional<UserPresence> presenceOpt = userPresenceRepository.findById(userId);
                if (presenceOpt.isPresent()) {
                    Long dbLastSeen = presenceOpt.get().getLastHeartbeat();
                    return dbLastSeen != null && (now - dbLastSeen) < ONLINE_TIMEOUT_MS;
                }
            } catch (Exception e) {
                log.warn("Failed to query userPresenceRepository: {}", e.getMessage());
            }
        }
        return false;
    }

    public Map<Long, Boolean> getBatchUserOnlineStatus(List<Long> userIds) {
        Map<Long, Boolean> result = new HashMap<>();
        if (userIds == null || userIds.isEmpty()) return result;
        long now = System.currentTimeMillis();
        List<Long> missingFromLocal = new ArrayList<>();
        for (Long uid : userIds) {
            if (uid != null) {
                Long localLastSeen = onlineHeartbeats.get(uid);
                if (localLastSeen != null && (now - localLastSeen) < ONLINE_TIMEOUT_MS) {
                    result.put(uid, true);
                } else {
                    missingFromLocal.add(uid);
                }
            }
        }
        if (!missingFromLocal.isEmpty() && userPresenceRepository != null) {
            try {
                List<UserPresence> presences = userPresenceRepository.findAllById(missingFromLocal);
                for (UserPresence up : presences) {
                    if (up != null && up.getUserId() != null) {
                        Long dbLastSeen = up.getLastHeartbeat();
                        result.put(up.getUserId(), dbLastSeen != null && (now - dbLastSeen) < ONLINE_TIMEOUT_MS);
                    }
                }
            } catch (Exception e) {
                log.warn("Failed batch query userPresenceRepository: {}", e.getMessage());
            }
        }
        for (Long uid : missingFromLocal) {
            result.putIfAbsent(uid, false);
        }
        return result;
    }

    public void setTypingStatus(String userEmail, String threadKey, boolean isTyping) {
        if (threadKey == null || threadKey.trim().isEmpty()) return;
        User user = userRepository.findByEmail(userEmail).orElse(null);
        if (user == null) return;

        String canonicalKey = canonicalizeThreadKey(threadKey);
        Map<Long, Long> userTypingMap = threadTypingStatus.computeIfAbsent(canonicalKey, k -> new java.util.concurrent.ConcurrentHashMap<>());
        long now = System.currentTimeMillis();
        if (isTyping) {
            userTypingMap.put(user.getId(), now);
        } else {
            userTypingMap.remove(user.getId());
        }

        if (messagingTemplate != null) {
            try {
                messagingTemplate.convertAndSend("/topic/thread/" + canonicalKey, (Object) Map.of(
                        "type", "TYPING",
                        "threadKey", canonicalKey,
                        "userId", user.getId(),
                        "userName", user.getFullName(),
                        "isTyping", isTyping
                ));
            } catch (Exception e) {
                log.warn("WebSocket typing broadcast failed: {}", e.getMessage());
            }
        }

        if (userPresenceRepository != null) {
            try {
                UserPresence up = userPresenceRepository.findById(user.getId())
                        .orElse(UserPresence.builder().userId(user.getId()).build());
                if (isTyping) {
                    up.setActiveThread(canonicalKey);
                    up.setLastTyping(now);
                } else {
                    up.setActiveThread(null);
                    up.setLastTyping(0L);
                }
                userPresenceRepository.save(up);
            } catch (Exception e) {
                log.warn("Failed to persist typing in userPresenceRepository: {}", e.getMessage());
            }
        }
    }

    public Map<String, Object> getThreadTypingStatus(String userEmail, String threadKey) {
        Map<String, Object> response = new HashMap<>();
        response.put("isTyping", false);
        response.put("threadKey", threadKey);

        if (threadKey == null || threadKey.trim().isEmpty()) return response;
        User currentUser = userRepository.findByEmail(userEmail).orElse(null);
        Long myId = currentUser != null ? currentUser.getId() : null;

        String canonicalKey = canonicalizeThreadKey(threadKey);
        long now = System.currentTimeMillis();

        // 1. Check local in-memory first
        Map<Long, Long> userTypingMap = threadTypingStatus.get(canonicalKey);
        if (userTypingMap != null && !userTypingMap.isEmpty()) {
            for (Map.Entry<Long, Long> entry : userTypingMap.entrySet()) {
                Long typistId = entry.getKey();
                Long timestamp = entry.getValue();

                if (!typistId.equals(myId) && timestamp != null && (now - timestamp) < TYPING_TIMEOUT_MS) {
                    User typist = userRepository.findById(typistId).orElse(null);
                    String typistName = typist != null ? typist.getFullName() : "User";
                    response.put("isTyping", true);
                    response.put("typistId", typistId);
                    response.put("typistName", typistName);
                    return response;
                }
            }
        }

        // 2. Check cross-service database user_presence safely
        if (userPresenceRepository != null) {
            try {
                long threshold = now - TYPING_TIMEOUT_MS;
                List<UserPresence> allTyping = userPresenceRepository.findAll();
                for (UserPresence up : allTyping) {
                    if (canonicalKey.equals(up.getActiveThread()) && (myId == null || !myId.equals(up.getUserId())) && up.getLastTyping() != null && up.getLastTyping() > threshold) {
                        User typist = userRepository.findById(up.getUserId()).orElse(null);
                        String typistName = typist != null ? typist.getFullName() : "User";
                        response.put("isTyping", true);
                        response.put("typistId", up.getUserId());
                        response.put("typistName", typistName);
                        return response;
                    }
                }
            } catch (Exception e) {
                log.warn("Failed to query thread typing status: {}", e.getMessage());
            }
        }

        return response;
    }
}
