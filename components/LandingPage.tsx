
import React from 'react';

interface LandingPageProps {
  onStart: () => void;
}

const LandingPage: React.FC<LandingPageProps> = ({ onStart }) => {
  return (
    <div className="min-h-screen bg-white">
      {/* Navigation */}
      <nav className="flex items-center justify-between px-8 py-6 max-w-7xl mx-auto">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-bold">L</div>
          <span className="text-xl font-bold tracking-tight">GeminiLovable</span>
        </div>
        <div className="hidden md:flex items-center space-x-8 text-sm font-medium text-gray-600">
          <a href="#" className="hover:text-indigo-600 transition-colors">Platform</a>
          <a href="#" className="hover:text-indigo-600 transition-colors">Showcase</a>
          <a href="#" className="hover:text-indigo-600 transition-colors">Pricing</a>
          <button 
            onClick={onStart}
            className="px-5 py-2.5 bg-indigo-600 text-white rounded-full hover:bg-indigo-700 transition-all shadow-md shadow-indigo-100"
          >
            Sign In
          </button>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="pt-20 pb-32 px-8">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold mb-8 animate-fade-in">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500"></span>
            </span>
            <span>POWERED BY GEMINI 3.0</span>
          </div>
          <h1 className="text-6xl md:text-7xl font-extrabold text-gray-900 leading-[1.1] mb-8 tracking-tight">
            Build beautiful apps <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-violet-500">at the speed of thought.</span>
          </h1>
          <p className="text-xl text-gray-500 mb-12 max-w-2xl mx-auto leading-relaxed">
            The world's most advanced AI-powered app builder. Turn your ideas into production-ready React applications with just a prompt.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center space-y-4 sm:space-y-0 sm:space-x-4">
            <button 
              onClick={onStart}
              className="w-full sm:w-auto px-8 py-4 bg-indigo-600 text-white rounded-2xl font-semibold text-lg hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-200 transform hover:-translate-y-0.5"
            >
              Start Building for Free
            </button>
            <button className="w-full sm:w-auto px-8 py-4 bg-white text-gray-700 border border-gray-200 rounded-2xl font-semibold text-lg hover:bg-gray-50 transition-all">
              Watch Demo
            </button>
          </div>
        </div>

        {/* Floating Preview Graphic Mock */}
        <div className="mt-24 relative max-w-5xl mx-auto">
          <div className="absolute -inset-4 bg-gradient-to-tr from-indigo-500/10 to-violet-500/10 blur-3xl rounded-[3rem] -z-10"></div>
          <div className="bg-white border border-gray-200 rounded-[2rem] shadow-2xl overflow-hidden p-2">
            <div className="bg-gray-50 rounded-[1.5rem] h-[500px] flex items-center justify-center border border-gray-100">
               <div className="text-center">
                 <div className="flex space-x-2 justify-center mb-4">
                    <div className="w-3 h-3 rounded-full bg-red-400"></div>
                    <div className="w-3 h-3 rounded-full bg-yellow-400"></div>
                    <div className="w-3 h-3 rounded-full bg-green-400"></div>
                 </div>
                 <p className="text-gray-400 font-mono text-sm">"Build a SaaS CRM dashboard with dark mode..."</p>
                 <div className="mt-8 flex justify-center">
                   <div className="w-64 h-2 bg-gray-200 rounded-full overflow-hidden">
                     <div className="w-2/3 h-full bg-indigo-500 animate-[loading_2s_ease-in-out_infinite]"></div>
                   </div>
                 </div>
               </div>
            </div>
          </div>
        </div>
      </main>

      {/* Feature Grid */}
      <section className="bg-gray-50 py-32 px-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-3 gap-12">
            {[
              {
                title: 'Natural Language to Code',
                desc: 'Describe your vision in plain English and watch as high-quality React code is generated instantly.',
                icon: '⚡'
              },
              {
                title: 'Real-time Preview',
                desc: 'See every change as it happens. Our sandbox environment renders your app live as you prompt.',
                icon: '👁️'
              },
              {
                title: 'Clean Architecture',
                desc: 'We generate self-contained, high-performance components using Tailwind CSS and modern React hooks.',
                icon: '🏗️'
              }
            ].map((f, i) => (
              <div key={i} className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm hover:shadow-md transition-all">
                <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center text-2xl mb-6">{f.icon}</div>
                <h3 className="text-xl font-bold text-gray-900 mb-4">{f.title}</h3>
                <p className="text-gray-500 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default LandingPage;
