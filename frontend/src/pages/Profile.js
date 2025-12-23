import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Navbar } from '../components/Navbar';
import { 
  User, BookOpen, Star, BookMarked, Clock, Bookmark,
  Loader2
} from 'lucide-react';

export default function Profile() {
  const { user } = useAuth();
  const { api } = useAuth();
  
  const [stats, setStats] = useState(null);
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const [statsRes, activityRes] = await Promise.all([
        api().get('/stats'),
        api().get('/activity?limit=10')
      ]);
      setStats(statsRes.data);
      setActivity(activityRes.data);
    } catch (error) {
      console.error('Failed to fetch profile data:', error);
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const formatDate = (isoString) => {
    const date = new Date(isoString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const getActivityIcon = (type) => {
    switch (type) {
      case 'rating':
        return <Star size={16} className="text-teal-400" />;
      case 'shelf':
        return <BookMarked size={16} className="text-violet-400" />;
      default:
        return <BookOpen size={16} className="text-slate-400" />;
    }
  };

  if (loading) {
    return (
      <div className="dashboard-layout noise">
        <Navbar />
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 size={32} className="animate-spin text-teal-500" />
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-layout noise" data-testid="profile-page">
      <Navbar />
      
      <main className="dashboard-content">
        {/* Profile Header */}
        <div className="profile-header mb-12">
          <div className="profile-avatar bg-slate-800 flex items-center justify-center">
            {user?.avatarUrl ? (
              <img src={user.avatarUrl} alt={user.displayName} className="w-full h-full object-cover" />
            ) : (
              <User size={48} className="text-slate-500" />
            )}
          </div>
          <div>
            <h1 className="font-serif text-4xl font-bold text-slate-100 mb-2">
              {user?.displayName}
            </h1>
            <p className="text-slate-400">{user?.email}</p>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12" data-testid="stats-grid">
          <div className="stat-card animate-fadeIn stagger-1">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-lg bg-teal-500/20 flex items-center justify-center">
                <BookOpen size={20} className="text-teal-400" />
              </div>
            </div>
            <div className="stat-value text-teal-400" data-testid="stat-total">
              {stats?.totalBooks || 0}
            </div>
            <div className="stat-label">Total Books</div>
          </div>

          <div className="stat-card animate-fadeIn stagger-2">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center">
                <BookMarked size={20} className="text-emerald-400" />
              </div>
            </div>
            <div className="stat-value text-emerald-400" data-testid="stat-read">
              {stats?.readCount || 0}
            </div>
            <div className="stat-label">Read</div>
          </div>

          <div className="stat-card animate-fadeIn stagger-3">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-lg bg-violet-500/20 flex items-center justify-center">
                <Bookmark size={20} className="text-violet-400" />
              </div>
            </div>
            <div className="stat-value text-violet-400" data-testid="stat-want">
              {stats?.wantToReadCount || 0}
            </div>
            <div className="stat-label">Want to Read</div>
          </div>

          <div className="stat-card animate-fadeIn stagger-4">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-lg bg-orange-500/20 flex items-center justify-center">
                <Clock size={20} className="text-orange-400" />
              </div>
            </div>
            <div className="stat-value text-orange-400" data-testid="stat-stuck">
              {stats?.stuckCount || 0}
            </div>
            <div className="stat-label">Stuck</div>
          </div>
        </div>

        {/* Additional Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-12">
          <div className="stat-card animate-fadeIn stagger-5">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-lg bg-yellow-500/20 flex items-center justify-center">
                <Star size={20} className="text-yellow-400" />
              </div>
            </div>
            <div className="stat-value text-yellow-400" data-testid="stat-avg-rating">
              {stats?.averageRating ? stats.averageRating.toFixed(1) : '—'}
            </div>
            <div className="stat-label">Average Rating</div>
          </div>

          <div className="stat-card animate-fadeIn stagger-6">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-lg bg-pink-500/20 flex items-center justify-center">
                <BookOpen size={20} className="text-pink-400" />
              </div>
            </div>
            <div className="stat-value text-pink-400" data-testid="stat-reviews">
              {stats?.totalReviews || 0}
            </div>
            <div className="stat-label">Reviews Written</div>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-6" data-testid="activity-section">
          <h2 className="font-serif text-2xl font-bold text-slate-100 mb-6">Recent Activity</h2>
          
          {activity.length === 0 ? (
            <div className="text-center py-8">
              <BookOpen size={32} className="mx-auto text-slate-600 mb-3" />
              <p className="text-slate-500">No recent activity</p>
            </div>
          ) : (
            <div className="space-y-0">
              {activity.map((item, index) => (
                <div 
                  key={index} 
                  className="activity-item"
                  data-testid={`activity-item-${index}`}
                >
                  <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center flex-shrink-0">
                    {getActivityIcon(item.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-slate-300">
                      {item.description}{' '}
                      <span className="font-serif font-bold text-slate-100">
                        {item.bookTitle}
                      </span>
                      {item.rating && (
                        <span className="ml-2 font-mono text-teal-400">
                          {item.rating.toFixed(1)} stars
                        </span>
                      )}
                    </p>
                    <p className="text-xs font-mono text-slate-500 mt-1">
                      {formatDate(item.timestamp)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
