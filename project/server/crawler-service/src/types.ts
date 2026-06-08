export interface CrawlRequest {
  url: string;
  projectId: string;
  options?: {
    maxDepth?: number;
    followLinks?: boolean;
    includeAssets?: boolean;
  };
}

export interface CrawlResult {
  success: boolean;
  data: {
    components: Component[];
    assets: Asset[];
    styleGuide: StyleGuide;
  };
  error?: {
    code: string;
    message: string;
    details?: string;
  };
}

export interface Component {
  name: string;
  category: string;
  description: string;
  htmlCode: string;
  cssCode: string;
  jsCode?: string;
  figmaComponentId?: string;
  bounds: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  variants: ComponentVariant[];
}

export interface ComponentVariant {
  name: string;
  properties: Record<string, any>;
}

export interface Asset {
  type: 'image' | 'font' | 'icon' | 'video';
  url: string;
  localPath?: string;
  fileSize?: number;
  metadata: Record<string, any>;
}

export interface StyleGuide {
  colors: Color[];
  typography: Typography;
  spacing: Spacing;
  breakpoints: Breakpoint[];
}

export interface Color {
  name: string;
  hex: string;
  rgb: { r: number; g: number; b: number };
  usage: string;
}

export interface Typography {
  fontFamilies: string[];
  fontSizes: number[];
  fontWeights: number[];
  lineHeights: number[];
}

export interface Spacing {
  unit: string;
  scale: number[];
}

export interface Breakpoint {
  name: string;
  width: number;
}