import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Calendar,
  Clock,
  Video,
  MessageCircle,
  User,
  Plus,
  Filter,
  MoreVertical,
  CheckCircle,
  XCircle,
  AlertCircle
} from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';

const Sessions = () => {
  const [sessions, setSessions] = useState([]);
  const [activeTab, setActiveTab] = useState('upcoming');
  const [loading, setLoading] = useState(false);

  // Mock data - replace with actual API calls
  useEffect(() => {
    setSessions([
      {
        id: 1,
        title: 'React.js Best Practices',
        description: 'Deep dive into React patterns and performance optimization',
        mentor: {
          name: 'Sarah Johnson',
          avatar: null,
          username: 'sarah_dev'
        },
        mentee: {
          name: 'John Doe',
          avatar: null,
          username: 'john_doe'
        },
        scheduledStart: new Date(Date.now() + 2 * 60 * 60 * 1000),
        scheduledEnd: new Date(Date.now() + 3 * 60 * 60 * 1000),
        status: 'scheduled',
        sessionType: 'one_on_one',
        meetingLink: 'https://meet.peerpact.com/session-1',
        userRole: 'mentee'
      },
      {
        id: 2,
        title: 'Career Transition Discussion',
        description: 'Planning the next steps in your career journey',
        mentor: {
          name: 'Michael Chen',
          avatar: null,
          username: 'mike_pm'
        },
        mentee: {
          name: 'John Doe',
          avatar: null,
          username: 'john_doe'
        },
        scheduledStart: new Date(Date.now() + 24 * 60 * 60 * 1000),
        scheduledEnd: new Date(Date.now() + 25 * 60 * 60 * 1000),
        status: 'scheduled',
        sessionType: 'one_on_one',
        meetingLink: 'https://meet.peerpact.com/session-2',
        userRole: 'mentee'
      },
      {
        id: 3,
        title: 'JavaScript Fundamentals',
        description: 'Completed session on JS basics and ES6 features',
        mentor: {
          name: 'John Doe',
          avatar: null,
          username: 'john_doe'
        },
        mentee: {
          name: 'Alice Smith',
          avatar: null,
          username: 'alice_smith'
        },
        scheduledStart: new Date(Date.now() - 24 * 60 * 60 * 1000),
        scheduledEnd: new Date(Date.now() - 23 * 60 * 60 * 1000),
        status: 'completed',
        sessionType: 'one_on_one',
        userRole: 'mentor'
      }
    ]);
  }, []);

  const formatDateTime = (date) => {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    }).format(date);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'scheduled':
        return 'text-blue-600 bg-blue-100';
      case 'in_progress':
        return 'text-green-600 bg-green-100';
      case 'completed':
        return 'text-gray-600 bg-gray-100';
      case 'cancelled':
        return 'text-red-600 bg-red-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'scheduled':
        return <Clock className="h-4 w-4" />;
      case 'in_progress':
        return <Video className="h-4 w-4" />;
      case 'completed':
        return <CheckCircle className="h-4 w-4" />;
      case 'cancelled':
        return <XCircle className="h-4 w-4" />;
      default:
        return <AlertCircle className="h-4 w-4" />;
    }
  };

  const filteredSessions = sessions.filter(session => {
    switch (activeTab) {
      case 'upcoming':
        return session.status === 'scheduled' && session.scheduledStart > new Date();
      case 'completed':
        return session.status === 'completed';
      case 'all':
        return true;
      default:
        return true;
    }
  });

  const SessionCard = ({ session }) => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.01 }}
      className="card hover:shadow-medium transition-all duration-300"
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center space-x-3 mb-2">
            <h3 className="text-lg font-semibold text-gray-900">{session.title}</h3>
            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(session.status)}`}>
              {getStatusIcon(session.status)}
              <span className="ml-1 capitalize">{session.status.replace('_', ' ')}</span>
            </span>
          </div>

          <p className="text-gray-600 text-sm mb-3">{session.description}</p>

          <div className="flex items-center space-x-6 text-sm text-gray-500 mb-4">
            <div className="flex items-center">
              <User className="h-4 w-4 mr-1" />
              {session.userRole === 'mentor' ? (
                <span>Mentee: {session.mentee.name}</span>
              ) : (
                <span>Mentor: {session.mentor.name}</span>
              )}
            </div>
            <div className="flex items-center">
              <Calendar className="h-4 w-4 mr-1" />
              {formatDateTime(session.scheduledStart)}
            </div>
            <div className="flex items-center">
              <Clock className="h-4 w-4 mr-1" />
              {Math.round((session.scheduledEnd - session.scheduledStart) / (1000 * 60))} min
            </div>
          </div>
        </div>

        <button className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100">
          <MoreVertical className="h-5 w-5" />
        </button>
      </div>

      {/* Actions */}
      <div className="flex space-x-3 pt-4 border-t border-gray-200">
        {session.status === 'scheduled' && (
          <>
            <button className="btn-outline flex-1">
              <MessageCircle className="h-4 w-4 mr-2" />
              Message
            </button>
            <Link to={`/sessions/${session.id}`} className="btn-primary flex-1 text-center">
              <Video className="h-4 w-4 mr-2" />
              {session.scheduledStart <= new Date(Date.now() + 15 * 60 * 1000) ? 'Join Now' : 'Join Session'}
            </Link>
          </>
        )}

        {session.status === 'completed' && (
          <>
            <button className="btn-outline flex-1">
              View Notes
            </button>
            <button className="btn-secondary flex-1">
              Leave Review
            </button>
          </>
        )}

        {session.status === 'cancelled' && (
          <button className="btn-outline flex-1">
            Reschedule
          </button>
        )}
      </div>
    </motion.div>
  );

  const tabs = [
    { id: 'upcoming', label: 'Upcoming', count: sessions.filter(s => s.status === 'scheduled' && s.scheduledStart > new Date()).length },
    { id: 'completed', label: 'Completed', count: sessions.filter(s => s.status === 'completed').length },
    { id: 'all', label: 'All Sessions', count: sessions.length }
  ];

  return (
    <DashboardLayout
      title="My Sessions"
      subtitle="Manage your mentorship sessions and meetings"
    >
      <div className="space-y-6">
        {/* Header Actions */}
        <div className="flex items-center justify-between">
          <div className="flex space-x-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${activeTab === tab.id
                  ? 'bg-primary-100 text-primary-700'
                  : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'
                  }`}
              >
                {tab.label}
                <span className="ml-2 px-2 py-0.5 text-xs bg-gray-200 text-gray-600 rounded-full">
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          <div className="flex space-x-3">
            <button className="btn-outline">
              <Filter className="h-4 w-4 mr-2" />
              Filter
            </button>
            <button className="btn-primary">
              <Plus className="h-4 w-4 mr-2" />
              Book Session
            </button>
          </div>
        </div>

        {/* Sessions List */}
        <div className="space-y-4">
          {filteredSessions.length > 0 ? (
            filteredSessions.map((session) => (
              <SessionCard key={session.id} session={session} />
            ))
          ) : (
            <div className="card text-center py-12">
              <Calendar className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                No sessions found
              </h3>
              <p className="text-gray-600 mb-6">
                {activeTab === 'upcoming'
                  ? "You don't have any upcoming sessions. Book a session with a mentor to get started."
                  : "No sessions match your current filter."
                }
              </p>
              {activeTab === 'upcoming' && (
                <button className="btn-primary">
                  <Plus className="h-4 w-4 mr-2" />
                  Book Your First Session
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Sessions;
