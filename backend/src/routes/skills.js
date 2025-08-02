const express = require('express');
const { body, query, validationResult } = require('express-validator');
const { Op } = require('sequelize');
const { Skill, UserSkill, User } = require('../models');
const { ValidationError, NotFoundError, ConflictError } = require('../middleware/errorHandler');

const router = express.Router();

// Get all skills
router.get('/', [
  query('category').optional().isIn(['programming', 'design', 'marketing', 'business', 'data_science', 'product_management', 'leadership', 'communication', 'finance', 'other']),
  query('search').optional().trim(),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 })
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ValidationError('Validation failed', errors.array());
    }

    const {
      category,
      search,
      page = 1,
      limit = 50
    } = req.query;

    const offset = (page - 1) * limit;
    const where = { is_active: true };

    // Filter by category
    if (category) {
      where.category = category;
    }

    // Search by name
    if (search) {
      where.name = { [Op.iLike]: `%${search}%` };
    }

    const { count, rows: skills } = await Skill.findAndCountAll({
      where,
      attributes: ['id', 'name', 'category', 'description'],
      limit: parseInt(limit),
      offset,
      order: [['name', 'ASC']]
    });

    res.json({
      skills,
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

// Get skills by category
router.get('/categories', async (req, res, next) => {
  try {
    const skillsByCategory = await Skill.findAll({
      where: { is_active: true },
      attributes: ['id', 'name', 'category', 'description'],
      order: [['category', 'ASC'], ['name', 'ASC']]
    });

    const categorized = skillsByCategory.reduce((acc, skill) => {
      if (!acc[skill.category]) {
        acc[skill.category] = [];
      }
      acc[skill.category].push({
        id: skill.id,
        name: skill.name,
        description: skill.description
      });
      return acc;
    }, {});

    res.json({ skillsByCategory: categorized });

  } catch (error) {
    next(error);
  }
});

// Get user's skills
router.get('/my-skills', async (req, res, next) => {
  try {
    const userSkills = await UserSkill.findAll({
      where: { user_id: req.user.id },
      include: [
        {
          model: Skill,
          as: 'skill',
          attributes: ['id', 'name', 'category', 'description']
        }
      ],
      order: [['created_at', 'DESC']]
    });

    const skills = userSkills.map(us => ({
      id: us.skill.id,
      name: us.skill.name,
      category: us.skill.category,
      description: us.skill.description,
      proficiencyLevel: us.proficiency_level,
      canMentor: us.can_mentor,
      wantsMentorship: us.wants_mentorship,
      yearsExperience: us.years_experience,
      certifications: us.certifications,
      addedAt: us.created_at
    }));

    res.json({ skills });

  } catch (error) {
    next(error);
  }
});

// Add skill to user profile
router.post('/my-skills', [
  body('skillId').isUUID(),
  body('proficiencyLevel').isIn(['beginner', 'intermediate', 'advanced', 'expert']),
  body('canMentor').isBoolean(),
  body('wantsMentorship').isBoolean(),
  body('yearsExperience').optional().isInt({ min: 0, max: 50 }),
  body('certifications').optional().isArray()
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ValidationError('Validation failed', errors.array());
    }

    const {
      skillId,
      proficiencyLevel,
      canMentor,
      wantsMentorship,
      yearsExperience,
      certifications
    } = req.body;

    // Check if skill exists
    const skill = await Skill.findByPk(skillId);
    if (!skill) {
      throw new NotFoundError('Skill not found');
    }

    // Check if user already has this skill
    const existingUserSkill = await UserSkill.findOne({
      where: {
        user_id: req.user.id,
        skill_id: skillId
      }
    });

    if (existingUserSkill) {
      throw new ConflictError('Skill already added to your profile');
    }

    // Create user skill
    const userSkill = await UserSkill.create({
      user_id: req.user.id,
      skill_id: skillId,
      proficiency_level: proficiencyLevel,
      can_mentor: canMentor,
      wants_mentorship: wantsMentorship,
      years_experience: yearsExperience,
      certifications: certifications || []
    });

    // Get the created skill with skill details
    const createdUserSkill = await UserSkill.findByPk(userSkill.id, {
      include: [
        {
          model: Skill,
          as: 'skill',
          attributes: ['id', 'name', 'category', 'description']
        }
      ]
    });

    res.status(201).json({
      message: 'Skill added successfully',
      skill: {
        id: createdUserSkill.skill.id,
        name: createdUserSkill.skill.name,
        category: createdUserSkill.skill.category,
        description: createdUserSkill.skill.description,
        proficiencyLevel: createdUserSkill.proficiency_level,
        canMentor: createdUserSkill.can_mentor,
        wantsMentorship: createdUserSkill.wants_mentorship,
        yearsExperience: createdUserSkill.years_experience,
        certifications: createdUserSkill.certifications
      }
    });

  } catch (error) {
    next(error);
  }
});

