# API Specification - Website Asset Generator

## Overview

This document provides comprehensive API specifications for the Website Asset Generator service. The API follows RESTful principles and returns JSON responses for all endpoints.

## Base URL

```
Production: https://api.websiteassetgenerator.com/v1
Development: https://dev-api.websiteassetgenerator.com/v1
Local: http://localhost:3000/api/v1
```

## Authentication

All API endpoints require authentication using JWT Bearer tokens.

```http
Authorization: Bearer <jwt_token>
```

### Authentication Endpoints

#### POST /auth/login
Authenticate user and receive JWT token.

**Request:**
```json
{
  "email": "user@example.com",
  "password": "securepassword"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "expiresIn": 3600,
    "user": {
      "id": "uuid",
      "email": "user@example.com",
      "name": "John Doe",
      "plan": "pro"
    }
  }
}
```

#### POST /auth/register
Register a new user account.

**Request:**
```json
{
  "email": "user@example.com",
  "password": "securepassword",
  "name": "John Doe",
  "plan": "free"
}
```

#### POST /auth/refresh
Refresh JWT token using refresh token.

**Request:**
```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

## Core API Endpoints

### Projects

#### POST /projects
Create a new project by analyzing a website URL.

**Request:**
```json
{
  "url": "https://example.com",
  "name": "Example Website Analysis",
  "options": {
    "includeResponsive": true,
    "generateFigma": true,
    "frameworks": ["react", "vue", "angular"],
    "depth": 2,
    "includeAssets": true,
    "viewports": [
      {"width": 375, "height": 667, "name": "mobile"},
      {"width": 768, "height": 1024, "name": "tablet"},
      {"width": 1920, "height": 1080, "name": "desktop"}
    ]
  }
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "projectId": "uuid",
    "status": "processing",
    "estimatedTime": 300,
    "createdAt": "2025-01-27T10:00:00Z",
    "url": "https://example.com",
    "name": "Example Website Analysis"
  }
}
```

#### GET /projects
List all projects for the authenticated user.

**Query Parameters:**
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 10, max: 100)
- `status`: Filter by status (processing, completed, failed)
- `sort`: Sort field (createdAt, name, status)
- `order`: Sort order (asc, desc)

**Response:**
```json
{
  "success": true,
  "data": {
    "projects": [
      {
        "id": "uuid",
        "name": "Example Website Analysis",
        "url": "https://example.com",
        "status": "completed",
        "createdAt": "2025-01-27T10:00:00Z",
        "updatedAt": "2025-01-27T10:05:00Z",
        "componentsCount": 25,
        "figmaFileId": "figma-file-id"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 50,
      "pages": 5
    }
  }
}
```

#### GET /projects/{projectId}
Get detailed information about a specific project.

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "name": "Example Website Analysis",
    "url": "https://example.com",
    "status": "completed",
    "createdAt": "2025-01-27T10:00:00Z",
    "updatedAt": "2025-01-27T10:05:00Z",
    "processedPages": 5,
    "componentsCount": 25,
    "figmaFileId": "figma-file-id",
    "figmaUrl": "https://figma.com/file/xyz",
    "statistics": {
      "processingTime": 298,
      "crawledPages": 5,
      "extractedComponents": 25,
      "generatedAssets": 150
    }
  }
}
```

#### DELETE /projects/{projectId}
Delete a project and all associated data.

**Response:**
```json
{
  "success": true,
  "message": "Project deleted successfully"
}
```

### Project Status

#### GET /projects/{projectId}/status
Get real-time processing status of a project.

**Response:**
```json
{
  "success": true,
  "data": {
    "projectId": "uuid",
    "status": "processing",
    "currentStage": "analyzing",
    "progress": 65,
    "message": "Analyzing visual components and layout structures...",
    "estimatedTimeRemaining": 120,
    "stages": [
      {
        "name": "crawling",
        "status": "completed",
        "progress": 100,
        "duration": 45
      },
      {
        "name": "analyzing",
        "status": "processing",
        "progress": 65,
        "duration": 85
      },
      {
        "name": "extracting",
        "status": "pending",
        "progress": 0,
        "duration": null
      }
    ]
  }
}
```

### Components

#### GET /projects/{projectId}/components
Get all components extracted from a project.

**Query Parameters:**
- `category`: Filter by component category
- `framework`: Filter by framework (react, vue, angular)
- `page`: Page number
- `limit`: Items per page

**Response:**
```json
{
  "success": true,
  "data": {
    "components": [
      {
        "id": "uuid",
        "name": "Primary Button",
        "category": "buttons",
        "description": "Main action button with hover and focus states",
        "bounds": {
          "x": 100,
          "y": 200,
          "width": 120,
          "height": 40
        },
        "variants": [
          {
            "name": "default",
            "description": "Default button state",
            "code": {
              "html": "<button class=\"btn-primary\">Click me</button>",
              "css": ".btn-primary { background: #007bff; color: white; }",
              "react": "const Button = ({ children }) => <button className=\"btn-primary\">{children}</button>"
            }
          },
          {
            "name": "hover",
            "description": "Button hover state",
            "code": {
              "css": ".btn-primary:hover { background: #0056b3; }"
            }
          }
        ],
        "figmaComponentId": "figma-component-id",
        "accessibility": {
          "score": 95,
          "issues": [],
          "recommendations": []
        }
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 25,
      "pages": 2
    }
  }
}
```

#### GET /projects/{projectId}/components/{componentId}
Get detailed information about a specific component.

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "name": "Primary Button",
    "category": "buttons",
    "description": "Main action button with hover and focus states",
    "bounds": {
      "x": 100,
      "y": 200,
      "width": 120,
      "height": 40
    },
    "variants": [...],
    "code": {
      "html": "...",
      "css": "...",
      "react": "...",
      "vue": "...",
      "angular": "..."
    },
    "figmaComponentId": "figma-component-id",
    "screenshots": [
      {
        "viewport": "desktop",
        "url": "https://storage.example.com/screenshots/component-desktop.png"
      },
      {
        "viewport": "mobile",
        "url": "https://storage.example.com/screenshots/component-mobile.png"
      }
    ],
    "usage": {
      "frequency": 12,
      "pages": ["home", "about", "contact"],
      "contexts": ["navigation", "forms", "call-to-action"]
    },
    "accessibility": {
      "score": 95,
      "issues": [],
      "recommendations": []
    }
  }
}
```

### Style Guide

#### GET /projects/{projectId}/styleguide
Get the extracted style guide for a project.

**Response:**
```json
{
  "success": true,
  "data": {
    "colors": {
      "primary": [
        {"name": "primary-50", "hex": "#eff6ff", "rgb": [239, 246, 255]},
        {"name": "primary-500", "hex": "#3b82f6", "rgb": [59, 130, 246]},
        {"name": "primary-900", "hex": "#1e3a8a", "rgb": [30, 58, 138]}
      ],
      "secondary": [...],
      "neutral": [...],
      "semantic": [
        {"name": "success", "hex": "#10b981", "rgb": [16, 185, 129]},
        {"name": "warning", "hex": "#f59e0b", "rgb": [245, 158, 11]},
        {"name": "error", "hex": "#ef4444", "rgb": [239, 68, 68]}
      ]
    },
    "typography": {
      "headings": [
        {
          "level": 1,
          "fontFamily": "Inter",
          "fontSize": "2rem",
          "fontWeight": "600",
          "lineHeight": "1.2",
          "letterSpacing": "-0.025em"
        }
      ],
      "body": [
        {
          "name": "body-large",
          "fontFamily": "Inter",
          "fontSize": "1.125rem",
          "fontWeight": "400",
          "lineHeight": "1.7"
        }
      ]
    },
    "spacing": {
      "unit": "rem",
      "scale": [0.25, 0.5, 1, 1.5, 2, 3, 4, 6, 8, 12, 16, 24]
    },
    "breakpoints": [
      {"name": "sm", "value": "640px"},
      {"name": "md", "value": "768px"},
      {"name": "lg", "value": "1024px"},
      {"name": "xl", "value": "1280px"}
    ],
    "shadows": [
      {"name": "sm", "value": "0 1px 2px 0 rgb(0 0 0 / 0.05)"},
      {"name": "md", "value": "0 4px 6px -1px rgb(0 0 0 / 0.1)"},
      {"name": "lg", "value": "0 10px 15px -3px rgb(0 0 0 / 0.1)"}
    ],
    "borderRadius": {
      "sm": "0.125rem",
      "md": "0.375rem",
      "lg": "0.5rem",
      "xl": "0.75rem"
    }
  }
}
```

### Assets

#### GET /projects/{projectId}/assets
Get all assets extracted from a project.

**Query Parameters:**
- `type`: Filter by asset type (image, font, icon, document)
- `format`: Filter by file format (png, jpg, svg, woff2, etc.)

**Response:**
```json
{
  "success": true,
  "data": {
    "assets": [
      {
        "id": "uuid",
        "name": "logo.svg",
        "type": "image",
        "format": "svg",
        "size": 2048,
        "url": "https://storage.example.com/assets/logo.svg",
        "downloadUrl": "https://api.example.com/projects/uuid/assets/uuid/download",
        "metadata": {
          "width": 200,
          "height": 60,
          "colorProfile": "sRGB"
        }
      },
      {
        "id": "uuid",
        "name": "Inter-Regular.woff2",
        "type": "font",
        "format": "woff2",
        "size": 15420,
        "url": "https://storage.example.com/assets/Inter-Regular.woff2",
        "downloadUrl": "https://api.example.com/projects/uuid/assets/uuid/download",
        "metadata": {
          "fontFamily": "Inter",
          "fontWeight": 400,
          "fontStyle": "normal"
        }
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 50,
      "total": 125,
      "pages": 3
    }
  }
}
```

#### GET /projects/{projectId}/assets/{assetId}/download
Download a specific asset file.

**Response:** Binary file download

### Figma Integration

#### GET /projects/{projectId}/figma
Get Figma file information for a project.

**Response:**
```json
{
  "success": true,
  "data": {
    "fileId": "figma-file-id",
    "fileUrl": "https://figma.com/file/xyz",
    "fileName": "Example Website Components",
    "componentCount": 25,
    "pageCount": 3,
    "createdAt": "2025-01-27T10:05:00Z",
    "lastModified": "2025-01-27T10:05:00Z",
    "sharing": {
      "access": "view",
      "linkAccess": "org"
    },
    "pages": [
      {
        "id": "page-1",
        "name": "Components",
        "componentCount": 25
      },
      {
        "id": "page-2",
        "name": "Full Design",
        "componentCount": 0
      },
      {
        "id": "page-3",
        "name": "Style Guide",
        "componentCount": 0
      }
    ]
  }
}
```

#### POST /projects/{projectId}/figma/regenerate
Regenerate Figma file for a project.

**Request:**
```json
{
  "includeComponents": true,
  "includeFullDesign": true,
  "includeStyleGuide": true
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "fileId": "new-figma-file-id",
    "fileUrl": "https://figma.com/file/new-xyz",
    "estimatedTime": 180
  }
}
```

### Downloads

#### GET /projects/{projectId}/download/components
Download component library as a ZIP file.

**Query Parameters:**
- `format`: Export format (zip, npm, github)
- `framework`: Target framework (react, vue, angular, html)
- `includeAssets`: Include assets in download (true/false)

**Response:** Binary ZIP file download

#### GET /projects/{projectId}/download/styleguide
Download style guide as various formats.

**Query Parameters:**
- `format`: Export format (json, css, scss, tailwind, figma-tokens)

**Response:** File download in specified format

### WebSocket Events

#### Connection
Connect to WebSocket for real-time updates:

```javascript
const ws = new WebSocket('wss://api.example.com/ws');
ws.send(JSON.stringify({
  type: 'subscribe',
  projectId: 'uuid',
  token: 'jwt-token'
}));
```

#### Events

**Processing Updates:**
```json
{
  "type": "processing_update",
  "projectId": "uuid",
  "stage": "analyzing",
  "progress": 65,
  "message": "Analyzing visual components...",
  "timestamp": "2025-01-27T10:02:30Z"
}
```

**Component Detection:**
```json
{
  "type": "component_detected",
  "projectId": "uuid",
  "component": {
    "id": "uuid",
    "name": "Primary Button",
    "category": "buttons"
  },
  "totalComponents": 25,
  "timestamp": "2025-01-27T10:03:15Z"
}
```

**Processing Complete:**
```json
{
  "type": "processing_complete",
  "projectId": "uuid",
  "status": "completed",
  "componentsCount": 25,
  "figmaFileId": "figma-file-id",
  "timestamp": "2025-01-27T10:05:00Z"
}
```

## Error Handling

All errors follow a consistent format:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid URL format",
    "details": {
      "field": "url",
      "value": "invalid-url",
      "reason": "Must be a valid HTTP/HTTPS URL"
    },
    "timestamp": "2025-01-27T10:00:00Z",
    "requestId": "req-uuid"
  }
}
```

