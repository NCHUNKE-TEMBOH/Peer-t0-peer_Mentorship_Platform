const express = require('express');
const { body, query, validationResult } = require('express-validator');
const { Goal, GoalUpdate, User } = require('../models');
const { ValidationError, NotFoundError, ForbiddenError } = require('../middleware/errorHandler');

const router = express.Router();

// Get user's goals
router.get('/', async (req, res, next) => {
  try {
    const goals = await Goal.findAll({
      where: { user_id: req.user.id },
      include: [
        {
          model: User,
          as: 'mentor',
          attributes: ['id', 'first_name', 'last_name', 'profile_picture'],
          required: false
        }
      ],
      order: [['created_at', 'DESC']]
    });

    res.json({
      goals: goals.map(goal => ({
        id: goal.id,
        title: goal.title,
        description: goal.description,
        category: goal.category,
        priority: goal.priority,
        status: goal.status,
        targetDate: goal.target_date,
        completedDate: goal.completed_date,
        progressPercentage: goal.progress_percentage,
        milestones: goal.milestones,
        tags: goal.tags,
        isPublic: goal.is_public,
        mentor: goal.mentor ? {
          id: goal.mentor.id,
          name: `${goal.mentor.first_name} ${goal.mentor.last_name}`,
          profilePicture: goal.mentor.profile_picture
        } : null,
        createdAt: goal.created_at
      }))
    });

  } catch (error) {
    next(error);
  }
});

// Create new goal
router.post('/', [
  body('title').trim().isLength({ min: 5, max: 200 }),
  body('description').optional().trim(),
  body('category').isIn(['career', 'skill_development', 'project', 'networking', 'personal_growth', 'education', 'other']),
  body('priority').optional().isIn(['low', 'medium', 'high', 'urgent']),
  body('targetDate').optional().isISO8601(),
  body('mentorId').optional().isUUID()
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ValidationError('Validation failed', errors.array());
    }

    const goal = await Goal.create({
      user_id: req.user.id,
      ...req.body,
      target_date: req.body.targetDate,
      mentor_id: req.body.mentorId
    });

    res.status(201).json({
      message: 'Goal created successfully',
      goal: {
        id: goal.id,
        title: goal.title,
        category: goal.category,
        status: goal.status
      }
    });

  } catch (error) {
    next(error);
  }
});

module.exports = router;