// Update user skill
router.put('/my-skills/:skillId', [
  body('proficiencyLevel').optional().isIn(['beginner', 'intermediate', 'advanced', 'expert']),
  body('canMentor').optional().isBoolean(),
  body('wantsMentorship').optional().isBoolean(),
  body('yearsExperience').optional().isInt({ min: 0, max: 50 }),
  body('certifications').optional().isArray()
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ValidationError('Validation failed', errors.array());
    }

    const { skillId } = req.params;

    const userSkill = await UserSkill.findOne({
      where: {
        user_id: req.user.id,
        skill_id: skillId
      },
      include: [
        {
          model: Skill,
          as: 'skill',
          attributes: ['id', 'name', 'category', 'description']
        }
      ]
    });

    if (!userSkill) {
      throw new NotFoundError('Skill not found in your profile');
    }

    // Update fields
    const updateData = {};
    if (req.body.proficiencyLevel !== undefined) updateData.proficiency_level = req.body.proficiencyLevel;
    if (req.body.canMentor !== undefined) updateData.can_mentor = req.body.canMentor;
    if (req.body.wantsMentorship !== undefined) updateData.wants_mentorship = req.body.wantsMentorship;
    if (req.body.yearsExperience !== undefined) updateData.years_experience = req.body.yearsExperience;
    if (req.body.certifications !== undefined) updateData.certifications = req.body.certifications;

    await userSkill.update(updateData);

    res.json({
      message: 'Skill updated successfully',
      skill: {
        id: userSkill.skill.id,
        name: userSkill.skill.name,
        category: userSkill.skill.category,
        proficiencyLevel: userSkill.proficiency_level,
        canMentor: userSkill.can_mentor,
        wantsMentorship: userSkill.wants_mentorship,
        yearsExperience: userSkill.years_experience,
        certifications: userSkill.certifications
      }
    });

  } catch (error) {
    next(error);
  }
});

// Remove skill from user profile
router.delete('/my-skills/:skillId', async (req, res, next) => {
  try {
    const { skillId } = req.params;

    const userSkill = await UserSkill.findOne({
      where: {
        user_id: req.user.id,
        skill_id: skillId
      }
    });

    if (!userSkill) {
      throw new NotFoundError('Skill not found in your profile');
    }

    await userSkill.destroy();

    res.json({
      message: 'Skill removed successfully'
    });

  } catch (error) {
    next(error);
  }
});

// Get mentors for a specific skill
router.get('/:skillId/mentors', [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 50 })
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ValidationError('Validation failed', errors.array());
    }

    const { skillId } = req.params;
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    // Check if skill exists
    const skill = await Skill.findByPk(skillId);
    if (!skill) {
      throw new NotFoundError('Skill not found');
    }

    const mentors = await User.findAndCountAll({
      include: [
        {
          model: UserSkill,
          as: 'userSkills',
          where: {
            skill_id: skillId,
            can_mentor: true
          },
          include: [
            {
              model: Skill,
              as: 'skill',
              attributes: ['id', 'name', 'category']
            }
          ]
        }
      ],
      where: {
        is_mentor: true,
        is_active: true
      },
      attributes: [
        'id', 'first_name', 'last_name', 'username', 'profile_picture',
        'bio', 'location', 'is_verified', 'mentor_rating', 'total_mentor_sessions'
      ],
      limit: parseInt(limit),
      offset,
      order: [['mentor_rating', 'DESC'], ['total_mentor_sessions', 'DESC']]
    });

    res.json({
      skill: {
        id: skill.id,
        name: skill.name,
        category: skill.category
      },
      mentors: mentors.rows.map(mentor => ({
        id: mentor.id,
        firstName: mentor.first_name,
        lastName: mentor.last_name,
        username: mentor.username,
        profilePicture: mentor.profile_picture,
        bio: mentor.bio,
        location: mentor.location,
        isVerified: mentor.is_verified,
        mentorRating: mentor.mentor_rating,
        totalMentorSessions: mentor.total_mentor_sessions,
        skillDetails: mentor.userSkills[0] ? {
          proficiencyLevel: mentor.userSkills[0].proficiency_level,
          yearsExperience: mentor.userSkills[0].years_experience
        } : null
      })),
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: mentors.count,
        pages: Math.ceil(mentors.count / limit)
      }
    });

  } catch (error) {
    next(error);
  }
});

module.exports = router;
