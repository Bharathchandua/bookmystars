package com.example.bookmystars.controller;

import com.example.bookmystars.service.ChatService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.stereotype.Controller;

import java.security.Principal;
import java.util.Map;

@Slf4j
@Controller
@RequiredArgsConstructor
public class WebSocketChatController {

    private final ChatService chatService;

    @MessageMapping("/chat.send/{threadKey}")
    public void sendMessage(
            @DestinationVariable String threadKey,
            @Payload Map<String, Object> payload,
            Principal principal
    ) {
        String email = principal != null ? principal.getName() : (String) payload.get("senderEmail");
        String text = (String) payload.getOrDefault("messageText", payload.getOrDefault("text", ""));
        Long bookingId = null;
        if (payload.get("bookingId") != null) {
            try {
                bookingId = Long.valueOf(payload.get("bookingId").toString());
            } catch (Exception ignored) {}
        }
        Long recipientId = null;
        if (payload.get("recipientId") != null) {
            try {
                recipientId = Long.valueOf(payload.get("recipientId").toString());
            } catch (Exception ignored) {}
        }

        if (email != null && text != null && !text.trim().isEmpty()) {
            chatService.sendMessageForThread(threadKey, bookingId, recipientId, null, email, text.trim());
        }
    }

    @MessageMapping("/chat.typing/{threadKey}")
    public void typing(
            @DestinationVariable String threadKey,
            @Payload Map<String, Object> payload,
            Principal principal
    ) {
        String email = principal != null ? principal.getName() : (String) payload.get("userEmail");
        boolean isTyping = Boolean.TRUE.equals(payload.get("isTyping"));
        if (email != null && threadKey != null) {
            chatService.setTypingStatus(email, threadKey, isTyping);
        }
    }

    @MessageMapping("/chat.seen/{threadKey}")
    public void markSeen(
            @DestinationVariable String threadKey,
            @Payload Map<String, Object> payload,
            Principal principal
    ) {
        String email = principal != null ? principal.getName() : (String) payload.get("readerEmail");
        if (email != null && threadKey != null) {
            chatService.markThreadMessagesAsSeen(threadKey, email);
        }
    }
}
