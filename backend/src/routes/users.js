const express = require('express');
const { body, query, validationResult } = require('express-validator');
const { Op } = require('sequelize');
const { User, UserSkill, Skill, MentorshipSession, Goal, Rating } = require('../models');
const { ValidationError, NotFoundError, ForbiddenError } = require('../middleware/errorHandler');

const router = express.Router();

// Get current user profile
router.get('/profile', async (req, res, next) => {
  try {
    const user = await User.findByPk(req.user.id, {
      include: [
        {
          model: UserSkill,
          as: 'userSkills',
          include: [
            {
              model: Skill,
              as: 'skill',
              attributes: ['id', 'name', 'category']
            }
          ]
        }
      ],
      attributes: { exclude: ['firebase_uid', 'created_at', 'updated_at'] }
    });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    res.json({
      user: {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        username: user.username,
        profilePicture: user.profile_picture,
        bio: user.bio,
        location: user.location,
        timezone: user.timezone,
        linkedinProfile: user.linkedin_profile,
        githubProfile: user.github_profile,
        portfolioUrl: user.portfolio_url,
        phoneNumber: user.phone_number,
        isMentor: user.is_mentor,
        isMentee: user.is_mentee,
        isVerified: user.is_verified,
        mentorRating: user.mentor_rating,
        totalMentorSessions: user.total_mentor_sessions,
        totalMenteeSessions: user.total_mentee_sessions,
        points: user.points,
        onboardingCompleted: user.onboarding_completed,
        notificationPreferences: user.notification_preferences,
        lastActive: user.last_active,
        skills: user.userSkills?.map(us => ({
          id: us.skill.id,
          name: us.skill.name,
          category: us.skill.category,
          proficiencyLevel: us.proficiency_level,
          canMentor: us.can_mentor,
          wantsMentorship: us.wants_mentorship,
          yearsExperience: us.years_experience,
          certifications: us.certifications
        })) || []
      }
    });

  } catch (error) {
    next(error);
  }
});

// Update user profile
router.put('/profile', [
  body('firstName').optional().trim().isLength({ min: 2, max: 50 }),
  body('lastName').optional().trim().isLength({ min: 2, max: 50 }),
  body('bio').optional().isLength({ max: 500 }),
  body('location').optional().trim().isLength({ max: 100 }),
  body('timezone').optional().trim(),
  body('linkedinProfile').optional().isURL(),
  body('githubProfile').optional().isURL(),
  body('portfolioUrl').optional().isURL(),
  body('phoneNumber').optional().trim()
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ValidationError('Validation failed', errors.array());
    }

    const updateData = {};
    
    if (req.body.firstName) updateData.first_name = req.body.firstName;
    if (req.body.lastName) updateData.last_name = req.body.lastName;
    if (req.body.bio !== undefined) updateData.bio = req.body.bio;
    if (req.body.location !== undefined) updateData.location = req.body.location;
    if (req.body.timezone !== undefined) updateData.timezone = req.body.timezone;
    if (req.body.linkedinProfile !== undefined) updateData.linkedin_profile = req.body.linkedinProfile;
    if (req.body.githubProfile !== undefined) updateData.github_profile = req.body.githubProfile;
    if (req.body.portfolioUrl !== undefined) updateData.portfolio_url = req.body.portfolioUrl;
    if (req.body.phoneNumber !== undefined) updateData.phone_number = req.body.phoneNumber;
    if (req.body.isMentor !== undefined) updateData.is_mentor = req.body.isMentor;
    if (req.body.isMentee !== undefined) updateData.is_mentee = req.body.isMentee;

    await req.user.update(updateData);

    res.json({
      message: 'Profile updated successfully',
      user: {
        id: req.user.id,
        firstName: req.user.first_name,
        lastName: req.user.last_name,
        bio: req.user.bio,
        location: req.user.location
      }
    });

  } catch (error) {
    next(error);
  }
});

