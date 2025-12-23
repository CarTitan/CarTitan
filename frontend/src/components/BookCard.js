import { Link } from 'react-router-dom';
import { BookOpen, Star, Trash2 } from 'lucide-react';
import { Button } from './ui/button';

const PLACEHOLDER_COVERS = [
  'https://images.unsplash.com/photo-1711893919307-d812cf7bc806?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2Nzh8MHwxfHNlYXJjaHwxfHxhYnN0cmFjdCUyMGdlb21ldHJpYyUyMGJvb2slMjBjb3ZlciUyMHRleHR1cmV8ZW58MHx8fGJsYWNrX2FuZF93aGl0ZXwxNzY2NTE3NDc5fDA&ixlib=rb-4.1.0&q=85',
  'https://images.unsplash.com/photo-1707638841308-252461607951?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2Nzh8MHwxfHNlYXJjaHwyfHxhYnN0cmFjdCUyMGdlb21ldHJpYyUyMGJvb2slMjBjb3ZlciUyMHRleHR1cmV8ZW58MHx8fGJsYWNrX2FuZF93aGl0ZXwxNzY2NTE3NDc5fDA&ixlib=rb-4.1.0&q=85'
];

const getPlaceholderCover = (title) => {
  const index = title.charCodeAt(0) % PLACEHOLDER_COVERS.length;
  return PLACEHOLDER_COVERS[index];
};

const STATUS_STYLES = {
  READ: 'status-read',
  WANT_TO_READ: 'status-want',
  STUCK_IN_IT: 'status-stuck'
};

const STATUS_LABELS = {
  READ: 'Read',
  WANT_TO_READ: 'Want to Read',
  STUCK_IN_IT: 'Stuck in it'
};

export const BookCard = ({ entry, onRemove, rating }) => {
  const { book, status, id } = entry;
  const coverUrl = book?.coverUrl || getPlaceholderCover(book?.title || 'Book');

  return (
    <div 
      className="group relative aspect-[2/3] bg-slate-900 rounded-lg overflow-hidden border border-slate-800 card-hover"
      data-testid={`book-card-${book?.id}`}
    >
      {/* Cover Image */}
      <Link to={`/book/${book?.id}`} className="block w-full h-full">
        {book?.coverUrl ? (
          <img
            src={coverUrl}
            alt={book?.title}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full placeholder-cover flex flex-col items-center justify-center p-4">
            <BookOpen size={40} className="text-slate-600 mb-3" />
            <span className="text-xs text-slate-500 text-center font-mono uppercase tracking-wider">
              No Cover
            </span>
          </div>
        )}
      </Link>

      {/* Status Badge */}
      <div className={`absolute top-3 left-3 px-2.5 py-1 rounded-full text-xs font-medium ${STATUS_STYLES[status]}`}>
        {STATUS_LABELS[status]}
      </div>

      {/* Rating Badge */}
      {rating && (
        <div className="absolute top-3 right-3 flex items-center gap-1 px-2 py-1 rounded-full bg-slate-950/80 backdrop-blur-sm">
          <Star size={12} className="text-teal-400 fill-teal-400" />
          <span className="text-xs font-mono text-teal-400">{rating.toFixed(1)}</span>
        </div>
      )}

      {/* Hover Content */}
      <div className="book-card-content">
        <Link to={`/book/${book?.id}`}>
          <h3 className="font-serif font-bold text-slate-100 text-sm leading-tight line-clamp-2 mb-1 hover:text-teal-400 transition-colors">
            {book?.title}
          </h3>
        </Link>
        <p className="text-xs text-slate-400 mb-3 line-clamp-1">{book?.author}</p>
        
        <div className="flex items-center justify-between opacity-0 group-hover:opacity-100 transition-opacity">
          <Link to={`/book/${book?.id}`}>
            <Button
              variant="ghost"
              size="sm"
              className="text-teal-400 hover:text-teal-300 hover:bg-teal-500/10 px-2 h-8 text-xs"
              data-testid={`view-book-${book?.id}`}
            >
              View Details
            </Button>
          </Link>
          
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onRemove?.(id)}
            className="text-slate-500 hover:text-red-400 hover:bg-red-500/10 px-2 h-8"
            data-testid={`remove-book-${book?.id}`}
          >
            <Trash2 size={14} />
          </Button>
        </div>
      </div>
    </div>
  );
};

export default BookCard;
