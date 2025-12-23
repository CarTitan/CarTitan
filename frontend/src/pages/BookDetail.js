import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Navbar } from '../components/Navbar';
import { HalfStarRating } from '../components/HalfStarRating';
import { StatusDropdown } from '../components/StatusDropdown';
import { 
  BookOpen, ArrowLeft, Loader2, Calendar, Hash, Tag, 
  Trash2, Save, Edit3, Plus 
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Textarea } from '../components/ui/textarea';
import { toast } from 'sonner';

const PLACEHOLDER_COVERS = [
  'https://images.unsplash.com/photo-1711893919307-d812cf7bc806?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2Nzh8MHwxfHNlYXJjaHwxfHxhYnN0cmFjdCUyMGdlb21ldHJpYyUyMGJvb2slMjBjb3ZlciUyMHRleHR1cmV8ZW58MHx8fGJsYWNrX2FuZF93aGl0ZXwxNzY2NTE3NDc5fDA&ixlib=rb-4.1.0&q=85',
  'https://images.unsplash.com/photo-1707638841308-252461607951?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2Nzh8MHwxfHNlYXJjaHwyfHxhYnN0cmFjdCUyMGdlb21ldHJpYyUyMGJvb2slMjBjb3ZlciUyMHRleHR1cmV8ZW58MHx8fGJsYWNrX2FuZF93aGl0ZXwxNzY2NTE3NDc5fDA&ixlib=rb-4.1.0&q=85'
];

