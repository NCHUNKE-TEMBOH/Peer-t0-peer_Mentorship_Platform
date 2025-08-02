import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Target,
  Plus,
  Calendar,
  TrendingUp,
  CheckCircle,
  Clock,
  Flag,
  MoreVertical,
  Edit,
  Trash2
} from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';

const Goals = () => {
  const [goals, setGoals] = useState([]);
  const [activeTab, setActiveTab] = useState('active');

  // Mock data - replace with actual API calls
  useEffect(() => {
    setGoals([
      {
        id: 1,
        title: 'Learn TypeScript',
        description: 'Master TypeScript fundamentals and advanced concepts for better code quality',
        category: 'skill_development',
        priority: 'high',
        status: 'in_progress',
        progressPercentage: 75,
        targetDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        createdAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000),
        milestones: [
          { id: 1, title: 'Complete TypeScript basics course', completed: true },
          { id: 2, title: 'Build a TypeScript project', completed: true },
          { id: 3, title: 'Learn advanced types', completed: false },
          { id: 4, title: 'Contribute to open source TS project', completed: false }
        ]
      },
      {
        id: 2,
        title: 'Build Portfolio Website',
        description: 'Create a professional portfolio website to showcase my projects and skills',
        category: 'project',
        priority: 'medium',
        status: 'in_progress',
        progressPercentage: 40,
        targetDate: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
        createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
        milestones: [
          { id: 1, title: 'Design wireframes', completed: true },
          { id: 2, title: 'Set up development environment', completed: true },
          { id: 3, title: 'Implement responsive design', completed: false },
          { id: 4, title: 'Add project showcase', completed: false },
          { id: 5, title: 'Deploy to production', completed: false }
        ]
      },
      {
        id: 3,
        title: 'Get AWS Certification',
        description: 'Obtain AWS Solutions Architect Associate certification',
        category: 'education',
        priority: 'high',
        status: 'not_started',
        progressPercentage: 0,
        targetDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
        createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        milestones: [
          { id: 1, title: 'Study AWS fundamentals', completed: false },
          { id: 2, title: 'Complete practice exams', completed: false },
          { id: 3, title: 'Schedule certification exam', completed: false },
          { id: 4, title: 'Pass certification exam', completed: false }
        ]
      }
    ]);
  }, []);

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high':
        return 'text-red-600 bg-red-100';
      case 'medium':
        return 'text-yellow-600 bg-yellow-100';
      case 'low':
        return 'text-green-600 bg-green-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  const getCategoryColor = (category) => {
    switch (category) {
      case 'skill_development':
        return 'text-blue-600 bg-blue-100';
      case 'project':
        return 'text-purple-600 bg-purple-100';
      case 'education':
        return 'text-indigo-600 bg-indigo-100';
      case 'career':
        return 'text-green-600 bg-green-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  const formatDate = (date) => {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    }).format(date);
  };

  const filteredGoals = goals.filter(goal => {
    switch (activeTab) {
      case 'active':
        return goal.status === 'in_progress' || goal.status === 'not_started';
      case 'completed':
        return goal.status === 'completed';
      case 'all':
        return true;
      default:
        return true;
    }
  });

  const GoalCard = ({ goal }) => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.01 }}
      className="card hover:shadow-medium transition-all duration-300"
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <div className="flex items-center space-x-3 mb-2">
            <h3 className="text-lg font-semibold text-gray-900">{goal.title}</h3>
            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getPriorityColor(goal.priority)}`}>
              <Flag className="h-3 w-3 mr-1" />
              {goal.priority}
            </span>
          </div>
          
          <p className="text-gray-600 text-sm mb-3">{goal.description}</p>
          
          <div className="flex items-center space-x-4 text-sm text-gray-500 mb-4">
            <span className={`inline-flex items-center px-2 py-1 rounded-md text-xs font-medium ${getCategoryColor(goal.category)}`}>
              {goal.category.replace('_', ' ')}
            </span>
            <div className="flex items-center">
              <Calendar className="h-4 w-4 mr-1" />
              Due: {formatDate(goal.targetDate)}
            </div>
            <div className="flex items-center">
              <Clock className="h-4 w-4 mr-1" />
              Created: {formatDate(goal.createdAt)}
            </div>
          </div>
        </div>
        
        <button className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100">
          <MoreVertical className="h-5 w-5" />
        </button>
      </div>
      
      {/* Progress */}
      <div className="mb-4">
        <div className="flex justify-between text-sm text-gray-600 mb-2">
          <span>Progress</span>
          <span>{goal.progressPercentage}%</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${goal.progressPercentage}%` }}
            transition={{ duration: 1, delay: 0.2 }}
            className="bg-secondary-500 h-2 rounded-full"
          />
        </div>
      </div>
      
      {/* Milestones */}
      <div className="mb-4">
        <h4 className="text-sm font-medium text-gray-900 mb-2">Milestones</h4>
        <div className="space-y-2">
          {goal.milestones.slice(0, 3).map((milestone) => (
            <div key={milestone.id} className="flex items-center space-x-2">
              <CheckCircle className={`h-4 w-4 ${milestone.completed ? 'text-green-500' : 'text-gray-300'}`} />
              <span className={`text-sm ${milestone.completed ? 'text-gray-900 line-through' : 'text-gray-600'}`}>
                {milestone.title}
              </span>
            </div>
          ))}
          {goal.milestones.length > 3 && (
            <p className="text-xs text-gray-500 ml-6">
              +{goal.milestones.length - 3} more milestones
            </p>
          )}
        </div>
      </div>
      
      {/* Actions */}
      <div className="flex space-x-3 pt-4 border-t border-gray-200">
        <button className="btn-outline flex-1">
          <Edit className="h-4 w-4 mr-2" />
          Edit
        </button>
        <button className="btn-primary flex-1">
          <TrendingUp className="h-4 w-4 mr-2" />
          Update Progress
        </button>
      </div>
    </motion.div>
  );

  const tabs = [
    { id: 'active', label: 'Active Goals', count: goals.filter(g => g.status === 'in_progress' || g.status === 'not_started').length },
    { id: 'completed', label: 'Completed', count: goals.filter(g => g.status === 'completed').length },
    { id: 'all', label: 'All Goals', count: goals.length }
  ];

  return (
    <DashboardLayout
      title="My Goals"
      subtitle="Track your progress and achieve your objectives"
    >
      <div className="space-y-6">
        {/* Header Actions */}
        <div className="flex items-center justify-between">
          <div className="flex space-x-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                  activeTab === tab.id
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
          
          <button className="btn-primary">
            <Plus className="h-4 w-4 mr-2" />
            Create Goal
          </button>
        </div>

        {/* Goals Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredGoals.length > 0 ? (
            filteredGoals.map((goal) => (
              <GoalCard key={goal.id} goal={goal} />
            ))
          ) : (
            <div className="lg:col-span-2">
              <div className="card text-center py-12">
                <Target className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  No goals found
                </h3>
                <p className="text-gray-600 mb-6">
                  {activeTab === 'active' 
                    ? "You don't have any active goals. Create your first goal to start tracking your progress."
                    : "No goals match your current filter."
                  }
                </p>
                {activeTab === 'active' && (
                  <button className="btn-primary">
                    <Plus className="h-4 w-4 mr-2" />
                    Create Your First Goal
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Goals;
