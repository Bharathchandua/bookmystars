if (typeof window !== "undefined" && typeof window.global === "undefined") {
  window.global = window;
}

import { Client } from "@stomp/stompjs";
import SockJS from "sockjs-client";

const isLocalHost =
  typeof window !== "undefined" &&
  (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1");

const CLOUD_WS_URL =
  isLocalHost || typeof window === "undefined"
    ? "https://bookmystarsproduct.cloudjiffy.net/bmsuser/ws"
    : `${window.location.origin}/bmsuser/ws`;

class ChatSocketService {
  constructor() {
    this.client = null;
    this.connected = false;
    this.threadSubscriptions = new Map();
    this.topicSubscriptions = new Map();
    this.presenceSubscriptions = new Set();
    this.reconnectTimeout = null;
  }

  getWsUrl() {
    if (import.meta.env.PROD) {
      return CLOUD_WS_URL;
    }
    const localHost = window.location.hostname || "localhost";
    return `http://${localHost}:8080/ws`;
  }

  connect() {
    if (this.client && (this.connected || this.client.active)) {
      return;
    }

    const token =
      localStorage.getItem("bms_token") ||
      sessionStorage.getItem("bms_token") ||
      localStorage.getItem("token") ||
      sessionStorage.getItem("token") ||
      localStorage.getItem("bms_admin_token") ||
      sessionStorage.getItem("bms_admin_token");
    const wsUrl = this.getWsUrl();

    console.log("[STOMP] Initializing connection to", wsUrl);

    const storedUser = (() => {
      try {
        const u = sessionStorage.getItem("bms_user") || localStorage.getItem("bms_user");
        return u ? JSON.parse(u) : null;
      } catch (e) {
        return null;
      }
    })();

    this.client = new Client({
      webSocketFactory: () => new SockJS(wsUrl),
      connectHeaders: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(storedUser?.email ? { userEmail: storedUser.email } : {})
      },
      debug: (str) => {
        console.debug("[STOMP]", str);
      },
      reconnectDelay: 3000,
      heartbeatIncoming: 10000,
      heartbeatOutgoing: 10000,
      onConnect: () => {
        this.connected = true;
        console.log("[STOMP] Connected to WebSocket broker");
        this.resubscribeAll();
      },
      onDisconnect: () => {
        this.connected = false;
        console.log("[STOMP] Disconnected from WebSocket broker");
      },
      onStompError: (frame) => {
        console.warn("[STOMP] Error frame:", frame.headers["message"], frame.body);
      },
      onWebSocketClose: () => {
        this.connected = false;
      }
    });

    try {
      this.client.activate();
    } catch (err) {
      console.warn("[STOMP] Failed to activate client:", err);
    }
  }

  disconnect() {
    if (this.client) {
      try {
        this.client.deactivate();
      } catch (ignored) {}
      this.client = null;
      this.connected = false;
      this.threadSubscriptions.clear();
      this.topicSubscriptions.clear();
      this.presenceSubscriptions.clear();
    }
  }

  resubscribeAll() {
    if (!this.client || !this.connected) return;

    // Resubscribe generic topics (e.g. /topic/profile/{userId})
    this.topicSubscriptions.forEach((entry, topic) => {
      try {
        const sub = this.client.subscribe(topic, (message) => {
          try {
            const data = JSON.parse(message.body);
            entry.callbacks.forEach((cb) => cb(data));
          } catch (e) {
            console.warn(`[STOMP] Error parsing message on ${topic}:`, e);
          }
        });
        entry.sub = sub;
      } catch (err) {
        console.warn(`[STOMP] Resubscribe failed for ${topic}:`, err);
      }
    });

    // Resubscribe threads
    this.threadSubscriptions.forEach((subs, threadKey) => {
      const topic = `/topic/thread/${this.canonicalizeKey(threadKey)}`;
      try {
        const sub = this.client.subscribe(topic, (message) => {
          try {
            const data = JSON.parse(message.body);
            subs.callbacks.forEach((cb) => cb(data));
          } catch (e) {
            console.warn("[STOMP] Error parsing message:", e);
          }
        });
        subs.sub = sub;
      } catch (err) {
        console.warn(`[STOMP] Resubscribe failed for ${topic}:`, err);
      }
    });

    // Resubscribe presence
    if (this.presenceSubscriptions.size > 0) {
      try {
        this.client.subscribe("/topic/presence", (message) => {
          try {
            const data = JSON.parse(message.body);
            this.presenceSubscriptions.forEach((cb) => cb(data));
          } catch (e) {
            console.warn("[STOMP] Error parsing presence:", e);
          }
        });
      } catch (err) {
        console.warn("[STOMP] Resubscribe presence failed:", err);
      }
    }
  }

  canonicalizeKey(key) {
    if (!key) return "";
    const trimmed = String(key).trim();
    if (trimmed.startsWith("user-")) {
      const parts = trimmed.split("-");
      if (parts.length === 3) {
        const id1 = parseInt(parts[1], 10);
        const id2 = parseInt(parts[2], 10);
        if (!isNaN(id1) && !isNaN(id2)) {
          return `user-${Math.min(id1, id2)}-${Math.max(id1, id2)}`;
        }
      }
    }
    return trimmed;
  }

  subscribeToThread(threadKey, callback) {
    if (!threadKey || typeof callback !== "function") return () => {};
    const canonical = this.canonicalizeKey(threadKey);

    let entry = this.threadSubscriptions.get(canonical);
    if (!entry) {
      entry = { callbacks: new Set(), sub: null };
      this.threadSubscriptions.set(canonical, entry);

      if (this.client && this.connected) {
        const topic = `/topic/thread/${canonical}`;
        try {
          entry.sub = this.client.subscribe(topic, (message) => {
            try {
              const data = JSON.parse(message.body);
              entry.callbacks.forEach((cb) => cb(data));
            } catch (e) {
              console.warn("[STOMP] Error parsing message:", e);
            }
          });
        } catch (err) {
          console.warn(`[STOMP] Subscribe failed for ${topic}:`, err);
        }
      }
    }

    entry.callbacks.add(callback);

    // Make sure we are connected
    if (!this.connected) {
      this.connect();
    }

    // Return cleanup unsubscription function
    return () => {
      entry.callbacks.delete(callback);
      if (entry.callbacks.size === 0) {
        if (entry.sub) {
          try {
            entry.sub.unsubscribe();
          } catch (ignored) {}
        }
        this.threadSubscriptions.delete(canonical);
      }
    };
  }

  subscribeToTopic(topic, callback) {
    if (!topic || typeof callback !== "function") return () => {};

    let entry = this.topicSubscriptions.get(topic);
    if (!entry) {
      entry = { callbacks: new Set(), sub: null };
      this.topicSubscriptions.set(topic, entry);

      if (this.client && this.connected) {
        try {
          entry.sub = this.client.subscribe(topic, (message) => {
            try {
              const data = JSON.parse(message.body);
              entry.callbacks.forEach((cb) => cb(data));
            } catch (e) {
              console.warn(`[STOMP] Error parsing message on ${topic}:`, e);
            }
          });
        } catch (err) {
          console.warn(`[STOMP] Subscribe failed for ${topic}:`, err);
        }
      }
    }

    entry.callbacks.add(callback);

    if (!this.connected) {
      this.connect();
    }

    return () => {
      entry.callbacks.delete(callback);
      if (entry.callbacks.size === 0) {
        if (entry.sub) {
          try {
            entry.sub.unsubscribe();
          } catch (ignored) {}
        }
        this.topicSubscriptions.delete(topic);
      }
    };
  }

  subscribeToProfile(userId, callback) {
    if (!userId || typeof callback !== "function") return () => {};
    return this.subscribeToTopic(`/topic/profile/${userId}`, callback);
  }

  subscribeToPresence(callback) {
    if (typeof callback !== "function") return () => {};

    this.presenceSubscriptions.add(callback);

    if (this.client && this.connected && this.presenceSubscriptions.size === 1) {
      try {
        this.client.subscribe("/topic/presence", (message) => {
          try {
            const data = JSON.parse(message.body);
            this.presenceSubscriptions.forEach((cb) => cb(data));
          } catch (e) {
            console.warn("[STOMP] Error parsing presence:", e);
          }
        });
      } catch (err) {
        console.warn("[STOMP] Subscribe to presence failed:", err);
      }
    }

    if (!this.connected) {
      this.connect();
    }

    return () => {
      this.presenceSubscriptions.delete(callback);
    };
  }

  sendMessage(threadKey, text, extra = {}) {
    const canonical = this.canonicalizeKey(threadKey);
    const destination = `/app/chat.send/${canonical}`;
    const payload = {
      messageText: text,
      ...extra
    };

    if (this.client && this.connected) {
      this.client.publish({
        destination,
        body: JSON.stringify(payload)
      });
      return true;
    }
    return false;
  }

  sendTyping(threadKey, isTyping = true, userEmail = "") {
    const canonical = this.canonicalizeKey(threadKey);
    const destination = `/app/chat.typing/${canonical}`;
    const payload = {
      isTyping,
      userEmail
    };

    if (this.client && this.connected) {
      this.client.publish({
        destination,
        body: JSON.stringify(payload)
      });
      return true;
    }
    return false;
  }

  sendSeen(threadKey, readerEmail = "") {
    const canonical = this.canonicalizeKey(threadKey);
    const destination = `/app/chat.seen/${canonical}`;
    const payload = {
      readerEmail
    };

    if (this.client && this.connected) {
      this.client.publish({
        destination,
        body: JSON.stringify(payload)
      });
      return true;
    }
    return false;
  }
}

export const chatSocket = new ChatSocketService();
export default chatSocket;
