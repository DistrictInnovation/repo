import express from 'express';
import { authenticateToken, rateLimitByPlan, AuthenticatedRequest } from '../middleware/auth';
import { supabase } from '../index';
import axios from 'axios';
import { z } from 'zod';

// Input validation schemas
const createProjectSchema = z.object({
  url: z.string().url('Invalid URL format'),
  name: z.string().min(1).max(255).optional(),
  options: z.object({
    includeResponsive: z.boolean().optional(),
    generateFigma: z.boolean().optional(),
    frameworks: z.array(z.string()).optional(),
    depth: z.number().min(1).max(5).optional(),
    includeAssets: z.boolean().optional(),
    viewports: z.array(z.object({
      width: z.number().min(320).max(3840),
      height: z.number().min(240).max(2160),
      name: z.string()
    })).optional()
  }).optional()
});

const router = express.Router();

// Apply authentication to all project routes
router.use(authenticateToken);
router.use(rateLimitByPlan);

// Create new project
router.post('/', async (req: AuthenticatedRequest, res) => {
  try {
    // Validate input
    const validationResult = createProjectSchema.safeParse(req.body);
    if (!validationResult.success) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid input data',
          details: validationResult.error.errors,
          timestamp: new Date().toISOString()
        }
      });
    }

    const { url, name, options = {} } = validationResult.data;
    const userId = req.user!.id;

    // Additional URL validation for security
    const urlObj = new URL(url);
    const blockedDomains = ['localhost', '127.0.0.1', '0.0.0.0', 'internal'];
    const isBlocked = blockedDomains.some(domain => 
      urlObj.hostname.includes(domain) || urlObj.hostname === domain
    );
    
    if (isBlocked && process.env.NODE_ENV === 'production') {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'URL not allowed',
          timestamp: new Date().toISOString()
        }
      });
    }

    // Check for duplicate projects (same URL for same user within 1 hour)
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const { data: existingProject } = await supabase
      .from('projects')
      .select('id')
      .eq('user_id', userId)
      .eq('url', url)
      .gte('created_at', oneHourAgo)
      .single();

    if (existingProject) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Project with this URL already exists. Please wait before creating another.',
          timestamp: new Date().toISOString()
        }
      });
    }

    // Create project in database
    const { data: project, error } = await supabase
      .from('projects')
      .insert([{
        url,
        name: name || `Project for ${url}`,
        status: 'processing',
        user_id: userId,
        metadata: options,
        created_at: new Date().toISOString()
      }])
      .select('id, url, name, status, created_at')
      .single();

    if (error) {
      throw error;
    }

    // Trigger web crawler microservice
    console.log(`🚀 Starting processing for project ${project.id}: ${url}`);
    
    // Call crawler service asynchronously with timeout
    const crawlerPromise = triggerCrawlerService(project.id, url, options);
    
    // Set a timeout for the crawler service
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Crawler service timeout')), 300000); // 5 minutes
    });
    
    Promise.race([crawlerPromise, timeoutPromise]).catch(error => {
      console.error(`❌ Crawler service failed for project ${project.id}:`, error);
      
      // Update project status to failed
      supabase
        .from('projects')
        .update({ 
          status: 'failed',
          metadata: { ...options, error: error.message },
          updated_at: new Date().toISOString()
        })
        .eq('id', project.id)
        .then(() => console.log(`📝 Project ${project.id} marked as failed`));
    });

    res.status(201).json({
      success: true,
      data: {
        projectId: project.id,
        status: project.status,
        estimatedTime: 300, // 5 minutes
        createdAt: project.created_at,
        url: project.url,
        name: project.name
      }
    });
  } catch (error) {
    console.error('Project creation error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to create project',
        timestamp: new Date().toISOString()
      }
    });
  }
});

