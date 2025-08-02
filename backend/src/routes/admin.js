const express = require('express');
const { requireAdmin } = require('../middleware/auth');
const { User, MentorshipSession, Goal } = require('../models');

const router = express.Router();

// Apply admin middleware to all routes
router.use(requireAdmin);

// Get platform statistics
router.get('/stats', async (req, res, next) => {
  try {
    const stats = {
      totalUsers: await User.count(),
      totalMentors: await User.count({ where: { is_mentor: true } }),
      totalSessions: await MentorshipSession.count(),
      totalGoals: await Goal.count()
    };

    res.json({ stats });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
