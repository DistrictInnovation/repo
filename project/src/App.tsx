import React, { useState } from 'react';
import axios from 'axios';
import LandingPage from './components/LandingPage';
import FAQPage from './components/FAQPage';
import { Globe, Download, FileCode, Figma, Upload, CheckCircle, AlertCircle, Loader2, Zap, Code2, Palette, ArrowLeft } from 'lucide-react';

// API Configuration
const API_BASE_URL = '/api/v1';

// Create axios instance with default config
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Add request interceptor to include auth token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('authToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Add response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', error);
    
    if (error.response?.status === 401) {
      localStorage.removeItem('authToken');
      localStorage.removeItem('user');
      window.location.reload();
    }
    return Promise.reject(error);
  }
);

interface GenerationResult {
  componentLibrary: ComponentLibraryResult;
  figmaFile: FigmaFileResult;
  fullWebsiteDesign: WebsiteDesignResult;
}

interface ComponentLibraryResult {
  components: UIComponent[];
  codeSnippets: CodeSnippet[];
  styleGuide: StyleGuide;
}

interface FigmaFileResult {
  fileId: string;
  fileUrl: string;
  componentCount: number;
}

interface WebsiteDesignResult {
  figmaUrl: string;
  pages: string[];
  responsive: boolean;
}

interface UIComponent {
  id: string;
  name: string;
  category: string;
  description: string;
  codeSnippet: string;
  styles: string;
  variants: string[];
}

interface CodeSnippet {
  language: string;
  framework: string;
  code: string;
}

interface StyleGuide {
  colors: string[];
  typography: TypographySystem;
  spacing: SpacingSystem;
  breakpoints: Breakpoint[];
}

interface TypographySystem {
  headings: FontStyle[];
  body: FontStyle[];
  captions: FontStyle[];
}

interface FontStyle {
  family: string;
  size: string;
  weight: string;
  lineHeight: string;
}

interface SpacingSystem {
  unit: string;
  scale: number[];
}

interface Breakpoint {
  name: string;
  width: string;
}

type ProcessingStep = 'crawling' | 'analyzing' | 'extracting' | 'generating' | 'creating-figma' | 'completed';

