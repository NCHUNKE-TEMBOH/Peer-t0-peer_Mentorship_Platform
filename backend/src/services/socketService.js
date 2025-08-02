const admin = require('firebase-admin');
const { User } = require('../models');

const socketHandler = (io) => {
  // Middleware for socket authentication
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      
      if (!token) {
        return next(new Error('Authentication error'));
      }

      // Verify Firebase token
      const decodedToken = await admin.auth().verifyIdToken(token);
      
      // Find user in database
      const user = await User.findOne({
        where: { firebase_uid: decodedToken.uid },
        attributes: ['id', 'first_name', 'last_name', 'username', 'profile_picture']
      });

      if (!user || !user.is_active) {
        return next(new Error('User not found or inactive'));
      }

      socket.userId = user.id;
      socket.user = user;
      next();
      
    } catch (error) {
      console.error('Socket authentication error:', error);
      next(new Error('Authentication failed'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`User ${socket.user.username} connected (${socket.id})`);

    // Join user to their personal room
    socket.join(`user_${socket.userId}`);

    // Handle joining session rooms
    socket.on('join_session', (sessionId) => {
      socket.join(`session_${sessionId}`);
      socket.to(`session_${sessionId}`).emit('user_joined_session', {
        userId: socket.userId,
        username: socket.user.username,
        profilePicture: socket.user.profile_picture
      });
      console.log(`User ${socket.user.username} joined session ${sessionId}`);
    });

    // Handle leaving session rooms
    socket.on('leave_session', (sessionId) => {
      socket.leave(`session_${sessionId}`);
      socket.to(`session_${sessionId}`).emit('user_left_session', {
        userId: socket.userId,
        username: socket.user.username
      });
      console.log(`User ${socket.user.username} left session ${sessionId}`);
    });

    // Handle chat messages
    socket.on('send_message', (data) => {
      const { sessionId, message, type = 'text' } = data;
      
      // Broadcast message to session room
      socket.to(`session_${sessionId}`).emit('new_message', {
        id: require('crypto').randomUUID(),
        sessionId,
        senderId: socket.userId,
        senderName: `${socket.user.first_name} ${socket.user.last_name}`,
        senderProfilePicture: socket.user.profile_picture,
        message,
        type,
        timestamp: new Date().toISOString()
      });
    });

    // Handle WebRTC signaling for video calls
    socket.on('webrtc_offer', (data) => {
      const { sessionId, offer, targetUserId } = data;
      socket.to(`user_${targetUserId}`).emit('webrtc_offer', {
        sessionId,
        offer,
        fromUserId: socket.userId,
        fromUserName: `${socket.user.first_name} ${socket.user.last_name}`
      });
    });

    socket.on('webrtc_answer', (data) => {
      const { sessionId, answer, targetUserId } = data;
      socket.to(`user_${targetUserId}`).emit('webrtc_answer', {
        sessionId,
        answer,
        fromUserId: socket.userId
      });
    });

    socket.on('webrtc_ice_candidate', (data) => {
      const { sessionId, candidate, targetUserId } = data;
      socket.to(`user_${targetUserId}`).emit('webrtc_ice_candidate', {
        sessionId,
        candidate,
        fromUserId: socket.userId
      });
    });

    // Handle session status updates
    socket.on('session_status_update', (data) => {
      const { sessionId, status } = data;
      socket.to(`session_${sessionId}`).emit('session_status_changed', {
        sessionId,
        status,
        updatedBy: socket.userId,
        timestamp: new Date().toISOString()
      });
    });

    // Handle typing indicators
    socket.on('typing_start', (data) => {
      const { sessionId } = data;
      socket.to(`session_${sessionId}`).emit('user_typing', {
        userId: socket.userId,
        username: socket.user.username,
        isTyping: true
      });
    });

    socket.on('typing_stop', (data) => {
      const { sessionId } = data;
      socket.to(`session_${sessionId}`).emit('user_typing', {
        userId: socket.userId,
        username: socket.user.username,
        isTyping: false
      });
    });

    // Handle screen sharing
    socket.on('screen_share_start', (data) => {
      const { sessionId } = data;
      socket.to(`session_${sessionId}`).emit('screen_share_started', {
        userId: socket.userId,
        username: socket.user.username
      });
    });

    socket.on('screen_share_stop', (data) => {
      const { sessionId } = data;
      socket.to(`session_${sessionId}`).emit('screen_share_stopped', {
        userId: socket.userId,
        username: socket.user.username
      });
    });

    // Handle notifications
    socket.on('send_notification', (data) => {
      const { targetUserId, type, title, message, data: notificationData } = data;
      socket.to(`user_${targetUserId}`).emit('notification', {
        id: require('crypto').randomUUID(),
        type,
        title,
        message,
        data: notificationData,
        timestamp: new Date().toISOString(),
        fromUserId: socket.userId,
        fromUserName: `${socket.user.first_name} ${socket.user.last_name}`
      });
    });

    // Handle disconnect
    socket.on('disconnect', (reason) => {
      console.log(`User ${socket.user.username} disconnected: ${reason}`);
      
      // Notify all session rooms that user disconnected
      socket.rooms.forEach(room => {
        if (room.startsWith('session_')) {
          socket.to(room).emit('user_disconnected', {
            userId: socket.userId,
            username: socket.user.username,
            reason
          });
        }
      });
    });

    // Handle errors
    socket.on('error', (error) => {
      console.error(`Socket error for user ${socket.user.username}:`, error);
    });
  });

  // Helper function to send notification to specific user
  const sendNotificationToUser = (userId, notification) => {
    io.to(`user_${userId}`).emit('notification', {
      id: require('crypto').randomUUID(),
      ...notification,
      timestamp: new Date().toISOString()
    });
  };

  // Helper function to broadcast to session
  const broadcastToSession = (sessionId, event, data) => {
    io.to(`session_${sessionId}`).emit(event, {
      ...data,
      timestamp: new Date().toISOString()
    });
  };

  return {
    sendNotificationToUser,
    broadcastToSession
  };
};

module.exports = socketHandler;
