import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { StatusDropdown } from '../components/StatusDropdown';
import { Search, Plus, BookOpen, Loader2, Check, X, Barcode, Sparkles } from 'lucide-react';
import { Input } from '../components/ui/input';
import { Button } from '../components/ui/button';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { toast } from 'sonner';

export default function AddBook() {
  const { api } = useAuth();
  const navigate = useNavigate();
  
  const [mode, setMode] = useState('search'); // 'search', 'manual', or 'isbn'
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [selectedBook, setSelectedBook] = useState(null);
  const [selectedStatus, setSelectedStatus] = useState('WANT_TO_READ');
  const [adding, setAdding] = useState(false);
  
  // ISBN lookup
  const [isbnInput, setIsbnInput] = useState('');
  const [lookingUp, setLookingUp] = useState(false);
  const [lookupResult, setLookupResult] = useState(null);
  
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

  const handleIsbnLookup = async () => {
    if (!isbnInput.trim()) {
      toast.error('Please enter an ISBN');
      return;
    }
    
    setLookingUp(true);
    setLookupResult(null);
    
    try {
      const response = await api().get(`/books/lookup/${encodeURIComponent(isbnInput.trim())}`);
      
      if (response.data.found) {
        setLookupResult(response.data);
        toast.success('Book found! Review the details below.');
      } else {
        toast.error('No book found with this ISBN. Try entering details manually.');
        setLookupResult({ found: false });
      }
    } catch (error) {
      console.error('ISBN lookup failed:', error);
      toast.error('Failed to lookup ISBN. Please try again or enter details manually.');
    } finally {
      setLookingUp(false);
    }
  };

  const handleAddLookupResult = async () => {
    if (!lookupResult || !lookupResult.found) return;
    
    setAdding(true);
    try {
      // First create the book
      const bookResponse = await api().post('/books', {
        title: lookupResult.title,
        author: lookupResult.author,
        isbn: lookupResult.isbn,
        publicationYear: lookupResult.publicationYear,
        coverUrl: lookupResult.coverUrl,
        description: lookupResult.description,
        tags: lookupResult.tags || []
      });
      
      // Then add to shelf
      await api().post('/shelf', {
        bookId: bookResponse.data.id,
        status: selectedStatus
      });
      
      toast.success(`"${lookupResult.title}" added to your shelf!`);
      navigate('/dashboard');
    } catch (error) {
      const message = error.response?.data?.detail || 'Failed to add book';
      toast.error(message);
    } finally {
      setAdding(false);
    }
  };

  const handleUseForManual = () => {
    if (!lookupResult) return;
    
    setManualForm({
      title: lookupResult.title || '',
      author: lookupResult.author || '',
      isbn: lookupResult.isbn || '',
      publicationYear: lookupResult.publicationYear?.toString() || '',
      coverUrl: lookupResult.coverUrl || '',
      description: lookupResult.description || '',
      tags: lookupResult.tags?.join(', ') || ''
    });
    setMode('manual');
    toast.info('Book details copied to form. You can edit them before saving.');
  };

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
              Search our catalog, lookup by ISBN, or add manually
            </p>
          </div>

          {/* Mode Toggle */}
          <div className="flex flex-wrap gap-2 mb-8">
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
              variant={mode === 'isbn' ? 'default' : 'outline'}
              onClick={() => { setMode('isbn'); setLookupResult(null); }}
              className={mode === 'isbn' 
                ? 'bg-teal-500 text-slate-950 hover:bg-teal-400' 
                : 'border-slate-700 text-slate-300 hover:bg-slate-800'}
              data-testid="mode-isbn"
            >
              <Barcode size={18} className="mr-2" />
              ISBN Lookup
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

          {/* ISBN Lookup Mode */}
          {mode === 'isbn' && (
            <div className="space-y-6">
              <div className="p-6 rounded-xl bg-slate-900/50 border border-slate-800">
                <div className="flex items-center gap-2 mb-4">
                  <Sparkles size={20} className="text-teal-400" />
                  <h3 className="font-serif text-lg font-bold text-slate-100">Auto-fill by ISBN</h3>
                </div>
                <p className="text-sm text-slate-400 mb-4">
                  Enter a book's ISBN and we'll automatically fetch title, author, cover, and more from Open Library.
                </p>
                
                <div className="flex gap-3">
                  <div className="relative flex-1">
                    <Barcode size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                    <Input
                      type="text"
                      placeholder="Enter ISBN (e.g., 978-0-14-028329-7)"
                      value={isbnInput}
                      onChange={(e) => setIsbnInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleIsbnLookup()}
                      className="pl-10 bg-slate-950 border-slate-700 text-slate-100 placeholder:text-slate-500 focus:border-teal-500"
                      data-testid="isbn-input"
                    />
                  </div>
                  <Button
                    onClick={handleIsbnLookup}
                    disabled={lookingUp}
                    className="bg-teal-500 text-slate-950 hover:bg-teal-400"
                    data-testid="isbn-lookup-btn"
                  >
                    {lookingUp ? (
                      <Loader2 size={18} className="animate-spin" />
                    ) : (
                      <>
                        <Search size={18} className="mr-2" />
                        Lookup
                      </>
                    )}
                  </Button>
                </div>
              </div>

              {/* Lookup Result */}
              {lookupResult && lookupResult.found && (
                <div className="p-6 rounded-xl bg-teal-500/10 border border-teal-500/30 animate-fadeIn" data-testid="isbn-result">
                  <div className="flex items-center gap-2 mb-4">
                    <Check size={20} className="text-teal-400" />
                    <h3 className="font-serif text-lg font-bold text-slate-100">Book Found!</h3>
                  </div>
                  
                  <div className="flex gap-6">
                    {/* Cover */}
                    <div className="w-32 h-48 bg-slate-800 rounded-lg overflow-hidden flex-shrink-0">
                      {lookupResult.coverUrl ? (
                        <img 
                          src={lookupResult.coverUrl} 
                          alt={lookupResult.title} 
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <BookOpen size={32} className="text-slate-600" />
                        </div>
                      )}
                    </div>
                    
                    {/* Details */}
                    <div className="flex-1 space-y-3">
                      <div>
                        <h4 className="font-serif text-xl font-bold text-slate-100">{lookupResult.title}</h4>
                        <p className="text-slate-400">{lookupResult.author}</p>
                      </div>
                      
                      <div className="flex flex-wrap gap-4 text-sm">
                        {lookupResult.publicationYear && (
                          <span className="font-mono text-slate-500">
                            Published: {lookupResult.publicationYear}
                          </span>
                        )}
                        {lookupResult.isbn && (
                          <span className="font-mono text-slate-500">
                            ISBN: {lookupResult.isbn}
                          </span>
                        )}
                      </div>
                      
                      {lookupResult.tags && lookupResult.tags.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {lookupResult.tags.map((tag, i) => (
                            <span 
                              key={i}
                              className="px-2 py-1 rounded-full bg-slate-800 text-slate-300 text-xs"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex gap-3 mt-6">
                    <Button
                      onClick={handleAddLookupResult}
                      disabled={adding}
                      className="flex-1 bg-teal-500 text-slate-950 hover:bg-teal-400 rounded-full"
                      data-testid="add-isbn-result"
                    >
                      {adding ? (
                        <Loader2 size={18} className="animate-spin" />
                      ) : (
                        <>
                          <Plus size={18} className="mr-2" />
                          Add to Shelf
                        </>
                      )}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={handleUseForManual}
                      className="border-slate-700 text-slate-300 hover:bg-slate-800"
                      data-testid="edit-isbn-result"
                    >
                      Edit Details
                    </Button>
                  </div>
                </div>
              )}

              {/* Not Found */}
              {lookupResult && !lookupResult.found && (
                <div className="p-6 rounded-xl bg-orange-500/10 border border-orange-500/30 text-center" data-testid="isbn-not-found">
                  <X size={32} className="mx-auto text-orange-400 mb-3" />
                  <h3 className="font-serif text-lg font-bold text-slate-100 mb-2">Book Not Found</h3>
                  <p className="text-slate-400 mb-4">
                    We couldn't find a book with ISBN "{isbnInput}". Try a different ISBN or add the book manually.
                  </p>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setMode('manual');
                      setManualForm(prev => ({ ...prev, isbn: isbnInput }));
                    }}
                    className="border-slate-700 text-slate-300 hover:bg-slate-800"
                  >
                    <Plus size={18} className="mr-2" />
                    Add Manually
                  </Button>
                </div>
              )}
            </div>
          )}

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
                  <div className="flex justify-center gap-3">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setMode('isbn');
                        setIsbnInput(searchQuery);
                      }}
                      className="border-slate-700 text-slate-300 hover:bg-slate-800"
                    >
                      <Barcode size={18} className="mr-2" />
                      Try ISBN Lookup
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setMode('manual');
                        setManualForm(prev => ({ ...prev, title: searchQuery }));
                      }}
                      className="border-slate-700 text-slate-300 hover:bg-slate-800"
                    >
                      <Plus size={18} className="mr-2" />
                      Add Manually
                    </Button>
                  </div>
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
