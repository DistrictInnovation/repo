import express from 'express';
import { authenticateToken, AuthenticatedRequest } from '../middleware/auth';
import { supabase } from '../index';

const router = express.Router();

// Apply authentication to all component routes
router.use(authenticateToken);

// Get components for a project
router.get('/projects/:projectId/components', async (req: AuthenticatedRequest, res) => {
  try {
    const { projectId } = req.params;
    const userId = req.user!.id;
    const category = req.query.category as string;
    const framework = req.query.framework as string;
    const page = parseInt(req.query.page as string) || 1;
    const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);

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

    let query = supabase
      .from('components')
      .select('*', { count: 'exact' })
      .eq('project_id', projectId);

    // Apply filters
    if (category) {
      query = query.eq('category', category);
    }

    // Apply pagination
    const from = (page - 1) * limit;
    const to = from + limit - 1;
    query = query.range(from, to);

    const { data: components, error, count } = await query;

    if (error) {
      throw error;
    }

    // Transform components to match API specification
    const transformedComponents = (components || []).map(component => ({
      id: component.id,
      name: component.name,
      category: component.category,
      description: component.description || '',
      bounds: component.bounds || { x: 0, y: 0, width: 0, height: 0 },
      variants: component.variants || [],
      figmaComponentId: component.figma_component_id,
      accessibility: {
        score: 95, // TODO: Calculate actual accessibility score
        issues: [],
        recommendations: []
      }
    }));

    res.json({
      success: true,
      data: {
        components: transformedComponents,
        pagination: {
          page,
          limit,
          total: count || 0,
          pages: Math.ceil((count || 0) / limit)
        }
      }
    });
  } catch (error) {
    console.error('Components fetch error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to fetch components',
        timestamp: new Date().toISOString()
      }
    });
  }
});

// Get specific component
router.get('/projects/:projectId/components/:componentId', async (req: AuthenticatedRequest, res) => {
  try {
    const { projectId, componentId } = req.params;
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

    const { data: component, error } = await supabase
      .from('components')
      .select('*')
      .eq('id', componentId)
      .eq('project_id', projectId)
      .single();

    if (error || !component) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'Component not found',
          timestamp: new Date().toISOString()
        }
      });
    }

    // Transform component to match API specification
    const transformedComponent = {
      id: component.id,
      name: component.name,
      category: component.category,
      description: component.description || '',
      bounds: component.bounds || { x: 0, y: 0, width: 0, height: 0 },
      variants: component.variants || [],
      code: {
        html: component.html_code || '',
        css: component.css_code || '',
        react: component.js_code || '', // TODO: Generate framework-specific code
        vue: '', // TODO: Generate Vue code
        angular: '' // TODO: Generate Angular code
      },
      figmaComponentId: component.figma_component_id,
      screenshots: [], // TODO: Get from assets table
      usage: {
        frequency: 1, // TODO: Calculate actual usage
        pages: ['home'], // TODO: Get from actual analysis
        contexts: ['navigation'] // TODO: Get from actual analysis
      },
      accessibility: {
        score: 95, // TODO: Calculate actual accessibility score
        issues: [],
        recommendations: []
      }
    };

    res.json({
      success: true,
      data: transformedComponent
    });
  } catch (error) {
    console.error('Component fetch error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to fetch component',
        timestamp: new Date().toISOString()
      }
    });
  }
});

export default router;