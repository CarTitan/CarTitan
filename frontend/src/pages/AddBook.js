import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { StatusDropdown } from '../components/StatusDropdown';
import { Search, Plus, BookOpen, Loader2, Check, X } from 'lucide-react';
import { Input } from '../components/ui/input';
import { Button } from '../components/ui/button';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { toast } from 'sonner';

export default function AddBook() {
  const { api } = useAuth();
  const navigate = useNavigate();
  
  const [mode, setMode] = useState('search'); // 'search' or 'manual'
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [selectedBook, setSelectedBook] = useState(null);
  const [selectedStatus, setSelectedStatus] = useState('WANT_TO_READ');
  const [adding, setAdding] = useState(false);
  
  // Manual entry form
  const [manualForm, setManualForm] = useState({
    title: '',
    author: '',
    isbn: '',
    publicationYear: '',
    coverUrl: '',
    description: '',
    tags: ''
  });

  const searchBooks = useCallback(async () => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }
    
    setSearching(true);
    try {
      const response = await api().get(`/books?search=${encodeURIComponent(searchQuery)}`);
      setSearchResults(response.data);
    } catch (error) {
      console.error('Search failed:', error);
    } finally {
      setSearching(false);
    }
  }, [api, searchQuery]);

  useEffect(() => {
    const debounce = setTimeout(() => {
      if (searchQuery.length >= 2) {
        searchBooks();
      } else {
        setSearchResults([]);
      }
    }, 300);
    
    return () => clearTimeout(debounce);
  }, [searchQuery, searchBooks]);

  const handleAddExistingBook = async (book) => {
    setAdding(true);
    try {
      await api().post('/shelf', {
        bookId: book.id,
        status: selectedStatus
      });
      toast.success(`"${book.title}" added to your shelf!`);
      navigate('/dashboard');
    } catch (error) {
      const message = error.response?.data?.detail || 'Failed to add book';
      toast.error(message);
    } finally {
      setAdding(false);
    }
  };

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    
    if (!manualForm.title.trim() || !manualForm.author.trim()) {
      toast.error('Title and author are required');
      return;
    }
    
    setAdding(true);
    try {
      // First create the book
      const bookResponse = await api().post('/books', {
        title: manualForm.title.trim(),
        author: manualForm.author.trim(),
        isbn: manualForm.isbn.trim() || null,
        publicationYear: manualForm.publicationYear ? parseInt(manualForm.publicationYear) : null,
        coverUrl: manualForm.coverUrl.trim() || null,
        description: manualForm.description.trim() || null,
        tags: manualForm.tags ? manualForm.tags.split(',').map(t => t.trim()).filter(Boolean) : []
      });
      
      // Then add to shelf
      await api().post('/shelf', {
        bookId: bookResponse.data.id,
        status: selectedStatus
      });
      
      toast.success(`"${manualForm.title}" added to your shelf!`);
      navigate('/dashboard');
    } catch (error) {
      const message = error.response?.data?.detail || 'Failed to add book';
      toast.error(message);
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="dashboard-layout noise" data-testid="add-book-page">
      <Navbar />
      
      <main className="dashboard-content">
        <div className="max-w-3xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <h1 className="font-serif text-4xl font-bold text-slate-100 mb-2">
              Add Book
            </h1>
            <p className="text-slate-400">
              Search our catalog or add a new book manually
            </p>
          </div>

          {/* Mode Toggle */}
          <div className="flex gap-2 mb-8">
            <Button
              variant={mode === 'search' ? 'default' : 'outline'}
              onClick={() => setMode('search')}
              className={mode === 'search' 
                ? 'bg-teal-500 text-slate-950 hover:bg-teal-400' 
                : 'border-slate-700 text-slate-300 hover:bg-slate-800'}
              data-testid="mode-search"
            >
              <Search size={18} className="mr-2" />
              Search Catalog
            </Button>
            <Button
              variant={mode === 'manual' ? 'default' : 'outline'}
              onClick={() => setMode('manual')}
              className={mode === 'manual' 
                ? 'bg-teal-500 text-slate-950 hover:bg-teal-400' 
                : 'border-slate-700 text-slate-300 hover:bg-slate-800'}
              data-testid="mode-manual"
            >
              <Plus size={18} className="mr-2" />
              Add Manually
            </Button>
          </div>

          {/* Status Selection */}
          <div className="mb-6">
            <Label className="text-slate-300 mb-2 block">Add to shelf as:</Label>
            <StatusDropdown value={selectedStatus} onChange={setSelectedStatus} />
          </div>

          {/* Search Mode */}
          {mode === 'search' && (
            <div className="space-y-6">
              <div className="relative">
                <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <Input
                  type="text"
                  placeholder="Search by title, author, or ISBN..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 bg-slate-900 border-slate-700 text-slate-100 placeholder:text-slate-500 focus:border-teal-500 focus:ring-teal-500 py-6"
                  data-testid="search-catalog"
                />
              </div>

              {/* Search Results */}
              {searching && (
                <div className="flex items-center justify-center py-8">
                  <Loader2 size={24} className="animate-spin text-teal-500" />
                </div>
              )}

              {!searching && searchResults.length > 0 && (
                <div className="space-y-3" data-testid="search-results">
                  <p className="text-sm text-slate-400">
                    {searchResults.length} {searchResults.length === 1 ? 'book' : 'books'} found
                  </p>
                  {searchResults.map((book) => (
                    <div
                      key={book.id}
                      className={`p-4 rounded-lg border transition-colors cursor-pointer ${
                        selectedBook?.id === book.id
                          ? 'bg-teal-500/10 border-teal-500'
                          : 'bg-slate-900 border-slate-700 hover:border-slate-600'
                      }`}
                      onClick={() => setSelectedBook(book)}
                      data-testid={`search-result-${book.id}`}
                    >
                      <div className="flex items-start gap-4">
                        <div className="w-16 h-24 bg-slate-800 rounded flex-shrink-0 overflow-hidden">
                          {book.coverUrl ? (
                            <img src={book.coverUrl} alt={book.title} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <BookOpen size={20} className="text-slate-600" />
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-serif font-bold text-slate-100 mb-1">{book.title}</h3>
                          <p className="text-sm text-slate-400 mb-2">{book.author}</p>
                          {book.publicationYear && (
                            <span className="text-xs font-mono text-slate-500">{book.publicationYear}</span>
                          )}
                        </div>
                        {selectedBook?.id === book.id && (
                          <Check size={20} className="text-teal-400 flex-shrink-0" />
                        )}
                      </div>
                    </div>
                  ))}
                  
                  {selectedBook && (
                    <Button
                      onClick={() => handleAddExistingBook(selectedBook)}
                      disabled={adding}
                      className="w-full bg-teal-500 text-slate-950 hover:bg-teal-400 rounded-full py-5 mt-4"
                      data-testid="add-selected-book"
                    >
                      {adding ? (
                        <Loader2 size={20} className="animate-spin" />
                      ) : (
                        <>
                          <Plus size={18} className="mr-2" />
                          Add "{selectedBook.title}" to Shelf
                        </>
                      )}
                    </Button>
                  )}
                </div>
              )}

              {!searching && searchQuery.length >= 2 && searchResults.length === 0 && (
                <div className="text-center py-8">
                  <p className="text-slate-400 mb-4">No books found matching "{searchQuery}"</p>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setMode('manual');
                      setManualForm(prev => ({ ...prev, title: searchQuery }));
                    }}
                    className="border-slate-700 text-slate-300 hover:bg-slate-800"
                  >
                    <Plus size={18} className="mr-2" />
                    Add it manually
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* Manual Mode */}
          {mode === 'manual' && (
            <form onSubmit={handleManualSubmit} className="space-y-6" data-testid="manual-form">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="title" className="text-slate-300">
                    Title <span className="text-red-400">*</span>
                  </Label>
                  <Input
                    id="title"
                    value={manualForm.title}
                    onChange={(e) => setManualForm(prev => ({ ...prev, title: e.target.value }))}
                    required
                    className="bg-slate-900 border-slate-700 text-slate-100 focus:border-teal-500"
                    data-testid="manual-title"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="author" className="text-slate-300">
                    Author <span className="text-red-400">*</span>
                  </Label>
                  <Input
                    id="author"
                    value={manualForm.author}
                    onChange={(e) => setManualForm(prev => ({ ...prev, author: e.target.value }))}
                    required
                    className="bg-slate-900 border-slate-700 text-slate-100 focus:border-teal-500"
                    data-testid="manual-author"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="isbn" className="text-slate-300">ISBN</Label>
                  <Input
                    id="isbn"
                    value={manualForm.isbn}
                    onChange={(e) => setManualForm(prev => ({ ...prev, isbn: e.target.value }))}
                    className="bg-slate-900 border-slate-700 text-slate-100 focus:border-teal-500"
                    data-testid="manual-isbn"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="year" className="text-slate-300">Publication Year</Label>
                  <Input
                    id="year"
                    type="number"
                    min="1000"
                    max="2100"
                    value={manualForm.publicationYear}
                    onChange={(e) => setManualForm(prev => ({ ...prev, publicationYear: e.target.value }))}
                    className="bg-slate-900 border-slate-700 text-slate-100 focus:border-teal-500"
                    data-testid="manual-year"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="coverUrl" className="text-slate-300">Cover Image URL</Label>
                <Input
                  id="coverUrl"
                  type="url"
                  placeholder="https://..."
                  value={manualForm.coverUrl}
                  onChange={(e) => setManualForm(prev => ({ ...prev, coverUrl: e.target.value }))}
                  className="bg-slate-900 border-slate-700 text-slate-100 focus:border-teal-500"
                  data-testid="manual-cover"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description" className="text-slate-300">Description</Label>
                <Textarea
                  id="description"
                  rows={4}
                  value={manualForm.description}
                  onChange={(e) => setManualForm(prev => ({ ...prev, description: e.target.value }))}
                  className="bg-slate-900 border-slate-700 text-slate-100 focus:border-teal-500 resize-none"
                  data-testid="manual-description"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="tags" className="text-slate-300">Tags/Genres (comma separated)</Label>
                <Input
                  id="tags"
                  placeholder="Fiction, Mystery, Thriller"
                  value={manualForm.tags}
                  onChange={(e) => setManualForm(prev => ({ ...prev, tags: e.target.value }))}
                  className="bg-slate-900 border-slate-700 text-slate-100 focus:border-teal-500"
                  data-testid="manual-tags"
                />
              </div>

              <div className="flex gap-4 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate('/dashboard')}
                  className="border-slate-700 text-slate-300 hover:bg-slate-800 flex-1"
                >
                  <X size={18} className="mr-2" />
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={adding}
                  className="bg-teal-500 text-slate-950 hover:bg-teal-400 rounded-full flex-1"
                  data-testid="manual-submit"
                >
                  {adding ? (
                    <Loader2 size={20} className="animate-spin" />
                  ) : (
                    <>
                      <Plus size={18} className="mr-2" />
                      Add to Shelf
                    </>
                  )}
                </Button>
              </div>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
