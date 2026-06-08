import { Request, Response, NextFunction } from 'express';
import { supabase } from '../index';
import { LRUCache } from 'lru-cache';

// Cache for user data to reduce database queries
const profileCache = new LRUCache<string, any>({
  max: 1000,
  ttl: 1000 * 60 * 5 // 5 minutes
});

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    name: string;
    plan: string;
  };
}

export const authenticateToken = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'AUTHENTICATION_ERROR',
          message: 'Access token required',
          timestamp: new Date().toISOString()
        }
      });
    }

    // Verify Supabase token and get user
    const { data: { user: authUser }, error: authError } = await supabase.auth.getUser(token);

    if (authError || !authUser) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'AUTHENTICATION_ERROR',
          message: 'Invalid or expired token',
          timestamp: new Date().toISOString()
        }
      });
    }

    // Check cache first
    const cacheKey = `profile:${authUser.id}`;
    let profile = profileCache.get(cacheKey);

    if (!profile) {
      // Get user profile from Supabase only if not in cache
      const { data: profileData, error: profileError } = await supabase
        .from('users')
        .select('id, email, name, plan')
        .eq('id', authUser.id)
        .single();

      if (profileError || !profileData) {
        return res.status(401).json({
          success: false,
          error: {
            code: 'AUTHENTICATION_ERROR',
            message: 'User profile not found',
            timestamp: new Date().toISOString()
          }
        });
      }

      profile = profileData;
      profileCache.set(cacheKey, profile);
    }
    
    req.user = profile;
    next();
  } catch (error) {
    console.error('Authentication error:', error);
    return res.status(401).json({
      success: false,
      error: {
        code: 'AUTHENTICATION_ERROR',
        message: 'Authentication failed',
        timestamp: new Date().toISOString()
      }
    });
  }
};

// Rate limiting with Redis-like in-memory store
const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

export const rateLimitByPlan = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  const plan = req.user?.plan || 'free';
  const userId = req.user?.id;
  
  if (!userId) {
    return next();
  }

  const limits = {
    free: { requests: 10, window: 60000 }, // 10 requests per minute
    pro: { requests: 100, window: 60000 }, // 100 requests per minute
    enterprise: { requests: 1000, window: 60000 } // 1000 requests per minute
  };

  const limit = limits[plan as keyof typeof limits] || limits.free;
  const now = Date.now();
  const key = `rate_limit:${userId}`;
  
  let userLimit = rateLimitStore.get(key);
  
  if (!userLimit || now > userLimit.resetTime) {
    userLimit = { count: 0, resetTime: now + limit.window };
    rateLimitStore.set(key, userLimit);
  }
  
  if (userLimit.count >= limit.requests) {
    return res.status(429).json({
      success: false,
      error: {
        code: 'RATE_LIMIT_ERROR',
        message: 'Rate limit exceeded',
        timestamp: new Date().toISOString()
      }
    });
  }
  
  userLimit.count++;
  
  next();
};