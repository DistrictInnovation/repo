# Figma Integration Database Changes Plan

## Overview
To fully support Figma integration in ComponentCraft, we need to add columns to store Figma file information in the projects table.

## Required Changes to `supabase/migrations/20250717045825_mute_hall.sql`

### 1. Add Figma Columns to Projects Table
Add the following columns to the `projects` table:

```sql
-- Add Figma integration columns to projects table
ALTER TABLE projects ADD COLUMN IF NOT EXISTS figma_file_id text;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS figma_url text;
```

### 2. Create Index for Performance
```sql
-- Create index for Figma file lookups
CREATE INDEX IF NOT EXISTS idx_projects_figma_file_id ON projects(figma_file_id);
```

## Column Descriptions

- **figma_file_id**: Stores the unique Figma file identifier returned by the Figma API
- **figma_url**: Stores the public URL to access the generated Figma design file

## Benefits
1. **Direct Integration**: Links each project to its corresponding Figma design file
2. **Quick Access**: Users can directly open Figma files from the application
3. **Status Tracking**: Enables tracking of Figma file generation status
4. **Performance**: Indexed for fast lookups

## Implementation Notes
- These columns are nullable to support existing projects without Figma files
- The figma_file_id will be populated when Figma file generation completes successfully
- The figma_url provides direct access for users and teams

## Next Steps
1. Update the migration file with these changes
2. Update the backend API to populate these fields
3. Update the frontend to display Figma file links
4. Test the integration end-to-end