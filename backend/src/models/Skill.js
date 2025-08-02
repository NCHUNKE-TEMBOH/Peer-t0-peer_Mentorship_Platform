const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Skill = sequelize.define('Skill', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
    validate: {
      len: [2, 100]
    }
  },
  category: {
    type: DataTypes.ENUM(
      'programming',
      'design',
      'marketing',
      'business',
      'data_science',
      'product_management',
      'leadership',
      'communication',
      'finance',
      'other'
    ),
    allowNull: false
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  }
}, {
  tableName: 'skills',
  indexes: [
    {
      fields: ['category']
    },
    {
      fields: ['name']
    }
  ]
});

const UserSkill = sequelize.define('UserSkill', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  user_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'users',
      key: 'id'
    }
  },
  skill_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'skills',
      key: 'id'
    }
  },
  proficiency_level: {
    type: DataTypes.ENUM('beginner', 'intermediate', 'advanced', 'expert'),
    allowNull: false
  },
  can_mentor: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  wants_mentorship: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  years_experience: {
    type: DataTypes.INTEGER,
    allowNull: true,
    validate: {
      min: 0,
      max: 50
    }
  },
  certifications: {
    type: DataTypes.JSON,
    allowNull: true
  }
}, {
  tableName: 'user_skills',
  indexes: [
    {
      unique: true,
      fields: ['user_id', 'skill_id']
    },
    {
      fields: ['can_mentor']
    },
    {
      fields: ['wants_mentorship']
    }
  ]
});

module.exports = {
  Skill,
  UserSkill
};
