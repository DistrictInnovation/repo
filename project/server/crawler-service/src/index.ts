import express from 'express';
import cors from 'cors';
import { WebCrawler } from './crawler';
import { CrawlRequest } from './types';

const app = express();
const PORT = 3002;

// Middleware
app.use(cors());
app.use(express.json());

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    service: 'crawler-service',
    timestamp: new Date().toISOString() 
  });
});

// Crawl endpoint
app.post('/crawl', async (req, res) => {
  try {
    const { url, projectId, options = {} }: CrawlRequest = req.body;
    
    if (!url) {
      return res.status(400).json({ 
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'URL is required',
          timestamp: new Date().toISOString()
        }
      });
    }

    if (!projectId) {
      return res.status(400).json({ 
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Project ID is required',
          timestamp: new Date().toISOString()
        }
      });
    }

    console.log(`🕷️  Starting crawl for project ${projectId}: ${url}`);
    
    // Initialize crawler and perform crawl
    const crawler = new WebCrawler();
    const crawlRequest: CrawlRequest = {
      url,
      projectId,
      options: {
        maxDepth: options.maxDepth || 1,
        followLinks: options.followLinks || false,
        includeAssets: options.includeAssets !== false, // Default to true
        ...options
      }
    };
    
    const result = await crawler.crawl(crawlRequest);
    
    if (result.success) {
      console.log(`✅ Crawl completed for project ${projectId}`);
      console.log(`   - Components: ${result.data.components.length}`);
      console.log(`   - Assets: ${result.data.assets.length}`);
      console.log(`   - Colors: ${result.data.styleGuide.colors.length}`);
    } else {
      console.log(`❌ Crawl failed for project ${projectId}:`, result.error?.message);
    }
    
    res.json(result);
    
  } catch (error) {
    console.error('❌ Crawler service error:', error);
    
    res.status(500).json({
      success: false,
      error: {
        code: 'CRAWLER_ERROR',
        message: error instanceof Error ? error.message : 'Unknown crawler error',
        timestamp: new Date().toISOString()
      }
    });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`🕷️  Crawler service running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`🔧 Ready to crawl websites and extract components`);
});