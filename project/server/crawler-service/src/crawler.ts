import axios from 'axios';
import cheerio from 'cheerio';
import { CrawlRequest, CrawlResult, Component, Asset, StyleGuide } from './types';

export class WebCrawler {
  private readonly timeout = 30000; // 30 seconds
  private readonly maxRetries = 3;

  async crawl(request: CrawlRequest): Promise<CrawlResult> {
    try {
      console.log(`🔍 Starting crawl for: ${request.url}`);
      
      // Fetch the webpage
      const response = await this.fetchPage(request.url);
      const $ = cheerio.load(response.data);
      
      // Extract components
      const components = await this.extractComponents($, request.url);
      
      // Extract assets
      const assets = await this.extractAssets($, request.url);
      
      // Extract style guide
      const styleGuide = await this.extractStyleGuide($);
      
      console.log(`✅ Crawl completed: ${components.length} components, ${assets.length} assets`);
      
      return {
        success: true,
        data: {
          components,
          assets,
          styleGuide
        }
      };
    } catch (error) {
      console.error('❌ Crawl failed:', error);
      
      return {
        success: false,
        data: {
          components: [],
          assets: [],
          styleGuide: {
            colors: [],
            typography: { fontFamilies: [], fontSizes: [], fontWeights: [], lineHeights: [] },
            spacing: { unit: 'px', scale: [] },
            breakpoints: []
          }
        },
        error: {
          code: 'CRAWL_ERROR',
          message: error instanceof Error ? error.message : 'Unknown crawling error',
          details: error instanceof Error ? error.stack : undefined
        }
      };
    }
  }

  private async fetchPage(url: string) {
    const config = {
      timeout: this.timeout,
      headers: {
        'User-Agent': 'ComponentCraft-Crawler/1.0.0',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
        'Accept-Encoding': 'gzip, deflate',
        'Connection': 'keep-alive',
        'Upgrade-Insecure-Requests': '1'
      }
    };

    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      try {
        console.log(`📡 Fetching page (attempt ${attempt}/${this.maxRetries}): ${url}`);
        return await axios.get(url, config);
      } catch (error) {
        if (attempt === this.maxRetries) {
          throw new Error(`Failed to fetch page after ${this.maxRetries} attempts: ${error}`);
        }
        console.log(`⚠️  Attempt ${attempt} failed, retrying...`);
        await this.delay(1000 * attempt); // Exponential backoff
      }
    }
    
