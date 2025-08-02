const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Rating = sequelize.define('Rating', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  session_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'mentorship_sessions',
      key: 'id'
    }
  },
  rater_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'users',
      key: 'id'
    }
  },
  rated_user_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'users',
      key: 'id'
    }
  },
  rating: {
    type: DataTypes.DECIMAL(3, 2),
    allowNull: false,
    validate: {
      min: 1,
      max: 5
    }
  },
  review: {
    type: DataTypes.TEXT,
    allowNull: true,
    validate: {
      len: [0, 1000]
    }
  },
  criteria_ratings: {
    type: DataTypes.JSON,
    allowNull: true,
    // Structure: { communication: 5, knowledge: 4, helpfulness: 5, punctuality: 4 }
  },
  is_anonymous: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  is_public: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  helpful_votes: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  reported_count: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  is_verified: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  }
}, {
  tableName: 'ratings',
  indexes: [
    {
      unique: true,
      fields: ['session_id', 'rater_id']
    },
    {
      fields: ['rated_user_id']
    },
    {
      fields: ['rating']
    },
    {
      fields: ['is_public']
    }
  ]
});

const RatingHelpful = sequelize.define('RatingHelpful', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  rating_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'ratings',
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
  is_helpful: {
    type: DataTypes.BOOLEAN,
    allowNull: false
  }
}, {
  tableName: 'rating_helpful',
  indexes: [
    {
      unique: true,
      fields: ['rating_id', 'user_id']
    }
  ]
});

// Instance methods
Rating.prototype.markHelpful = function(userId, isHelpful) {
  return RatingHelpful.findOrCreate({
    where: { rating_id: this.id, user_id: userId },
    defaults: { is_helpful: isHelpful }
  }).then(([ratingHelpful, created]) => {
    if (!created && ratingHelpful.is_helpful !== isHelpful) {
      ratingHelpful.is_helpful = isHelpful;
      return ratingHelpful.save();
    }
    return ratingHelpful;
  }).then(() => {
    // Update helpful votes count
    return RatingHelpful.count({
      where: { rating_id: this.id, is_helpful: true }
    });
  }).then(count => {
    this.helpful_votes = count;
    return this.save();
  });
};

module.exports = {
  Rating,
  RatingHelpful
};
