'use client';

import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ChatWidget from './components/ChatWidget';
import QuoteModal from './components/QuoteModal';

// Pages
import HomePage from './pages/HomePage';
import AboutPage from './pages/AboutPage';
import HandymanPage from './pages/HandymanPage';
import EstateAgentsPage from './pages/EstateAgentsPage';
import LandlordsPage from './pages/LandlordsPage';
import CommercialPage from './pages/CommercialPage';
import SolarEVPage from './pages/SolarEVPage';
import EmergencyPage from './pages/EmergencyPage';
import BlogPage from './pages/BlogPage';
import BlogPostPage from './pages/BlogPostPage';
import FaqPage from './pages/FaqPage';
import ContactPage from './pages/ContactPage';
import PrivacyPolicyPage from './pages/PrivacyPolicyPage';
import TermsPage from './pages/TermsPage';
import CsrPolicyPage from './pages/CsrPolicyPage';
import EnvironmentalPage from './pages/EnvironmentalPage';
import SlaveryStatementPage from './pages/SlaveryStatementPage';
import { BLOG_POSTS } from './data/content';

export const TYPEFORM_QUOTE_URL = 'https://form.typeform.com/to/Dh2ByoSz?typeform-source=allpurposemaintenance.typeform.com';

export default function LandingPage({ initialPage = 'home' }) {
  const [activePage, setActivePage] = useState(initialPage);
  const [selectedPost, setSelectedPost] = useState(BLOG_POSTS[0]);
  const [isQuoteOpen, setIsQuoteOpen] = useState(false);

  const handleOpenQuote = () => {
    window.location.href = TYPEFORM_QUOTE_URL;
  };

  // Sync with initialPage prop and browser URL hash
  useEffect(() => {
    if (initialPage) {
      setActivePage(initialPage);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [initialPage]);

  useEffect(() => {
    const handleUrlChange = () => {
      const hash = window.location.hash.replace('#', '');
      const validPages = [
        'home', 'about', 'services', 'handyman', 'estate-agents', 'landlords', 
        'commercial', 'solar-ev', 'emergency', 'blog', 'faq', 'contact',
        'privacy-policy', 'terms-conditions', 'csr-policy', 'environmental-policy', 'slavery-statement'
      ];
      if (hash && validPages.includes(hash)) {
        setActivePage(hash);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };

    handleUrlChange();
    window.addEventListener('hashchange', handleUrlChange);
    return () => window.removeEventListener('hashchange', handleUrlChange);
  }, []);

  const handleSelectPost = (post) => {
    setSelectedPost(post);
    setActivePage('blog-post');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderCurrentPage = () => {
    switch (activePage) {
      case 'home':
        return <HomePage setActivePage={setActivePage} onOpenQuote={handleOpenQuote} />;
      case 'about':
        return <AboutPage onOpenQuote={handleOpenQuote} />;
      case 'services':
      case 'handyman':
        return <HandymanPage onOpenQuote={handleOpenQuote} />;
      case 'estate-agents':
        return <EstateAgentsPage onOpenQuote={handleOpenQuote} setActivePage={setActivePage} />;
      case 'landlords':
        return <LandlordsPage onOpenQuote={handleOpenQuote} />;
      case 'commercial':
        return <CommercialPage onOpenQuote={handleOpenQuote} />;
      case 'solar-ev':
        return <SolarEVPage onOpenQuote={handleOpenQuote} />;
      case 'emergency':
        return <EmergencyPage onOpenQuote={handleOpenQuote} />;
      case 'blog':
        return (
          <BlogPage 
            onOpenQuote={handleOpenQuote} 
            onSelectPost={handleSelectPost} 
          />
        );
      case 'blog-post':
        return (
          <BlogPostPage 
            post={selectedPost} 
            onBack={() => setActivePage('blog')}
            onSelectPost={handleSelectPost}
            onOpenQuote={handleOpenQuote}
          />
        );
      case 'faq':
        return <FaqPage onOpenQuote={handleOpenQuote} />;
      case 'contact':
        return <ContactPage />;
      case 'privacy-policy':
        return <PrivacyPolicyPage />;
      case 'terms-conditions':
        return <TermsPage />;
      case 'csr-policy':
        return <CsrPolicyPage />;
      case 'environmental-policy':
        return <EnvironmentalPage />;
      case 'slavery-statement':
        return <SlaveryStatementPage />;
      default:
        return <HomePage setActivePage={setActivePage} onOpenQuote={handleOpenQuote} />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900 font-sans selection:bg-[#071933] selection:text-white">
      {/* Navigation Header */}
      <Navbar 
        activePage={activePage} 
        setActivePage={(p) => {
          setActivePage(p);
          window.location.hash = p;
        }} 
        onOpenQuote={handleOpenQuote} 
      />

      {/* Main Page Body */}
      <main className="flex-1">
        {renderCurrentPage()}
      </main>

      {/* Footer */}
      <Footer 
        setActivePage={(p) => {
          setActivePage(p);
          window.location.hash = p;
        }} 
      />

      {/* Interactive Floating AI Chat Support Widget (Screenshot "✨ Chat with Nexus") */}
      <ChatWidget 
        onOpenQuote={() => setIsQuoteOpen(true)} 
        setActivePage={(p) => {
          setActivePage(p);
          window.location.hash = p;
        }}
      />

      {/* Global Interactive Quote / Booking Modal */}
      <QuoteModal isOpen={isQuoteOpen} onClose={() => setIsQuoteOpen(false)} />
    </div>
  );
}