export default function BookDetail() {
  const { bookId } = useParams();
  const navigate = useNavigate();
  const { api } = useAuth();
  
  const [book, setBook] = useState(null);
  const [shelfEntry, setShelfEntry] = useState(null);
  const [review, setReview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  const [rating, setRating] = useState(0);
  const [reviewText, setReviewText] = useState('');
  const [isEditingReview, setIsEditingReview] = useState(false);

  const fetchBookData = useCallback(async () => {
    try {
      // Fetch book details
      const bookRes = await api().get(`/books/${bookId}`);
      setBook(bookRes.data);
      
      // Fetch user's shelf entry for this book
      const shelfRes = await api().get('/shelf');
      const entry = shelfRes.data.find(e => e.bookId === bookId);
      setShelfEntry(entry || null);
      
      // Fetch user's review
      try {
        const reviewRes = await api().get(`/reviews/book/${bookId}`);
        if (reviewRes.data) {
          setReview(reviewRes.data);
          setRating(reviewRes.data.rating || 0);
          setReviewText(reviewRes.data.reviewText || '');
        }
      } catch {}
    } catch (error) {
      console.error('Failed to fetch book:', error);
      toast.error('Failed to load book details');
    } finally {
      setLoading(false);
    }
  }, [api, bookId]);

  useEffect(() => {
    fetchBookData();
  }, [fetchBookData]);

  const handleStatusChange = async (newStatus) => {
    if (!shelfEntry) return;
    
    try {
      await api().put(`/shelf/${shelfEntry.id}`, { status: newStatus });
      setShelfEntry(prev => ({ ...prev, status: newStatus }));
      toast.success('Status updated');
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  const handleAddToShelf = async () => {
    setSaving(true);
    try {
      const response = await api().post('/shelf', {
        bookId: book.id,
        status: 'WANT_TO_READ'
      });
      setShelfEntry(response.data);
      toast.success('Added to your shelf!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to add to shelf');
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveFromShelf = async () => {
    if (!shelfEntry) return;
    
    if (!window.confirm('Remove this book from your shelf? This will also delete your review.')) {
      return;
    }
    
    try {
      await api().delete(`/shelf/${shelfEntry.id}`);
      setShelfEntry(null);
      setReview(null);
      setRating(0);
      setReviewText('');
      toast.success('Removed from shelf');
    } catch (error) {
      toast.error('Failed to remove from shelf');
    }
  };

  const handleSaveRating = async (newRating) => {
    setRating(newRating);
    try {
      const response = await api().post('/reviews', {
        bookId: book.id,
        rating: newRating,
        reviewText: reviewText || null
      });
      setReview(response.data);
      toast.success('Rating saved!');
    } catch (error) {
      toast.error('Failed to save rating');
    }
  };

  const handleSaveReview = async () => {
    setSaving(true);
    try {
      const response = await api().post('/reviews', {
        bookId: book.id,
        rating: rating || null,
        reviewText: reviewText.trim() || null
      });
      setReview(response.data);
      setIsEditingReview(false);
      toast.success('Review saved!');
    } catch (error) {
      toast.error('Failed to save review');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteReview = async () => {
    if (!review) return;
    
    if (!window.confirm('Delete your review?')) return;
    
    try {
      await api().delete(`/reviews/${review.id}`);
      setReview(null);
      setRating(0);
      setReviewText('');
      toast.success('Review deleted');
    } catch (error) {
      toast.error('Failed to delete review');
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

  if (!book) {
    return (
      <div className="dashboard-layout noise">
        <Navbar />
        <div className="dashboard-content text-center py-20">
          <p className="text-slate-400 mb-4">Book not found</p>
          <Link to="/dashboard">
            <Button variant="outline" className="border-slate-700 text-slate-300">
              Back to Shelves
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const coverUrl = book.coverUrl || PLACEHOLDER_COVERS[book.title.charCodeAt(0) % 2];

  return (
    <div className="dashboard-layout noise" data-testid="book-detail-page">
      <Navbar />
      
      <main className="dashboard-content">
        {/* Back Link */}
        <Button
          variant="ghost"
          onClick={() => navigate(-1)}
          className="text-slate-400 hover:text-slate-200 mb-6 -ml-2"
          data-testid="back-button"
        >
          <ArrowLeft size={18} className="mr-2" />
          Back
        </Button>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-12">
          {/* Book Cover */}
          <div className="lg:col-span-1">
            <div className="aspect-[2/3] bg-slate-900 rounded-xl overflow-hidden border border-slate-800 sticky top-24">
              {book.coverUrl ? (
                <img 
                  src={coverUrl} 
                  alt={book.title} 
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full placeholder-cover flex flex-col items-center justify-center">
                  <BookOpen size={64} className="text-slate-600 mb-4" />
                  <span className="text-sm text-slate-500 font-mono uppercase tracking-wider">
                    No Cover
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Book Details */}
          <div className="lg:col-span-2 space-y-8">
            {/* Title & Author */}
            <div>
              <h1 className="font-serif text-4xl md:text-5xl font-bold text-slate-100 mb-3 leading-tight">
                {book.title}
              </h1>
              <p className="text-xl text-slate-400">{book.author}</p>
            </div>

            {/* Meta Info */}
            <div className="flex flex-wrap gap-4">
              {book.publicationYear && (
                <div className="flex items-center gap-2 text-slate-500">
                  <Calendar size={16} />
                  <span className="font-mono text-sm">{book.publicationYear}</span>
                </div>
              )}
              {book.isbn && (
                <div className="flex items-center gap-2 text-slate-500">
                  <Hash size={16} />
                  <span className="font-mono text-sm">{book.isbn}</span>
                </div>
              )}
            </div>

            {/* Tags */}
            {book.tags && book.tags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {book.tags.map((tag, index) => (
                  <span 
                    key={index}
                    className="flex items-center gap-1 px-3 py-1 rounded-full bg-slate-800 text-slate-300 text-sm"
                  >
                    <Tag size={12} />
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {/* Description */}
            {book.description && (
              <div>
                <h3 className="font-serif text-lg font-bold text-slate-200 mb-3">Description</h3>
                <p className="text-slate-400 leading-relaxed">{book.description}</p>
              </div>
            )}

            {/* Shelf Actions */}
            <div className="p-6 rounded-xl bg-slate-900/50 border border-slate-800 space-y-6">
              <h3 className="font-serif text-lg font-bold text-slate-200">Your Shelf</h3>
              
              {shelfEntry ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-4">
                    <span className="text-slate-400">Status:</span>
                    <StatusDropdown 
                      value={shelfEntry.status} 
                      onChange={handleStatusChange}
                    />
                  </div>
                  
                  <Button
                    variant="ghost"
                    onClick={handleRemoveFromShelf}
                    className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                    data-testid="remove-from-shelf"
                  >
                    <Trash2 size={16} className="mr-2" />
                    Remove from Shelf
                  </Button>
                </div>
              ) : (
                <Button
                  onClick={handleAddToShelf}
                  disabled={saving}
                  className="bg-teal-500 text-slate-950 hover:bg-teal-400 rounded-full"
                  data-testid="add-to-shelf"
                >
                  {saving ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : (
                    <>
                      <Plus size={18} className="mr-2" />
                      Add to Shelf
                    </>
                  )}
                </Button>
              )}
            </div>

            {/* Rating & Review Section */}
            {shelfEntry && (
              <div className="p-6 rounded-xl bg-slate-900/50 border border-slate-800 space-y-6">
                <h3 className="font-serif text-lg font-bold text-slate-200">Your Rating & Review</h3>
                
                {/* Rating */}
                <div>
                  <p className="text-sm text-slate-400 mb-3">Rate this book:</p>
                  <HalfStarRating 
                    rating={rating} 
                    onRatingChange={handleSaveRating}
                    size={32}
                  />
                </div>

                {/* Review */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-sm text-slate-400">Your review:</p>
                    {review?.reviewText && !isEditingReview && (
                      <div className="flex gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setIsEditingReview(true)}
                          className="text-slate-400 hover:text-slate-200"
                        >
                          <Edit3 size={14} className="mr-1" />
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={handleDeleteReview}
                          className="text-red-400 hover:text-red-300"
                        >
                          <Trash2 size={14} />
                        </Button>
                      </div>
                    )}
                  </div>
                  
                  {(isEditingReview || !review?.reviewText) ? (
                    <div className="space-y-3">
                      <Textarea
                        value={reviewText}
                        onChange={(e) => setReviewText(e.target.value)}
                        placeholder="What did you think of this book?"
                        rows={5}
                        maxLength={5000}
                        className="bg-slate-950 border-slate-700 text-slate-100 focus:border-teal-500 resize-none"
                        data-testid="review-textarea"
                      />
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-slate-500">
                          {reviewText.length} / 5,000 characters
                        </span>
                        <div className="flex gap-2">
                          {isEditingReview && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setIsEditingReview(false);
                                setReviewText(review?.reviewText || '');
                              }}
                              className="text-slate-400"
                            >
                              Cancel
                            </Button>
                          )}
                          <Button
                            size="sm"
                            onClick={handleSaveReview}
                            disabled={saving}
                            className="bg-teal-500 text-slate-950 hover:bg-teal-400"
                            data-testid="save-review"
                          >
                            {saving ? (
                              <Loader2 size={14} className="animate-spin" />
                            ) : (
                              <>
                                <Save size={14} className="mr-1" />
                                Save Review
                              </>
                            )}
                          </Button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 rounded-lg bg-slate-950/50 border border-slate-800">
                      <p className="text-slate-300 whitespace-pre-wrap">{review.reviewText}</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
