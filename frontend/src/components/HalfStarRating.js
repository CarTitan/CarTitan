import { useState } from 'react';
import { Star } from 'lucide-react';

export const HalfStarRating = ({ rating = 0, onRatingChange, readonly = false, size = 24 }) => {
  const [hoverRating, setHoverRating] = useState(0);
  
  const displayRating = hoverRating || rating;
  
  const handleClick = (starIndex, isLeftHalf) => {
    if (readonly) return;
    const newRating = isLeftHalf ? starIndex + 0.5 : starIndex + 1;
    onRatingChange?.(newRating);
  };
  
  const handleMouseMove = (e, starIndex) => {
    if (readonly) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const isLeftHalf = x < rect.width / 2;
    setHoverRating(isLeftHalf ? starIndex + 0.5 : starIndex + 1);
  };
  
  const handleMouseLeave = () => {
    if (readonly) return;
    setHoverRating(0);
  };
  
  const renderStar = (starIndex) => {
    const fillAmount = Math.max(0, Math.min(1, displayRating - starIndex));
    
    return (
      <div
        key={starIndex}
        className={`relative ${readonly ? 'cursor-default' : 'cursor-pointer'}`}
        style={{ width: size, height: size }}
        onMouseMove={(e) => handleMouseMove(e, starIndex)}
        onMouseLeave={handleMouseLeave}
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const x = e.clientX - rect.left;
          const isLeftHalf = x < rect.width / 2;
          handleClick(starIndex, isLeftHalf);
        }}
        data-testid={`star-${starIndex + 1}`}
      >
        {/* Background star (empty) */}
        <Star
          size={size}
          className="absolute text-slate-600"
          strokeWidth={1.5}
        />
        
        {/* Filled portion */}
        <div
          className="absolute overflow-hidden"
          style={{ width: `${fillAmount * 100}%` }}
        >
          <Star
            size={size}
            className="text-teal-400 fill-teal-400"
            strokeWidth={1.5}
          />
        </div>
      </div>
    );
  };
  
  return (
    <div className="inline-flex items-center gap-1">
      <div className="flex gap-0.5" data-testid="star-rating">
        {[0, 1, 2, 3, 4].map(renderStar)}
      </div>
      {displayRating > 0 && (
        <span className="ml-2 text-sm font-mono text-slate-400">
          {displayRating.toFixed(1)} / 5
        </span>
      )}
    </div>
  );
};

export default HalfStarRating;
