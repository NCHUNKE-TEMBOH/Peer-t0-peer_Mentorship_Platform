import { io } from 'socket.io-client';

class SocketService {
  constructor() {
    this.socket = null;
    this.isConnected = false;
    this.listeners = new Map();
  }

  connect(token) {
    if (this.socket?.connected) {
      return this.socket;
    }

    const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

    this.socket = io(SOCKET_URL, {
      auth: {
        token: token
      },
      transports: ['websocket', 'polling'],
      timeout: 20000,
      forceNew: true
    });

    this.setupEventListeners();
    return this.socket;
  }

  setupEventListeners() {
    if (!this.socket) return;

    this.socket.on('connect', () => {
      console.log('✅ Socket connected:', this.socket.id);
      this.isConnected = true;
      this.emit('connection_status', { connected: true });
    });

    this.socket.on('disconnect', (reason) => {
      console.log('❌ Socket disconnected:', reason);
      this.isConnected = false;
      this.emit('connection_status', { connected: false, reason });
    });

    this.socket.on('connect_error', (error) => {
      console.error('🔥 Socket connection error:', error);
      this.emit('connection_error', error);
    });

    // Session events
    this.socket.on('user_joined_session', (data) => {
      this.emit('user_joined_session', data);
    });

    this.socket.on('user_left_session', (data) => {
      this.emit('user_left_session', data);
    });

    this.socket.on('session_status_changed', (data) => {
      this.emit('session_status_changed', data);
    });

    // Message events
    this.socket.on('new_message', (data) => {
      this.emit('new_message', data);
    });

    this.socket.on('user_typing', (data) => {
      this.emit('user_typing', data);
    });

    // WebRTC events
    this.socket.on('webrtc_offer', (data) => {
      this.emit('webrtc_offer', data);
    });

    this.socket.on('webrtc_answer', (data) => {
      this.emit('webrtc_answer', data);
    });

    this.socket.on('webrtc_ice_candidate', (data) => {
      this.emit('webrtc_ice_candidate', data);
    });

    // Screen sharing events
    this.socket.on('screen_share_started', (data) => {
      this.emit('screen_share_started', data);
    });

    this.socket.on('screen_share_stopped', (data) => {
      this.emit('screen_share_stopped', data);
    });

    // Notification events
    this.socket.on('notification', (data) => {
      this.emit('notification', data);
    });

    this.socket.on('user_disconnected', (data) => {
      this.emit('user_disconnected', data);
    });
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
      this.listeners.clear();
    }
  }

  // Event emitter methods
  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event).add(callback);

    // Return unsubscribe function
    return () => {
      const eventListeners = this.listeners.get(event);
      if (eventListeners) {
        eventListeners.delete(callback);
        if (eventListeners.size === 0) {
          this.listeners.delete(event);
        }
      }
    };
  }

  off(event, callback) {
    const eventListeners = this.listeners.get(event);
    if (eventListeners) {
      eventListeners.delete(callback);
      if (eventListeners.size === 0) {
        this.listeners.delete(event);
      }
    }
  }

  emit(event, data) {
    const eventListeners = this.listeners.get(event);
    if (eventListeners) {
      eventListeners.forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error(`Error in socket event listener for ${event}:`, error);
        }
      });
    }
  }

  // Session methods
  joinSession(sessionId) {
    if (this.socket?.connected) {
      this.socket.emit('join_session', sessionId);
    }
  }

  leaveSession(sessionId) {
    if (this.socket?.connected) {
      this.socket.emit('leave_session', sessionId);
    }
  }

  // Message methods
  sendMessage(sessionId, message, type = 'text') {
    if (this.socket?.connected) {
      this.socket.emit('send_message', {
        sessionId,
        message,
        type
      });
    }
  }

  startTyping(sessionId) {
    if (this.socket?.connected) {
      this.socket.emit('typing_start', { sessionId });
    }
  }

  stopTyping(sessionId) {
    if (this.socket?.connected) {
      this.socket.emit('typing_stop', { sessionId });
    }
  }

  // WebRTC methods
  sendOffer(sessionId, offer, targetUserId) {
    if (this.socket?.connected) {
      this.socket.emit('webrtc_offer', {
        sessionId,
        offer,
        targetUserId
      });
    }
  }

  sendAnswer(sessionId, answer, targetUserId) {
    if (this.socket?.connected) {
      this.socket.emit('webrtc_answer', {
        sessionId,
        answer,
        targetUserId
      });
    }
  }

  sendIceCandidate(sessionId, candidate, targetUserId) {
    if (this.socket?.connected) {
      this.socket.emit('webrtc_ice_candidate', {
        sessionId,
        candidate,
        targetUserId
      });
    }
  }

  // Screen sharing methods
  startScreenShare(sessionId) {
    if (this.socket?.connected) {
      this.socket.emit('screen_share_start', { sessionId });
    }
  }

  stopScreenShare(sessionId) {
    if (this.socket?.connected) {
      this.socket.emit('screen_share_stop', { sessionId });
    }
  }

  // Session status methods
  updateSessionStatus(sessionId, status) {
    if (this.socket?.connected) {
      this.socket.emit('session_status_update', {
        sessionId,
        status
      });
    }
  }

  // Notification methods
  sendNotification(targetUserId, type, title, message, data = {}) {
    if (this.socket?.connected) {
      this.socket.emit('send_notification', {
        targetUserId,
        type,
        title,
        message,
        data
      });
    }
  }

  // Utility methods
  isSocketConnected() {
    return this.socket?.connected || false;
  }

  getSocketId() {
    return this.socket?.id || null;
  }
}

// Create singleton instance
const socketService = new SocketService();

export default socketService;
