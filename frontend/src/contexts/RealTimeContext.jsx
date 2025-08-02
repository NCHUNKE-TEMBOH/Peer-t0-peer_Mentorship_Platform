import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useAuth } from './AuthContext';
import socketService from '../services/socketService';
import toast from 'react-hot-toast';

const RealTimeContext = createContext({});

export const useRealTime = () => {
  const context = useContext(RealTimeContext);
  if (!context) {
    throw new Error('useRealTime must be used within a RealTimeProvider');
  }
  return context;
};

export const RealTimeProvider = ({ children }) => {
  const { currentUser, authToken } = useAuth();
  const [isConnected, setIsConnected] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [activeSession, setActiveSession] = useState(null);
  const [sessionParticipants, setSessionParticipants] = useState([]);
  const [messages, setMessages] = useState([]);
  const [typingUsers, setTypingUsers] = useState([]);

  // Connect to socket when user is authenticated
  useEffect(() => {
    if (currentUser && authToken) {
      connectSocket();
    } else {
      disconnectSocket();
    }

    return () => {
      disconnectSocket();
    };
  }, [currentUser, authToken]);

  const connectSocket = useCallback(() => {
    if (!authToken) return;

    try {
      socketService.connect(authToken);
      setupSocketListeners();
    } catch (error) {
      console.error('Failed to connect socket:', error);
      toast.error('Failed to connect to real-time services');
    }
  }, [authToken]);

  const disconnectSocket = useCallback(() => {
    socketService.disconnect();
    setIsConnected(false);
    setActiveSession(null);
    setSessionParticipants([]);
    setMessages([]);
    setTypingUsers([]);
  }, []);

  const setupSocketListeners = useCallback(() => {
    // Connection status
    const unsubscribeConnection = socketService.on('connection_status', (data) => {
      setIsConnected(data.connected);
      if (data.connected) {
        toast.success('Connected to real-time services');
      } else {
        toast.error('Disconnected from real-time services');
      }
    });

    const unsubscribeConnectionError = socketService.on('connection_error', (error) => {
      console.error('Socket connection error:', error);
      toast.error('Failed to connect to real-time services');
    });

    // Session events
    const unsubscribeUserJoined = socketService.on('user_joined_session', (data) => {
      setSessionParticipants(prev => {
        const exists = prev.find(p => p.userId === data.userId);
        if (!exists) {
          return [...prev, data];
        }
        return prev;
      });
      
      if (activeSession) {
        toast.success(`${data.username} joined the session`);
      }
    });

    const unsubscribeUserLeft = socketService.on('user_left_session', (data) => {
      setSessionParticipants(prev => 
        prev.filter(p => p.userId !== data.userId)
      );
      
      if (activeSession) {
        toast(`${data.username} left the session`);
      }
    });

    const unsubscribeSessionStatus = socketService.on('session_status_changed', (data) => {
      if (activeSession?.id === data.sessionId) {
        setActiveSession(prev => ({
          ...prev,
          status: data.status
        }));
        
        toast.success(`Session status updated to ${data.status.replace('_', ' ')}`);
      }
    });

    // Message events
    const unsubscribeNewMessage = socketService.on('new_message', (data) => {
      setMessages(prev => [...prev, {
        id: data.id,
        sessionId: data.sessionId,
        senderId: data.senderId,
        senderName: data.senderName,
        senderProfilePicture: data.senderProfilePicture,
        message: data.message,
        type: data.type,
        timestamp: new Date(data.timestamp)
      }]);

      // Show notification if not in active session
      if (!activeSession || activeSession.id !== data.sessionId) {
        toast(`New message from ${data.senderName}`, {
          icon: '💬',
          duration: 3000
        });
      }
    });

    const unsubscribeUserTyping = socketService.on('user_typing', (data) => {
      setTypingUsers(prev => {
        if (data.isTyping) {
          const exists = prev.find(u => u.userId === data.userId);
          if (!exists) {
            return [...prev, data];
          }
          return prev;
        } else {
          return prev.filter(u => u.userId !== data.userId);
        }
      });
    });

    // Notification events
    const unsubscribeNotification = socketService.on('notification', (data) => {
      const notification = {
        id: data.id,
        type: data.type,
        title: data.title,
        message: data.message,
        data: data.data,
        timestamp: new Date(data.timestamp),
        fromUserId: data.fromUserId,
        fromUserName: data.fromUserName,
        read: false
      };

      setNotifications(prev => [notification, ...prev]);

      // Show toast notification
      toast(data.message, {
        icon: getNotificationIcon(data.type),
        duration: 5000
      });
    });

    const unsubscribeUserDisconnected = socketService.on('user_disconnected', (data) => {
      setSessionParticipants(prev => 
        prev.filter(p => p.userId !== data.userId)
      );
    });

    // Return cleanup function
    return () => {
      unsubscribeConnection();
      unsubscribeConnectionError();
      unsubscribeUserJoined();
      unsubscribeUserLeft();
      unsubscribeSessionStatus();
      unsubscribeNewMessage();
      unsubscribeUserTyping();
      unsubscribeNotification();
      unsubscribeUserDisconnected();
    };
  }, [activeSession]);

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'session_reminder':
        return '📅';
      case 'session_started':
        return '🎥';
      case 'message':
        return '💬';
      case 'goal_update':
        return '🎯';
      case 'rating':
        return '⭐';
      default:
        return '🔔';
    }
  };

  // Session methods
  const joinSession = useCallback((sessionData) => {
    setActiveSession(sessionData);
    setMessages([]);
    setSessionParticipants([]);
    setTypingUsers([]);
    socketService.joinSession(sessionData.id);
  }, []);

  const leaveSession = useCallback(() => {
    if (activeSession) {
      socketService.leaveSession(activeSession.id);
      setActiveSession(null);
      setSessionParticipants([]);
      setMessages([]);
      setTypingUsers([]);
    }
  }, [activeSession]);

  // Message methods
  const sendMessage = useCallback((message, type = 'text') => {
    if (activeSession && socketService.isSocketConnected()) {
      socketService.sendMessage(activeSession.id, message, type);
    }
  }, [activeSession]);

  const startTyping = useCallback(() => {
    if (activeSession && socketService.isSocketConnected()) {
      socketService.startTyping(activeSession.id);
    }
  }, [activeSession]);

  const stopTyping = useCallback(() => {
    if (activeSession && socketService.isSocketConnected()) {
      socketService.stopTyping(activeSession.id);
    }
  }, [activeSession]);

  // Notification methods
  const markNotificationAsRead = useCallback((notificationId) => {
    setNotifications(prev => 
      prev.map(notification => 
        notification.id === notificationId 
          ? { ...notification, read: true }
          : notification
      )
    );
  }, []);

  const markAllNotificationsAsRead = useCallback(() => {
    setNotifications(prev => 
      prev.map(notification => ({ ...notification, read: true }))
    );
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  const sendNotification = useCallback((targetUserId, type, title, message, data = {}) => {
    if (socketService.isSocketConnected()) {
      socketService.sendNotification(targetUserId, type, title, message, data);
    }
  }, []);

  // Session status methods
  const updateSessionStatus = useCallback((status) => {
    if (activeSession && socketService.isSocketConnected()) {
      socketService.updateSessionStatus(activeSession.id, status);
    }
  }, [activeSession]);

  const value = {
    // Connection state
    isConnected,
    
    // Session state
    activeSession,
    sessionParticipants,
    
    // Messages
    messages,
    typingUsers,
    
    // Notifications
    notifications,
    unreadNotificationsCount: notifications.filter(n => !n.read).length,
    
    // Session methods
    joinSession,
    leaveSession,
    updateSessionStatus,
    
    // Message methods
    sendMessage,
    startTyping,
    stopTyping,
    
    // Notification methods
    markNotificationAsRead,
    markAllNotificationsAsRead,
    clearNotifications,
    sendNotification,
    
    // Socket service access
    socketService
  };

  return (
    <RealTimeContext.Provider value={value}>
      {children}
    </RealTimeContext.Provider>
  );
};
