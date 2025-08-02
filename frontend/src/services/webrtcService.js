import socketService from './socketService';

class WebRTCService {
  constructor() {
    this.peerConnection = null;
    this.localStream = null;
    this.remoteStream = null;
    this.isInitiator = false;
    this.sessionId = null;
    this.remoteUserId = null;
    this.listeners = new Map();

    // ICE servers configuration
    this.iceServers = [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      { urls: 'stun:stun2.l.google.com:19302' }
    ];

    this.setupSocketListeners();
  }

  setupSocketListeners() {
    socketService.on('webrtc_offer', this.handleOffer.bind(this));
    socketService.on('webrtc_answer', this.handleAnswer.bind(this));
    socketService.on('webrtc_ice_candidate', this.handleIceCandidate.bind(this));
  }

  async initializeCall(sessionId, remoteUserId, isInitiator = false) {
    try {
      this.sessionId = sessionId;
      this.remoteUserId = remoteUserId;
      this.isInitiator = isInitiator;

      // Create peer connection
      this.createPeerConnection();

      // Get user media
      await this.getUserMedia();

      if (this.isInitiator) {
        // Create and send offer
        await this.createOffer();
      }

      return true;
    } catch (error) {
      console.error('Failed to initialize call:', error);
      this.emit('error', { type: 'initialization', error });
      return false;
    }
  }

  createPeerConnection() {
    this.peerConnection = new RTCPeerConnection({
      iceServers: this.iceServers
    });

    // Handle ICE candidates
    this.peerConnection.onicecandidate = (event) => {
      if (event.candidate) {
        socketService.sendIceCandidate(
          this.sessionId,
          event.candidate,
          this.remoteUserId
        );
      }
    };

    // Handle remote stream
    this.peerConnection.ontrack = (event) => {
      console.log('Received remote stream');
      this.remoteStream = event.streams[0];
      this.emit('remote_stream', this.remoteStream);
    };

    // Handle connection state changes
    this.peerConnection.onconnectionstatechange = () => {
      console.log('Connection state:', this.peerConnection.connectionState);
      this.emit('connection_state_change', this.peerConnection.connectionState);
      
      if (this.peerConnection.connectionState === 'connected') {
        this.emit('call_connected');
      } else if (this.peerConnection.connectionState === 'disconnected') {
        this.emit('call_disconnected');
      } else if (this.peerConnection.connectionState === 'failed') {
        this.emit('call_failed');
      }
    };

    // Handle ICE connection state changes
    this.peerConnection.oniceconnectionstatechange = () => {
      console.log('ICE connection state:', this.peerConnection.iceConnectionState);
      this.emit('ice_connection_state_change', this.peerConnection.iceConnectionState);
    };
  }

  async getUserMedia(constraints = { video: true, audio: true }) {
    try {
      this.localStream = await navigator.mediaDevices.getUserMedia(constraints);
      
      // Add tracks to peer connection
      if (this.peerConnection) {
        this.localStream.getTracks().forEach(track => {
          this.peerConnection.addTrack(track, this.localStream);
        });
      }

      this.emit('local_stream', this.localStream);
      return this.localStream;
    } catch (error) {
      console.error('Failed to get user media:', error);
      this.emit('error', { type: 'media_access', error });
      throw error;
    }
  }

  async createOffer() {
    try {
      const offer = await this.peerConnection.createOffer();
      await this.peerConnection.setLocalDescription(offer);
      
      socketService.sendOffer(this.sessionId, offer, this.remoteUserId);
      this.emit('offer_created', offer);
    } catch (error) {
      console.error('Failed to create offer:', error);
      this.emit('error', { type: 'offer_creation', error });
    }
  }

  async handleOffer(data) {
    try {
      if (data.sessionId !== this.sessionId) return;

      await this.peerConnection.setRemoteDescription(data.offer);
      
      const answer = await this.peerConnection.createAnswer();
      await this.peerConnection.setLocalDescription(answer);
      
      socketService.sendAnswer(this.sessionId, answer, data.fromUserId);
      this.emit('offer_received', data.offer);
    } catch (error) {
      console.error('Failed to handle offer:', error);
      this.emit('error', { type: 'offer_handling', error });
    }
  }

