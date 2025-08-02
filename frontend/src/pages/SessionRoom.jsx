import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MessageCircle,
  Users,
  Clock,
  FileText,
  Settings,
  X,
  Maximize,
  Minimize
} from 'lucide-react';
import VideoCall from '../components/session/VideoCall';
import SessionChat from '../components/session/SessionChat';
import { useAuth } from '../contexts/AuthContext';
import { useRealTime } from '../contexts/RealTimeContext';
import { sessionsAPI } from '../services/api';
import toast from 'react-hot-toast';

const SessionRoom = () => {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const { userProfile } = useAuth();
  const { joinSession, leaveSession, activeSession, sessionParticipants, updateSessionStatus } = useRealTime();

  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [sessionNotes, setSessionNotes] = useState('');
  const [showNotes, setShowNotes] = useState(false);

  useEffect(() => {
    loadSession();
  }, [sessionId]);

  useEffect(() => {
    if (session) {
      joinSession(session);
      updateSessionStatus('in_progress');
    }

    return () => {
      if (session) {
        updateSessionStatus('completed');
        leaveSession();
      }
    };
  }, [session]);

  const loadSession = async () => {
    try {
      setLoading(true);
      const response = await sessionsAPI.getSessionById(sessionId);
      setSession(response.data.session);
    } catch (error) {
      console.error('Failed to load session:', error);
      toast.error('Failed to load session');
      navigate('/sessions');
    } finally {
      setLoading(false);
    }
  };

  const handleLeaveSession = () => {
    if (session) {
      updateSessionStatus('completed');
      leaveSession();
    }
    navigate('/sessions');
  };

  const formatDuration = (start, end) => {
    const duration = Math.round((end - start) / (1000 * 60));
    return `${duration} min`;
  };

  const SessionHeader = () => (
    <div className="bg-white border-b border-gray-200 px-6 py-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">{session?.title}</h1>
            <div className="flex items-center space-x-4 text-sm text-gray-500 mt-1">
              <div className="flex items-center">
                <Users className="h-4 w-4 mr-1" />
                {sessionParticipants.length + 1} participants
              </div>
              <div className="flex items-center">
                <Clock className="h-4 w-4 mr-1" />
                {session && formatDuration(session.scheduledStart, session.scheduledEnd)}
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={() => setShowNotes(!showNotes)}
            className={`p-2 rounded-lg transition-colors ${
              showNotes 
                ? 'bg-primary-100 text-primary-700' 
                : 'text-gray-400 hover:text-gray-600 hover:bg-gray-100'
            }`}
          >
            <FileText className="h-5 w-5" />
          </button>

          <button
            onClick={() => setIsChatOpen(!isChatOpen)}
            className={`p-2 rounded-lg transition-colors relative ${
              isChatOpen 
                ? 'bg-primary-100 text-primary-700' 
                : 'text-gray-400 hover:text-gray-600 hover:bg-gray-100'
            }`}
          >
            <MessageCircle className="h-5 w-5" />
            {/* Message notification badge would go here */}
          </button>

          <button className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
            <Settings className="h-5 w-5" />
          </button>

          <button
            onClick={handleLeaveSession}
            className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );

  const SessionNotes = () => (
    <AnimatePresence>
      {showNotes && (
        <motion.div
          initial={{ x: -300, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: -300, opacity: 0 }}
          className="fixed left-4 top-20 bottom-4 w-80 bg-white rounded-lg shadow-xl border border-gray-200 flex flex-col z-40"
        >
          <div className="flex items-center justify-between p-4 border-b border-gray-200">
            <h3 className="font-semibold text-gray-900">Session Notes</h3>
            <button
              onClick={() => setShowNotes(false)}
              className="p-1 text-gray-400 hover:text-gray-600 rounded"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 p-4">
            <textarea
              value={sessionNotes}
              onChange={(e) => setSessionNotes(e.target.value)}
              placeholder="Take notes during the session..."
              className="w-full h-full resize-none border border-gray-300 rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>

          <div className="p-4 border-t border-gray-200">
            <button className="w-full btn-primary">
              Save Notes
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  const ParticipantsList = () => (
    <div className="bg-white border-l border-gray-200 w-64 flex flex-col">
      <div className="p-4 border-b border-gray-200">
        <h3 className="font-semibold text-gray-900">Participants</h3>
      </div>
      
      <div className="flex-1 p-4 space-y-3">
        {/* Current user */}
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center overflow-hidden">
            {userProfile?.profilePicture ? (
              <img
                src={userProfile.profilePicture}
                alt={userProfile.firstName}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-sm font-medium text-gray-600">
                {userProfile?.firstName?.[0]}{userProfile?.lastName?.[0]}
              </span>
            )}
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium text-gray-900">
              {userProfile?.firstName} {userProfile?.lastName} (You)
            </p>
            <p className="text-xs text-gray-500">
              {session?.userRole === 'mentor' ? 'Mentor' : 'Mentee'}
            </p>
          </div>
          <div className="w-2 h-2 bg-green-500 rounded-full"></div>
        </div>

        {/* Other participants */}
        {sessionParticipants.map((participant) => (
          <div key={participant.userId} className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center overflow-hidden">
              {participant.profilePicture ? (
                <img
                  src={participant.profilePicture}
                  alt={participant.username}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-sm font-medium text-gray-600">
                  {participant.username?.[0]?.toUpperCase()}
                </span>
              )}
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-gray-900">{participant.username}</p>
              <p className="text-xs text-gray-500">Participant</p>
            </div>
            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
          </div>
        ))}
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading session...</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Session Not Found</h1>
          <p className="text-gray-600 mb-6">The session you're looking for doesn't exist or you don't have access to it.</p>
          <button
            onClick={() => navigate('/sessions')}
            className="btn-primary"
          >
            Back to Sessions
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <SessionHeader />
      
      <div className="flex-1 flex">
        {/* Main Content */}
        <div className="flex-1 p-6">
          <VideoCall
            session={session}
            onCallEnd={handleLeaveSession}
            isFullscreen={isFullscreen}
            onToggleFullscreen={() => setIsFullscreen(!isFullscreen)}
          />
        </div>

        {/* Participants Panel */}
        {!isFullscreen && <ParticipantsList />}
      </div>

      {/* Session Notes */}
      <SessionNotes />

      {/* Chat */}
      <SessionChat
        session={session}
        isMinimized={!isChatOpen}
        onToggleMinimize={() => setIsChatOpen(!isChatOpen)}
      />
    </div>
  );
};

export default SessionRoom;
