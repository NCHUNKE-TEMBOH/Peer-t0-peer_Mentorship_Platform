import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Calendar,
  Clock,
  Target,
  TrendingUp,
  Users,
  Star,
  Video,
  MessageCircle,
  Plus,
  ArrowRight
} from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';
import { useAuth } from '../contexts/AuthContext';

const Dashboard = () => {
  const { userProfile } = useAuth();
  const [upcomingSessions, setUpcomingSessions] = useState([]);
  const [recentGoals, setRecentGoals] = useState([]);
  const [stats, setStats] = useState({
    totalSessions: 0,
    completedGoals: 0,
    mentorRating: 0,
    points: 0
  });

  // Mock data - replace with actual API calls
  useEffect(() => {
    // Simulate API calls
    setUpcomingSessions([
      {
        id: 1,
        title: 'React.js Best Practices',
        mentor: 'Sarah Johnson',
        mentorAvatar: null,
        scheduledStart: new Date(Date.now() + 2 * 60 * 60 * 1000), // 2 hours from now
        duration: 60,
        type: 'one_on_one'
      },
      {
        id: 2,
        title: 'Career Transition Discussion',
        mentor: 'Michael Chen',
        mentorAvatar: null,
        scheduledStart: new Date(Date.now() + 24 * 60 * 60 * 1000), // Tomorrow
        duration: 45,
        type: 'one_on_one'
      }
    ]);

    setRecentGoals([
      {
        id: 1,
        title: 'Learn TypeScript',
        progress: 75,
        targetDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        category: 'skill_development'
      },
      {
        id: 2,
        title: 'Build Portfolio Website',
        progress: 40,
        targetDate: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
        category: 'project'
      }
    ]);

    setStats({
      totalSessions: userProfile?.totalMenteeSessions || 0,
      completedGoals: 3,
      mentorRating: userProfile?.mentorRating || 0,
      points: userProfile?.points || 0
    });
  }, [userProfile]);

  const formatTime = (date) => {
    return new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    }).format(date);
  };

  const formatDate = (date) => {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    if (date.toDateString() === today.toDateString()) {
      return 'Today';
    } else if (date.toDateString() === tomorrow.toDateString()) {
      return 'Tomorrow';
    } else {
      return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric'
      }).format(date);
    }
  };

  const StatCard = ({ icon: Icon, title, value, subtitle, color = 'primary' }) => (
    <motion.div
      whileHover={{ scale: 1.02 }}
      className="card"
    >
      <div className="flex items-center">
        <div className={`p-3 rounded-lg bg-${color}-100`}>
          <Icon className={`h-6 w-6 text-${color}-600`} />
        </div>
        <div className="ml-4">
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
          {subtitle && <p className="text-xs text-gray-500">{subtitle}</p>}
        </div>
      </div>
    </motion.div>
  );

  const SessionCard = ({ session }) => (
    <motion.div
      whileHover={{ scale: 1.02 }}
      className="card hover:shadow-medium transition-shadow cursor-pointer"
    >
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-gray-900">{session.title}</h3>
          <p className="text-sm text-gray-600 mt-1">with {session.mentor}</p>
          <div className="flex items-center mt-2 space-x-4">
            <div className="flex items-center text-sm text-gray-500">
              <Calendar className="h-4 w-4 mr-1" />
              {formatDate(session.scheduledStart)}
            </div>
            <div className="flex items-center text-sm text-gray-500">
              <Clock className="h-4 w-4 mr-1" />
              {formatTime(session.scheduledStart)} ({session.duration}m)
            </div>
          </div>
        </div>
        <div className="flex space-x-2">
          <button className="btn-outline">
            <MessageCircle className="h-4 w-4 mr-2" />
            Chat
          </button>
          <button className="btn-primary">
            <Video className="h-4 w-4 mr-2" />
            Join
          </button>
        </div>
      </div>
    </motion.div>
  );

  const GoalCard = ({ goal }) => (
    <motion.div
      whileHover={{ scale: 1.02 }}
      className="card hover:shadow-medium transition-shadow cursor-pointer"
    >
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-lg font-semibold text-gray-900">{goal.title}</h3>
        <span className="badge-primary">{goal.category.replace('_', ' ')}</span>
      </div>
      
      <div className="mb-3">
        <div className="flex justify-between text-sm text-gray-600 mb-1">
          <span>Progress</span>
          <span>{goal.progress}%</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${goal.progress}%` }}
            transition={{ duration: 1, delay: 0.2 }}
            className="bg-secondary-500 h-2 rounded-full"
          />
        </div>
      </div>
      
      <div className="flex items-center justify-between text-sm text-gray-500">
        <span>Due: {formatDate(goal.targetDate)}</span>
        <ArrowRight className="h-4 w-4" />
      </div>
    </motion.div>
  );

  return (
    <DashboardLayout
      title={`Welcome back, ${userProfile?.firstName}!`}
      subtitle="Here's what's happening with your mentorship journey"
    >
      <div className="space-y-6">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard
            icon={Calendar}
            title="Total Sessions"
            value={stats.totalSessions}
            subtitle="This month"
            color="primary"
          />
          <StatCard
            icon={Target}
            title="Goals Completed"
            value={stats.completedGoals}
            subtitle="This quarter"
            color="secondary"
          />
          <StatCard
            icon={Star}
            title="Rating"
            value={stats.mentorRating.toFixed(1)}
            subtitle="Average rating"
            color="accent"
          />
          <StatCard
            icon={TrendingUp}
            title="Points"
            value={stats.points}
            subtitle="Total earned"
            color="primary"
          />
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Upcoming Sessions */}
          <div className="lg:col-span-2">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-display font-semibold text-gray-900">
                Upcoming Sessions
              </h2>
              <button className="btn-outline">
                <Plus className="h-4 w-4 mr-2" />
                Book Session
              </button>
            </div>
            
            <div className="space-y-4">
              {upcomingSessions.length > 0 ? (
                upcomingSessions.map((session) => (
                  <SessionCard key={session.id} session={session} />
                ))
              ) : (
                <div className="card text-center py-8">
                  <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    No upcoming sessions
                  </h3>
                  <p className="text-gray-600 mb-4">
                    Book a session with a mentor to get started
                  </p>
                  <button className="btn-primary">
                    Find Mentors
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Goals Progress */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-display font-semibold text-gray-900">
                Active Goals
              </h2>
              <button className="btn-ghost">
                <Plus className="h-4 w-4 mr-2" />
                Add Goal
              </button>
            </div>
            
            <div className="space-y-4">
              {recentGoals.length > 0 ? (
                recentGoals.map((goal) => (
                  <GoalCard key={goal.id} goal={goal} />
                ))
              ) : (
                <div className="card text-center py-8">
                  <Target className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    No active goals
                  </h3>
                  <p className="text-gray-600 mb-4">
                    Set goals to track your progress
                  </p>
                  <button className="btn-primary">
                    Create Goal
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Dashboard;
