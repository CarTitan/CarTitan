import { Link } from 'react-router-dom';
import { BookOpen, Star, Library, ArrowRight, BookMarked, Bookmark, Clock } from 'lucide-react';
import { Button } from '../components/ui/button';

export default function Landing() {
  const features = [
    {
      icon: <Library className="text-teal-400" size={28} />,
      title: 'Personal Digital Shelves',
      description: 'Organize your books into custom shelves. Track what you\'ve read, want to read, or are currently stuck in.'
    },
    {
      icon: <Star className="text-violet-400" size={28} />,
      title: 'Half-Star Ratings',
      description: 'Rate books with precision using our half-star system. From 0.5 to 5.0, express exactly how you feel.'
    },
    {
      icon: <BookMarked className="text-orange-400" size={28} />,
      title: 'Thoughtful Reviews',
      description: 'Write and edit reviews for every book. Remember why you loved (or didn\'t love) each story.'
    }
  ];

  const statuses = [
    { icon: <BookOpen size={20} />, label: 'Read', color: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' },
    { icon: <Bookmark size={20} />, label: 'Want to Read', color: 'bg-violet-500/20 text-violet-400 border-violet-500/30' },
    { icon: <Clock size={20} />, label: 'Stuck in it', color: 'bg-orange-500/20 text-orange-400 border-orange-500/30' }
  ];

  return (
    <div className="min-h-screen bg-slate-950 noise" data-testid="landing-page">
      {/* Hero Section */}
      <section className="landing-hero">
        <div className="landing-content min-h-screen flex flex-col">
          {/* Header */}
          <header className="p-6 md:p-8">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-teal-500 rounded-lg flex items-center justify-center">
                <BookOpen size={22} className="text-slate-950" />
              </div>
              <span className="font-serif text-xl font-bold text-slate-100">
                BookShelf Hub
              </span>
            </div>
          </header>

          {/* Hero Content */}
          <div className="flex-1 flex flex-col items-center justify-center px-6 text-center pb-32">
            <div className="animate-slideUp">
              <h1 className="font-serif text-5xl md:text-7xl font-bold text-slate-100 tracking-tight leading-none mb-6">
                Track your reading.
                <br />
                <span className="text-teal-400">Rate what you finish.</span>
                <br />
                Save what's next.
              </h1>
              
              <p className="text-lg md:text-xl text-slate-400 max-w-2xl mx-auto mb-10 leading-relaxed">
                Your personal digital library. Organize your books, track your progress, 
                and never forget what you thought about each story.
              </p>

              {/* CTA Buttons */}
              <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
                <Link to="/register">
                  <Button 
                    className="bg-teal-500 text-slate-950 hover:bg-teal-400 font-medium px-8 py-6 rounded-full text-lg btn-glow"
                    data-testid="cta-signup"
                  >
                    Get Started Free
                    <ArrowRight size={20} className="ml-2" />
                  </Button>
                </Link>
                <Link to="/login">
                  <Button 
                    variant="outline"
                    className="border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-slate-100 px-8 py-6 rounded-full text-lg"
                    data-testid="cta-login"
                  >
                    Sign In
                  </Button>
                </Link>
              </div>
            </div>

            {/* Status Pills */}
            <div className="mt-16 flex flex-wrap justify-center gap-3 animate-fadeIn stagger-3">
              {statuses.map((status, index) => (
                <div 
                  key={index}
                  className={`flex items-center gap-2 px-4 py-2 rounded-full border ${status.color}`}
                >
                  {status.icon}
                  <span className="text-sm font-medium">{status.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-24 px-6 bg-slate-950" data-testid="features-section">
        <div className="max-w-6xl mx-auto">
          <h2 className="font-serif text-3xl md:text-4xl font-bold text-slate-100 text-center mb-4">
            Everything you need to track your reading
          </h2>
          <p className="text-slate-400 text-center mb-16 max-w-xl mx-auto">
            Simple, focused tools for readers who love books
          </p>

          <div className="grid md:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <div 
                key={index}
                className={`p-8 rounded-xl bg-slate-900/50 border border-slate-800 animate-fadeIn stagger-${index + 1}`}
                data-testid={`feature-${index}`}
              >
                <div className="w-14 h-14 rounded-xl bg-slate-800 flex items-center justify-center mb-6">
                  {feature.icon}
                </div>
                <h3 className="font-serif text-xl font-bold text-slate-100 mb-3">
                  {feature.title}
                </h3>
                <p className="text-slate-400 leading-relaxed">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-24 px-6 bg-slate-900/30">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="font-serif text-3xl md:text-4xl font-bold text-slate-100 mb-6">
            Ready to organize your reading?
          </h2>
          <p className="text-slate-400 mb-10">
            Join readers who track their books the smart way.
          </p>
          <Link to="/register">
            <Button 
              className="bg-teal-500 text-slate-950 hover:bg-teal-400 font-medium px-10 py-6 rounded-full text-lg btn-glow"
              data-testid="cta-bottom-signup"
            >
              Start Your Shelf
              <ArrowRight size={20} className="ml-2" />
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-6 border-t border-slate-800">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <BookOpen size={18} className="text-teal-400" />
            <span className="text-slate-500 text-sm">BookShelf Hub</span>
          </div>
          <p className="text-slate-600 text-sm">
            Your personal reading tracker
          </p>
        </div>
      </footer>
    </div>
  );
}
