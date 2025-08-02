import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Search,
  Filter,
  MapPin,
  Star,
  Calendar,
  MessageCircle,
  User,
  Award,
  Clock
} from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';

const MentorSearch = () => {
  const [mentors, setMentors] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSkills, setSelectedSkills] = useState([]);
  const [locationFilter, setLocationFilter] = useState('');
  const [loading, setLoading] = useState(false);

  // Mock data - replace with actual API calls
  useEffect(() => {
    setMentors([
      {
        id: 1,
        firstName: 'Sarah',
        lastName: 'Johnson',
        username: 'sarah_dev',
        profilePicture: null,
        bio: 'Senior Frontend Developer with 8+ years of experience in React, TypeScript, and modern web technologies.',
        location: 'San Francisco, CA',
        mentorRating: 4.9,
        totalMentorSessions: 127,
        isVerified: true,
        skills: [
          { name: 'React', proficiencyLevel: 'expert' },
          { name: 'TypeScript', proficiencyLevel: 'advanced' },
          { name: 'JavaScript', proficiencyLevel: 'expert' }
        ],
        hourlyRate: 75,
        responseTime: '< 2 hours'
      },
      {
        id: 2,
        firstName: 'Michael',
        lastName: 'Chen',
        username: 'mike_pm',
        profilePicture: null,
        bio: 'Product Manager at a Fortune 500 company. Helping professionals transition into product management roles.',
        location: 'New York, NY',
        mentorRating: 4.8,
        totalMentorSessions: 89,
        isVerified: true,
        skills: [
          { name: 'Product Management', proficiencyLevel: 'expert' },
          { name: 'Business Strategy', proficiencyLevel: 'advanced' },
          { name: 'Leadership', proficiencyLevel: 'advanced' }
        ],
        hourlyRate: 100,
        responseTime: '< 4 hours'
      },
      {
        id: 3,
        firstName: 'Emily',
        lastName: 'Rodriguez',
        username: 'emily_design',
        profilePicture: null,
        bio: 'UX Designer with a passion for creating user-centered designs. Specialized in design systems and accessibility.',
        location: 'Austin, TX',
        mentorRating: 4.7,
        totalMentorSessions: 64,
        isVerified: false,
        skills: [
          { name: 'UI/UX Design', proficiencyLevel: 'expert' },
          { name: 'Figma', proficiencyLevel: 'advanced' },
          { name: 'Design Systems', proficiencyLevel: 'advanced' }
        ],
        hourlyRate: 60,
        responseTime: '< 6 hours'
      }
    ]);
  }, []);

  const MentorCard = ({ mentor }) => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.02 }}
      className="card hover:shadow-large transition-all duration-300 cursor-pointer"
    >
      <div className="flex items-start space-x-4">
        {/* Avatar */}
        <div className="w-16 h-16 bg-gray-300 rounded-full flex items-center justify-center overflow-hidden flex-shrink-0">
          {mentor.profilePicture ? (
            <img
              src={mentor.profilePicture}
              alt={`${mentor.firstName} ${mentor.lastName}`}
              className="w-full h-full object-cover"
            />
          ) : (
            <User className="w-8 h-8 text-gray-600" />
          )}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center space-x-2">
              <h3 className="text-lg font-semibold text-gray-900">
                {mentor.firstName} {mentor.lastName}
              </h3>
              {mentor.isVerified && (
                <Award className="h-5 w-5 text-primary-600" />
              )}
            </div>
            <div className="flex items-center space-x-1">
              <Star className="h-4 w-4 text-yellow-400 fill-current" />
              <span className="text-sm font-medium text-gray-900">
                {mentor.mentorRating}
              </span>
              <span className="text-sm text-gray-500">
                ({mentor.totalMentorSessions} sessions)
              </span>
            </div>
          </div>

          <p className="text-gray-600 text-sm mb-3 line-clamp-2">
            {mentor.bio}
          </p>

          {/* Skills */}
          <div className="flex flex-wrap gap-2 mb-3">
            {mentor.skills.slice(0, 3).map((skill, index) => (
              <span
                key={index}
                className="badge-primary text-xs"
              >
                {skill.name}
              </span>
            ))}
            {mentor.skills.length > 3 && (
              <span className="text-xs text-gray-500">
                +{mentor.skills.length - 3} more
              </span>
            )}
          </div>

          {/* Meta info */}
          <div className="flex items-center justify-between text-sm text-gray-500">
            <div className="flex items-center space-x-4">
              <div className="flex items-center">
                <MapPin className="h-4 w-4 mr-1" />
                {mentor.location}
              </div>
              <div className="flex items-center">
                <Clock className="h-4 w-4 mr-1" />
                {mentor.responseTime}
              </div>
            </div>
            <div className="text-lg font-semibold text-gray-900">
              ${mentor.hourlyRate}/hr
            </div>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex space-x-3 mt-4 pt-4 border-t border-gray-200">
        <button className="btn-outline flex-1">
          <MessageCircle className="h-4 w-4 mr-2" />
          Message
        </button>
        <button className="btn-primary flex-1">
          <Calendar className="h-4 w-4 mr-2" />
          Book Session
        </button>
      </div>
    </motion.div>
  );

  const FilterSection = () => (
    <div className="card mb-6">
      <div className="flex items-center space-x-4">
        {/* Search */}
        <div className="flex-1">
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-5 w-5 text-gray-400" />
            </div>
            <input
              type="text"
              placeholder="Search mentors by name or skills..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input pl-10 w-full"
            />
          </div>
        </div>

        {/* Location Filter */}
        <div className="w-48">
          <select
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            className="input w-full"
          >
            <option value="">All Locations</option>
            <option value="remote">Remote</option>
            <option value="san-francisco">San Francisco</option>
            <option value="new-york">New York</option>
            <option value="austin">Austin</option>
          </select>
        </div>

        {/* Filter Button */}
        <button className="btn-outline">
          <Filter className="h-4 w-4 mr-2" />
          Filters
        </button>
      </div>
    </div>
  );

  return (
    <DashboardLayout
      title="Find Mentors"
      subtitle="Connect with experienced professionals in your field"
    >
      <div className="space-y-6">
        <FilterSection />

        {/* Results */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {mentors.map((mentor) => (
            <MentorCard key={mentor.id} mentor={mentor} />
          ))}
        </div>

        {/* Load More */}
        <div className="text-center">
          <button className="btn-outline">
            Load More Mentors
          </button>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default MentorSearch;