    throw new Error('Max retries exceeded');
  }

  private async extractComponents($: cheerio.CheerioAPI, baseUrl: string): Promise<Component[]> {
    const components: Component[] = [];
    
    // Common component selectors
    const componentSelectors = [
      'header', 'nav', 'main', 'section', 'article', 'aside', 'footer',
      '.component', '.widget', '.module', '.block',
      '[class*="component"]', '[class*="widget"]', '[class*="module"]',
      '.card', '.button', '.form', '.modal', '.dropdown', '.accordion',
      '[data-component]', '[data-widget]', '[data-module]'
    ];

    for (const selector of componentSelectors) {
      $(selector).each((index, element) => {
        const $element = $(element);
        const tagName = element.tagName?.toLowerCase() || 'div';
        const className = $element.attr('class') || '';
        const id = $element.attr('id') || '';
        
        // Skip if element is too small or likely not a component
        const text = $element.text().trim();
        if (text.length < 10 && !className && !id) return;
        
        // Generate component name
        const name = this.generateComponentName(tagName, className, id, index);
        
        // Extract bounds (approximate)
        const bounds = {
          x: 0,
          y: 0,
          width: 0,
          height: 0
        };
        
        // Get HTML and CSS
        const htmlCode = $.html($element);
        const cssCode = this.extractElementCSS($element);
        
        components.push({
          name,
          category: this.categorizeComponent(tagName, className),
          description: `${tagName} component${className ? ` with class "${className}"` : ''}`,
          htmlCode,
          cssCode,
          jsCode: this.extractElementJS($element),
          bounds,
          variants: []
        });
      });
    }
    
    return components.slice(0, 50); // Limit to prevent overwhelming results
  }

  private async extractAssets($: cheerio.CheerioAPI, baseUrl: string): Promise<Asset[]> {
    const assets: Asset[] = [];
    const baseUrlObj = new URL(baseUrl);
    
    // Extract images
    $('img').each((_, element) => {
      const src = $(element).attr('src');
      if (src && src.trim() !== '') {
        const absoluteUrl = this.resolveUrl(src, baseUrlObj);
        assets.push({
          type: 'image',
          url: absoluteUrl,
          metadata: {
            alt: $(element).attr('alt') || '',
            width: $(element).attr('width'),
            height: $(element).attr('height')
          }
        });
      }
    });
    
    // Extract fonts
    $('link[rel="stylesheet"], style').each((_, element) => {
      const href = $(element).attr('href');
      if (href && href.trim() !== '' && (href.includes('fonts.googleapis.com') || href.includes('font'))) {
        assets.push({
          type: 'font',
          url: this.resolveUrl(href, baseUrlObj),
          metadata: {}
        });
      }
    });
    
    return assets;
  }

  private async extractStyleGuide($: cheerio.CheerioAPI): Promise<StyleGuide> {
    const colors: any[] = [];
    const fontFamilies: string[] = [];
    const fontSizes: number[] = [];
    
    // Extract colors from CSS (basic implementation)
    $('style, link[rel="stylesheet"]').each((_, element) => {
      const content = $(element).html() || '';
      const colorMatches = content.match(/#[0-9a-fA-F]{6}|#[0-9a-fA-F]{3}|rgb\([^)]+\)|rgba\([^)]+\)/g);
      if (colorMatches) {
        colorMatches.forEach(color => {
          if (!colors.find(c => c.hex === color)) {
            colors.push({
              name: `Color ${colors.length + 1}`,
              hex: color,
              rgb: { r: 0, g: 0, b: 0 }, // Would need proper parsing
              usage: 'Unknown'
            });
          }
        });
      }
    });
    
    return {
      colors: colors.slice(0, 20), // Limit colors
      typography: {
        fontFamilies,
        fontSizes,
        fontWeights: [400, 500, 600, 700],
        lineHeights: [1.2, 1.4, 1.6]
      },
      spacing: {
        unit: 'px',
        scale: [4, 8, 12, 16, 20, 24, 32, 40, 48, 64]
      },
      breakpoints: [
        { name: 'mobile', width: 768 },
        { name: 'tablet', width: 1024 },
        { name: 'desktop', width: 1200 }
      ]
    };
  }

  private generateComponentName(tagName: string, className: string, id: string, index: number): string {
    if (id) return `${tagName}-${id}`;
    if (className) {
      const firstClass = className.split(' ')[0];
      return `${tagName}-${firstClass}`;
    }
    return `${tagName}-component-${index + 1}`;
  }

  private categorizeComponent(tagName: string, className: string): string {
    const classLower = className.toLowerCase();
    
    if (tagName === 'header' || classLower.includes('header')) return 'Navigation';
    if (tagName === 'nav' || classLower.includes('nav')) return 'Navigation';
    if (tagName === 'footer' || classLower.includes('footer')) return 'Layout';
    if (classLower.includes('button') || classLower.includes('btn')) return 'Interactive';
    if (classLower.includes('form') || classLower.includes('input')) return 'Forms';
    if (classLower.includes('card') || classLower.includes('tile')) return 'Content';
    if (classLower.includes('modal') || classLower.includes('popup')) return 'Overlay';
    
    return 'Layout';
  }

  private extractElementCSS($element: cheerio.Cheerio<cheerio.Element>): string {
    const style = $element.attr('style') || '';
    const className = $element.attr('class') || '';
    
    let css = '';
    if (style) {
      css += `/* Inline styles */\n.${className.split(' ')[0] || 'element'} {\n  ${style}\n}\n`;
    }
    
    return css;
  }

  private extractElementJS($element: cheerio.Cheerio<cheerio.Element>): string {
    const onClick = $element.attr('onclick');
    if (onClick) {
      return `// Event handler\n${onClick}`;
    }
    return '';
  }

  private resolveUrl(url: string, baseUrl: URL): string {
    try {
      // Return original URL if it's empty or just whitespace
      if (!url || url.trim() === '') {
        return url;
      }
      return new URL(url, baseUrl).href;
    } catch {
      return url;
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}