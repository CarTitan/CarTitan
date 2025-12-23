import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Navbar } from '../components/Navbar';
import { BookCard } from '../components/BookCard';
import { Search, BookOpen, Loader2, ArrowUpDown } from 'lucide-react';
import { Input } from '../components/ui/input';
import { Button } from '../components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';

const TABS = [
  { value: null, label: 'All Books' },
  { value: 'READ', label: 'Read' },
  { value: 'WANT_TO_READ', label: 'Want to Read' },
  { value: 'STUCK_IN_IT', label: 'Stuck in it' }
];

const SORT_OPTIONS = [
  { value: 'updatedAt-desc', label: 'Recently Updated' },
  { value: 'addedAt-desc', label: 'Recently Added' },
  { value: 'title-asc', label: 'Title A-Z' },
  { value: 'title-desc', label: 'Title Z-A' }
];

export default function Dashboard() {
  const { api } = useAuth();
  const [entries, setEntries] = useState([]);
  const [reviews, setReviews] = useState({});
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('updatedAt-desc');

  const fetchShelf = useCallback(async () => {
    try {
      const [sortField, sortOrder] = sortBy.split('-');
      const params = new URLSearchParams();
      if (activeTab) params.append('status', activeTab);
      params.append('sort_by', sortField === 'title' ? 'addedAt' : sortField);
      params.append('sort_order', sortOrder);
      if (searchQuery) params.append('search', searchQuery);

      const response = await api().get(`/shelf?${params.toString()}`);
      let data = response.data;

      // Client-side title sort if needed
      if (sortField === 'title') {
        data = [...data].sort((a, b) => {
          const titleA = a.book?.title?.toLowerCase() || '';
          const titleB = b.book?.title?.toLowerCase() || '';
          return sortOrder === 'asc' 
            ? titleA.localeCompare(titleB)
            : titleB.localeCompare(titleA);
        });
      }

      setEntries(data);

      // Fetch ratings for each book
      const ratingMap = {};
      for (const entry of data) {
        try {
          const reviewRes = await api().get(`/reviews/book/${entry.bookId}`);
          if (reviewRes.data?.rating) {
            ratingMap[entry.bookId] = reviewRes.data.rating;
          }
        } catch {}
      }
      setReviews(ratingMap);
    } catch (error) {
      console.error('Failed to fetch shelf:', error);
      toast.error('Failed to load your shelf');
    } finally {
      setLoading(false);
    }
  }, [api, activeTab, searchQuery, sortBy]);

  useEffect(() => {
    fetchShelf();
  }, [fetchShelf]);

  const handleRemove = async (entryId) => {
    try {
      await api().delete(`/shelf/${entryId}`);
      setEntries(prev => prev.filter(e => e.id !== entryId));
      toast.success('Book removed from shelf');
    } catch (error) {
      toast.error('Failed to remove book');
    }
  };

  const getTabCount = (status) => {
    if (status === null) return entries.length;
    return entries.filter(e => e.status === status).length;
  };

  const filteredEntries = activeTab 
    ? entries.filter(e => e.status === activeTab)
    : entries;

  return (
    <div className="dashboard-layout noise" data-testid="dashboard-page">
      <Navbar />
      
      <main className="dashboard-content">
        {/* Header */}
        <div className="mb-8">
          <h1 className="font-serif text-4xl font-bold text-slate-100 mb-2">
            My Shelves
          </h1>
          <p className="text-slate-400">
            {entries.length} {entries.length === 1 ? 'book' : 'books'} in your collection
          </p>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap items-center gap-4 mb-8">
          <div className="shelf-tabs">
            {TABS.map((tab) => (
              <button
                key={tab.value || 'all'}
                onClick={() => setActiveTab(tab.value)}
                className={`shelf-tab ${activeTab === tab.value ? 'active' : ''}`}
                data-testid={`tab-${tab.value || 'all'}`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Search & Sort */}
        <div className="flex flex-col sm:flex-row gap-4 mb-8">
          <div className="relative flex-1">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <Input
              type="text"
              placeholder="Search by title or author..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-slate-900 border-slate-700 text-slate-100 placeholder:text-slate-500 focus:border-teal-500 focus:ring-teal-500"
              data-testid="search-input"
            />
          </div>
          
          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="w-[200px] bg-slate-900 border-slate-700 text-slate-200" data-testid="sort-select">
              <ArrowUpDown size={16} className="mr-2 text-slate-500" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-slate-900 border-slate-700">
              {SORT_OPTIONS.map((option) => (
                <SelectItem 
                  key={option.value} 
                  value={option.value}
                  className="text-slate-200 focus:bg-slate-800"
                >
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 size={32} className="animate-spin text-teal-500" />
          </div>
        ) : filteredEntries.length === 0 ? (
          <div className="empty-state" data-testid="empty-state">
            <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-slate-800 flex items-center justify-center">
              <BookOpen size={32} className="text-slate-600" />
            </div>
            <h3 className="font-serif text-xl text-slate-300 mb-2">
              {searchQuery ? 'No books found' : 'Your shelf is empty'}
            </h3>
            <p className="text-slate-500 mb-6">
              {searchQuery 
                ? 'Try a different search term'
                : 'Start by adding your first book'}
            </p>
            {!searchQuery && (
              <Link to="/add-book">
                <Button className="bg-teal-500 text-slate-950 hover:bg-teal-400 rounded-full">
                  Add Your First Book
                </Button>
              </Link>
            )}
          </div>
        ) : (
          <div 
            className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6"
            data-testid="book-grid"
          >
            {filteredEntries.map((entry, index) => (
              <div 
                key={entry.id} 
                className={`animate-fadeIn stagger-${(index % 6) + 1}`}
              >
                <BookCard 
                  entry={entry} 
                  onRemove={handleRemove}
                  rating={reviews[entry.bookId]}
                />
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
