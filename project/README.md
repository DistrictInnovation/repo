## Development Setup

### Prerequisites
- Node.js 18+ 
- Supabase account and project
- Environment variables configured

### Backend Setup

1. **Install Dependencies:**
   ```bash
   npm install
   ```

2. **Configure Environment:**
   ```bash
   cp .env.example .env
   # Edit .env with your Supabase credentials
   ```

3. **Set up Database:**
   - Create a new Supabase project
   - Run the migration: `supabase/migrations/create_initial_schema.sql`
   - Or use the Supabase dashboard to execute the SQL

4. **Start Development Servers:**
   ```bash
   # Start frontend, backend, and crawler service
   npm run dev:full
   
   # Or start individually:
   npm run dev          # Frontend only (port 5173)
   npm run dev:server   # Backend only (port 3001)
   npm run dev:crawler  # Crawler service only (port 3002)
   ```

### API Endpoints

The backend services are now available:

**Main API Gateway (port 3001):**
- `POST /api/v1/auth/register` - User registration
- `POST /api/v1/auth/login` - User login
- `POST /api/v1/projects` - Create new project
- `GET /api/v1/projects` - List user projects
- `GET /api/v1/projects/:id/status` - Get project status
- `GET /api/v1/projects/:id/components` - Get project components

**Crawler Service (port 3002):**
- `GET /health` - Health check
- `POST /crawl` - Crawl a website (internal service)

### Next Steps

The API gateway, database, and web crawler are now functional. To complete the application:

1. **Connect Frontend to Backend** - Update `src/App.tsx` to use real API calls
2. **Enhance Component Analysis** - Improve AI-powered component detection
3. **Integrate Figma API** - Add Figma file generation capabilities
4. **Add Real-time Updates** - Implement WebSocket for live progress updates

## Project Overview