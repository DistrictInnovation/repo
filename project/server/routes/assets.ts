import express from 'express';
import { authenticateToken, AuthenticatedRequest } from '../middleware/auth';
import { supabase } from '../index';

const router = express.Router();

// Apply authentication to all asset routes
router.use(authenticateToken);

// Get assets for a project
router.get('/projects/:projectId/assets', async (req: AuthenticatedRequest, res) => {
  try {
    const { projectId } = req.params;
    const userId = req.user!.id;
    const type = req.query.type as string;
    const format = req.query.format as string;
    const page = parseInt(req.query.page as string) || 1;
    const limit = Math.min(parseInt(req.query.limit as string) || 50, 100);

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
      .from('assets')
      .select('*', { count: 'exact' })
      .eq('project_id', projectId);

    // Apply filters
    if (type) {
      query = query.eq('type', type);
    }

    // Apply pagination
    const from = (page - 1) * limit;
    const to = from + limit - 1;
    query = query.range(from, to);

    const { data: assets, error, count } = await query;

    if (error) {
      throw error;
    }

    // Transform assets to match API specification
    const transformedAssets = (assets || []).map(asset => ({
      id: asset.id,
      name: asset.url?.split('/').pop() || 'unknown',
      type: asset.type,
      format: asset.url?.split('.').pop() || 'unknown',
      size: asset.file_size || 0,
      url: asset.url,
      downloadUrl: `/api/v1/projects/${projectId}/assets/${asset.id}/download`,
      metadata: asset.metadata || {}
    }));

    res.json({
      success: true,
      data: {
        assets: transformedAssets,
        pagination: {
          page,
          limit,
          total: count || 0,
          pages: Math.ceil((count || 0) / limit)
        }
      }
    });
  } catch (error) {
    console.error('Assets fetch error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to fetch assets',
        timestamp: new Date().toISOString()
      }
    });
  }
});

// Download specific asset
router.get('/projects/:projectId/assets/:assetId/download', async (req: AuthenticatedRequest, res) => {
  try {
    const { projectId, assetId } = req.params;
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

    const { data: asset, error } = await supabase
      .from('assets')
      .select('*')
      .eq('id', assetId)
      .eq('project_id', projectId)
      .single();

    if (error || !asset) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'Asset not found',
          timestamp: new Date().toISOString()
        }
      });
    }

    // TODO: Implement actual file download from storage
    // For now, redirect to the asset URL
    if (asset.url) {
      res.redirect(asset.url);
    } else {
      res.status(404).json({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'Asset file not found',
          timestamp: new Date().toISOString()
        }
      });
    }
  } catch (error) {
    console.error('Asset download error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to download asset',
        timestamp: new Date().toISOString()
      }
    });
  }
});

export default router;