import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Video,
  VideoOff,
  Mic,
  MicOff,
  Monitor,
  MonitorOff,
  Phone,
  PhoneOff,
  Settings,
  Maximize,
  Minimize,
  Volume2,
  VolumeX
} from 'lucide-react';
import webrtcService from '../../services/webrtcService';
import { useAuth } from '../../contexts/AuthContext';
import { useRealTime } from '../../contexts/RealTimeContext';
import toast from 'react-hot-toast';

const VideoCall = ({ session, onCallEnd, isFullscreen, onToggleFullscreen }) => {
  const { userProfile } = useAuth();
  const { activeSession } = useRealTime();
  
  const [callState, setCallState] = useState('connecting'); // connecting, connected, disconnected, failed
  const [isVideoEnabled, setIsVideoEnabled] = useState(true);
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [connectionQuality, setConnectionQuality] = useState('good'); // good, fair, poor
  
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);

  // Determine if current user is initiator (mentor typically initiates)
  const isInitiator = session.userRole === 'mentor';
  const remoteUser = session.userRole === 'mentor' ? session.mentee : session.mentor;

  useEffect(() => {
    initializeCall();
    setupWebRTCListeners();

    return () => {
      cleanupCall();
    };
  }, []);

  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream]);

  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [remoteStream]);

  const initializeCall = async () => {
    try {
      setCallState('connecting');
      
      const success = await webrtcService.initializeCall(
        session.id,
        remoteUser.id,
        isInitiator
      );

      if (!success) {
        setCallState('failed');
        toast.error('Failed to initialize video call');
      }
    } catch (error) {
      console.error('Failed to initialize call:', error);
      setCallState('failed');
      toast.error('Failed to start video call');
    }
  };

  const setupWebRTCListeners = () => {
    const unsubscribeLocalStream = webrtcService.on('local_stream', (stream) => {
      setLocalStream(stream);
    });

    const unsubscribeRemoteStream = webrtcService.on('remote_stream', (stream) => {
      setRemoteStream(stream);
    });

    const unsubscribeCallConnected = webrtcService.on('call_connected', () => {
      setCallState('connected');
      toast.success('Video call connected');
    });

    const unsubscribeCallDisconnected = webrtcService.on('call_disconnected', () => {
      setCallState('disconnected');
      toast('Call disconnected');
    });

    const unsubscribeCallFailed = webrtcService.on('call_failed', () => {
      setCallState('failed');
      toast.error('Call connection failed');
    });

    const unsubscribeVideoToggled = webrtcService.on('video_toggled', (enabled) => {
      setIsVideoEnabled(enabled);
    });

    const unsubscribeAudioToggled = webrtcService.on('audio_toggled', (enabled) => {
      setIsAudioEnabled(enabled);
    });

    const unsubscribeScreenShareStarted = webrtcService.on('screen_share_started', () => {
      setIsScreenSharing(true);
      toast.success('Screen sharing started');
    });

    const unsubscribeScreenShareStopped = webrtcService.on('screen_share_stopped', () => {
      setIsScreenSharing(false);
      toast('Screen sharing stopped');
    });

    const unsubscribeError = webrtcService.on('error', (error) => {
      console.error('WebRTC error:', error);
      toast.error(`Call error: ${error.type}`);
    });

    // Connection quality monitoring
    const unsubscribeConnectionState = webrtcService.on('connection_state_change', (state) => {
      switch (state) {
        case 'connected':
          setConnectionQuality('good');
          break;
        case 'connecting':
          setConnectionQuality('fair');
          break;
        case 'disconnected':
        case 'failed':
          setConnectionQuality('poor');
          break;
      }
    });

    return () => {
      unsubscribeLocalStream();
      unsubscribeRemoteStream();
      unsubscribeCallConnected();
      unsubscribeCallDisconnected();
      unsubscribeCallFailed();
      unsubscribeVideoToggled();
      unsubscribeAudioToggled();
      unsubscribeScreenShareStarted();
      unsubscribeScreenShareStopped();
      unsubscribeError();
      unsubscribeConnectionState();
    };
  };

  const cleanupCall = () => {
    webrtcService.endCall();
    setLocalStream(null);
    setRemoteStream(null);
    setCallState('disconnected');
  };

  const handleToggleVideo = () => {
    webrtcService.toggleVideo();
  };

  const handleToggleAudio = () => {
    webrtcService.toggleAudio();
  };

  const handleToggleScreenShare = async () => {
    try {
      if (isScreenSharing) {
        await webrtcService.stopScreenShare();
      } else {
        await webrtcService.startScreenShare();
      }
    } catch (error) {
      toast.error('Failed to toggle screen sharing');
    }
  };

  const handleEndCall = () => {
    cleanupCall();
    onCallEnd();
  };

  const getConnectionQualityColor = () => {
    switch (connectionQuality) {
      case 'good':
        return 'text-green-500';
      case 'fair':
        return 'text-yellow-500';
      case 'poor':
        return 'text-red-500';
      default:
        return 'text-gray-500';
    }
  };

  const CallControls = () => (
    <motion.div
      initial={{ y: 100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="absolute bottom-6 left-1/2 transform -translate-x-1/2 z-20"
    >
      <div className="flex items-center space-x-4 bg-gray-900 bg-opacity-80 backdrop-blur-sm rounded-2xl px-6 py-4">
        {/* Video Toggle */}
        <button
          onClick={handleToggleVideo}
          className={`p-3 rounded-full transition-colors ${
            isVideoEnabled
              ? 'bg-gray-700 hover:bg-gray-600 text-white'
              : 'bg-red-600 hover:bg-red-700 text-white'
          }`}
        >
          {isVideoEnabled ? <Video className="h-5 w-5" /> : <VideoOff className="h-5 w-5" />}
        </button>

        {/* Audio Toggle */}
        <button
          onClick={handleToggleAudio}
          className={`p-3 rounded-full transition-colors ${
            isAudioEnabled
              ? 'bg-gray-700 hover:bg-gray-600 text-white'
              : 'bg-red-600 hover:bg-red-700 text-white'
          }`}
        >
          {isAudioEnabled ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}
        </button>

        {/* Screen Share */}
        <button
          onClick={handleToggleScreenShare}
          className={`p-3 rounded-full transition-colors ${
            isScreenSharing
              ? 'bg-blue-600 hover:bg-blue-700 text-white'
              : 'bg-gray-700 hover:bg-gray-600 text-white'
          }`}
        >
          {isScreenSharing ? <MonitorOff className="h-5 w-5" /> : <Monitor className="h-5 w-5" />}
        </button>

        {/* Fullscreen Toggle */}
        <button
          onClick={onToggleFullscreen}
          className="p-3 rounded-full bg-gray-700 hover:bg-gray-600 text-white transition-colors"
        >
          {isFullscreen ? <Minimize className="h-5 w-5" /> : <Maximize className="h-5 w-5" />}
        </button>

        {/* Settings */}
        <button className="p-3 rounded-full bg-gray-700 hover:bg-gray-600 text-white transition-colors">
          <Settings className="h-5 w-5" />
        </button>

        {/* End Call */}
        <button
          onClick={handleEndCall}
          className="p-3 rounded-full bg-red-600 hover:bg-red-700 text-white transition-colors"
        >
          <PhoneOff className="h-5 w-5" />
        </button>
      </div>
    </motion.div>
  );

  const ConnectionStatus = () => (
    <div className="absolute top-4 right-4 z-20">
      <div className="flex items-center space-x-2 bg-gray-900 bg-opacity-80 backdrop-blur-sm rounded-lg px-3 py-2">
        <div className={`w-2 h-2 rounded-full ${getConnectionQualityColor()}`} />
        <span className="text-white text-sm capitalize">{connectionQuality}</span>
      </div>
    </div>
  );

  return (
    <div className={`relative bg-gray-900 ${isFullscreen ? 'h-screen' : 'h-96'} rounded-lg overflow-hidden`}>
      {/* Connection Status */}
      <ConnectionStatus />

      {/* Remote Video (Main) */}
      <div className="relative w-full h-full">
        {remoteStream ? (
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gray-800">
            <div className="text-center text-white">
              <div className="w-20 h-20 bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl font-semibold">
                  {remoteUser.name.split(' ').map(n => n[0]).join('')}
                </span>
              </div>
              <p className="text-lg font-medium">{remoteUser.name}</p>
              <p className="text-sm text-gray-400">
                {callState === 'connecting' ? 'Connecting...' : 'Camera off'}
              </p>
            </div>
          </div>
        )}

        {/* Local Video (Picture-in-Picture) */}
        <div className="absolute top-4 left-4 w-32 h-24 bg-gray-800 rounded-lg overflow-hidden border-2 border-white shadow-lg">
          {localStream && isVideoEnabled ? (
            <video
              ref={localVideoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover transform scale-x-[-1]"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gray-700">
              <div className="text-center text-white">
                <div className="w-8 h-8 bg-gray-600 rounded-full flex items-center justify-center mx-auto mb-1">
                  <span className="text-xs font-semibold">
                    {userProfile?.firstName?.[0]}{userProfile?.lastName?.[0]}
                  </span>
                </div>
                <p className="text-xs">You</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Call Controls */}
      <CallControls />

      {/* Call State Overlay */}
      <AnimatePresence>
        {callState === 'connecting' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-gray-900 bg-opacity-90 flex items-center justify-center z-30"
          >
            <div className="text-center text-white">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
              <p className="text-lg font-medium">Connecting to {remoteUser.name}...</p>
              <p className="text-sm text-gray-400 mt-2">Please wait while we establish the connection</p>
            </div>
          </motion.div>
        )}

        {callState === 'failed' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-gray-900 bg-opacity-90 flex items-center justify-center z-30"
          >
            <div className="text-center text-white">
              <PhoneOff className="h-12 w-12 text-red-500 mx-auto mb-4" />
              <p className="text-lg font-medium">Connection Failed</p>
              <p className="text-sm text-gray-400 mt-2">Unable to connect to {remoteUser.name}</p>
              <button
                onClick={handleEndCall}
                className="mt-4 btn-primary"
              >
                Close
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default VideoCall;
