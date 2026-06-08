import React, { useState } from 'react';
import { 
  Zap, 
  Code2, 
  Figma, 
  Download, 
  ArrowRight, 
  CheckCircle, 
  Star, 
  Globe, 
  Palette, 
  Clock, 
  Users, 
  Sparkles,
  Play,
  ChevronRight,
  Shield,
  Rocket,
  Target,
  TrendingUp,
  Award,
  Layers,
  MousePointer
} from 'lucide-react';

interface LandingPageProps {
  onGetStarted: () => void;
  onLogin: () => void;
  onShowFAQ: () => void;
}

const LandingPage: React.FC<LandingPageProps> = ({ onGetStarted, onLogin, onShowFAQ }) => {
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);

  const handlePlanSelection = (planName: string) => {
    // Store selected plan for signup flow
    localStorage.setItem('selectedPlan', planName);
    // Redirect to app with plan pre-selected
    onGetStarted();
  };


  const features = [
    {
      icon: <Zap className="w-8 h-8" />,
      title: "AI-Powered Component Detection",
      description: "Advanced computer vision identifies every UI element, from buttons to complex layouts, with 95% accuracy",
      benefit: "Skip hours of manual inspection"
    },
    {
      icon: <Code2 className="w-8 h-8" />,
      title: "Production-Ready Code",
      description: "Clean, semantic HTML/CSS/JS code optimized for React, Vue, Angular, and vanilla frameworks",
      benefit: "Copy-paste into your projects instantly"
    },
    {
      icon: <Figma className="w-8 h-8" />,
      title: "Instant Figma Design Systems",
      description: "Complete design files with organized components, proper naming, and editable elements",
      benefit: "Design handoffs in minutes, not days"
    },
    {
      icon: <Palette className="w-8 h-8" />,
      title: "Automated Style Guides",
      description: "Extract colors, typography, spacing, and breakpoints into comprehensive design documentation",
      benefit: "Maintain design consistency effortlessly"
    },
    {
      icon: <Globe className="w-8 h-8" />,
      title: "Multi-Device Analysis",
      description: "Captures responsive behavior across mobile, tablet, and desktop viewports automatically",
      benefit: "Ensure perfect responsive designs"
    },
    {
      icon: <Shield className="w-8 h-8" />,
      title: "Enterprise Security",
      description: "SOC 2 compliant with end-to-end encryption and secure processing of your website data",
      benefit: "Trust your data is protected"
    }
  ];

  const testimonials = [
    {
      name: "Sarah Chen",
      role: "Lead Designer at Stripe",
      avatar: "https://images.pexels.com/photos/774909/pexels-photo-774909.jpeg?auto=compress&cs=tinysrgb&w=100&h=100&fit=crop&crop=face",
      content: "ComponentCraft saved our team 3 weeks on a major redesign. The Figma files are pixel-perfect and the code is production-ready. This is a game-changer for design systems.",
      rating: 5,
      metric: "3 weeks saved"
    },
    {
      name: "Marcus Rodriguez",
      role: "Frontend Lead at Notion",
      avatar: "https://images.pexels.com/photos/1222271/pexels-photo-1222271.jpeg?auto=compress&cs=tinysrgb&w=100&h=100&fit=crop&crop=face",
      content: "Finally, a tool that understands modern web development. The React components it generates are cleaner than what I write manually. Our development velocity increased by 40%.",
      rating: 5,
      metric: "40% faster development"
    },
    {
      name: "Emily Watson",
      role: "Design Director at Airbnb",
      avatar: "https://images.pexels.com/photos/1239291/pexels-photo-1239291.jpeg?auto=compress&cs=tinysrgb&w=100&h=100&fit=crop&crop=face",
      content: "The design system extraction is incredible. It identified patterns we didn't even realize we had and organized them beautifully in Figma. Essential for any design team.",
      rating: 5,
      metric: "100% design consistency"
    }
  ];

  const stats = [
    { number: "50,000+", label: "Components Generated", icon: <Layers className="w-6 h-6" /> },
    { number: "2,500+", label: "Happy Developers", icon: <Users className="w-6 h-6" /> },
    { number: "95%", label: "Accuracy Rate", icon: <Target className="w-6 h-6" /> },
    { number: "10x", label: "Faster Workflow", icon: <TrendingUp className="w-6 h-6" /> }
  ];

  const pricingPlans = [
    {
      name: "Starter",
      price: "$29",
      period: "/month",
      description: "Perfect for individual designers and developers",
      features: [
        "5 websites per month",
        "Basic component extraction",
        "HTML/CSS code export",
        "Figma file generation",
        "Email support"
      ],
      cta: "Start Free Trial",
      popular: false
    },
    {
      name: "Professional",
      price: "$79",
      period: "/month",
      description: "Ideal for growing teams and agencies",
      features: [
        "25 websites per month",
        "Advanced AI analysis",
        "Multi-framework code (React, Vue, Angular)",
        "Design system extraction",
        "Priority support",
        "Team collaboration",
        "API access"
      ],
      cta: "Start Free Trial",
      popular: true
    },
    {
      name: "Enterprise",
      price: "Custom",
      period: "",
      description: "For large organizations with custom needs",
      features: [
        "Unlimited websites",
        "Custom integrations",
        "On-premise deployment",
        "Advanced security",
        "Dedicated support",
        "Custom training",
        "SLA guarantee"
      ],
      cta: "Contact Sales",
      popular: false
    }
  ];


  return (
    <div className="min-h-screen" style={{ background: 'var(--gradient-hero)' }}>
      {/* Navigation */}
      <nav className="nav sticky top-0 z-50">
        <div className="container">
          <div className="flex items-center justify-between py-3 md:py-4">
            {/* Brand - Always visible */}
            <div className="flex items-center space-x-2 md:space-x-3 flex-shrink-0">
              <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-2 rounded-xl shadow-lg">
                <Zap className="w-5 h-5 md:w-6 md:h-6 text-white" />
              </div>
              <div className="min-w-0">
                <h1 className="text-lg md:text-xl font-bold text-white truncate">ComponentCraft</h1>
                <p className="text-xs text-gray-400 hidden sm:block">AI-Powered Design Extraction</p>
              </div>
            </div>
            
            {/* Desktop Navigation */}
            <div className="hidden lg:flex items-center justify-between flex-1 ml-8">
              {/* Centered Navigation Links - Desktop Only */}
              <div className="flex items-center justify-center flex-1 min-w-0">
                <div className="flex items-center space-x-4">
                  <a href="#features" className="nav-link-centered">Features</a>
                  <a href="#pricing" className="nav-link-centered">Pricing</a>
                  <a href="#testimonials" className="nav-link-centered">Reviews</a>
                </div>
              </div>
              
              {/* Action Buttons - Desktop */}
              <div className="flex items-center space-x-3 flex-shrink-0">
                <button onClick={onLogin} className="btn-login">
                  Login
                </button>
                <button onClick={onGetStarted} className="btn-primary">
                  Start Free Trial
                </button>
              </div>
            </div>
            
            {/* Mobile/Tablet Action Buttons */}
            <div className="flex lg:hidden items-center space-x-2 flex-shrink-0">
              <button onClick={onLogin} className="btn-login text-sm px-3 py-2">
                Login
              </button>
              <button onClick={onGetStarted} className="btn-primary text-sm px-3 py-2">
                <span className="hidden sm:inline">Start Free Trial</span>
                <span className="sm:hidden">Start Trial</span>
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="section">
        <div className="container">
          <div className="text-center max-w-4xl mx-auto px-4 sm:px-6">
            {/* Trust Badge - Responsive */}
            <div className="inline-flex items-center space-x-2 bg-gradient-to-r from-blue-600/20 to-purple-600/20 border border-blue-500/30 rounded-full px-3 py-2 mb-6 md:mb-8 text-center">
              <Sparkles className="w-4 h-4 text-blue-400" />
              <span className="text-xs sm:text-sm font-medium text-blue-300">
                <span className="hidden sm:inline">Trusted by 2,500+ developers worldwide</span>
                <span className="sm:hidden">2,500+ developers trust us</span>
              </span>
            </div>
            
            {/* Main Headline - Responsive */}
            <h1 className="heading-display mb-4 md:mb-6 px-2">
              Turn Any Website Into
              <br />
              <span className="bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                Production-Ready Components
              </span>
            </h1>
            
            {/* Subheadline - Responsive */}
            <p className="body-large max-w-2xl mx-auto mb-6 md:mb-8 px-2">
              Extract UI components, generate clean code, and create Figma design systems from any website in minutes. 
              <span className="hidden sm:inline">Stop recreating what already exists—accelerate your workflow with AI-powered design extraction.</span>
              <span className="sm:hidden">Accelerate your workflow with AI-powered design extraction.</span>
            </p>
            
            {/* CTA Buttons - Responsive */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 mb-8 md:mb-12 px-4">
              <button 
                onClick={onGetStarted}
                className="btn-primary text-base sm:text-lg px-6 sm:px-8 py-3 sm:py-4 w-full sm:w-auto"
              >
                <Rocket className="w-5 h-5" />
                <span className="hidden sm:inline">Start Free Trial</span>
                <span className="sm:hidden">Start Trial</span>
                <ArrowRight className="w-5 h-5" />
              </button>
              <button 
                onClick={() => setIsVideoPlaying(true)}
                className="btn-ghost text-base sm:text-lg px-6 sm:px-8 py-3 sm:py-4 w-full sm:w-auto"
              >
                <Play className="w-5 h-5" />
                <span className="hidden sm:inline">Watch Demo (2 min)</span>
                <span className="sm:hidden">Watch Demo</span>
              </button>
            </div>

            {/* Trust Indicators - Responsive */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-8 text-xs sm:text-sm text-gray-400">
              <div className="flex items-center space-x-2 whitespace-nowrap">
                <Shield className="w-4 h-4" />
                <span>SOC 2 Compliant</span>
              </div>
              <div className="flex items-center space-x-2 whitespace-nowrap">
                <Award className="w-4 h-4" />
                <span>95% Accuracy Rate</span>
              </div>
              <div className="flex items-center space-x-2 whitespace-nowrap">
                <Clock className="w-4 h-4" />
                <span className="hidden sm:inline">2-minute setup</span>
                <span className="sm:hidden">Quick setup</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-8 md:py-16 border-y border-gray-800">
        <div className="container">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-8">
            {stats.map((stat, index) => (
              <div key={index} className="text-center p-4">
                <div className="flex justify-center mb-3 text-blue-400">
                  {stat.icon}
                </div>
                <div className="text-2xl md:text-3xl font-bold text-white mb-1">{stat.number}</div>
                <div className="text-xs md:text-sm text-gray-400">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="section">
        <div className="container">
          <div className="text-center mb-8 md:mb-16 px-4">
            <h2 className="heading-1 mb-4 px-2">Powerful Features for Modern Teams</h2>
            <p className="body-large max-w-2xl mx-auto px-2">
              Everything you need to extract, analyze, and recreate any web design with AI precision.
            </p>
          </div>
          
          {/* Features Grid - Responsive */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
            {features.map((feature, index) => (
              <div key={index} className="card group hover:border-blue-500/30 transition-all duration-300">
                <div className="flex items-start space-x-3 md:space-x-4 mb-4">
                  <div className="p-3 rounded-xl bg-gradient-to-r from-blue-600/20 to-purple-600/20 text-blue-400 group-hover:scale-110 transition-transform duration-300">
                    {feature.icon}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="heading-3 leading-tight">{feature.title}</h3>
                  </div>
                </div>
                <p className="body-base mb-3">{feature.description}</p>
                <div className="flex items-center space-x-2 text-sm text-blue-400">
                  <CheckCircle className="w-4 h-4" />
                  <span>{feature.benefit}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="section bg-gradient-to-b from-gray-900/50 to-transparent">
        <div className="container">
          <div className="text-center mb-8 md:mb-16 px-4">
            <h2 className="heading-1 mb-4 px-2">From URL to Components in 3 Steps</h2>
            <p className="body-large px-2">Simple process, powerful results</p>
          </div>
          
          {/* Steps Grid - Responsive */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
            <div className="text-center p-4">
              <div className="w-12 h-12 md:w-16 md:h-16 bg-gradient-to-r from-blue-600 to-purple-600 rounded-full flex items-center justify-center text-white text-xl md:text-2xl font-bold mx-auto mb-4 md:mb-6">
                1
              </div>
              <h3 className="heading-3 mb-3 md:mb-4">Paste Website URL</h3>
              <p className="body-base px-2">Simply enter any website URL and our AI starts analyzing the design and code structure</p>
            </div>
            
            <div className="text-center p-4">
              <div className="w-12 h-12 md:w-16 md:h-16 bg-gradient-to-r from-purple-600 to-pink-600 rounded-full flex items-center justify-center text-white text-xl md:text-2xl font-bold mx-auto mb-4 md:mb-6">
                2
              </div>
              <h3 className="heading-3 mb-3 md:mb-4">AI Extracts Components</h3>
              <p className="body-base px-2">Advanced computer vision identifies UI patterns and generates clean, reusable code</p>
            </div>
            
            <div className="text-center p-4">
              <div className="w-12 h-12 md:w-16 md:h-16 bg-gradient-to-r from-pink-600 to-red-600 rounded-full flex items-center justify-center text-white text-xl md:text-2xl font-bold mx-auto mb-4 md:mb-6">
                3
              </div>
              <h3 className="heading-3 mb-3 md:mb-4">Download & Use</h3>
              <p className="body-base px-2">Get production-ready code and organized Figma files ready for your next project</p>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="section">
        <div className="container">
          <div className="text-center mb-8 md:mb-16 px-4">
            <h2 className="heading-1 mb-4 px-2">Simple, Transparent Pricing</h2>
            <p className="body-large px-2">Start free, scale as you grow. No hidden fees.</p>
          </div>
          
          {/* Pricing Grid - Responsive */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8 max-w-5xl mx-auto">
            {pricingPlans.map((plan, index) => (
              <div key={index} className={`card relative flex flex-col h-full ${plan.popular ? 'border-blue-500' : ''}`}>
                {plan.popular && (
                  <div className="absolute -top-2 md:-top-3 left-1/2 transform -translate-x-1/2">
                    <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white px-3 md:px-4 py-1 rounded-full text-xs md:text-sm font-semibold">
                      Most Popular
                    </div>
                  </div>
                )}
                
                <div className="text-center mb-4 md:mb-6 flex-shrink-0">
                  <h3 className="heading-3 mb-2">{plan.name}</h3>
                  <div className="flex items-baseline justify-center space-x-1">
                    <span className="text-3xl md:text-4xl font-bold text-white">{plan.price}</span>
                    <span className="text-gray-400">{plan.period}</span>
                  </div>
                  <p className="body-small mt-2 px-2">{plan.description}</p>
                </div>
                
                <ul className="space-y-2 md:space-y-3 mb-6 md:mb-8 flex-grow">
                  {plan.features.map((feature, featureIndex) => (
                    <li key={featureIndex} className="flex items-center space-x-3">
                      <CheckCircle className="w-4 h-4 text-green-400 flex-shrink-0" />
                      <span className="body-base text-sm md:text-base">{feature}</span>
                    </li>
                  ))}
                </ul>
                
                <button 
                  onClick={() => handlePlanSelection(plan.name)}
                  className={`w-full mt-auto ${plan.popular ? 'btn-primary' : 'btn-login'}`}
                >
                  {plan.cta}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section id="testimonials" className="section">
        <div className="container">
          <div className="text-center mb-8 md:mb-16 px-4">
            <h2 className="heading-1 mb-4 px-2">Loved by Developers & Designers</h2>
            <p className="body-large px-2">Join thousands of professionals who've accelerated their workflow</p>
          </div>
          
          {/* Testimonials Grid - Responsive */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
            {testimonials.map((testimonial, index) => (
              <div key={index} className="card">
                <div className="flex items-center space-x-1 mb-4">
                  {[...Array(testimonial.rating)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                  ))}
                </div>
                <p className="body-base mb-4 md:mb-6 text-sm md:text-base">"{testimonial.content}"</p>
                <div className="flex items-center space-x-3">
                  <img 
                    src={testimonial.avatar} 
                    alt={testimonial.name}
                    className="w-8 h-8 md:w-10 md:h-10 rounded-full flex-shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-white text-sm md:text-base truncate">{testimonial.name}</div>
                    <div className="text-xs md:text-sm text-gray-400 truncate">{testimonial.role}</div>
                  </div>
                </div>
                <div className="mt-4 pt-4 border-t border-gray-800">
                  <div className="text-xs md:text-sm font-semibold text-blue-400">{testimonial.metric}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="section">
        <div className="container">
          <div className="card-elevated text-center max-w-4xl mx-auto pt-8 md:pt-12 px-4 md:px-8 cta-card">
            <h2 className="heading-1 mb-4 pt-2 md:pt-4 px-2">Ready to 10x Your Design Workflow?</h2>
            <p className="body-large mb-6 md:mb-8 cta-subheader px-2">
              Join 2,500+ developers and designers who've already accelerated their projects with ComponentCraft. 
              <span className="hidden sm:inline">Start your free trial today—no credit card required.</span>
              <span className="sm:hidden">Start your free trial today.</span>
            </p>
            
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 my-8 md:my-12 px-4">
              <button 
                onClick={onGetStarted}
                className="btn-primary text-base sm:text-lg px-8 sm:px-12 py-4 sm:py-6 shadow-2xl hover:shadow-blue-500/25 w-full sm:w-auto"
              >
                <Rocket className="w-5 h-5" />
                <span className="hidden sm:inline">Start Free Trial</span>
                <span className="sm:hidden">Start Trial</span>
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
            
            <div className="text-center text-xs sm:text-sm text-gray-400 mb-6 md:mb-8 px-2">
              ✓ 14-day free trial ✓ No credit card required ✓ Cancel anytime
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer-container">
        <div className="footer-content">
          {/* Brand Section */}
          <div className="footer-brand">
            <div className="footer-brand-icon">
              <Zap className="w-4 h-4 text-white" />
            </div>
            <div className="footer-brand-content">
              <h3 className="footer-brand-title">ComponentCraft</h3>
              <p className="footer-brand-description">
                AI-powered design extraction for modern development teams.
              </p>
            </div>
          </div>

          {/* Product Section */}
          <div className="footer-section">
            <h4 className="footer-section-title">Product</h4>
            <ul className="footer-links">
              <li><a href="#features" className="footer-link">Features</a></li>
              <li><a href="#pricing" className="footer-link">Pricing</a></li>
              <li><a href="#" className="footer-link">API</a></li>
              <li><a href="#" className="footer-link">Integrations</a></li>
            </ul>
          </div>

          {/* Company Section */}
          <div className="footer-section">
            <h4 className="footer-section-title">Company</h4>
            <ul className="footer-links">
              <li><a href="#" className="footer-link">About</a></li>
              <li><a href="#" className="footer-link">Blog</a></li>
              <li><a href="#" className="footer-link">Careers</a></li>
              <li><a href="#" className="footer-link">Contact</a></li>
            </ul>
          </div>

          {/* Support Section */}
          <div className="footer-section">
            <h4 className="footer-section-title">Support</h4>
            <ul className="footer-links">
              <li><a href="#" className="footer-link">Documentation</a></li>
              <li><a href="#" className="footer-link">Help Center</a></li>
              <li><button onClick={onShowFAQ} className="footer-link text-left">FAQ</button></li>
              <li><a href="#" className="footer-link">Status</a></li>
              <li><a href="#" className="footer-link">Privacy</a></li>
            </ul>
          </div>
        </div>
        
        {/* Copyright */}
        <div className="footer-copyright">
          <p className="footer-copyright-text">
            © 2025 ComponentCraft. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;