// Function to trigger crawler service with retry logic
async function triggerCrawlerService(projectId: string, url: string, options: any = {}) {
  const maxRetries = 3;
  let lastError: Error;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const crawlerServiceUrl = process.env.CRAWLER_SERVICE_URL || 'http://localhost:3002';
      
      console.log(`📡 Calling crawler service for project ${projectId} (attempt ${attempt})`);
      
      const response = await axios.post(`${crawlerServiceUrl}/crawl`, {
        url,
        projectId,
        options
      }, {
        timeout: 120000, // 2 minute timeout
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'ComponentCraft-API/1.0'
        }
      });

      if (response.data.success) {
        console.log(`✅ Crawler service completed for project ${projectId}`);
        
        // Process the crawled data and store in database
        await processCrawledData(projectId, response.data.data);
        
        // Update project status to completed
        await supabase
          .from('projects')
          .update({ 
            status: 'completed',
            updated_at: new Date().toISOString()
          })
          .eq('id', projectId);
          
        console.log(`📝 Project ${projectId} marked as completed`);
        return; // Success, exit retry loop
      } else {
        throw new Error(response.data.error?.message || 'Crawler service failed');
      }
    } catch (error) {
      lastError = error instanceof Error ? error : new Error('Unknown error');
      console.error(`❌ Crawler service attempt ${attempt} failed for project ${projectId}:`, lastError.message);
      
      if (attempt < maxRetries) {
        // Exponential backoff
        const delay = Math.pow(2, attempt) * 1000;
        console.log(`⏳ Retrying in ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }
  
  // All retries failed
  throw lastError;
}

// Function to process crawled data and store in database with transaction
async function processCrawledData(projectId: string, crawledData: any) {
  try {
    console.log(`📊 Processing crawled data for project ${projectId}`);
    
    // Validate crawled data structure
    if (!crawledData || typeof crawledData !== 'object') {
      throw new Error('Invalid crawled data structure');
    }

    // Use transaction for data consistency
    const { error: transactionError } = await supabase.rpc('begin_transaction');
    if (transactionError) {
      console.error('Failed to begin transaction:', transactionError);
    }

    try {
      // Store basic components in the components table
      await storeComponents(projectId, crawledData.components);
      
      // Store assets
      await storeAssets(projectId, crawledData.assets, crawledData.screenshots);
      
      // Store style guide
      await storeStyleGuide(projectId, crawledData.css);
      
      // Commit transaction
      const { error: commitError } = await supabase.rpc('commit_transaction');
      if (commitError) {
        console.error('Failed to commit transaction:', commitError);
      }
    } catch (error) {
      // Rollback transaction on error
      const { error: rollbackError } = await supabase.rpc('rollback_transaction');
      if (rollbackError) {
        console.error('Failed to rollback transaction:', rollbackError);
      }
      throw error;
    }

  } catch (error) {
    console.error(`❌ Failed to process crawled data for project ${projectId}:`, error);
    throw error;
  }
}

// Helper function to store components
async function storeComponents(projectId: string, components: any[]) {
  if (components && components.length > 0) {
    // Batch insert components in chunks to avoid memory issues
    const chunkSize = 100;
    for (let i = 0; i < components.length; i += chunkSize) {
      const chunk = components.slice(i, i + chunkSize);
      
      const componentsToInsert = chunk.map((component: any) => ({
        project_id: projectId,
        name: sanitizeString(component.tagName || 'Unknown Component'),
        category: getCategoryFromTagName(component.tagName),
        description: sanitizeString(`${component.tagName} element${component.className ? ` with class "${component.className}"` : ''}`),
        html_code: sanitizeString(`<${component.tagName}${component.className ? ` class="${component.className}"` : ''}${component.id ? ` id="${component.id}"` : ''}>${component.text || ''}</${component.tagName}>`),
        css_code: formatStyles(component.styles || {}),
        bounds: component.bounds || {},
        variants: [],
        created_at: new Date().toISOString()
      }));

      const { error: componentsError } = await supabase
        .from('components')
        .insert(componentsToInsert);

      if (componentsError) {
        console.error('❌ Failed to insert components chunk:', componentsError);
        throw componentsError;
      }
    }
    console.log(`✅ Inserted ${components.length} components`);
  }
}

// Helper function to store assets
async function storeAssets(projectId: string, assets: any[], screenshots: any[]) {
  const allAssets = [];
  
  // Process regular assets
  if (assets && assets.length > 0) {
    const assetsToInsert = assets.map((asset: any) => ({
      project_id: projectId,
      type: asset.type || 'unknown',
      url: sanitizeString(asset.url),
      metadata: asset.metadata || {},
      created_at: new Date().toISOString()
    }));
    allAssets.push(...assetsToInsert);
  }

  // Process screenshots
  if (screenshots && screenshots.length > 0) {
    const screenshotAssets = screenshots.map((screenshot: any) => ({
      project_id: projectId,
      type: 'image',
      url: `data:image/png;base64,${screenshot.buffer}`,
      metadata: {
        viewport: screenshot.viewport,
        width: screenshot.width,
        height: screenshot.height,
        type: 'screenshot'
      },
      created_at: new Date().toISOString()
    }));
    allAssets.push(...screenshotAssets);
  }

  if (allAssets.length > 0) {
    // Batch insert assets
    const chunkSize = 50;
    for (let i = 0; i < allAssets.length; i += chunkSize) {
      const chunk = allAssets.slice(i, i + chunkSize);
      
      const { error: assetsError } = await supabase
        .from('assets')
        .insert(chunk);

      if (assetsError) {
        console.error('❌ Failed to insert assets chunk:', assetsError);
        throw assetsError;
      }
    }
    console.log(`✅ Inserted ${allAssets.length} assets`);
  }
}

// Helper function to store style guide
async function storeStyleGuide(projectId: string, css: string) {
  const styleGuide = {
    colors: extractColorsFromCSS(css || ''),
    typography: extractTypographyFromCSS(css || ''),
    spacing: { unit: 'px', scale: [4, 8, 12, 16, 20, 24, 32, 40, 48, 64] },
    breakpoints: [
      { name: 'mobile', width: '768px' },
      { name: 'tablet', width: '1024px' },
      { name: 'desktop', width: '1280px' }
    ]
  };

  const { error: styleGuideError } = await supabase
    .from('style_guides')
    .insert([{
      project_id: projectId,
      colors: styleGuide.colors,
      typography: styleGuide.typography,
      spacing: styleGuide.spacing,
      breakpoints: styleGuide.breakpoints,
      created_at: new Date().toISOString()
    }]);

  if (styleGuideError) {
    console.error('❌ Failed to insert style guide:', styleGuideError);
    throw styleGuideError;
  } else {
    console.log('✅ Inserted style guide');
  }
}

// Security: Sanitize strings to prevent XSS
function sanitizeString(str: string): string {
  if (!str || typeof str !== 'string') return '';
  return str
    .replace(/[<>]/g, '') // Remove potential HTML tags
    .substring(0, 1000) // Limit length
    .trim();
}

// Helper functions
function getCategoryFromTagName(tagName: string): string {
  const categoryMap: Record<string, string> = {
    'button': 'buttons',
    'input': 'forms',
    'textarea': 'forms',
    'select': 'forms',
    'nav': 'navigation',
    'header': 'layout',
    'footer': 'layout',
    'aside': 'layout',
    'main': 'layout',
    'section': 'layout',
    'article': 'content'
  };
  
  return categoryMap[tagName?.toLowerCase()] || 'components';
}

function formatStyles(styles: Record<string, string>): string {
  return Object.entries(styles)
    .map(([property, value]) => `  ${property}: ${value};`)
    .join('\n');
}

function extractColorsFromCSS(css: string): string[] {
  const colorRegex = /#[0-9a-fA-F]{3,6}|rgb\([^)]+\)|rgba\([^)]+\)|hsl\([^)]+\)|hsla\([^)]+\)/g;
  const matches = css.match(colorRegex) || [];
  return [...new Set(matches)].slice(0, 20); // Limit to 20 unique colors
}

function extractTypographyFromCSS(css: string): any {
  // Basic typography extraction - this could be enhanced
  return {
    headings: [
      { family: 'Arial, sans-serif', size: '32px', weight: '600', lineHeight: '1.2' },
      { family: 'Arial, sans-serif', size: '24px', weight: '600', lineHeight: '1.3' },
      { family: 'Arial, sans-serif', size: '20px', weight: '600', lineHeight: '1.4' }
    ],
    body: [
      { family: 'Arial, sans-serif', size: '16px', weight: '400', lineHeight: '1.5' }
    ],
    captions: [
      { family: 'Arial, sans-serif', size: '14px', weight: '400', lineHeight: '1.4' }
    ]
  };
}

// Get all projects for user
router.get('/', async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user!.id;
    const page = parseInt(req.query.page as string) || 1;
    const limit = Math.min(parseInt(req.query.limit as string) || 10, 100);
    const status = req.query.status as string;
    const sort = req.query.sort as string || 'created_at';
    const order = req.query.order as string || 'desc';

    let query = supabase
      .from('projects')
      .select('id, name, url, status, created_at, updated_at', { count: 'exact' })
      .eq('user_id', userId);

    // Apply filters
    if (status) {
      query = query.eq('status', status);
    }

    // Apply sorting
    query = query.order(sort, { ascending: order === 'asc' });

    // Apply pagination
    const from = (page - 1) * limit;
    const to = from + limit - 1;
    query = query.range(from, to);

    const { data: projects, error, count } = await query;

    if (error) {
      throw error;
    }

    // Get component counts for each project
    const projectsWithCounts = await Promise.all(
      (projects || []).map(async (project) => {
        const { count: componentsCount } = await supabase
          .from('components')
          .select('*', { count: 'exact', head: true })
          .eq('project_id', project.id);

        return {
          ...project,
          componentsCount: componentsCount || 0,
          figmaFileId: null // TODO: Get from figma_files table when implemented
        };
      })
    );

    res.json({
      success: true,
      data: {
        projects: projectsWithCounts,
        pagination: {
          page,
          limit,
          total: count || 0,
          pages: Math.ceil((count || 0) / limit)
        }
      }
    });
  } catch (error) {
    console.error('Projects fetch error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to fetch projects',
        timestamp: new Date().toISOString()
      }
    });
  }
});

// Get specific project
router.get('/:projectId', async (req: AuthenticatedRequest, res) => {
  try {
    const { projectId } = req.params;
    const userId = req.user!.id;

    const { data: project, error } = await supabase
      .from('projects')
      .select('*')
      .eq('id', projectId)
      .eq('user_id', userId)
      .single();

    if (error || !project) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'Project not found',
          timestamp: new Date().toISOString()
        }
      });
    }

    // Get component count
    const { count: componentsCount } = await supabase
      .from('components')
      .select('*', { count: 'exact', head: true })
      .eq('project_id', projectId);

    res.json({
      success: true,
      data: {
        ...project,
        componentsCount: componentsCount || 0,
        figmaFileId: null, // TODO: Get from figma_files table
        figmaUrl: null, // TODO: Get from figma_files table
        statistics: {
          processingTime: 298, // TODO: Calculate from actual processing
          crawledPages: 5, // TODO: Get from actual crawling
          extractedComponents: componentsCount || 0,
          generatedAssets: 150 // TODO: Calculate from assets table
        }
      }
    });
  } catch (error) {
    console.error('Project fetch error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to fetch project',
        timestamp: new Date().toISOString()
      }
    });
  }
});

// Get project status
router.get('/:projectId/status', async (req: AuthenticatedRequest, res) => {
  try {
    const { projectId } = req.params;
    const userId = req.user!.id;

    const { data: project, error } = await supabase
      .from('projects')
      .select('id, status, created_at, updated_at')
      .eq('id', projectId)
      .eq('user_id', userId)
      .single();

    if (error || !project) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'Project not found',
          timestamp: new Date().toISOString()
        }
      });
    }

    // TODO: Get actual processing status from queue/cache
    // For now, simulate status based on time elapsed
    const createdAt = new Date(project.created_at);
    const now = new Date();
    const elapsedMinutes = (now.getTime() - createdAt.getTime()) / (1000 * 60);

    let currentStage = 'crawling';
    let progress = 0;

    if (elapsedMinutes > 5) {
      currentStage = 'completed';
      progress = 100;
    } else if (elapsedMinutes > 4) {
      currentStage = 'creating-figma';
      progress = 80;
    } else if (elapsedMinutes > 3) {
      currentStage = 'generating';
      progress = 60;
    } else if (elapsedMinutes > 2) {
      currentStage = 'extracting';
      progress = 40;
    } else if (elapsedMinutes > 1) {
      currentStage = 'analyzing';
      progress = 20;
    }

    res.json({
      success: true,
      data: {
        projectId: project.id,
        status: project.status,
        currentStage,
        progress,
        message: getStageMessage(currentStage),
        estimatedTimeRemaining: Math.max(0, 300 - (elapsedMinutes * 60)),
        stages: [
          { name: 'crawling', status: progress > 20 ? 'completed' : 'processing', progress: Math.min(100, Math.max(0, progress * 5)) },
          { name: 'analyzing', status: progress > 40 ? 'completed' : progress > 20 ? 'processing' : 'pending', progress: Math.min(100, Math.max(0, (progress - 20) * 5)) },
          { name: 'extracting', status: progress > 60 ? 'completed' : progress > 40 ? 'processing' : 'pending', progress: Math.min(100, Math.max(0, (progress - 40) * 5)) },
          { name: 'generating', status: progress > 80 ? 'completed' : progress > 60 ? 'processing' : 'pending', progress: Math.min(100, Math.max(0, (progress - 60) * 5)) },
          { name: 'creating-figma', status: progress === 100 ? 'completed' : progress > 80 ? 'processing' : 'pending', progress: Math.min(100, Math.max(0, (progress - 80) * 5)) }
        ]
      }
    });
  } catch (error) {
    console.error('Project status error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to get project status',
        timestamp: new Date().toISOString()
      }
    });
  }
});

// Delete project
router.delete('/:projectId', async (req: AuthenticatedRequest, res) => {
  try {
    const { projectId } = req.params;
    const userId = req.user!.id;

    // Delete project and all related data (cascading)
    const { error } = await supabase
      .from('projects')
      .delete()
      .eq('id', projectId)
      .eq('user_id', userId);

    if (error) {
      throw error;
    }

    res.json({
      success: true,
      message: 'Project deleted successfully'
    });
  } catch (error) {
    console.error('Project deletion error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to delete project',
        timestamp: new Date().toISOString()
      }
    });
  }
});

// Get style guide for a project
router.get('/:projectId/styleguide', async (req: AuthenticatedRequest, res) => {
  try {
    const { projectId } = req.params;
    const userId = req.user!.id;

    // Verify project ownership
    const { data: project, error: projectError } = await supabase
      .from('projects')
      .select('id')
      .eq('id', projectId)
      .eq('user_id', userId)
      .single();

    if (projectError || !project) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'Project not found',
          timestamp: new Date().toISOString()
        }
      });
    }

    const { data: styleGuide, error } = await supabase
      .from('style_guides')
      .select('*')
      .eq('project_id', projectId)
      .single();

    if (error || !styleGuide) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'Style guide not found',
          timestamp: new Date().toISOString()
        }
      });
    }

    res.json({
      success: true,
      data: {
        colors: styleGuide.colors || [],
        typography: styleGuide.typography || {},
        spacing: styleGuide.spacing || {},
        breakpoints: styleGuide.breakpoints || []
      }
    });
  } catch (error) {
    console.error('Style guide fetch error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to fetch style guide',
        timestamp: new Date().toISOString()
      }
    });
  }
});

function getStageMessage(stage: string): string {
  const messages = {
    crawling: 'Crawling website and extracting HTML/CSS/JavaScript...',
    analyzing: 'Analyzing visual components and layout structures...',
    extracting: 'Extracting reusable UI elements and patterns...',
    generating: 'Generating code snippets and component library...',
    'creating-figma': 'Creating Figma design file and components...',
    completed: 'Asset generation completed successfully!'
  };
  return messages[stage as keyof typeof messages] || 'Processing...';
}

export default router;