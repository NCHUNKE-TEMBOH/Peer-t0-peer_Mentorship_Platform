const { sequelize } = require('../config/database');

// Import all models
const User = require('./User');
const { Skill, UserSkill } = require('./Skill');
const MentorshipSession = require('./MentorshipSession');
const { Goal, GoalUpdate } = require('./Goal');
const { Rating, RatingHelpful } = require('./Rating');
const { Conversation, ConversationParticipant, Message, MessageRead } = require('./Message');

// Define associations

// User associations
User.hasMany(UserSkill, { foreignKey: 'user_id', as: 'userSkills' });
User.hasMany(MentorshipSession, { foreignKey: 'mentor_id', as: 'mentorSessions' });
User.hasMany(MentorshipSession, { foreignKey: 'mentee_id', as: 'menteeSessions' });
User.hasMany(Goal, { foreignKey: 'user_id', as: 'goals' });
User.hasMany(Goal, { foreignKey: 'mentor_id', as: 'mentorGoals' });
User.hasMany(Rating, { foreignKey: 'rater_id', as: 'givenRatings' });
User.hasMany(Rating, { foreignKey: 'rated_user_id', as: 'receivedRatings' });
User.hasMany(ConversationParticipant, { foreignKey: 'user_id', as: 'conversations' });
User.hasMany(Message, { foreignKey: 'sender_id', as: 'messages' });

// Skill associations
Skill.hasMany(UserSkill, { foreignKey: 'skill_id', as: 'userSkills' });

// UserSkill associations
UserSkill.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
UserSkill.belongsTo(Skill, { foreignKey: 'skill_id', as: 'skill' });

// MentorshipSession associations
MentorshipSession.belongsTo(User, { foreignKey: 'mentor_id', as: 'mentor' });
MentorshipSession.belongsTo(User, { foreignKey: 'mentee_id', as: 'mentee' });
MentorshipSession.hasMany(Rating, { foreignKey: 'session_id', as: 'ratings' });
MentorshipSession.hasOne(Conversation, { foreignKey: 'session_id', as: 'conversation' });
MentorshipSession.hasMany(MentorshipSession, { foreignKey: 'parent_session_id', as: 'childSessions' });
MentorshipSession.belongsTo(MentorshipSession, { foreignKey: 'parent_session_id', as: 'parentSession' });

// Goal associations
Goal.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
Goal.belongsTo(User, { foreignKey: 'mentor_id', as: 'mentor' });
Goal.hasMany(GoalUpdate, { foreignKey: 'goal_id', as: 'updates' });
Goal.hasMany(Goal, { foreignKey: 'parent_goal_id', as: 'subGoals' });
Goal.belongsTo(Goal, { foreignKey: 'parent_goal_id', as: 'parentGoal' });

// GoalUpdate associations
GoalUpdate.belongsTo(Goal, { foreignKey: 'goal_id', as: 'goal' });
GoalUpdate.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

// Rating associations
Rating.belongsTo(MentorshipSession, { foreignKey: 'session_id', as: 'session' });
Rating.belongsTo(User, { foreignKey: 'rater_id', as: 'rater' });
Rating.belongsTo(User, { foreignKey: 'rated_user_id', as: 'ratedUser' });
Rating.hasMany(RatingHelpful, { foreignKey: 'rating_id', as: 'helpfulVotes' });

// RatingHelpful associations
RatingHelpful.belongsTo(Rating, { foreignKey: 'rating_id', as: 'rating' });
RatingHelpful.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

// Conversation associations
Conversation.belongsTo(MentorshipSession, { foreignKey: 'session_id', as: 'session' });
Conversation.belongsTo(User, { foreignKey: 'created_by', as: 'creator' });
Conversation.hasMany(ConversationParticipant, { foreignKey: 'conversation_id', as: 'participants' });
Conversation.hasMany(Message, { foreignKey: 'conversation_id', as: 'messages' });

// ConversationParticipant associations
ConversationParticipant.belongsTo(Conversation, { foreignKey: 'conversation_id', as: 'conversation' });
ConversationParticipant.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

// Message associations
Message.belongsTo(Conversation, { foreignKey: 'conversation_id', as: 'conversation' });
Message.belongsTo(User, { foreignKey: 'sender_id', as: 'sender' });
Message.belongsTo(Message, { foreignKey: 'reply_to_id', as: 'replyTo' });
Message.hasMany(Message, { foreignKey: 'reply_to_id', as: 'replies' });
Message.hasMany(MessageRead, { foreignKey: 'message_id', as: 'reads' });

// MessageRead associations
MessageRead.belongsTo(Message, { foreignKey: 'message_id', as: 'message' });
MessageRead.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

// Many-to-many associations through UserSkill
User.belongsToMany(Skill, { 
  through: UserSkill, 
  foreignKey: 'user_id', 
  otherKey: 'skill_id',
  as: 'skills'
});

Skill.belongsToMany(User, { 
  through: UserSkill, 
  foreignKey: 'skill_id', 
  otherKey: 'user_id',
  as: 'users'
});

// Export all models and sequelize instance
module.exports = {
  sequelize,
  User,
  Skill,
  UserSkill,
  MentorshipSession,
  Goal,
  GoalUpdate,
  Rating,
  RatingHelpful,
  Conversation,
  ConversationParticipant,
  Message,
  MessageRead
};
