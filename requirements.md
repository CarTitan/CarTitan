# BookShelf Hub - Requirements & Architecture

## Original Problem Statement
Build BookShelf Hub - A personal reading tracker web app where users can:
- Create an account and profile
- Add books to a personal digital shelf
- Set Reading Status per book (Read, Want to Read, Stuck in it)
- Rate books on 0.5 star increment system (0.5-5.0)
- Write text reviews per book (edit/delete)
- View shelves, filter/sort, and view book detail pages

## User Choices
- Authentication: JWT-based custom auth (email/password)
- Theme: Dark theme with cool accent colors (teal, indigo)
- Book covers: Use placeholder images when no cover provided
- Design: Clean and minimalistic

## Architecture

### Tech Stack
- **Frontend**: React 19 + TailwindCSS + Shadcn/UI
- **Backend**: FastAPI (Python)
- **Database**: MongoDB
- **Auth**: JWT with bcrypt password hashing

### Data Models

#### Users
- id (UUID), email, displayName, avatarUrl, createdAt, password (hashed)

#### Books (Global catalog)
- id (UUID), title, author, isbn, publicationYear, coverUrl, description, tags[], createdAt, createdByUserId

#### ShelfEntries (User-Book relation)
- id (UUID), userId, bookId, status (READ|WANT_TO_READ|STUCK_IN_IT), addedAt, updatedAt, startedAt, finishedAt

#### Reviews
- id (UUID), userId, bookId, rating (0.5-5.0), reviewText, createdAt, updatedAt

### API Endpoints
- POST /api/auth/register - User registration
- POST /api/auth/login - User login
- GET /api/auth/me - Get current user
- POST /api/books - Create book
- GET /api/books - Search/list books
- GET /api/books/:id - Get book details
- POST /api/shelf - Add book to shelf
- GET /api/shelf - Get user's shelf (with filters)
- PUT /api/shelf/:id - Update shelf entry
- DELETE /api/shelf/:id - Remove from shelf
- POST /api/reviews - Create/update review
- GET /api/reviews/book/:bookId - Get user's review for book
- DELETE /api/reviews/:id - Delete review
- GET /api/stats - Get user statistics
- GET /api/activity - Get recent activity

### Pages
1. **Landing** - Hero with CTA, features, status badges
2. **Login/Register** - JWT authentication forms
3. **Dashboard** - Tabs (All/Read/Want to Read/Stuck), book grid, search, sort
4. **Add Book** - Search catalog or manual entry form
5. **Book Detail** - Cover, metadata, status dropdown, half-star rating, review editor
6. **Profile** - Stats grid, recent activity

## Tasks Completed
- [x] Backend API with all CRUD endpoints
- [x] JWT authentication with secure password hashing
- [x] MongoDB models with proper indexing
- [x] Half-star rating component (0.5-5.0)
- [x] Dark theme with teal/indigo accents (Midnight Archivist design)
- [x] All 6 pages implemented
- [x] Status tabs and filtering
- [x] Search and sort functionality
- [x] Protected routes
- [x] Toast notifications
- [x] Responsive design
- [x] **ISBN Lookup via Open Library API** - Auto-fills title, author, cover, year, and tags

## Next Tasks (Phase 2)
- [ ] Public profiles (share shelf)
- [ ] Follow users
- [ ] Activity feed from followed users
- [ ] Custom book lists ("Top Sci-Fi 2025")
- [ ] Import via ISBN list
- [ ] External book metadata API integration
- [ ] Admin moderation panel
