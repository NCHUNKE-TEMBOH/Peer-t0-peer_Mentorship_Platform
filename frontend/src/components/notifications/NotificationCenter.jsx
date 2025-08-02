import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bell,
  X,
  Calendar,
  MessageCircle,
  Target,
  Star,
  Users,
  Check,
  Trash2,
  Settings
} from 'lucide-react';
import { useRealTime } from '../../contexts/RealTimeContext';

const NotificationCenter = ({ isOpen, onClose }) => {
  const {
    notifications,
    unreadNotificationsCount,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    clearNotifications
  } = useRealTime();

  const [filter, setFilter] = useState('all'); // all, unread, sessions, messages, goals

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'session_reminder':
      case 'session_started':
      case 'session_cancelled':
        return <Calendar className="h-5 w-5 text-blue-500" />;
      case 'message':
        return <MessageCircle className="h-5 w-5 text-green-500" />;
      case 'goal_update':
      case 'goal_completed':
        return <Target className="h-5 w-5 text-purple-500" />;
      case 'rating':
      case 'review':
        return <Star className="h-5 w-5 text-yellow-500" />;
      case 'mentor_request':
      case 'mentee_request':
        return <Users className="h-5 w-5 text-indigo-500" />;
      default:
        return <Bell className="h-5 w-5 text-gray-500" />;
    }
  };

  const getNotificationColor = (type) => {
    switch (type) {
      case 'session_reminder':
      case 'session_started':
        return 'border-l-blue-500 bg-blue-50';
      case 'message':
        return 'border-l-green-500 bg-green-50';
      case 'goal_update':
        return 'border-l-purple-500 bg-purple-50';
      case 'rating':
        return 'border-l-yellow-500 bg-yellow-50';
      case 'mentor_request':
        return 'border-l-indigo-500 bg-indigo-50';
      default:
        return 'border-l-gray-500 bg-gray-50';
    }
  };

  const formatTime = (timestamp) => {
    const now = new Date();
    const notificationTime = new Date(timestamp);
    const diffInMinutes = Math.floor((now - notificationTime) / (1000 * 60));

    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`;
    return `${Math.floor(diffInMinutes / 1440)}d ago`;
  };

  const filteredNotifications = notifications.filter(notification => {
    switch (filter) {
      case 'unread':
        return !notification.read;
      case 'sessions':
        return notification.type.includes('session');
      case 'messages':
        return notification.type === 'message';
      case 'goals':
        return notification.type.includes('goal');
      default:
        return true;
    }
  });

  const NotificationItem = ({ notification }) => (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className={`p-4 border-l-4 ${getNotificationColor(notification.type)} ${
        !notification.read ? 'bg-opacity-100' : 'bg-opacity-50'
      } hover:bg-opacity-75 transition-colors cursor-pointer`}
      onClick={() => !notification.read && markNotificationAsRead(notification.id)}
    >
      <div className="flex items-start space-x-3">
        <div className="flex-shrink-0 mt-1">
          {getNotificationIcon(notification.type)}
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between">
            <p className={`text-sm font-medium ${
              !notification.read ? 'text-gray-900' : 'text-gray-700'
            }`}>
              {notification.title}
            </p>
            {!notification.read && (
              <div className="w-2 h-2 bg-primary-600 rounded-full flex-shrink-0"></div>
            )}
          </div>
          
          <p className={`text-sm mt-1 ${
            !notification.read ? 'text-gray-700' : 'text-gray-500'
          }`}>
            {notification.message}
          </p>
          
          <div className="flex items-center justify-between mt-2">
            <p className="text-xs text-gray-500">
              {formatTime(notification.timestamp)}
            </p>
            
            {notification.fromUserName && (
              <p className="text-xs text-gray-500">
                from {notification.fromUserName}
              </p>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );

  const FilterTabs = () => (
    <div className="flex space-x-1 p-1 bg-gray-100 rounded-lg">
      {[
        { id: 'all', label: 'All', count: notifications.length },
        { id: 'unread', label: 'Unread', count: unreadNotificationsCount },
        { id: 'sessions', label: 'Sessions', count: notifications.filter(n => n.type.includes('session')).length },
        { id: 'messages', label: 'Messages', count: notifications.filter(n => n.type === 'message').length }
      ].map((tab) => (
        <button
          key={tab.id}
          onClick={() => setFilter(tab.id)}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
            filter === tab.id
              ? 'bg-white text-gray-900 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          {tab.label}
          {tab.count > 0 && (
            <span className="ml-1 px-1.5 py-0.5 bg-gray-200 text-gray-600 rounded-full text-xs">
              {tab.count}
            </span>
          )}
        </button>
      ))}
    </div>
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-gray-600 bg-opacity-50 z-40"
            onClick={onClose}
          />

          {/* Notification Panel */}
          <motion.div
            initial={{ x: 400, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 400, opacity: 0 }}
            className="fixed right-0 top-0 bottom-0 w-96 bg-white shadow-xl z-50 flex flex-col"
          >
            {/* Header */}
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-900">
                  Notifications
                </h2>
                <button
                  onClick={onClose}
                  className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <FilterTabs />

              {/* Actions */}
              {notifications.length > 0 && (
                <div className="flex items-center justify-between mt-4">
                  <button
                    onClick={markAllNotificationsAsRead}
                    disabled={unreadNotificationsCount === 0}
                    className="text-sm text-primary-600 hover:text-primary-700 disabled:text-gray-400 disabled:cursor-not-allowed"
                  >
                    <Check className="h-4 w-4 inline mr-1" />
                    Mark all read
                  </button>
                  
                  <div className="flex items-center space-x-2">
                    <button className="p-1 text-gray-400 hover:text-gray-600 rounded">
                      <Settings className="h-4 w-4" />
                    </button>
                    <button
                      onClick={clearNotifications}
                      className="p-1 text-gray-400 hover:text-red-600 rounded"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Notifications List */}
            <div className="flex-1 overflow-y-auto">
              {filteredNotifications.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center p-6">
                  <Bell className="h-12 w-12 text-gray-300 mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    No notifications
                  </h3>
                  <p className="text-gray-500">
                    {filter === 'unread' 
                      ? "You're all caught up!"
                      : "You'll see notifications here when they arrive."
                    }
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-gray-200">
                  <AnimatePresence>
                    {filteredNotifications.map((notification) => (
                      <NotificationItem
                        key={notification.id}
                        notification={notification}
                      />
                    ))}
                  </AnimatePresence>
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default NotificationCenter;
