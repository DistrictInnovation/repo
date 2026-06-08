import express from 'express';
import { supabase } from '../index';

const router = express.Router();

// Register new user
router.post('/register', async (req, res) => {
  try {
    const { email, password, name } = req.body;

    // Validate input
    if (!email || !password || !name) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Email, password, and name are required',
          timestamp: new Date().toISOString()
        }
      });
    }

    // Register user with Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          name
        }
      }
    });

    if (authError) {
      return res.status(400).json({
        success: false,
        error: {
          code: authError.message.includes('already registered') ? 'USER_EXISTS' : 'REGISTRATION_ERROR',
          message: authError.message,
          timestamp: new Date().toISOString()
        }
      });
    }

    if (!authData.user) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'REGISTRATION_ERROR',
          message: 'Failed to create user account',
          timestamp: new Date().toISOString()
        }
      });
    }

    // Create profile record
    const { data: profile, error: profileError } = await supabase
      .from('users')
      .insert([{
        id: authData.user.id,
        email,
        password_hash: '', // This will be handled by Supabase Auth
        name,
        plan: 'free',
        created_at: new Date().toISOString()
      }])
      .select('id, email, name, plan')
      .single();

    if (profileError) {
      console.error('Profile creation error:', profileError);
      // Note: User is created in auth.users but profile creation failed
      // In production, you might want to handle this more gracefully
    }

    res.status(201).json({
      success: true,
      data: {
        token: authData.session?.access_token || null,
        refreshToken: authData.session?.refresh_token || null,
        expiresIn: authData.session?.expires_in || 3600,
        user: {
          id: authData.user.id,
          email: authData.user.email || email,
          name: profile?.name || name,
          plan: profile?.plan || 'free'
        }
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to register user',
        timestamp: new Date().toISOString()
      }
    });
  }
});

// Login user
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validate input
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Email and password are required',
          timestamp: new Date().toISOString()
        }
      });
    }

    // Sign in with Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (authError || !authData.user) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'AUTHENTICATION_ERROR',
          message: authError?.message || 'Invalid email or password',
          timestamp: new Date().toISOString()
        }
      });
    }

    // Get user profile
    const { data: profile, error: profileError } = await supabase
      .from('users')
      .select('id, email, name, plan')
      .eq('id', authData.user.id)
      .single();

    if (profileError) {
      console.error('Profile fetch error:', profileError);
      return res.status(401).json({
        success: false,
        error: {
          code: 'AUTHENTICATION_ERROR',
          message: 'User profile not found',
          timestamp: new Date().toISOString()
        }
      });
    }

    res.json({
      success: true,
      data: {
        token: authData.session?.access_token || null,
        refreshToken: authData.session?.refresh_token || null,
        expiresIn: authData.session?.expires_in || 3600,
        user: {
          id: profile.id,
          email: profile.email,
          name: profile.name,
          plan: profile.plan
        }
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to authenticate user',
        timestamp: new Date().toISOString()
      }
    });
  }
});

// Refresh token
router.post('/refresh', async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Refresh token is required',
          timestamp: new Date().toISOString()
        }
      });
    }

    // Refresh session with Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.refreshSession({
      refresh_token: refreshToken
    });

    if (authError || !authData.user) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'AUTHENTICATION_ERROR',
          message: authError?.message || 'Invalid refresh token',
          timestamp: new Date().toISOString()
        }
      });
    }

    // Get user profile
    const { data: profile, error: profileError } = await supabase
      .from('users')
      .select('id, email, name, plan')
      .eq('id', authData.user.id)
      .single();

    if (profileError) {
      console.error('Profile fetch error:', profileError);
      return res.status(401).json({
        success: false,
        error: {
          code: 'AUTHENTICATION_ERROR',
          message: 'User profile not found',
          timestamp: new Date().toISOString()
        }
      });
    }

    res.json({
      success: true,
      data: {
        token: authData.session?.access_token || null,
        expiresIn: authData.session?.expires_in || 3600,
        user: {
          id: profile.id,
          email: profile.email,
          name: profile.name,
          plan: profile.plan
        }
      }
    });
  } catch (error) {
    console.error('Token refresh error:', error);
    res.status(401).json({
      success: false,
      error: {
        code: 'AUTHENTICATION_ERROR',
        message: 'Token refresh failed',
        timestamp: new Date().toISOString()
      }
    });
  }
});

export default router;