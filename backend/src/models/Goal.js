const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Goal = sequelize.define('Goal', {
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
  mentor_id: {
    type: DataTypes.UUID,
    allowNull: true,
    references: {
      model: 'users',
      key: 'id'
    }
  },
  title: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      len: [5, 200]
    }
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  category: {
    type: DataTypes.ENUM(
      'career',
      'skill_development',
      'project',
      'networking',
      'personal_growth',
      'education',
      'other'
    ),
    allowNull: false
  },
  priority: {
    type: DataTypes.ENUM('low', 'medium', 'high', 'urgent'),
    defaultValue: 'medium'
  },
  status: {
    type: DataTypes.ENUM('not_started', 'in_progress', 'completed', 'paused', 'cancelled'),
    defaultValue: 'not_started'
  },
  target_date: {
    type: DataTypes.DATE,
    allowNull: true
  },
  completed_date: {
    type: DataTypes.DATE,
    allowNull: true
  },
  progress_percentage: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    validate: {
      min: 0,
      max: 100
    }
  },
  milestones: {
    type: DataTypes.JSON,
    allowNull: true,
    defaultValue: []
  },
  resources: {
    type: DataTypes.JSON,
    allowNull: true,
    defaultValue: []
  },
  tags: {
    type: DataTypes.JSON,
    allowNull: true,
    defaultValue: []
  },
  is_public: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  parent_goal_id: {
    type: DataTypes.UUID,
    allowNull: true,
    references: {
      model: 'goals',
      key: 'id'
    }
  }
}, {
  tableName: 'goals',
  indexes: [
    {
      fields: ['user_id']
    },
    {
      fields: ['mentor_id']
    },
    {
      fields: ['status']
    },
    {
      fields: ['category']
    },
    {
      fields: ['priority']
    },
    {
      fields: ['target_date']
    }
  ]
});

const GoalUpdate = sequelize.define('GoalUpdate', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  goal_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'goals',
      key: 'id'
    }
  },
  user_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'users',
      key: 'id'
    }
  },
  update_type: {
    type: DataTypes.ENUM('progress', 'milestone', 'note', 'status_change'),
    allowNull: false
  },
  content: {
    type: DataTypes.TEXT,
    allowNull: false
  },
  previous_progress: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  new_progress: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  attachments: {
    type: DataTypes.JSON,
    allowNull: true
  }
}, {
  tableName: 'goal_updates',
  indexes: [
    {
      fields: ['goal_id']
    },
    {
      fields: ['user_id']
    },
    {
      fields: ['update_type']
    }
  ]
});

// Instance methods
Goal.prototype.updateProgress = function(newProgress, updateNote = '') {
  const previousProgress = this.progress_percentage;
  this.progress_percentage = Math.min(100, Math.max(0, newProgress));
  
  if (this.progress_percentage === 100 && this.status !== 'completed') {
    this.status = 'completed';
    this.completed_date = new Date();
  }
  
  return this.save().then(() => {
    // Create goal update record
    return GoalUpdate.create({
      goal_id: this.id,
      user_id: this.user_id,
      update_type: 'progress',
      content: updateNote || `Progress updated from ${previousProgress}% to ${this.progress_percentage}%`,
      previous_progress: previousProgress,
      new_progress: this.progress_percentage
    });
  });
};

Goal.prototype.addMilestone = function(milestone) {
  const milestones = this.milestones || [];
  milestones.push({
    id: require('crypto').randomUUID(),
    title: milestone.title,
    description: milestone.description,
    completed: false,
    created_at: new Date()
  });
  this.milestones = milestones;
  return this.save();
};

Goal.prototype.isOverdue = function() {
  return this.target_date && new Date() > this.target_date && this.status !== 'completed';
};

module.exports = {
  Goal,
  GoalUpdate
};