// Get user by ID
router.get('/:userId', async (req, res, next) => {
  try {
    const { userId } = req.params;

    const user = await User.findByPk(userId, {
      include: [
        {
          model: UserSkill,
          as: 'userSkills',
          where: { can_mentor: true },
          required: false,
          include: [
            {
              model: Skill,
              as: 'skill',
              attributes: ['id', 'name', 'category']
            }
          ]
        },
        {
          model: Rating,
          as: 'receivedRatings',
          where: { is_public: true },
          required: false,
          limit: 5,
          order: [['created_at', 'DESC']],
          include: [
            {
              model: User,
              as: 'rater',
              attributes: ['id', 'first_name', 'last_name', 'profile_picture']
            }
          ]
        }
      ],
      attributes: [
        'id', 'first_name', 'last_name', 'username', 'profile_picture',
        'bio', 'location', 'is_mentor', 'is_verified', 'mentor_rating',
        'total_mentor_sessions', 'points', 'created_at'
      ]
    });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    res.json({
      user: {
        id: user.id,
        firstName: user.first_name,
        lastName: user.last_name,
        username: user.username,
        profilePicture: user.profile_picture,
        bio: user.bio,
        location: user.location,
        isMentor: user.is_mentor,
        isVerified: user.is_verified,
        mentorRating: user.mentor_rating,
        totalMentorSessions: user.total_mentor_sessions,
        points: user.points,
        memberSince: user.created_at,
        skills: user.userSkills?.map(us => ({
          id: us.skill.id,
          name: us.skill.name,
          category: us.skill.category,
          proficiencyLevel: us.proficiency_level,
          yearsExperience: us.years_experience
        })) || [],
        recentReviews: user.receivedRatings?.map(rating => ({
          id: rating.id,
          rating: rating.rating,
          review: rating.review,
          createdAt: rating.created_at,
          rater: rating.rater ? {
            id: rating.rater.id,
            name: `${rating.rater.first_name} ${rating.rater.last_name}`,
            profilePicture: rating.rater.profile_picture
          } : null
        })) || []
      }
    });

  } catch (error) {
    next(error);
  }
});

// Search users/mentors
router.get('/', [
  query('search').optional().trim(),
  query('skills').optional(),
  query('location').optional().trim(),
  query('isMentor').optional().isBoolean(),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 50 })
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ValidationError('Validation failed', errors.array());
    }

    const {
      search,
      skills,
      location,
      isMentor,
      page = 1,
      limit = 20
    } = req.query;

    const offset = (page - 1) * limit;
    const where = { is_active: true };
    const include = [];

    // Filter by mentor status
    if (isMentor === 'true') {
      where.is_mentor = true;
    }

    // Search by name or username
    if (search) {
      where[Op.or] = [
        { first_name: { [Op.iLike]: `%${search}%` } },
        { last_name: { [Op.iLike]: `%${search}%` } },
        { username: { [Op.iLike]: `%${search}%` } }
      ];
    }

    // Filter by location
    if (location) {
      where.location = { [Op.iLike]: `%${location}%` };
    }

    // Filter by skills
    if (skills) {
      const skillIds = skills.split(',');
      include.push({
        model: UserSkill,
        as: 'userSkills',
        where: {
          skill_id: { [Op.in]: skillIds },
          can_mentor: true
        },
        include: [
          {
            model: Skill,
            as: 'skill',
            attributes: ['id', 'name', 'category']
          }
        ]
      });
    } else {
      include.push({
        model: UserSkill,
        as: 'userSkills',
        where: { can_mentor: true },
        required: false,
        include: [
          {
            model: Skill,
            as: 'skill',
            attributes: ['id', 'name', 'category']
          }
        ]
      });
    }

    const { count, rows: users } = await User.findAndCountAll({
      where,
      include,
      attributes: [
        'id', 'first_name', 'last_name', 'username', 'profile_picture',
        'bio', 'location', 'is_mentor', 'is_verified', 'mentor_rating',
        'total_mentor_sessions', 'points'
      ],
      limit: parseInt(limit),
      offset,
      order: [['mentor_rating', 'DESC'], ['total_mentor_sessions', 'DESC']]
    });

    res.json({
      users: users.map(user => ({
        id: user.id,
        firstName: user.first_name,
        lastName: user.last_name,
        username: user.username,
        profilePicture: user.profile_picture,
        bio: user.bio,
        location: user.location,
        isMentor: user.is_mentor,
        isVerified: user.is_verified,
        mentorRating: user.mentor_rating,
        totalMentorSessions: user.total_mentor_sessions,
        points: user.points,
        skills: user.userSkills?.map(us => ({
          id: us.skill.id,
          name: us.skill.name,
          category: us.skill.category,
          proficiencyLevel: us.proficiency_level
        })) || []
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

module.exports = router;
