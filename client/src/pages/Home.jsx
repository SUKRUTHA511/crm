import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function Home() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('home');

  const renderContent = () => {
    switch(activeTab) {
      case 'about':
        return (
          <div className="glass-card rounded-3xl p-8 max-w-4xl mx-auto">
            <h2 className="text-3xl font-extrabold mb-6 text-[#00ADB5] drop-shadow-lg text-center">
              About Us
            </h2>
            <p className="text-purple-200 mb-6 leading-relaxed text-center">
              We are a cutting-edge technology company specializing in innovative CRM solutions that empower businesses 
              to build stronger relationships, streamline operations, and drive sustainable growth in today&apos;s digital landscape.
            </p>
            <div className="text-center mb-8">
              <h3 className="text-xl font-semibold text-[#00ADB5] mb-4">Our Mission</h3>
              <p className="text-purple-200 leading-relaxed">
                To revolutionize how businesses manage customer relationships through intelligent automation, 
                data-driven insights, and seamless integration capabilities that transform challenges into opportunities.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
              <div className="text-center">
                <div className="text-4xl mb-4">🚀</div>
                <h3 className="font-semibold text-[#00ADB5] mb-2">Innovation</h3>
                <p className="text-sm text-purple-200">Cutting-edge technology solutions for modern businesses</p>
              </div>
              <div className="text-center">
                <div className="text-4xl mb-4">🎯</div>
                <h3 className="font-semibold text-[#00ADB5] mb-2">Precision</h3>
                <p className="text-sm text-purple-200">Targeted CRM strategies that deliver measurable results</p>
              </div>
              <div className="text-center">
                <div className="text-4xl mb-4">🤝</div>
                <h3 className="font-semibold text-[#00ADB5] mb-2">Partnership</h3>
                <p className="text-sm text-purple-200">Building lasting relationships with our clients and their customers</p>
              </div>
              <div className="text-center">
                <div className="text-4xl mb-4">⚡</div>
                <h3 className="font-semibold text-[#00ADB5] mb-2">Efficiency</h3>
                <p className="text-sm text-purple-200">Streamlined processes that save time and boost productivity</p>
              </div>
            </div>
          </div>
        );
      case 'login':
        return (
          <div className="glass-card rounded-3xl p-8 max-w-md mx-auto">
            <h2 className="text-3xl font-extrabold mb-6 text-[#00ADB5] drop-shadow-lg text-center">
              Get Started
            </h2>
            <p className="text-purple-200 mb-6 text-center">
              Access your ESG management dashboard
            </p>
            <button
              onClick={() => navigate('/login')}
              className="w-full bg-gradient-to-r from-[#00ADB5] to-[#FF5722] text-white font-bold py-3 rounded-xl shadow-lg hover:scale-105 transition-transform mb-4"
            >
              Login to Dashboard
            </button>
            <div className="text-xs text-purple-200 mt-4 text-center">
              <span className="text-green-300">Demo mode - No backend required</span>
            </div>
          </div>
        );
      default:
        return (
          <div className="glass-card rounded-3xl p-8 max-w-4xl mx-auto text-center">
            <h2 className="text-3xl font-extrabold mb-6 text-[#00ADB5] drop-shadow-lg">
              Welcome to ESGenius
            </h2>
            <p className="text-xl text-purple-200 mb-8">
              Your comprehensive Environmental, Social & Governance management solution
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-6">
                <div className="text-4xl mb-4">🌱</div>
                <h3 className="font-semibold text-[#00ADB5] mb-2">Environmental</h3>
                <p className="text-sm text-purple-200">Track and manage environmental impact</p>
              </div>
              <div className="p-6">
                <div className="text-4xl mb-4">👥</div>
                <h3 className="font-semibold text-[#00ADB5] mb-2">Social</h3>
                <p className="text-sm text-purple-200">Monitor social responsibility initiatives</p>
              </div>
              <div className="p-6">
                <div className="text-4xl mb-4">⚖️</div>
                <h3 className="font-semibold text-[#00ADB5] mb-2">Governance</h3>
                <p className="text-sm text-purple-200">Ensure proper governance and compliance</p>
              </div>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#1A1A2E] via-[#16213E] to-[#0F3460] p-8 text-white font-sans">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex justify-center mb-6">
            <img
              src="/assets/logo1.png"
              alt="Logo"
              className="h-16 drop-shadow-glow logo-bright"
            />
          </div>
          <h1 className="text-5xl font-extrabold mb-2 text-[#00ADB5] drop-shadow-lg">
            ESGenius
          </h1>
          <p className="text-xl text-purple-200">
            Tech Solutions
          </p>
        </div>

        {/* Navigation Tabs */}
        <div className="flex justify-center mb-12">
          <div className="glass-card rounded-2xl p-2 flex">
            <button
              onClick={() => setActiveTab('home')}
              className={`px-8 py-3 rounded-xl font-semibold transition ${
                activeTab === 'home'
                  ? 'bg-[#0F3460] text-white border border-[#00ADB5]'
                  : 'text-purple-200 hover:text-white'
              }`}
            >
              Home
            </button>
            <button
              onClick={() => setActiveTab('about')}
              className={`px-8 py-3 rounded-xl font-semibold transition ${
                activeTab === 'about'
                  ? 'bg-[#0F3460] text-white border border-[#00ADB5]'
                  : 'text-purple-200 hover:text-white'
              }`}
            >
              About Us
            </button>
            <button
              onClick={() => setActiveTab('login')}
              className={`px-8 py-3 rounded-xl font-semibold transition ${
                activeTab === 'login'
                  ? 'bg-[#0F3460] text-white border border-[#00ADB5]'
                  : 'text-purple-200 hover:text-white'
              }`}
            >
              Login
            </button>
          </div>
        </div>

        {/* Content */}
        {renderContent()}
      </div>

      <style>{`
        .glass-card {
          background: rgba(36, 36, 62, 0.7);
          border-radius: 1.5rem;
          box-shadow: 0 8px 32px 0 rgba(31, 38, 135, 0.37);
          backdrop-filter: blur(8px);
          -webkit-backdrop-filter: blur(8px);
          border: 1px solid rgba(255,255,255,0.18);
          transition: box-shadow 0.3s, transform 0.3s;
        }
        .glass-card:hover {
          box-shadow: 0 12px 40px 0 rgba(255, 0, 128, 0.25), 0 8px 32px 0 rgba(31, 38, 135, 0.37);
        }
        .drop-shadow-glow {
          filter: drop-shadow(0 0 8px #e879f9) drop-shadow(0 0 16px #a78bfa);
        }
        .logo-bright {
          filter: brightness(1.8) contrast(1.3) saturate(1.2) drop-shadow(0 0 8px #e879f9) drop-shadow(0 0 16px #a78bfa);
        }
      `}</style>
    </div>
  );
}