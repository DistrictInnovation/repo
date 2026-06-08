// Supabase Connection Diagnostic Script
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

async function diagnoseSupabase() {
  console.log('🔍 Starting Supabase Diagnostic...\n');
  
  // Step 1: Check Environment Variables
  console.log('1. Checking Environment Variables:');
  console.log('   SUPABASE_URL:', process.env.SUPABASE_URL ? '✅ Set' : '❌ Missing');
  console.log('   SUPABASE_ANON_KEY:', process.env.SUPABASE_ANON_KEY ? '✅ Set' : '❌ Missing');
  console.log('   SUPABASE_SERVICE_ROLE_KEY:', process.env.SUPABASE_SERVICE_ROLE_KEY ? '✅ Set' : '❌ Missing');
  
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    console.log('\n❌ Missing required Supabase environment variables!');
    console.log('Please check your .env file and ensure these variables are set:');
    console.log('- SUPABASE_URL=https://your-project-ref.supabase.co');
    console.log('- SUPABASE_SERVICE_ROLE_KEY=eyJ...');
    return;
  }
  
  console.log('\n2. Testing Supabase Connection:');
  
  try {
    // Initialize Supabase client
    const supabase = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    );
    
    console.log('   ✅ Supabase client initialized');
    
    // Test basic connection by checking auth users
    console.log('   🔍 Testing connection by listing users...');
    const { data: usersData, error: listError } = await supabase.auth.admin.listUsers();
    
    if (listError) {
      console.log('   ❌ Failed to connect to Supabase:', listError.message);
      console.log('   Error details:', listError);
      return;
    }
    
    console.log(`   ✅ Successfully connected! Found ${usersData.users.length} existing users`);
    
    // Test creating a test user
    console.log('\n3. Testing User Creation:');
    const testEmail = `test-${Date.now()}@example.com`;
    console.log(`   🔍 Attempting to create test user: ${testEmail}`);
    
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: testEmail,
      password: 'testpassword123',
      email_confirm: true,
      user_metadata: {
        name: 'Test User'
      }
    });
    
    if (authError) {
      console.log('   ❌ Failed to create user:', authError.message);
      console.log('   Error details:', authError);
      
      // Check common issues
      if (authError.message.includes('already registered')) {
        console.log('   💡 This might be because the user already exists');
      } else if (authError.message.includes('Invalid API key')) {
        console.log('   💡 Check that you\'re using the SERVICE_ROLE_KEY, not the ANON_KEY');
      } else if (authError.message.includes('signup is disabled')) {
        console.log('   💡 Check your Supabase project settings - email signup might be disabled');
      }
      return;
    }
    
    if (!authData.user) {
      console.log('   ❌ User creation returned no user data');
      return;
    }
    
    console.log('   ✅ Test user created successfully!');
    console.log(`   User ID: ${authData.user.id}`);
    console.log(`   Email: ${authData.user.email}`);
    
    // Test profile creation
    console.log('\n4. Testing User Profile Creation:');
    console.log('   🔍 Attempting to create user profile record...');
    
    const { error: profileError } = await supabase
      .from('users')
      .insert([{
        id: authData.user.id,
        email: testEmail,
        password_hash: '', // This will be handled by Supabase Auth
        name: 'Test User',
        plan: 'free',
        created_at: new Date().toISOString()
      }]);
    
    if (profileError) {
      console.log('   ❌ Failed to create user profile:', profileError.message);
      console.log('   Error details:', profileError);
      
      if (profileError.message.includes('relation "users" does not exist')) {
        console.log('   💡 The users table doesn\'t exist. You need to run the database migration.');
      } else if (profileError.message.includes('violates row-level security policy')) {
        console.log('   💡 Row Level Security policy is blocking the insert. Check your RLS policies.');
      }
    } else {
      console.log('   ✅ User profile created successfully!');
    }
    
    // Clean up test user
    console.log('\n5. Cleaning up test user...');
    const { error: deleteError } = await supabase.auth.admin.deleteUser(authData.user.id);
    if (deleteError) {
      console.log('   ⚠️  Failed to delete test user:', deleteError.message);
    } else {
      console.log('   ✅ Test user cleaned up');
    }
    
    console.log('\n🎉 Diagnostic completed successfully!');
    console.log('Your Supabase connection is working correctly.');
    
  } catch (error) {
    console.log('\n❌ Unexpected error during diagnostic:', error.message);
    console.log('Error details:', error);
  }
}

// Run the diagnostic
diagnoseSupabase().catch(console.error);