### Common Error Codes

- `VALIDATION_ERROR`: Invalid request data
- `AUTHENTICATION_ERROR`: Invalid or expired token
- `AUTHORIZATION_ERROR`: Insufficient permissions
- `RATE_LIMIT_ERROR`: Too many requests
- `NOT_FOUND`: Resource not found
- `PROCESSING_ERROR`: Error during website analysis
- `FIGMA_API_ERROR`: Figma API integration error
- `INTERNAL_ERROR`: Unexpected server error

## Rate Limiting

API endpoints are rate-limited based on user plan:

- **Free Plan**: 10 requests per minute
- **Pro Plan**: 100 requests per minute
- **Enterprise Plan**: 1000 requests per minute

Rate limit headers are included in all responses:

```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1643284800
```

## Webhooks

Configure webhooks to receive notifications about project status changes:

#### POST /webhooks
Create a new webhook endpoint.

**Request:**
```json
{
  "url": "https://your-app.com/webhooks/asset-generator",
  "events": ["project.completed", "project.failed", "component.detected"],
  "secret": "webhook-secret-key"
}
```

#### Webhook Payload Example

```json
{
  "event": "project.completed",
  "projectId": "uuid",
  "timestamp": "2025-01-27T10:05:00Z",
  "data": {
    "projectId": "uuid",
    "status": "completed",
    "componentsCount": 25,
    "figmaFileId": "figma-file-id"
  }
}
```

This comprehensive API specification provides all the necessary endpoints and data structures for building a complete Website Asset Generator application with full functionality for web crawling, component extraction, and Figma integration.