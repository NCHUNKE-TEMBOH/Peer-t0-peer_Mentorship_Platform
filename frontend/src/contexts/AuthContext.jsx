import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup,
  sendPasswordResetEmail,
  updateProfile
} from 'firebase/auth';
import { auth } from '../config/firebase';
import { authAPI } from '../services/api';
import toast from 'react-hot-toast';

const AuthContext = createContext({});

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authToken, setAuthToken] = useState(null);

  // Sign up with email and password
  const signup = async (email, password, userData) => {
    try {
      const result = await createUserWithEmailAndPassword(auth, email, password);
      
      // Update Firebase profile
      await updateProfile(result.user, {
        displayName: `${userData.firstName} ${userData.lastName}`,
        photoURL: userData.profilePicture || null
      });

      // Register user in backend
      const token = await result.user.getIdToken();
      const response = await authAPI.register({
        email,
        firstName: userData.firstName,
        lastName: userData.lastName,
        username: userData.username,
        firebaseUid: result.user.uid,
        profilePicture: userData.profilePicture,
        linkedinProfile: userData.linkedinProfile
      }, token);

      setUserProfile(response.data.user);
      toast.success('Account created successfully!');
      
      return result;
    } catch (error) {
      console.error('Signup error:', error);
      toast.error(error.message || 'Failed to create account');
      throw error;
    }
  };

  // Sign in with email and password
  const login = async (email, password) => {
    try {
      const result = await signInWithEmailAndPassword(auth, email, password);
      const token = await result.user.getIdToken();
      
      // Get user profile from backend
      const response = await authAPI.login({
        firebaseUid: result.user.uid
      }, token);

      setUserProfile(response.data.user);
      toast.success('Welcome back!');
      
      return result;
    } catch (error) {
      console.error('Login error:', error);
      toast.error(error.message || 'Failed to sign in');
      throw error;
    }
  };

  // Sign in with Google
  const loginWithGoogle = async () => {
    try {
      const provider = new GoogleAuthProvider();
      provider.addScope('profile');
      provider.addScope('email');
      
      const result = await signInWithPopup(auth, provider);
      const token = await result.user.getIdToken();
      
      // Check if user exists in backend
      try {
        const response = await authAPI.login({
          firebaseUid: result.user.uid
        }, token);
        
        setUserProfile(response.data.user);
        toast.success('Welcome back!');
      } catch (error) {
        if (error.response?.status === 404) {
          // User doesn't exist, redirect to registration
          const userData = {
            email: result.user.email,
            firstName: result.user.displayName?.split(' ')[0] || '',
            lastName: result.user.displayName?.split(' ').slice(1).join(' ') || '',
            username: result.user.email?.split('@')[0] || '',
            firebaseUid: result.user.uid,
            profilePicture: result.user.photoURL
          };
          
          const registerResponse = await authAPI.register(userData, token);
          setUserProfile(registerResponse.data.user);
          toast.success('Account created successfully!');
        } else {
          throw error;
        }
      }
      
      return result;
    } catch (error) {
      console.error('Google login error:', error);
      toast.error(error.message || 'Failed to sign in with Google');
      throw error;
    }
  };

  // Sign out
  const logout = async () => {
    try {
      await signOut(auth);
      setUserProfile(null);
      setAuthToken(null);
      toast.success('Signed out successfully');
    } catch (error) {
      console.error('Logout error:', error);
      toast.error('Failed to sign out');
      throw error;
    }
  };

  // Reset password
  const resetPassword = async (email) => {
    try {
      await sendPasswordResetEmail(auth, email);
      toast.success('Password reset email sent!');
    } catch (error) {
      console.error('Reset password error:', error);
      toast.error(error.message || 'Failed to send reset email');
      throw error;
    }
  };

  // Complete onboarding
  const completeOnboarding = async (onboardingData) => {
    try {
      if (!currentUser) throw new Error('No authenticated user');
      
      const token = await currentUser.getIdToken();
      const response = await authAPI.completeOnboarding({
        firebaseUid: currentUser.uid,
        ...onboardingData
      }, token);

      setUserProfile(response.data.user);
      toast.success('Onboarding completed!');
      
      return response.data.user;
    } catch (error) {
      console.error('Onboarding error:', error);
      toast.error(error.message || 'Failed to complete onboarding');
      throw error;
    }
  };

  // Update user profile
  const updateUserProfile = async (profileData) => {
    try {
      if (!currentUser) throw new Error('No authenticated user');
      
      const token = await currentUser.getIdToken();
      // This would call the backend API to update profile
      // const response = await userAPI.updateProfile(profileData, token);
      
      // For now, just update local state
      setUserProfile(prev => ({ ...prev, ...profileData }));
      toast.success('Profile updated successfully!');
      
      return userProfile;
    } catch (error) {
      console.error('Update profile error:', error);
      toast.error(error.message || 'Failed to update profile');
      throw error;
    }
  };

  // Get fresh auth token
  const getAuthToken = async () => {
    if (currentUser) {
      const token = await currentUser.getIdToken(true);
      setAuthToken(token);
      return token;
    }
    return null;
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      
      if (user) {
        try {
          const token = await user.getIdToken();
          setAuthToken(token);
          
          // Get user profile from backend if not already loaded
          if (!userProfile) {
            try {
              const response = await authAPI.login({
                firebaseUid: user.uid
              }, token);
              setUserProfile(response.data.user);
            } catch (error) {
              console.error('Failed to load user profile:', error);
              // User might not be registered in backend yet
            }
          }
        } catch (error) {
          console.error('Failed to get auth token:', error);
        }
      } else {
        setUserProfile(null);
        setAuthToken(null);
      }
      
      setLoading(false);
    });

    return unsubscribe;
  }, [userProfile]);

  const value = {
    currentUser,
    userProfile,
    authToken,
    loading,
    signup,
    login,
    loginWithGoogle,
    logout,
    resetPassword,
    completeOnboarding,
    updateUserProfile,
    getAuthToken
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};
