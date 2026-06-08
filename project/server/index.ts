import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

// Load environment variables
dotenv.config();

// Initialize Supabase client
const supabaseUrl = process.env.SUPABASE_URL || 'https://your-project.supabase.co';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'your-service-role-key';

export const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Import route modules
import authRoutes from './routes/auth';
import projectRoutes from './routes/projects';
import componentRoutes from './routes/components';
import assetRoutes from './routes/assets';

const app = express();
const PORT = 3001;

// Middleware
app.use(cors());
app.use(morgan('combined'));
app.use(express.json());

// Create demo account on startup
async function createDemoAccount() {
  try {
    console.log('🔧 Checking for demo account...');
    
    // Check if demo user already exists by listing users and filtering
    const { data: usersData, error: listError } = await supabase.auth.admin.listUsers();
    
    if (listError) {
      console.error('❌ Failed to check existing users:', listError.message);
      return;
    }
    
    const existingUser = usersData.users.find(user => user.email === 'test@example.com');
    
    if (existingUser) {
      console.log('✅ Demo account already exists: test@example.com');
      return;
    }
    
    // Create demo user
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: 'test@example.com',
      password: 'password123',
      email_confirm: true, // Skip email confirmation
      user_metadata: {
        name: 'Demo User'
      }
    });

    if (authError) {
      console.error('❌ Failed to create demo user:', authError.message);
      return;
    }

    if (!authData.user) {
      console.error('❌ Demo user creation failed: No user returned');
      return;
    }

    // Create profile record
    const { error: profileError } = await supabase
      .from('users')
      .insert([{
        id: authData.user.id,
        email: 'test@example.com',
        password_hash: '', // This will be handled by Supabase Auth
        name: 'Demo User',
        plan: 'pro', // Give demo user pro plan
        created_at: new Date().toISOString()
      }]);

    if (profileError) {
      console.error('❌ Failed to create demo user profile:', profileError.message);
    } else {
      console.log('✅ Demo account created successfully: test@example.com / password123');
    }
    
  } catch (error) {
    console.error('❌ Error creating demo account:', error);
  }
}
// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    service: 'api-gateway',
    timestamp: new Date().toISOString(),
    supabase: supabaseUrl ? 'configured' : 'not configured'
  });
});

// Mount API routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/projects', projectRoutes);
app.use('/api/v1', componentRoutes);
app.use('/api/v1', assetRoutes);

// Error handling middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('API Gateway Error:', err.stack);
  res.status(500).json({ 
    success: false,
    error: {
      code: 'INTERNAL_ERROR',
      message: 'Something went wrong!',
      timestamp: new Date().toISOString()
    }
  });
});

// Start server
app.listen(PORT, async () => {
  console.log(`🚀 API Gateway running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`🗄️  Supabase URL: ${supabaseUrl}`);
  console.log(`🔧 Environment: ${process.env.NODE_ENV || 'development'}`);
  
  // Create demo account after server starts
  await createDemoAccount();
});