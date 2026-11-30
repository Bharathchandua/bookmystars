package com.example.bookmystars.config;

import com.example.bookmystars.service.ChatService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.event.EventListener;
import org.springframework.messaging.simp.SimpMessageSendingOperations;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.messaging.SessionConnectedEvent;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;

import java.util.Map;

@Slf4j
@Component
@RequiredArgsConstructor
public class WebSocketEventListener {

    private final SimpMessageSendingOperations messagingTemplate;
    private final ChatService chatService;

    @EventListener
    public void handleWebSocketConnectListener(SessionConnectedEvent event) {
        StompHeaderAccessor headerAccessor = StompHeaderAccessor.wrap(event.getMessage());
        String user = headerAccessor.getUser() != null ? headerAccessor.getUser().getName() : null;
        if (user == null && headerAccessor.getSessionAttributes() != null) {
            user = (String) headerAccessor.getSessionAttributes().get("userEmail");
        }
        log.info("New WebSocket connection established. Session: {}, User: {}", headerAccessor.getSessionId(), user);
    }

    @EventListener
    public void handleWebSocketDisconnectListener(SessionDisconnectEvent event) {
        StompHeaderAccessor headerAccessor = StompHeaderAccessor.wrap(event.getMessage());
        String user = headerAccessor.getUser() != null ? headerAccessor.getUser().getName() : null;
        if (user == null && headerAccessor.getSessionAttributes() != null) {
            user = (String) headerAccessor.getSessionAttributes().get("userEmail");
        }
        log.info("WebSocket connection disconnected. Session: {}, User: {}", headerAccessor.getSessionId(), user);

        if (user != null && !user.trim().isEmpty()) {
            try {
                chatService.recordOffline(user.trim());
            } catch (Exception e) {
                log.warn("Failed to record offline on WebSocket disconnect: {}", e.getMessage());
            }
        }
    }
}
