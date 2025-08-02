const { ValidationError, UniqueConstraintError, ForeignKeyConstraintError } = require('sequelize');

const errorHandler = (err, req, res, next) => {
  console.error('Error:', err);

  // Default error
  let error = {
    status: 500,
    message: 'Internal Server Error',
    details: process.env.NODE_ENV === 'development' ? err.message : undefined
  };

  // Sequelize Validation Error
  if (err instanceof ValidationError) {
    error = {
      status: 400,
      message: 'Validation Error',
      details: err.errors.map(e => ({
        field: e.path,
        message: e.message,
        value: e.value
      }))
    };
  }

  // Sequelize Unique Constraint Error
  else if (err instanceof UniqueConstraintError) {
    const field = err.errors[0]?.path || 'field';
    error = {
      status: 409,
      message: 'Duplicate Entry',
      details: `${field} already exists`
    };
  }

  // Sequelize Foreign Key Constraint Error
  else if (err instanceof ForeignKeyConstraintError) {
    error = {
      status: 400,
      message: 'Invalid Reference',
      details: 'Referenced record does not exist'
    };
  }

  // JWT Errors
  else if (err.name === 'JsonWebTokenError') {
    error = {
      status: 401,
      message: 'Invalid Token',
      details: 'Authentication token is invalid'
    };
  }

  else if (err.name === 'TokenExpiredError') {
    error = {
      status: 401,
      message: 'Token Expired',
      details: 'Authentication token has expired'
    };
  }

  // Multer Errors (file upload)
  else if (err.code === 'LIMIT_FILE_SIZE') {
    error = {
      status: 400,
      message: 'File Too Large',
      details: 'Uploaded file exceeds size limit'
    };
  }

  else if (err.code === 'LIMIT_FILE_COUNT') {
    error = {
      status: 400,
      message: 'Too Many Files',
      details: 'Too many files uploaded'
    };
  }

  // Custom API Errors
  else if (err.status || err.statusCode) {
    error = {
      status: err.status || err.statusCode,
      message: err.message || 'API Error',
      details: err.details
    };
  }

  // MongoDB/Database Connection Errors
  else if (err.name === 'MongoError' || err.name === 'SequelizeConnectionError') {
    error = {
      status: 503,
      message: 'Database Connection Error',
      details: process.env.NODE_ENV === 'development' ? err.message : 'Service temporarily unavailable'
    };
  }

  // Rate Limiting Errors
  else if (err.status === 429) {
    error = {
      status: 429,
      message: 'Too Many Requests',
      details: 'Rate limit exceeded. Please try again later.'
    };
  }

  // Firebase Auth Errors
  else if (err.code && err.code.startsWith('auth/')) {
    const firebaseErrorMessages = {
      'auth/id-token-expired': 'Authentication token has expired',
      'auth/id-token-revoked': 'Authentication token has been revoked',
      'auth/invalid-id-token': 'Invalid authentication token',
      'auth/user-not-found': 'User not found',
      'auth/user-disabled': 'User account has been disabled'
    };

    error = {
      status: 401,
      message: 'Authentication Error',
      details: firebaseErrorMessages[err.code] || 'Authentication failed'
    };
  }

  // Send error response
  res.status(error.status).json({
    error: error.message,
    ...(error.details && { details: error.details }),
    ...(process.env.NODE_ENV === 'development' && { 
      stack: err.stack,
      timestamp: new Date().toISOString()
    })
  });
};

// Custom error classes
class APIError extends Error {
  constructor(message, status = 500, details = null) {
    super(message);
    this.name = 'APIError';
    this.status = status;
    this.details = details;
  }
}

class ValidationError extends APIError {
  constructor(message, details = null) {
    super(message, 400, details);
    this.name = 'ValidationError';
  }
}

class NotFoundError extends APIError {
  constructor(message = 'Resource not found') {
    super(message, 404);
    this.name = 'NotFoundError';
  }
}

class UnauthorizedError extends APIError {
  constructor(message = 'Unauthorized access') {
    super(message, 401);
    this.name = 'UnauthorizedError';
  }
}

class ForbiddenError extends APIError {
  constructor(message = 'Forbidden access') {
    super(message, 403);
    this.name = 'ForbiddenError';
  }
}

class ConflictError extends APIError {
  constructor(message = 'Resource conflict') {
    super(message, 409);
    this.name = 'ConflictError';
  }
}

module.exports = errorHandler;
module.exports.APIError = APIError;
module.exports.ValidationError = ValidationError;
module.exports.NotFoundError = NotFoundError;
module.exports.UnauthorizedError = UnauthorizedError;
module.exports.ForbiddenError = ForbiddenError;
module.exports.ConflictError = ConflictError;
