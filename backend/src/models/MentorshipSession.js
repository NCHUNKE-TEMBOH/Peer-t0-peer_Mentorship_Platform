const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const MentorshipSession = sequelize.define('MentorshipSession', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  mentor_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'users',
      key: 'id'
    }
  },
  mentee_id: {
    type: DataTypes.UUID,
    allowNull: false,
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
  session_type: {
    type: DataTypes.ENUM('one_on_one', 'group', 'workshop'),
    defaultValue: 'one_on_one'
  },
  status: {
    type: DataTypes.ENUM(
      'scheduled',
      'in_progress',
      'completed',
      'cancelled',
      'no_show'
    ),
    defaultValue: 'scheduled'
  },
  scheduled_start: {
    type: DataTypes.DATE,
    allowNull: false
  },
  scheduled_end: {
    type: DataTypes.DATE,
    allowNull: false
  },
  actual_start: {
    type: DataTypes.DATE,
    allowNull: true
  },
  actual_end: {
    type: DataTypes.DATE,
    allowNull: true
  },
  meeting_link: {
    type: DataTypes.STRING,
    allowNull: true
  },
  meeting_room_id: {
    type: DataTypes.STRING,
    allowNull: true
  },
  agenda: {
    type: DataTypes.JSON,
    allowNull: true
  },
  notes: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  mentor_notes: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  mentee_notes: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  goals_discussed: {
    type: DataTypes.JSON,
    allowNull: true
  },
  action_items: {
    type: DataTypes.JSON,
    allowNull: true
  },
  resources_shared: {
    type: DataTypes.JSON,
    allowNull: true
  },
  recording_url: {
    type: DataTypes.STRING,
    allowNull: true
  },
  is_recurring: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  recurrence_pattern: {
    type: DataTypes.JSON,
    allowNull: true
  },
  parent_session_id: {
    type: DataTypes.UUID,
    allowNull: true,
    references: {
      model: 'mentorship_sessions',
      key: 'id'
    }
  },
  reminder_sent: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  follow_up_sent: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  }
}, {
  tableName: 'mentorship_sessions',
  indexes: [
    {
      fields: ['mentor_id']
    },
    {
      fields: ['mentee_id']
    },
    {
      fields: ['status']
    },
    {
      fields: ['scheduled_start']
    },
    {
      fields: ['session_type']
    }
  ]
});

// Instance methods
MentorshipSession.prototype.getDuration = function() {
  if (this.actual_start && this.actual_end) {
    return Math.round((this.actual_end - this.actual_start) / (1000 * 60)); // Duration in minutes
  }
  return Math.round((this.scheduled_end - this.scheduled_start) / (1000 * 60));
};

MentorshipSession.prototype.isUpcoming = function() {
  return this.scheduled_start > new Date() && this.status === 'scheduled';
};

MentorshipSession.prototype.canStart = function() {
  const now = new Date();
  const startTime = new Date(this.scheduled_start);
  const timeDiff = startTime - now;
  // Allow starting 15 minutes before scheduled time
  return timeDiff <= 15 * 60 * 1000 && this.status === 'scheduled';
};

module.exports = MentorshipSession;