function App() {
  const [showLandingPage, setShowLandingPage] = useState(true);
  const [showFAQPage, setShowFAQPage] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(!!localStorage.getItem('authToken'));
  const [authToken, setAuthToken] = useState(localStorage.getItem('authToken'));
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem('user');
    return savedUser ? JSON.parse(savedUser) : null;
  });
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [signupForm, setSignupForm] = useState({ 
    email: '', 
    password: '', 
    confirmPassword: '', 
    name: '' 
  });
  const [url, setUrl] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentStep, setCurrentStep] = useState<ProcessingStep>('crawling');
  const [result, setResult] = useState<GenerationResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showStyleGuideExportOptions, setShowStyleGuideExportOptions] = useState(false);
  const [projectId, setProjectId] = useState<string | null>(null);

  const handleGetStarted = () => {
    setShowLandingPage(false);
    setShowFAQPage(false);
    setAuthMode('signup');
  };

  const handleShowLogin = () => {
    setShowLandingPage(false);
    setShowFAQPage(false);
    setAuthMode('login');
  };

  const handleShowFAQ = () => {
    setShowFAQPage(true);
    setShowLandingPage(false);
  };

  const handleBackFromFAQ = () => {
    setShowFAQPage(false);
    setShowLandingPage(true);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoggingIn(true);
    setLoginError(null);

    try {
      if (authMode === 'signup') {
        // Validate password confirmation
        if (signupForm.password !== signupForm.confirmPassword) {
          setLoginError('Passwords do not match');
          setIsLoggingIn(false);
          return;
        }

        // Register new user
        const response = await api.post('/auth/register', {
          email: signupForm.email,
          password: signupForm.password,
          name: signupForm.name
        });
        
        if (response.data.success) {
          const { token, user: userData } = response.data.data;
          
          setAuthToken(token);
          setUser(userData);
          setIsLoggedIn(true);
          
          localStorage.setItem('authToken', token);
          localStorage.setItem('user', JSON.stringify(userData));
          
          setSignupForm({ email: '', password: '', confirmPassword: '', name: '' });
        }
      } else {
        // Login existing user
        const response = await api.post('/auth/login', loginForm);
        
        if (response.data.success) {
          const { token, user: userData } = response.data.data;
          
          setAuthToken(token);
          setUser(userData);
          setIsLoggedIn(true);
          
          localStorage.setItem('authToken', token);
          localStorage.setItem('user', JSON.stringify(userData));
          
          setLoginForm({ email: '', password: '' });
        }
      }
    } catch (error: any) {
      console.error('Authentication error:', error);
      
      // Check if it's a true network error (backend not running)
      if (error.code === 'ERR_NETWORK' || error.message === 'Network Error' || (!error.response && error.request) || error.message?.includes('Unexpected token')) {
        setLoginError(
          'Cannot connect to the backend server. Please ensure the backend is running by executing "npm run dev:server" or "npm run dev:full" in your terminal, then try again.'
        );
      } else if (error.code === 'ECONNREFUSED') {
        setLoginError(
          'Connection refused by server. Please start the backend server by running "npm run dev:server" or "npm run dev:full" in your terminal.'
        );
      } else if (error.response?.status === 404) {
        setLoginError(
          'API endpoint not found. Please ensure the backend server is running with "npm run dev:server" or "npm run dev:full".'
        );
      } else {
        // Server responded with an error status code - show the actual error message
        if (error.response?.status === 400 && authMode === 'signup') {
          // Handle signup-specific 400 errors
          const errorMessage = error.response?.data?.error?.message || '';
          if (errorMessage.includes('already registered') || errorMessage.includes('User already registered')) {
            setLoginError('This email is already registered. Please try logging in instead or use a different email address.');
          } else {
            setLoginError(errorMessage || 'Registration failed. Please check your information and try again.');
          }
        } else if (error.response?.status === 400 && authMode === 'login') {
          setLoginError('Invalid email or password. Please check your credentials and try again.');
        } else {
          setLoginError(
            error.response?.data?.error?.message || 
            `${authMode === 'signup' ? 'Registration' : 'Login'} failed. Please try again.`
          );
        }
      }
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleAuthModeSwitch = (mode: 'login' | 'signup') => {
    setAuthMode(mode);
    setLoginError(null);
    setLoginForm({ email: '', password: '' });
    setSignupForm({ email: '', password: '', confirmPassword: '', name: '' });
  };

  // Set auth mode based on user's entry point
  React.useEffect(() => {
    const selectedPlan = localStorage.getItem('selectedPlan');
    if (selectedPlan) {
      setAuthMode('signup');
      localStorage.removeItem('selectedPlan'); // Clean up
    }
  }, []);
      

  const handleLogout = () => {
    setAuthToken(null);
    setUser(null);
    setIsLoggedIn(false);
    setResult(null);
    setProjectId(null);
    
    localStorage.removeItem('authToken');
    localStorage.removeItem('user');
  };

  if (showLandingPage) {
    return <LandingPage onGetStarted={handleGetStarted} onLogin={handleShowLogin} onShowFAQ={handleShowFAQ} />;
  }

  if (showFAQPage) {
    return <FAQPage onBack={handleBackFromFAQ} />;
  }

  // Show login form if not authenticated
  if (!isLoggedIn) {
    return (
      <div className="min-h-screen" style={{ background: 'var(--gradient-hero)' }}>
        {/* Header with Back Button */}
        <header className="nav">
          <div className="container">
            <div className="flex items-center justify-center py-3 md:py-4 relative">
              {/* Back Button - Positioned absolutely on mobile for better layout */}
              <button 
                onClick={() => setShowLandingPage(true)}
                className="btn-ghost p-2 absolute left-0 md:relative md:left-auto flex-shrink-0"
                aria-label="Go back to homepage"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              
              {/* Centered Brand */}
              <div className="flex items-center space-x-2 md:space-x-3">
                <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-2 rounded-xl shadow-lg">
                  <Zap className="w-5 h-5 md:w-6 md:h-6 text-white" />
                </div>
                <div className="text-center md:text-left">
                  <h1 className="text-lg md:text-xl font-bold text-white">ComponentCraft</h1>
                  <p className="text-xs text-gray-400 hidden sm:block">AI-Powered Design Extraction</p>
                </div>
              </div>
            </div>
          </div>
        </header>

        <div className="container py-8 md:py-16 lg:py-24">
          <div className="max-w-md mx-auto">
            <div className="card relative">
              <div className="text-center mb-6 px-2">
                <h1 className="heading-2 mb-2">
                  {authMode === 'login' ? 'Welcome Back' : 'Start Your Free Trial'}
                </h1>
                <p className="body-base px-2">
                  {authMode === 'login' 
                    ? 'Sign in to continue to ComponentCraft' 
                    : 'Create your account to get started with ComponentCraft'
                  }
                </p>
              </div>

              <form onSubmit={handleLogin} className="space-y-4 px-2">
                {authMode === 'signup' && (
                  <div>
                    <label htmlFor="name" className="block text-sm font-medium text-gray-300 mb-2">
                      Full Name
                    </label>
                    <input
                      id="name"
                      type="text"
                      required
                      className="input"
                      placeholder="Enter your full name"
                      value={signupForm.name}
                      onChange={(e) => setSignupForm(prev => ({ ...prev, name: e.target.value }))}
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-gray-300 mb-2">
                    Email
                  </label>
                  <input
                    id="email"
                    type="email"
                    required
                    className="input"
                    placeholder="Enter your email"
                    value={authMode === 'login' ? loginForm.email : signupForm.email}
                    onChange={(e) => {
                      if (authMode === 'login') {
                        setLoginForm(prev => ({ ...prev, email: e.target.value }));
                      } else {
                        setSignupForm(prev => ({ ...prev, email: e.target.value }));
                      }
                    }}
                  />
                </div>

                <div>
                  <label htmlFor="password" className="block text-sm font-medium text-gray-300 mb-2">
                    Password
                  </label>
                  <input
                    id="password"
                    type="password"
                    required
                    className="input"
                    placeholder="Enter your password"
                    value={authMode === 'login' ? loginForm.password : signupForm.password}
                    onChange={(e) => {
                      if (authMode === 'login') {
                        setLoginForm(prev => ({ ...prev, password: e.target.value }));
                      } else {
                        setSignupForm(prev => ({ ...prev, password: e.target.value }));
                      }
                    }}
                  />
                </div>

                {authMode === 'signup' && (
                  <div>
                    <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-300 mb-2">
                      Confirm Password
                    </label>
                    <input
                      id="confirmPassword"
                      type="password"
                      required
                      className="input"
                      placeholder="Confirm your password"
                      value={signupForm.confirmPassword}
                      onChange={(e) => setSignupForm(prev => ({ ...prev, confirmPassword: e.target.value }))}
                    />
                  </div>
                )}

                {loginError && (
                  <div className="flex items-center space-x-2 text-red-400 text-sm">
                    <AlertCircle className="w-4 h-4" />
                    <span className="text-xs sm:text-sm">{loginError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isLoggingIn}
                  className="btn-primary w-full"
                >
                  {isLoggingIn ? (
                    <div className="flex items-center space-x-2">
                      <div className="spinner w-4 h-4"></div>
                      <span>{authMode === 'login' ? 'Signing in...' : 'Creating account...'}</span>
                    </div>
                  ) : (
                    authMode === 'login' ? 'Sign In' : 'Create Account'
                  )}
                </button>
              </form>

              <div className="mt-6 text-center space-y-4 px-2">
                {authMode === 'login' && (
                  <p className="text-xs sm:text-sm text-gray-400">
                    Demo credentials: test@example.com / password123
                  </p>
                )}
                
                <div className="flex flex-col sm:flex-row items-center justify-center space-y-1 sm:space-y-0 sm:space-x-1 text-xs sm:text-sm">
                  <span className="text-gray-400">
                    {authMode === 'login' ? "Don't have an account?" : "Already have an account?"}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleAuthModeSwitch(authMode === 'login' ? 'signup' : 'login')}
                    className="text-blue-400 hover:text-blue-300 font-medium"
                  >
                    {authMode === 'login' ? 'Sign up' : 'Sign in'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const handleDownloadComponentLibrary = () => {
    if (!result) return;
    
    // Create component library data
    const componentLibraryData = {
      name: "Component Library",
      version: "1.0.0",
      components: result.componentLibrary.components,
      styleGuide: result.componentLibrary.styleGuide,
      codeSnippets: result.componentLibrary.codeSnippets,
      generatedAt: new Date().toISOString(),
      sourceUrl: url
    };
    
    // Create and download JSON file
    const blob = new Blob([JSON.stringify(componentLibraryData, null, 2)], {
      type: 'application/json'
    });
    const downloadUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = `component-library-${Date.now()}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(downloadUrl);
  };

  const handleOpenFigmaFile = () => {
    if (!result?.figmaFile.fileUrl) return;
    
    // Open Figma file in new tab
    window.open(result.figmaFile.fileUrl, '_blank');
  };

  const handleExportCodeSnippets = () => {
    if (!result) return;
    
    // Create HTML file with all code snippets
    const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Code Snippets - ${url}</title>
    <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 40px; line-height: 1.6; }
        .component { margin-bottom: 40px; padding: 20px; border: 1px solid #e5e7eb; border-radius: 8px; }
        .component h2 { color: #1f2937; margin-top: 0; }
        .code-block { background: #f9fafb; padding: 15px; border-radius: 6px; margin: 10px 0; overflow-x: auto; }
        .code-block pre { margin: 0; }
        .variant { margin-left: 20px; margin-bottom: 15px; }
        .variant-tag { background: #dbeafe; color: #1e40af; padding: 2px 8px; border-radius: 4px; font-size: 12px; }
    </style>
</head>
<body>
    <h1>Component Code Snippets</h1>
    <p><strong>Source:</strong> ${url}</p>
    <p><strong>Generated:</strong> ${new Date().toLocaleString()}</p>
    
    ${result.componentLibrary.components.map(component => `
        <div class="component">
            <h2>${component.name}</h2>
            <p>${component.description}</p>
            
            <h3>HTML</h3>
            <div class="code-block">
                <pre><code>${component.codeSnippet}</code></pre>
            </div>
            
            <h3>CSS</h3>
            <div class="code-block">
                <pre><code>${component.styles}</code></pre>
            </div>
            
            <h3>Variants</h3>
            ${component.variants.map(variant => `
                <div class="variant">
                    <span class="variant-tag">${variant}</span>
                </div>
            `).join('')}
        </div>
    `).join('')}
    
    <h2>Framework Code Snippets</h2>
    ${result.componentLibrary.codeSnippets.map(snippet => `
        <div class="component">
            <h3>${snippet.framework} (${snippet.language})</h3>
            <div class="code-block">
                <pre><code>${snippet.code}</code></pre>
            </div>
        </div>
    `).join('')}
</body>
</html>`;
    
    const blob = new Blob([htmlContent], { type: 'text/html' });
    const downloadUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = `code-snippets-${Date.now()}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(downloadUrl);
  };

  const handleGenerateStyleGuide = () => {
    setShowStyleGuideExportOptions(true);
  };

  // Add style guide endpoint handler
  const fetchStyleGuide = async (projectId: string) => {
    try {
      const response = await api.get(`/projects/${projectId}/styleguide`);
      return response.data.success ? response.data.data : null;
    } catch (error) {
      console.error('Failed to fetch style guide:', error);
      return null;
    }
  };

  // Update handleDownloadStyleGuideFormat to use real data
  const handleDownloadStyleGuideFormat = async (format: string) => {
    if (!result || !projectId) return;
    
    try {
      // Fetch fresh style guide data
      const styleGuideData = await fetchStyleGuide(projectId);
      const styleGuide = styleGuideData || result.componentLibrary.styleGuide;
      
      let content: string;
      let mimeType: string;
      let fileExtension: string;
      
      switch (format) {
        case 'json':
          content = JSON.stringify({
            name: "Style Guide",
            sourceUrl: url,
            generatedAt: new Date().toISOString(),
            colors: styleGuide.colors,
            typography: styleGuide.typography,
            spacing: styleGuide.spacing,
            breakpoints: styleGuide.breakpoints
          }, null, 2);
          mimeType = 'application/json';
          fileExtension = 'json';
          break;
          
        case 'css':
          content = `/* Style Guide - Generated from ${url} */\n/* Generated on ${new Date().toISOString()} */\n\n:root {\n` +
            `  /* Colors */\n` +
            styleGuide.colors.map((color, index) => `  --color-primary-${index + 1}: ${color};`).join('\n') + '\n\n' +
            `  /* Typography */\n` +
            styleGuide.typography.headings.map((heading, index) => 
              `  --font-heading-${index + 1}: ${heading.family};\n  --font-size-heading-${index + 1}: ${heading.size};`
            ).join('\n') + '\n\n' +
            `  /* Spacing */\n` +
            styleGuide.spacing.scale.map((space, index) => 
              `  --spacing-${index + 1}: ${space}${styleGuide.spacing.unit};`
            ).join('\n') + '\n\n' +
            `  /* Breakpoints */\n` +
            styleGuide.breakpoints.map(bp => `  --breakpoint-${bp.name}: ${bp.width};`).join('\n') + '\n' +
            `}`;
          mimeType = 'text/css';
          fileExtension = 'css';
          break;
          
        case 'scss':
          content = `// Style Guide - Generated from ${url}\n// Generated on ${new Date().toISOString()}\n\n` +
            `// Colors\n` +
            styleGuide.colors.map((color, index) => `$color-primary-${index + 1}: ${color};`).join('\n') + '\n\n' +
            `// Typography\n` +
            styleGuide.typography.headings.map((heading, index) => 
              `$font-heading-${index + 1}: ${heading.family};\n$font-size-heading-${index + 1}: ${heading.size};`
            ).join('\n') + '\n\n' +
            `// Spacing\n` +
            styleGuide.spacing.scale.map((space, index) => 
              `$spacing-${index + 1}: ${space}${styleGuide.spacing.unit};`
            ).join('\n') + '\n\n' +
            `// Breakpoints\n` +
            styleGuide.breakpoints.map(bp => `$breakpoint-${bp.name}: ${bp.width};`).join('\n');
          mimeType = 'text/scss';
          fileExtension = 'scss';
          break;
          
        case 'tailwind':
          content = `// Tailwind CSS Configuration - Generated from ${url}\n// Generated on ${new Date().toISOString()}\n\n` +
            `module.exports = {\n` +
            `  theme: {\n` +
            `    extend: {\n` +
            `      colors: {\n` +
            `        primary: {\n` +
            styleGuide.colors.map((color, index) => `          ${(index + 1) * 100}: '${color}',`).join('\n') + '\n' +
            `        }\n` +
            `      },\n` +
            `      fontFamily: {\n` +
            styleGuide.typography.headings.map((heading, index) => 
              `        'heading-${index + 1}': ['${heading.family}'],`
            ).join('\n') + '\n' +
            `      },\n` +
            `      spacing: {\n` +
            styleGuide.spacing.scale.map((space, index) => 
              `        '${index + 1}': '${space}${styleGuide.spacing.unit}',`
            ).join('\n') + '\n' +
            `      },\n` +
            `      screens: {\n` +
            styleGuide.breakpoints.map(bp => `        '${bp.name}': '${bp.width}',`).join('\n') + '\n' +
            `      }\n` +
            `    }\n` +
            `  }\n` +
            `}`;
          mimeType = 'application/javascript';
          fileExtension = 'js';
          break;
          
        case 'figma-tokens':
          content = JSON.stringify({
            name: "Figma Design Tokens",
            sourceUrl: url,
            generatedAt: new Date().toISOString(),
            tokens: {
              color: Object.fromEntries(
                styleGuide.colors.map((color, index) => [`primary-${index + 1}`, { value: color, type: "color" }])
              ),
              typography: Object.fromEntries(
                styleGuide.typography.headings.map((heading, index) => [
                  `heading-${index + 1}`, 
                  { 
                    value: {
                      fontFamily: heading.family,
                      fontSize: heading.size,
                      fontWeight: heading.weight,
                      lineHeight: heading.lineHeight
                    }, 
                    type: "typography" 
                  }
                ])
              ),
              spacing: Object.fromEntries(
                styleGuide.spacing.scale.map((space, index) => [
                  `spacing-${index + 1}`, 
                  { value: `${space}${styleGuide.spacing.unit}`, type: "spacing" }
                ])
              )
            }
          }, null, 2);
          mimeType = 'application/json';
          fileExtension = 'json';
          break;
          
        default:
          throw new Error(`Unsupported format: ${format}`);
      }
      
      // Create and download the file
      const blob = new Blob([content], { type: mimeType });
      const downloadUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = `style-guide-${Date.now()}.${fileExtension}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(downloadUrl);
      
      setShowStyleGuideExportOptions(false);
      
    } catch (error) {
      console.error('Error downloading style guide:', error);
    }
  };

  const fetchProjectData = async (projectId: string) => {
    try {
      // Fetch project details
      const [projectResponse, componentsResponse, styleGuideResponse] = await Promise.all([
        api.get(`/projects/${projectId}`),
        api.get(`/projects/${projectId}/components`),
        api.get(`/projects/${projectId}/styleguide`)
      ]);

      if (!projectResponse.data.success || !componentsResponse.data.success) {
        throw new Error('Failed to fetch project data');
      }
      
      const project = projectResponse.data.data;
      const components = componentsResponse.data.data.components;
      const styleGuide = styleGuideResponse.data.success ? styleGuideResponse.data.data : null;
      
      // Transform backend data to frontend format
      const transformedComponents = components.map((comp: any) => ({
        id: comp.id,
        name: comp.name,
        category: comp.category || 'components',
        description: comp.description || '',
        codeSnippet: comp.html_code || '',
        styles: comp.css_code || '',
        variants: comp.variants || ['default']
      }));
      
      const result: GenerationResult = {
        componentLibrary: {
          components: transformedComponents,
          codeSnippets: [
            { language: 'HTML', framework: 'Vanilla', code: transformedComponents.map(c => c.codeSnippet).join('\n') },
            { language: 'CSS', framework: 'CSS', code: transformedComponents.map(c => c.styles).join('\n') }
          ],
          styleGuide: styleGuide || {
            colors: ['#000000', '#ffffff'],
            typography: {
              headings: [{ family: 'Arial', size: '24px', weight: '600', lineHeight: '1.2' }],
              body: [{ family: 'Arial', size: '16px', weight: '400', lineHeight: '1.5' }],
              captions: [{ family: 'Arial', size: '14px', weight: '400', lineHeight: '1.4' }]
            },
            spacing: { unit: 'px', scale: [4, 8, 12, 16, 20, 24, 32, 40, 48, 64] },
            breakpoints: [
              { name: 'mobile', width: '768px' },
              { name: 'tablet', width: '1024px' },
              { name: 'desktop', width: '1280px' }
            ]
          }
        },
        figmaFile: {
          fileId: project.figmaFileId || 'demo-file-id',
          fileUrl: project.figmaUrl || 'https://www.figma.com/community/file/1234567890123456789/Design-System-Template',
          componentCount: transformedComponents.length
        },
        fullWebsiteDesign: {
          figmaUrl: project.figmaUrl || 'https://www.figma.com/community/file/1234567890123456789/Design-System-Template',
          pages: ['Home', 'About', 'Services', 'Contact'],
          responsive: true
        }
      };
      
      setResult(result);
      setCurrentStep('completed');
      setIsProcessing(false);
      
    } catch (error: any) {
      console.error('Fetch project data error:', error);
      setError('Failed to fetch project data. Please try again.');
      setIsProcessing(false);
    }
  };

  const handleGenerate = async () => {
    if (!url) return;
    
    setIsProcessing(true);
    setError(null);
    setResult(null);
    setProjectId(null);
    
    try {
      // Create project via API
      const createResponse = await api.post('/projects', {
        url,
        name: `Project for ${url}`,
        options: {
          includeResponsive: true,
          generateFigma: true,
          frameworks: ['react', 'vue', 'angular'],
          includeAssets: true
        }
      });

      if (!createResponse.data.success) {
        throw new Error(createResponse.data.error?.message || 'Failed to create project');
      }

      const { projectId: newProjectId } = createResponse.data.data;
      setProjectId(newProjectId);
      
      // Poll for status updates
      const pollStatus = async () => {
        try {
          const statusResponse = await api.get(`/projects/${newProjectId}/status`);
          
          if (statusResponse.data.success) {
            const statusData = statusResponse.data.data;
            setCurrentStep(statusData.currentStage);
            
            if (statusData.status === 'completed') {
              // Fetch all project data
              await fetchProjectData(newProjectId);
              return true; // Stop polling
            } else if (statusData.status === 'failed') {
              throw new Error('Project processing failed');
            }
          }
          return false; // Continue polling
        } catch (error) {
          console.error('Status polling error:', error);
          return false;
        }
      };
      
      // Poll every 2 seconds
      const pollInterval = setInterval(async () => {
        const shouldStop = await pollStatus();
        if (shouldStop) {
          clearInterval(pollInterval);
        }
      }, 2000);
      
      // Set timeout for polling (5 minutes)
      setTimeout(() => {
        clearInterval(pollInterval);
        if (isProcessing) {
          setError('Processing timeout. Please try again.');
          setIsProcessing(false);
        }
      }, 300000);
      
    } catch (error: any) {
      console.error('Generation error:', error);
      setError(
        error.response?.data?.error?.message || 
        error.message || 
        'Failed to generate assets. Please try again.'
      );
      setIsProcessing(false);
    }
  };

  const stepMessages = {
    crawling: 'Crawling website and extracting HTML/CSS/JavaScript...',
    analyzing: 'Analyzing visual components and layout structures...',
    extracting: 'Extracting reusable UI elements and patterns...',
    generating: 'Generating code snippets and component library...',
    'creating-figma': 'Creating Figma design file and components...',
    completed: 'Asset generation completed successfully!'
  };

  return (
    <div className="min-h-screen" style={{ background: 'var(--gradient-hero)' }}>
      {/* Header */}
      <header className="nav">
        <div className="container py-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center space-x-2 md:space-x-3 flex-shrink-0">
              <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-3 rounded-xl shadow-lg">
                <Zap className="w-6 h-6 md:w-7 md:h-7 text-white" />
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="heading-1 text-lg md:text-2xl lg:text-3xl">Website Asset Generator</h1>
                <p className="body-base text-sm md:text-base hidden sm:block">Transform any website into reusable components and Figma designs</p>
                <p className="body-small sm:hidden text-gray-400">AI-powered asset generation</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-3 md:space-x-4 flex-shrink-0 w-full sm:w-auto justify-between sm:justify-end">
              {user && (
                <div className="text-xs md:text-sm text-gray-300 truncate max-w-32 sm:max-w-none">
                  <span className="hidden sm:inline">Welcome, </span>{user.name}
                </div>
              )}
              <button onClick={handleLogout} className="btn-ghost text-sm md:text-base px-3 md:px-4">
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="container py-6 md:py-8">
        {/* URL Input Section */}
        <div className="card mb-8">
          <h2 className="heading-2 mb-4 md:mb-6 px-2">Generate Assets from Website</h2>
          <div className="flex flex-col gap-3 md:gap-4">
            <div className="flex-1">
              <input
                type="url"
                placeholder="Enter website URL (e.g., https://example.com)"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className="input"
                disabled={isProcessing}
              />
            </div>
            <div className="flex justify-center sm:justify-start">
              <button
                onClick={handleGenerate}
                disabled={!url || isProcessing}
                className="btn-primary w-full sm:w-auto"
              >
                {isProcessing ? (
                  <div className="flex items-center space-x-2">
                    <div className="spinner w-4 h-4"></div>
                    <span>Processing...</span>
                  </div>
                ) : (
                  <>
                    <Zap className="w-4 h-4" />
                    <span>Generate Assets</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Processing Status */}
        {isProcessing && (
          <div className="card mb-8">
            <div className="flex items-center space-x-3 mb-4">
              <div className="spinner w-5 h-5"></div>
              <h3 className="heading-3 text-lg md:text-xl">Processing Website</h3>
            </div>
            <div className="space-y-3">
              <div className="flex items-center space-x-3">
                <CheckCircle className="w-4 h-4 status-success" />
                <span className="body-base text-sm md:text-base">{stepMessages[currentStep]}</span>
              </div>
              <div className="progress">
                <div 
                  className="progress-bar"
                  style={{ width: `${(Object.keys(stepMessages).indexOf(currentStep) + 1) / Object.keys(stepMessages).length * 100}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="card mb-8" style={{ borderColor: 'var(--color-error)', background: 'var(--color-error-bg)' }}>
            <div className="flex items-center space-x-3">
              <AlertCircle className="w-5 h-5 status-error" />
              <div className="min-w-0 flex-1">
                <h3 className="heading-3 status-error">Error</h3>
                <p className="body-base status-error text-sm md:text-base break-words">{error}</p>
              </div>
            </div>
          </div>
        )}

        {/* Results Section */}
        {result && (
          <div className="space-y-8">
            {/* Overview Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
              <div className="card-elevated">
                <div className="flex items-center space-x-2 md:space-x-3 mb-4">
                  <div className="p-2 rounded-lg" style={{ background: 'rgba(0, 102, 255, 0.1)' }}>
                    <Code2 className="w-5 h-5 md:w-6 md:h-6 status-processing" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="heading-3 text-lg md:text-xl">Component Library</h3>
                    <p className="body-small text-xs md:text-sm">Reusable UI components</p>
                  </div>
                </div>
                <div className="text-2xl md:text-3xl font-bold mb-2" style={{ color: 'var(--color-electric-blue)' }}>
                  {result.componentLibrary.components.length}
                </div>
                <p className="body-base text-sm md:text-base">Components extracted</p>
              </div>

              <div className="card-elevated">
                <div className="flex items-center space-x-2 md:space-x-3 mb-4">
                  <div className="p-2 rounded-lg" style={{ background: 'rgba(168, 85, 247, 0.1)' }}>
                    <Figma className="w-5 h-5 md:w-6 md:h-6" style={{ color: '#a855f7' }} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="heading-3 text-lg md:text-xl">Figma Design</h3>
                    <p className="body-small text-xs md:text-sm">Editable design file</p>
                  </div>
                </div>
                <div className="text-2xl md:text-3xl font-bold mb-2" style={{ color: '#a855f7' }}>
                  {result.figmaFile.componentCount}
                </div>
                <p className="body-base text-sm md:text-base">Figma components</p>
              </div>

              <div className="card-elevated">
                <div className="flex items-center space-x-2 md:space-x-3 mb-4">
                  <div className="p-2 rounded-lg" style={{ background: 'rgba(16, 185, 129, 0.1)' }}>
                    <Palette className="w-5 h-5 md:w-6 md:h-6 status-success" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="heading-3 text-lg md:text-xl">Website Recreation</h3>
                    <p className="body-small text-xs md:text-sm">Full site design</p>
                  </div>
                </div>
                <div className="text-2xl md:text-3xl font-bold mb-2 status-success">
                  {result.fullWebsiteDesign.pages.length}
                </div>
                <p className="body-base text-sm md:text-base">Pages recreated</p>
              </div>
            </div>

            {/* Component Library */}
            <div className="card">
              <h3 className="heading-2 mb-4 md:mb-6 px-2">Component Library</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                {result.componentLibrary.components.map((component) => (
                  <div key={component.id} className="card-elevated">
                    <h4 className="heading-3 mb-2 text-lg md:text-xl">{component.name}</h4>
                    <p className="body-small mb-3 md:mb-4 text-xs md:text-sm">{component.description}</p>
                    <div className="text-mono mb-3 text-xs md:text-sm overflow-x-auto">
                      {component.codeSnippet}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {component.variants.map((variant) => (
                        <span key={variant} className="badge badge-primary">
                          {variant}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Download Section */}
            <div className="card">
              <h3 className="heading-2 mb-4 md:mb-6 px-2">Download Assets</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                <div className="space-y-3 md:space-y-4">
                  <button 
                    onClick={handleDownloadComponentLibrary}
                    disabled={!result}
                    className="btn-primary w-full"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download Component Library</span>
                  </button>
                  <button 
                    onClick={handleOpenFigmaFile}
                    disabled={!result}
                    className="btn-primary w-full"
                    style={{ background: 'linear-gradient(135deg, #a855f7 0%, #7c3aed 100%)' }}
                  >
                    <Figma className="w-4 h-4" />
                    <span>Open Figma File</span>
                  </button>
                </div>
                <div className="space-y-3 md:space-y-4">
                  <button 
                    onClick={handleExportCodeSnippets}
                    disabled={!result}
                    className="btn-primary w-full"
                    style={{ background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)' }}
                  >
                    <FileCode className="w-4 h-4" />
                    <span>Export Code Snippets</span>
                  </button>
                  <button 
                    onClick={handleGenerateStyleGuide}
                    disabled={!result}
                    className="btn-secondary w-full"
                  >
                    <Palette className="w-4 h-4" />
                    <span>Generate Style Guide</span>
                  </button>
                  
                  {/* Style Guide Export Options Modal */}
                  {showStyleGuideExportOptions && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                      <div className="card max-w-md w-full max-h-[90vh] overflow-y-auto">
                        <h3 className="heading-3 mb-4 px-2">Choose Export Format</h3>
                        <p className="body-base mb-4 md:mb-6 px-2 text-sm md:text-base">Select the format you'd like to export your style guide in:</p>
                        
                        <div className="space-y-2 md:space-y-3">
                          <button
                            onClick={() => handleDownloadStyleGuideFormat('json')}
                            className="btn-secondary w-full justify-start"
                          >
                            <FileCode className="w-4 h-4" />
                            <div className="text-left">
                              <div className="font-semibold text-sm md:text-base">JSON</div>
                              <div className="text-xs md:text-sm text-gray-400">Structured data format</div>
                            </div>
                          </button>
                          
                          <button
                            onClick={() => handleDownloadStyleGuideFormat('css')}
                            className="btn-secondary w-full justify-start"
                          >
                            <Code2 className="w-4 h-4" />
                            <div className="text-left">
                              <div className="font-semibold text-sm md:text-base">CSS Variables</div>
                              <div className="text-xs md:text-sm text-gray-400">Ready-to-use CSS custom properties</div>
                            </div>
                          </button>
                          
                          <button
                            onClick={() => handleDownloadStyleGuideFormat('scss')}
                            className="btn-secondary w-full justify-start"
                          >
                            <Code2 className="w-4 h-4" />
                            <div className="text-left">
                              <div className="font-semibold text-sm md:text-base">SCSS Variables</div>
                              <div className="text-xs md:text-sm text-gray-400">Sass/SCSS variable definitions</div>
                            </div>
                          </button>
                          
                          <button
                            onClick={() => handleDownloadStyleGuideFormat('tailwind')}
                            className="btn-secondary w-full justify-start"
                          >
                            <Palette className="w-4 h-4" />
                            <div className="text-left">
                              <div className="font-semibold text-sm md:text-base">Tailwind Config</div>
                              <div className="text-xs md:text-sm text-gray-400">Tailwind CSS configuration file</div>
                            </div>
                          </button>
                          
                          <button
                            onClick={() => handleDownloadStyleGuideFormat('figma-tokens')}
                            className="btn-secondary w-full justify-start"
                          >
                            <Figma className="w-4 h-4" />
                            <div className="text-left">
                              <div className="font-semibold text-sm md:text-base">Figma Tokens</div>
                              <div className="text-xs md:text-sm text-gray-400">Design tokens for Figma integration</div>
                            </div>
                          </button>
                        </div>
                        
                        <div className="flex justify-end mt-4 md:mt-6">
                          <button
                            onClick={() => setShowStyleGuideExportOptions(false)}
                            className="btn-ghost text-sm md:text-base"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;