import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      localStorage.removeItem('authToken');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Helper function to set auth token
export const setAuthToken = (token) => {
  if (token) {
    localStorage.setItem('authToken', token);
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  } else {
    localStorage.removeItem('authToken');
    delete api.defaults.headers.common['Authorization'];
  }
};

// Auth API
export const authAPI = {
  register: (userData, token) => {
    return api.post('/auth/register', userData, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },
  
  login: (credentials, token) => {
    return api.post('/auth/login', credentials, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },
  
  completeOnboarding: (onboardingData, token) => {
    return api.post('/auth/onboarding/complete', onboardingData, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },
  
  verifyEmail: (verificationData, token) => {
    return api.post('/auth/verify-email', verificationData, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },
  
  logout: () => {
    return api.post('/auth/logout');
  }
};

// User API
export const userAPI = {
  getProfile: () => api.get('/users/profile'),
  
  updateProfile: (profileData) => api.put('/users/profile', profileData),
  
  getUserById: (userId) => api.get(`/users/${userId}`),
  
  searchUsers: (params) => api.get('/users', { params }),
  
  getMySkills: () => api.get('/skills/my-skills'),
  
  addSkill: (skillData) => api.post('/skills/my-skills', skillData),
  
  updateSkill: (skillId, skillData) => api.put(`/skills/my-skills/${skillId}`, skillData),
  
  removeSkill: (skillId) => api.delete(`/skills/my-skills/${skillId}`)
};

// Skills API
export const skillsAPI = {
  getAllSkills: (params) => api.get('/skills', { params }),
  
  getSkillsByCategory: () => api.get('/skills/categories'),
  
  getMentorsForSkill: (skillId, params) => api.get(`/skills/${skillId}/mentors`, { params })
};

// Sessions API
export const sessionsAPI = {
  getSessions: (params) => api.get('/sessions', { params }),
  
  createSession: (sessionData) => api.post('/sessions', sessionData),
  
  getSessionById: (sessionId) => api.get(`/sessions/${sessionId}`),
  
  updateSession: (sessionId, sessionData) => api.put(`/sessions/${sessionId}`, sessionData),
  
  cancelSession: (sessionId) => api.patch(`/sessions/${sessionId}/cancel`),
  
  startSession: (sessionId) => api.patch(`/sessions/${sessionId}/start`),
  
  endSession: (sessionId, sessionData) => api.patch(`/sessions/${sessionId}/end`, sessionData)
};

// Goals API
export const goalsAPI = {
  getGoals: (params) => api.get('/goals', { params }),
  
  createGoal: (goalData) => api.post('/goals', goalData),
  
  getGoalById: (goalId) => api.get(`/goals/${goalId}`),
  
  updateGoal: (goalId, goalData) => api.put(`/goals/${goalId}`, goalData),
  
  deleteGoal: (goalId) => api.delete(`/goals/${goalId}`),
  
  updateProgress: (goalId, progressData) => api.patch(`/goals/${goalId}/progress`, progressData),
  
  addMilestone: (goalId, milestoneData) => api.post(`/goals/${goalId}/milestones`, milestoneData)
};

// Messages API
export const messagesAPI = {
  getConversations: (params) => api.get('/messages/conversations', { params }),
  
  getMessages: (conversationId, params) => api.get(`/messages/conversations/${conversationId}/messages`, { params }),
  
  sendMessage: (conversationId, messageData) => api.post(`/messages/conversations/${conversationId}/messages`, messageData),
  
  markAsRead: (conversationId) => api.patch(`/messages/conversations/${conversationId}/read`)
};

// Ratings API
export const ratingsAPI = {
  getUserRatings: (userId, params) => api.get(`/ratings/user/${userId}`, { params }),
  
  createRating: (ratingData) => api.post('/ratings', ratingData),
  
  updateRating: (ratingId, ratingData) => api.put(`/ratings/${ratingId}`, ratingData),
  
  markRatingHelpful: (ratingId, isHelpful) => api.patch(`/ratings/${ratingId}/helpful`, { isHelpful })
};

// Admin API
export const adminAPI = {
  getStats: () => api.get('/admin/stats'),
  
  getUsers: (params) => api.get('/admin/users', { params }),
  
  updateUser: (userId, userData) => api.put(`/admin/users/${userId}`, userData),
  
  deactivateUser: (userId) => api.patch(`/admin/users/${userId}/deactivate`),
  
  getSessions: (params) => api.get('/admin/sessions', { params }),
  
  getReports: (params) => api.get('/admin/reports', { params })
};

export default api;
