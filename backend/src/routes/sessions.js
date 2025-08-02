const express = require('express');
const { body, query, validationResult } = require('express-validator');
const { Op } = require('sequelize');
const { MentorshipSession, User, Goal } = require('../models');
const { ValidationError, NotFoundError, ForbiddenError } = require('../middleware/errorHandler');

const router = express.Router();

// Get user's sessions
router.get('/', [
  query('type').optional().isIn(['mentor', 'mentee', 'all']),
  query('status').optional().isIn(['scheduled', 'in_progress', 'completed', 'cancelled', 'no_show']),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 50 })
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ValidationError('Validation failed', errors.array());
    }

    const {
      type = 'all',
      status,
      page = 1,
      limit = 20
    } = req.query;

    const offset = (page - 1) * limit;
    const where = {};

    // Filter by user role
    if (type === 'mentor') {
      where.mentor_id = req.user.id;
    } else if (type === 'mentee') {
      where.mentee_id = req.user.id;
    } else {
      where[Op.or] = [
        { mentor_id: req.user.id },
        { mentee_id: req.user.id }
      ];
    }

    // Filter by status
    if (status) {
      where.status = status;
    }

    const { count, rows: sessions } = await MentorshipSession.findAndCountAll({
      where,
      include: [
        {
          model: User,
          as: 'mentor',
          attributes: ['id', 'first_name', 'last_name', 'profile_picture', 'username']
        },
        {
          model: User,
          as: 'mentee',
          attributes: ['id', 'first_name', 'last_name', 'profile_picture', 'username']
        }
      ],
      limit: parseInt(limit),
      offset,
      order: [['scheduled_start', 'DESC']]
    });

    res.json({
      sessions: sessions.map(session => ({
        id: session.id,
        title: session.title,
        description: session.description,
        sessionType: session.session_type,
        status: session.status,
        scheduledStart: session.scheduled_start,
        scheduledEnd: session.scheduled_end,
        actualStart: session.actual_start,
        actualEnd: session.actual_end,
        meetingLink: session.meeting_link,
        agenda: session.agenda,
        notes: session.notes,
        isRecurring: session.is_recurring,
        mentor: {
          id: session.mentor.id,
          name: `${session.mentor.first_name} ${session.mentor.last_name}`,
          username: session.mentor.username,
          profilePicture: session.mentor.profile_picture
        },
        mentee: {
          id: session.mentee.id,
          name: `${session.mentee.first_name} ${session.mentee.last_name}`,
          username: session.mentee.username,
          profilePicture: session.mentee.profile_picture
        },
        userRole: session.mentor_id === req.user.id ? 'mentor' : 'mentee'
      })),
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: count,
        pages: Math.ceil(count / limit)
      }
    });

  } catch (error) {
    next(error);
  }
});

// Create new session
router.post('/', [
  body('menteeId').isUUID(),
  body('title').trim().isLength({ min: 5, max: 200 }),
  body('description').optional().trim(),
  body('scheduledStart').isISO8601(),
  body('scheduledEnd').isISO8601(),
  body('sessionType').optional().isIn(['one_on_one', 'group', 'workshop']),
  body('agenda').optional().isArray()
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ValidationError('Validation failed', errors.array());
    }

    const {
      menteeId,
      title,
      description,
      scheduledStart,
      scheduledEnd,
      sessionType = 'one_on_one',
      agenda
    } = req.body;

    // Validate dates
    const startDate = new Date(scheduledStart);
    const endDate = new Date(scheduledEnd);
    
    if (startDate >= endDate) {
      throw new ValidationError('End time must be after start time');
    }

    if (startDate < new Date()) {
      throw new ValidationError('Session cannot be scheduled in the past');
    }

    // Check if mentee exists
    const mentee = await User.findByPk(menteeId);
    if (!mentee) {
      throw new NotFoundError('Mentee not found');
    }

    // Check if user is a mentor
    if (!req.user.is_mentor) {
      throw new ForbiddenError('Only mentors can create sessions');
    }

    // Create session
    const session = await MentorshipSession.create({
      mentor_id: req.user.id,
      mentee_id: menteeId,
      title,
      description,
      session_type: sessionType,
      scheduled_start: startDate,
      scheduled_end: endDate,
      agenda: agenda || [],
      meeting_room_id: require('crypto').randomUUID()
    });

    // Get session with user details
    const createdSession = await MentorshipSession.findByPk(session.id, {
      include: [
        {
          model: User,
          as: 'mentor',
          attributes: ['id', 'first_name', 'last_name', 'profile_picture']
        },
        {
          model: User,
          as: 'mentee',
          attributes: ['id', 'first_name', 'last_name', 'profile_picture']
        }
      ]
    });

    res.status(201).json({
      message: 'Session created successfully',
      session: {
        id: createdSession.id,
        title: createdSession.title,
        description: createdSession.description,
        sessionType: createdSession.session_type,
        status: createdSession.status,
        scheduledStart: createdSession.scheduled_start,
        scheduledEnd: createdSession.scheduled_end,
        meetingRoomId: createdSession.meeting_room_id,
        agenda: createdSession.agenda,
        mentor: {
          id: createdSession.mentor.id,
          name: `${createdSession.mentor.first_name} ${createdSession.mentor.last_name}`,
          profilePicture: createdSession.mentor.profile_picture
        },
        mentee: {
          id: createdSession.mentee.id,
          name: `${createdSession.mentee.first_name} ${createdSession.mentee.last_name}`,
          profilePicture: createdSession.mentee.profile_picture
        }
      }
    });

  } catch (error) {
    next(error);
  }
});

// Get session by ID
router.get('/:sessionId', async (req, res, next) => {
  try {
    const { sessionId } = req.params;

    const session = await MentorshipSession.findByPk(sessionId, {
      include: [
        {
          model: User,
          as: 'mentor',
          attributes: ['id', 'first_name', 'last_name', 'profile_picture', 'username']
        },
        {
          model: User,
          as: 'mentee',
          attributes: ['id', 'first_name', 'last_name', 'profile_picture', 'username']
        }
      ]
    });

    if (!session) {
      throw new NotFoundError('Session not found');
    }

    // Check if user is part of this session
    if (session.mentor_id !== req.user.id && session.mentee_id !== req.user.id) {
      throw new ForbiddenError('Access denied');
    }

    res.json({
      session: {
        id: session.id,
        title: session.title,
        description: session.description,
        sessionType: session.session_type,
        status: session.status,
        scheduledStart: session.scheduled_start,
        scheduledEnd: session.scheduled_end,
        actualStart: session.actual_start,
        actualEnd: session.actual_end,
        meetingLink: session.meeting_link,
        meetingRoomId: session.meeting_room_id,
        agenda: session.agenda,
        notes: session.notes,
        mentorNotes: session.mentor_notes,
        menteeNotes: session.mentee_notes,
        goalsDiscussed: session.goals_discussed,
        actionItems: session.action_items,
        resourcesShared: session.resources_shared,
        isRecurring: session.is_recurring,
        mentor: {
          id: session.mentor.id,
          name: `${session.mentor.first_name} ${session.mentor.last_name}`,
          username: session.mentor.username,
          profilePicture: session.mentor.profile_picture
        },
        mentee: {
          id: session.mentee.id,
          name: `${session.mentee.first_name} ${session.mentee.last_name}`,
          username: session.mentee.username,
          profilePicture: session.mentee.profile_picture
        },
        userRole: session.mentor_id === req.user.id ? 'mentor' : 'mentee',
        canStart: session.canStart(),
        duration: session.getDuration()
      }
    });

  } catch (error) {
    next(error);
  }
});

module.exports = router;