  async handleAnswer(data) {
    try {
      if (data.sessionId !== this.sessionId) return;

      await this.peerConnection.setRemoteDescription(data.answer);
      this.emit('answer_received', data.answer);
    } catch (error) {
      console.error('Failed to handle answer:', error);
      this.emit('error', { type: 'answer_handling', error });
    }
  }

  async handleIceCandidate(data) {
    try {
      if (data.sessionId !== this.sessionId) return;

      await this.peerConnection.addIceCandidate(data.candidate);
      this.emit('ice_candidate_received', data.candidate);
    } catch (error) {
      console.error('Failed to handle ICE candidate:', error);
      this.emit('error', { type: 'ice_candidate_handling', error });
    }
  }

  // Media control methods
  toggleVideo() {
    if (this.localStream) {
      const videoTrack = this.localStream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        this.emit('video_toggled', videoTrack.enabled);
        return videoTrack.enabled;
      }
    }
    return false;
  }

  toggleAudio() {
    if (this.localStream) {
      const audioTrack = this.localStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        this.emit('audio_toggled', audioTrack.enabled);
        return audioTrack.enabled;
      }
    }
    return false;
  }

  async startScreenShare() {
    try {
      const screenStream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: true
      });

      // Replace video track
      const videoTrack = screenStream.getVideoTracks()[0];
      const sender = this.peerConnection.getSenders().find(s => 
        s.track && s.track.kind === 'video'
      );

      if (sender) {
        await sender.replaceTrack(videoTrack);
      }

      // Handle screen share end
      videoTrack.onended = () => {
        this.stopScreenShare();
      };

      socketService.startScreenShare(this.sessionId);
      this.emit('screen_share_started', screenStream);
      return screenStream;
    } catch (error) {
      console.error('Failed to start screen share:', error);
      this.emit('error', { type: 'screen_share', error });
      throw error;
    }
  }

  async stopScreenShare() {
    try {
      // Get camera stream back
      const cameraStream = await navigator.mediaDevices.getUserMedia({ 
        video: true, 
        audio: false 
      });

      const videoTrack = cameraStream.getVideoTracks()[0];
      const sender = this.peerConnection.getSenders().find(s => 
        s.track && s.track.kind === 'video'
      );

      if (sender) {
        await sender.replaceTrack(videoTrack);
      }

      // Update local stream
      const audioTrack = this.localStream.getAudioTracks()[0];
      this.localStream = new MediaStream([videoTrack, audioTrack]);

      socketService.stopScreenShare(this.sessionId);
      this.emit('screen_share_stopped');
      this.emit('local_stream', this.localStream);
    } catch (error) {
      console.error('Failed to stop screen share:', error);
      this.emit('error', { type: 'screen_share_stop', error });
    }
  }

  // Call control methods
  endCall() {
    // Stop all tracks
    if (this.localStream) {
      this.localStream.getTracks().forEach(track => track.stop());
      this.localStream = null;
    }

    // Close peer connection
    if (this.peerConnection) {
      this.peerConnection.close();
      this.peerConnection = null;
    }

    // Reset state
    this.remoteStream = null;
    this.sessionId = null;
    this.remoteUserId = null;
    this.isInitiator = false;

    this.emit('call_ended');
  }

  // Event emitter methods
  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event).add(callback);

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
          console.error(`Error in WebRTC event listener for ${event}:`, error);
        }
      });
    }
  }

  // Utility methods
  getConnectionState() {
    return this.peerConnection?.connectionState || 'disconnected';
  }

  getLocalStream() {
    return this.localStream;
  }

  getRemoteStream() {
    return this.remoteStream;
  }
}

// Create singleton instance
const webrtcService = new WebRTCService();

export default webrtcService;
