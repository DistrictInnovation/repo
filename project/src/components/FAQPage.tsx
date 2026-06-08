import React from 'react';
import { ChevronDown, ChevronUp, ArrowLeft } from 'lucide-react';

interface FAQPageProps {
  onBack: () => void;
}

interface FAQItem {
  question: string;
  answer: string;
}

const FAQPage: React.FC<FAQPageProps> = ({ onBack }) => {
  const [openItems, setOpenItems] = React.useState<number[]>([]);

  const toggleItem = (index: number) => {
    setOpenItems(prev => 
      prev.includes(index) 
        ? prev.filter(i => i !== index)
        : [...prev, index]
    );
  };

  const faqs: FAQItem[] = [
    {
      question: "How accurate is the component detection?",
      answer: "Our AI achieves 95% accuracy in component detection, trained on millions of web components. For complex layouts, our system provides manual refinement tools."
    },
    {
      question: "Can I use the generated code in production?",
      answer: "Absolutely! All generated code follows best practices, is semantic, accessible, and optimized for performance. Many teams use it directly in production."
    },
    {
      question: "What websites work with ComponentCraft?",
      answer: "We support all modern websites built with HTML, CSS, and JavaScript. This includes React, Vue, Angular, and static sites. Some heavily protected sites may have limitations."
    },
    {
      question: "How does Figma integration work?",
      answer: "We automatically create organized Figma files with proper component structure, naming conventions, and design tokens. Files are shared directly to your Figma account."
    },
    {
      question: "Is my website data secure?",
      answer: "Yes, we're SOC 2 compliant with enterprise-grade security. Website data is processed securely and deleted after analysis. We never store or share your content."
    },
    {
      question: "What frameworks are supported for code generation?",
      answer: "We support React, Vue, Angular, and vanilla HTML/CSS/JavaScript. Our AI adapts the generated code to match the conventions and best practices of each framework."
    },
    {
      question: "How long does the extraction process take?",
      answer: "Most websites are processed within 2-5 minutes, depending on complexity and size. Large sites with many pages may take up to 10 minutes for complete analysis."
    },
    {
      question: "Can I customize the generated components?",
      answer: "Yes! All generated code is fully editable and customizable. We provide clean, well-structured code that you can modify to fit your specific needs and design requirements."
    },
    {
      question: "Do you offer team collaboration features?",
      answer: "Our Professional and Enterprise plans include team collaboration features, shared workspaces, and the ability to share extracted components across your organization."
    },
    {
      question: "What happens if the extraction doesn't work perfectly?",
      answer: "While our AI is highly accurate, we provide manual refinement tools and our support team can help optimize results. We also offer a satisfaction guarantee for all paid plans."
    }
  ];

  return (
    <div className="min-h-screen" style={{ background: 'var(--gradient-hero)' }}>
      {/* Header */}
      <header className="nav">
        <div className="container py-6">
          <div className="flex items-center space-x-3 md:space-x-4">
            <button 
              onClick={onBack}
              className="btn-ghost p-2 flex-shrink-0"
              aria-label="Go back"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0 flex-1">
              <h1 className="heading-1 truncate">Frequently Asked Questions</h1>
              <p className="body-base hidden sm:block">Everything you need to know about ComponentCraft</p>
              <p className="body-small sm:hidden text-gray-400">FAQ</p>
            </div>
          </div>
        </div>
      </header>

      <main className="container py-6 md:py-8">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-8 md:mb-12 px-4">
            <h2 className="heading-2 mb-4 px-2">Got Questions? We've Got Answers</h2>
            <p className="body-large px-2">
              Find answers to common questions about ComponentCraft's features, pricing, and functionality.
            </p>
          </div>

          <div className="space-y-3 md:space-y-4">
            {faqs.map((faq, index) => (
              <div key={index} className="card">
                <button
                  onClick={() => toggleItem(index)}
                  className="w-full flex items-start justify-between text-left gap-4"
                  aria-expanded={openItems.includes(index)}
                >
                  <h3 className="heading-3 text-left flex-1 min-w-0 pr-2">{faq.question}</h3>
                  <div className="flex-shrink-0 mt-1">
                    {openItems.includes(index) ? (
                      <ChevronUp className="w-5 h-5 text-blue-400" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-gray-400" />
                    )}
                  </div>
                </button>
                
                {openItems.includes(index) && (
                  <div className="mt-3 md:mt-4 pt-3 md:pt-4 border-t border-gray-800">
                    <p className="body-base">{faq.answer}</p>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Contact Support */}
          <div className="card mt-8 md:mt-12 text-center">
            <h3 className="heading-3 mb-4 px-2">Still Have Questions?</h3>
            <p className="body-base mb-4 md:mb-6 px-2">
              Can't find what you're looking for? Our support team is here to help.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
              <button className="btn-primary w-full sm:w-auto">
                Contact Support
              </button>
              <button className="btn-secondary w-full sm:w-auto">
                Schedule Demo
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default FAQPage;