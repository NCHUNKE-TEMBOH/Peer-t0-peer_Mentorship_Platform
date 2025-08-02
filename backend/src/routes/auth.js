const express = require('express');
const { body, validationResult } = require('express-validator');
const admin = require('firebase-admin');
const { User } = require('../models');
const { ValidationError, ConflictError, NotFoundError } = require('../middleware/errorHandler');

const router = express.Router();

// Validation middleware
const validateRegistration = [
  body('email').isEmail().normalizeEmail(),
  body('firstName').trim().isLength({ min: 2, max: 50 }),
  body('lastName').trim().isLength({ min: 2, max: 50 }),
  body('username').trim().isLength({ min: 3, max: 30 }).isAlphanumeric(),
  body('firebaseUid').notEmpty()
];

const validateProfileUpdate = [
  body('firstName').optional().trim().isLength({ min: 2, max: 50 }),
  body('lastName').optional().trim().isLength({ min: 2, max: 50 }),
  body('bio').optional().isLength({ max: 500 }),
  body('location').optional().trim().isLength({ max: 100 }),
  body('timezone').optional().trim(),
  body('linkedinProfile').optional().isURL(),
  body('githubProfile').optional().isURL(),
  body('portfolioUrl').optional().isURL(),
  body('phoneNumber').optional().trim()
];

// Register new user
router.post('/register', validateRegistration, async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ValidationError('Validation failed', errors.array());
    }

    const {
      email,
      firstName,
      lastName,
      username,
      firebaseUid,
      profilePicture,
      linkedinProfile
    } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({
      where: {
        [require('sequelize').Op.or]: [
          { email },
          { username },
          { firebase_uid: firebaseUid }
        ]
      }
    });

    if (existingUser) {
      throw new ConflictError('User already exists with this email, username, or Firebase UID');
    }

    // Verify Firebase token
    try {
      await admin.auth().getUser(firebaseUid);
    } catch (firebaseError) {
      throw new ValidationError('Invalid Firebase UID');
    }

    // Create new user
    const newUser = await User.create({
      firebase_uid: firebaseUid,
      email,
      first_name: firstName,
      last_name: lastName,
      username,
      profile_picture: profilePicture,
      linkedin_profile: linkedinProfile,
      is_verified: false,
      onboarding_completed: false
    });

    // Return user data (excluding sensitive information)
    const userData = {
      id: newUser.id,
      email: newUser.email,
      firstName: newUser.first_name,
      lastName: newUser.last_name,
      username: newUser.username,
      profilePicture: newUser.profile_picture,
      bio: newUser.bio,
      location: newUser.location,
      isMentor: newUser.is_mentor,
      isMentee: newUser.is_mentee,
      isVerified: newUser.is_verified,
      onboardingCompleted: newUser.onboarding_completed,
      createdAt: newUser.created_at
    };

    res.status(201).json({
      message: 'User registered successfully',
      user: userData
    });

  } catch (error) {
    next(error);
  }
});

// Login/Get user profile
router.post('/login', async (req, res, next) => {
  try {
    const { firebaseUid } = req.body;

    if (!firebaseUid) {
      throw new ValidationError('Firebase UID is required');
    }

    // Find user by Firebase UID
    const user = await User.findOne({
      where: { firebase_uid: firebaseUid },
      attributes: { exclude: ['created_at', 'updated_at'] }
    });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    if (!user.is_active) {
      throw new ValidationError('Account is deactivated');
    }

    // Update last active
    await user.updateLastActive();

    // Return user data
    const userData = {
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
      lastActive: user.last_active
    };

    res.json({
      message: 'Login successful',
      user: userData
    });

  } catch (error) {
    next(error);
  }
});

// Complete onboarding
router.post('/onboarding/complete', validateProfileUpdate, async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ValidationError('Validation failed', errors.array());
    }

    const { firebaseUid } = req.body;

    if (!firebaseUid) {
      throw new ValidationError('Firebase UID is required');
    }

    const user = await User.findOne({
      where: { firebase_uid: firebaseUid }
    });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    // Update user profile with onboarding data
    const updateData = {
      onboarding_completed: true,
      ...req.body.firstName && { first_name: req.body.firstName },
      ...req.body.lastName && { last_name: req.body.lastName },
      ...req.body.bio && { bio: req.body.bio },
      ...req.body.location && { location: req.body.location },
      ...req.body.timezone && { timezone: req.body.timezone },
      ...req.body.linkedinProfile && { linkedin_profile: req.body.linkedinProfile },
      ...req.body.githubProfile && { github_profile: req.body.githubProfile },
      ...req.body.portfolioUrl && { portfolio_url: req.body.portfolioUrl },
      ...req.body.phoneNumber && { phone_number: req.body.phoneNumber },
      ...req.body.isMentor !== undefined && { is_mentor: req.body.isMentor },
      ...req.body.isMentee !== undefined && { is_mentee: req.body.isMentee }
    };

    await user.update(updateData);

    res.json({
      message: 'Onboarding completed successfully',
      user: {
        id: user.id,
        onboardingCompleted: true
      }
    });

  } catch (error) {
    next(error);
  }
});

// Verify email (placeholder for future implementation)
router.post('/verify-email', async (req, res, next) => {
  try {
    const { firebaseUid, verificationCode } = req.body;

    // This would typically verify against a code sent to the user's email
    // For now, we'll just mark the user as verified
    const user = await User.findOne({
      where: { firebase_uid: firebaseUid }
    });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    await user.update({ is_verified: true });

    res.json({
      message: 'Email verified successfully'
    });

  } catch (error) {
    next(error);
  }
});

// Logout (client-side Firebase logout, server just confirms)
router.post('/logout', (req, res) => {
  res.json({
    message: 'Logout successful'
  });
});

module.exports = router;
