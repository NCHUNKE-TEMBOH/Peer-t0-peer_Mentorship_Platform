const { sequelize } = require('./database');
const models = require('../models');

// Default skills data
const defaultSkills = [
  // Programming
  { name: 'JavaScript', category: 'programming', description: 'Modern JavaScript programming language' },
  { name: 'Python', category: 'programming', description: 'Python programming language' },
  { name: 'React', category: 'programming', description: 'React.js frontend framework' },
  { name: 'Node.js', category: 'programming', description: 'Node.js backend development' },
  { name: 'TypeScript', category: 'programming', description: 'TypeScript programming language' },
  { name: 'Java', category: 'programming', description: 'Java programming language' },
  { name: 'C++', category: 'programming', description: 'C++ programming language' },
  { name: 'SQL', category: 'programming', description: 'Database query language' },
  { name: 'MongoDB', category: 'programming', description: 'NoSQL database' },
  { name: 'PostgreSQL', category: 'programming', description: 'Relational database' },
  
  // Design
  { name: 'UI/UX Design', category: 'design', description: 'User interface and experience design' },
  { name: 'Figma', category: 'design', description: 'Design and prototyping tool' },
  { name: 'Adobe Photoshop', category: 'design', description: 'Image editing software' },
  { name: 'Adobe Illustrator', category: 'design', description: 'Vector graphics software' },
  { name: 'Graphic Design', category: 'design', description: 'Visual communication design' },
  
  // Marketing
  { name: 'Digital Marketing', category: 'marketing', description: 'Online marketing strategies' },
  { name: 'SEO', category: 'marketing', description: 'Search engine optimization' },
  { name: 'Content Marketing', category: 'marketing', description: 'Content strategy and creation' },
  { name: 'Social Media Marketing', category: 'marketing', description: 'Social media strategy' },
  { name: 'Email Marketing', category: 'marketing', description: 'Email campaign management' },
  
  // Business
  { name: 'Project Management', category: 'business', description: 'Managing projects and teams' },
  { name: 'Business Strategy', category: 'business', description: 'Strategic business planning' },
  { name: 'Entrepreneurship', category: 'business', description: 'Starting and running businesses' },
  { name: 'Sales', category: 'business', description: 'Sales techniques and strategies' },
  { name: 'Customer Service', category: 'business', description: 'Customer relationship management' },
  
  // Data Science
  { name: 'Data Analysis', category: 'data_science', description: 'Analyzing and interpreting data' },
  { name: 'Machine Learning', category: 'data_science', description: 'ML algorithms and models' },
  { name: 'Data Visualization', category: 'data_science', description: 'Creating visual data representations' },
  { name: 'Statistics', category: 'data_science', description: 'Statistical analysis and methods' },
  { name: 'R Programming', category: 'data_science', description: 'R language for data science' },
  
  // Product Management
  { name: 'Product Strategy', category: 'product_management', description: 'Product planning and strategy' },
  { name: 'User Research', category: 'product_management', description: 'Understanding user needs' },
  { name: 'Agile Methodology', category: 'product_management', description: 'Agile development practices' },
  { name: 'Product Analytics', category: 'product_management', description: 'Product performance analysis' },
  
  // Leadership
  { name: 'Team Leadership', category: 'leadership', description: 'Leading and managing teams' },
  { name: 'Mentoring', category: 'leadership', description: 'Guiding and developing others' },
  { name: 'Conflict Resolution', category: 'leadership', description: 'Resolving workplace conflicts' },
  { name: 'Decision Making', category: 'leadership', description: 'Strategic decision making' },
  
  // Communication
  { name: 'Public Speaking', category: 'communication', description: 'Speaking to audiences' },
  { name: 'Technical Writing', category: 'communication', description: 'Writing technical documentation' },
  { name: 'Presentation Skills', category: 'communication', description: 'Creating and delivering presentations' },
  { name: 'Negotiation', category: 'communication', description: 'Negotiation techniques' },
  
  // Finance
  { name: 'Financial Analysis', category: 'finance', description: 'Analyzing financial data' },
  { name: 'Investment Strategy', category: 'finance', description: 'Investment planning and strategy' },
  { name: 'Budgeting', category: 'finance', description: 'Budget planning and management' },
  { name: 'Accounting', category: 'finance', description: 'Financial record keeping' }
];

const initializeDatabase = async () => {
  try {
    console.log('🔄 Initializing database...');
    
    // Test connection
    await sequelize.authenticate();
    console.log('✅ Database connection established.');
    
    // Sync all models (create tables)
    await sequelize.sync({ force: false, alter: true });
    console.log('✅ Database tables synchronized.');
    
    // Check if skills already exist
    const skillCount = await models.Skill.count();
    
    if (skillCount === 0) {
      console.log('🔄 Seeding default skills...');
      await models.Skill.bulkCreate(defaultSkills);
      console.log(`✅ Created ${defaultSkills.length} default skills.`);
    } else {
      console.log(`ℹ️  Skills already exist (${skillCount} skills found).`);
    }
    
    console.log('🎉 Database initialization completed successfully!');
    
  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    throw error;
  }
};

const resetDatabase = async () => {
  try {
    console.log('⚠️  Resetting database...');
    
    // Drop all tables and recreate
    await sequelize.sync({ force: true });
    console.log('✅ Database reset completed.');
    
    // Seed default data
    await models.Skill.bulkCreate(defaultSkills);
    console.log('✅ Default data seeded.');
    
  } catch (error) {
    console.error('❌ Database reset failed:', error);
    throw error;
  }
};

module.exports = {
  initializeDatabase,
  resetDatabase,
  defaultSkills
};
