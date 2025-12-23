from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt
from enum import Enum
import httpx

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
JWT_SECRET = os.environ.get('JWT_SECRET', 'bookshelf-hub-secret-key-2024')
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 24 * 7  # 7 days

# Create the main app
app = FastAPI(title="BookShelf Hub API")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Security
security = HTTPBearer()

# ================== ENUMS ==================
class ReadingStatus(str, Enum):
    READ = "READ"
    WANT_TO_READ = "WANT_TO_READ"
    STUCK_IN_IT = "STUCK_IN_IT"

# ================== MODELS ==================

# User Models
class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    displayName: str = Field(min_length=2)

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    email: str
    displayName: str
    avatarUrl: Optional[str] = None
    createdAt: str

class AuthResponse(BaseModel):
    token: str
    user: UserResponse

# Book Models
class BookCreate(BaseModel):
    title: str = Field(min_length=1)
    author: str = Field(min_length=1)
    isbn: Optional[str] = None
    publicationYear: Optional[int] = None
    coverUrl: Optional[str] = None
    description: Optional[str] = None
    tags: Optional[List[str]] = []

class BookResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    title: str
    author: str
    isbn: Optional[str] = None
    publicationYear: Optional[int] = None
    coverUrl: Optional[str] = None
    description: Optional[str] = None
    tags: List[str] = []
    createdAt: str
    createdByUserId: Optional[str] = None

# Shelf Entry Models
class ShelfEntryCreate(BaseModel):
    bookId: str
    status: ReadingStatus
    startedAt: Optional[str] = None
    finishedAt: Optional[str] = None

class ShelfEntryUpdate(BaseModel):
    status: Optional[ReadingStatus] = None
    startedAt: Optional[str] = None
    finishedAt: Optional[str] = None

class ShelfEntryResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    userId: str
    bookId: str
    status: ReadingStatus
    addedAt: str
    updatedAt: str
    startedAt: Optional[str] = None
    finishedAt: Optional[str] = None
    book: Optional[BookResponse] = None

# Review Models
class ReviewCreate(BaseModel):
    bookId: str
    rating: Optional[float] = Field(None, ge=0.5, le=5.0)
    reviewText: Optional[str] = Field(None, max_length=5000)

class ReviewUpdate(BaseModel):
    rating: Optional[float] = Field(None, ge=0.5, le=5.0)
    reviewText: Optional[str] = Field(None, max_length=5000)

class ReviewResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    userId: str
    bookId: str
    rating: Optional[float] = None
    reviewText: Optional[str] = None
    createdAt: str
    updatedAt: str

# Stats Models
class UserStats(BaseModel):
    totalBooks: int
    readCount: int
    wantToReadCount: int
    stuckCount: int
    averageRating: Optional[float] = None
    totalReviews: int

class ActivityItem(BaseModel):
    type: str
    description: str
    timestamp: str
    bookTitle: Optional[str] = None
    rating: Optional[float] = None

# ================== HELPER FUNCTIONS ==================

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str) -> str:
    payload = {
        "user_id": user_id,
        "exp": datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def verify_token(token: str) -> Optional[str]:
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return payload.get("user_id")
    except jwt.ExpiredSignatureError:
        return None
    except jwt.InvalidTokenError:
        return None

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    user_id = verify_token(credentials.credentials)
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    
    user = await db.users.find_one({"id": user_id}, {"_id": 0, "password": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    
    return user

def validate_rating(rating: Optional[float]) -> bool:
    if rating is None:
        return True
    valid_ratings = [x * 0.5 for x in range(1, 11)]  # 0.5, 1.0, 1.5, ..., 5.0
    return rating in valid_ratings

def normalize_title_author(title: str, author: str) -> str:
    return f"{title.lower().strip()}|{author.lower().strip()}"

# ================== AUTH ROUTES ==================

@api_router.post("/auth/register", response_model=AuthResponse)
async def register(user_data: UserCreate):
    # Check if email exists
    existing = await db.users.find_one({"email": user_data.email.lower()})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    user_doc = {
        "id": user_id,
        "email": user_data.email.lower(),
        "password": hash_password(user_data.password),
        "displayName": user_data.displayName,
        "avatarUrl": None,
        "createdAt": now
    }
    
    await db.users.insert_one(user_doc)
    
    token = create_token(user_id)
    user_response = UserResponse(
        id=user_id,
        email=user_doc["email"],
        displayName=user_doc["displayName"],
        avatarUrl=user_doc["avatarUrl"],
        createdAt=now
    )
    
    return AuthResponse(token=token, user=user_response)

@api_router.post("/auth/login", response_model=AuthResponse)
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email.lower()})
    if not user or not verify_password(credentials.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    token = create_token(user["id"])
    user_response = UserResponse(
        id=user["id"],
        email=user["email"],
        displayName=user["displayName"],
        avatarUrl=user.get("avatarUrl"),
        createdAt=user["createdAt"]
    )
    
    return AuthResponse(token=token, user=user_response)

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)):
    return UserResponse(**current_user)

@api_router.put("/auth/profile", response_model=UserResponse)
async def update_profile(
    displayName: Optional[str] = None,
    avatarUrl: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    updates = {}
    if displayName:
        updates["displayName"] = displayName
    if avatarUrl is not None:
        updates["avatarUrl"] = avatarUrl
    
    if updates:
        await db.users.update_one({"id": current_user["id"]}, {"$set": updates})
    
    updated_user = await db.users.find_one({"id": current_user["id"]}, {"_id": 0, "password": 0})
    return UserResponse(**updated_user)

# ================== BOOK ROUTES ==================

# ISBN Lookup Response Model
class ISBNLookupResponse(BaseModel):
    found: bool
    title: Optional[str] = None
    author: Optional[str] = None
    isbn: Optional[str] = None
    publicationYear: Optional[int] = None
    coverUrl: Optional[str] = None
    description: Optional[str] = None
    tags: List[str] = []

@api_router.get("/books/lookup/{isbn}", response_model=ISBNLookupResponse)
async def lookup_book_by_isbn(isbn: str, current_user: dict = Depends(get_current_user)):
    """Lookup book metadata from Open Library API by ISBN"""
    # Clean the ISBN (remove dashes and spaces)
    clean_isbn = isbn.replace("-", "").replace(" ", "").strip()
    
    if not clean_isbn:
        raise HTTPException(status_code=400, detail="Invalid ISBN")
    
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            # Try Open Library API
            response = await client.get(
                f"https://openlibrary.org/api/books?bibkeys=ISBN:{clean_isbn}&format=json&jscmd=data"
            )
            
            if response.status_code == 200:
                data = response.json()
                key = f"ISBN:{clean_isbn}"
                
                if key in data:
                    book_data = data[key]
                    
                    # Extract authors
                    authors = book_data.get("authors", [])
                    author_names = ", ".join([a.get("name", "") for a in authors]) if authors else None
                    
                    # Extract publication year
                    pub_year = None
                    publish_date = book_data.get("publish_date", "")
                    if publish_date:
                        # Try to extract year from various formats
                        import re
                        year_match = re.search(r'\b(19|20)\d{2}\b', publish_date)
                        if year_match:
                            pub_year = int(year_match.group())
                    
                    # Get cover URL
                    cover_url = None
                    cover = book_data.get("cover", {})
                    if cover:
                        cover_url = cover.get("large") or cover.get("medium") or cover.get("small")
                    
                    # Get subjects/tags
                    subjects = book_data.get("subjects", [])
                    tags = [s.get("name", "") for s in subjects[:5]] if subjects else []
                    
                    return ISBNLookupResponse(
                        found=True,
                        title=book_data.get("title"),
                        author=author_names,
                        isbn=clean_isbn,
                        publicationYear=pub_year,
                        coverUrl=cover_url,
                        description=None,  # Open Library doesn't include description in this endpoint
                        tags=tags
                    )
            
            # If not found in Open Library, try the works API for more details
            works_response = await client.get(f"https://openlibrary.org/isbn/{clean_isbn}.json")
            
            if works_response.status_code == 200:
                works_data = works_response.json()
                
                # Get author details
                author_name = None
                author_keys = works_data.get("authors", [])
                if author_keys:
                    author_key = author_keys[0].get("key", "")
                    if author_key:
                        author_response = await client.get(f"https://openlibrary.org{author_key}.json")
                        if author_response.status_code == 200:
                            author_data = author_response.json()
                            author_name = author_data.get("name")
                
                # Get cover
                covers = works_data.get("covers", [])
                cover_url = f"https://covers.openlibrary.org/b/id/{covers[0]}-L.jpg" if covers else None
                
                # Extract year from publish_date
                pub_year = None
                publish_date = works_data.get("publish_date", "")
                if publish_date:
                    import re
                    year_match = re.search(r'\b(19|20)\d{2}\b', publish_date)
                    if year_match:
                        pub_year = int(year_match.group())
                
                return ISBNLookupResponse(
                    found=True,
                    title=works_data.get("title"),
                    author=author_name,
                    isbn=clean_isbn,
                    publicationYear=pub_year,
                    coverUrl=cover_url,
                    description=None,
                    tags=[]
                )
                
    except httpx.TimeoutException:
        logger.warning(f"Timeout looking up ISBN: {isbn}")
    except Exception as e:
        logger.error(f"Error looking up ISBN {isbn}: {str(e)}")
    
    return ISBNLookupResponse(found=False, isbn=clean_isbn)

@api_router.post("/books", response_model=BookResponse)
async def create_book(book_data: BookCreate, current_user: dict = Depends(get_current_user)):
    # Check for duplicates by ISBN first
    if book_data.isbn:
        existing = await db.books.find_one({"isbn": book_data.isbn}, {"_id": 0})
        if existing:
            return BookResponse(**existing)
    
    # Check by normalized title + author
    normalized = normalize_title_author(book_data.title, book_data.author)
    existing = await db.books.find_one({"normalized": normalized}, {"_id": 0})
    if existing:
        return BookResponse(**existing)
    
    book_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    book_doc = {
        "id": book_id,
        "title": book_data.title,
        "author": book_data.author,
        "isbn": book_data.isbn,
        "publicationYear": book_data.publicationYear,
        "coverUrl": book_data.coverUrl,
        "description": book_data.description,
        "tags": book_data.tags or [],
        "createdAt": now,
        "createdByUserId": current_user["id"],
        "normalized": normalized
    }
    
    await db.books.insert_one(book_doc)
    
    return BookResponse(
        id=book_id,
        title=book_doc["title"],
        author=book_doc["author"],
        isbn=book_doc["isbn"],
        publicationYear=book_doc["publicationYear"],
        coverUrl=book_doc["coverUrl"],
        description=book_doc["description"],
        tags=book_doc["tags"],
        createdAt=now,
        createdByUserId=book_doc["createdByUserId"]
    )

@api_router.get("/books", response_model=List[BookResponse])
async def get_books(
    search: Optional[str] = None,
    limit: int = 50,
    current_user: dict = Depends(get_current_user)
):
    query = {}
    if search:
        query["$or"] = [
            {"title": {"$regex": search, "$options": "i"}},
            {"author": {"$regex": search, "$options": "i"}},
            {"isbn": {"$regex": search, "$options": "i"}}
        ]
    
    books = await db.books.find(query, {"_id": 0, "normalized": 0}).limit(limit).to_list(limit)
    return [BookResponse(**book) for book in books]

@api_router.get("/books/{book_id}", response_model=BookResponse)
async def get_book(book_id: str, current_user: dict = Depends(get_current_user)):
    book = await db.books.find_one({"id": book_id}, {"_id": 0, "normalized": 0})
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")
    return BookResponse(**book)

# ================== SHELF ENTRY ROUTES ==================

@api_router.post("/shelf", response_model=ShelfEntryResponse)
async def add_to_shelf(entry_data: ShelfEntryCreate, current_user: dict = Depends(get_current_user)):
    # Check if book exists
    book = await db.books.find_one({"id": entry_data.bookId}, {"_id": 0, "normalized": 0})
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")
    
    # Check if entry already exists
    existing = await db.shelf_entries.find_one({
        "userId": current_user["id"],
        "bookId": entry_data.bookId
    })
    if existing:
        raise HTTPException(status_code=400, detail="Book already in your shelf")
    
    entry_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    entry_doc = {
        "id": entry_id,
        "userId": current_user["id"],
        "bookId": entry_data.bookId,
        "status": entry_data.status.value,
        "addedAt": now,
        "updatedAt": now,
        "startedAt": entry_data.startedAt,
        "finishedAt": entry_data.finishedAt
    }
    
    await db.shelf_entries.insert_one(entry_doc)
    
    return ShelfEntryResponse(
        id=entry_id,
        userId=current_user["id"],
        bookId=entry_data.bookId,
        status=entry_data.status,
        addedAt=now,
        updatedAt=now,
        startedAt=entry_data.startedAt,
        finishedAt=entry_data.finishedAt,
        book=BookResponse(**book)
    )

@api_router.get("/shelf", response_model=List[ShelfEntryResponse])
async def get_shelf(
    status: Optional[ReadingStatus] = None,
    sort_by: str = "updatedAt",
    sort_order: str = "desc",
    search: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    query = {"userId": current_user["id"]}
    if status:
        query["status"] = status.value
    
    sort_direction = -1 if sort_order == "desc" else 1
    
    entries = await db.shelf_entries.find(query, {"_id": 0}).sort(sort_by, sort_direction).to_list(1000)
    
    # Enrich with book data
    result = []
    for entry in entries:
        book = await db.books.find_one({"id": entry["bookId"]}, {"_id": 0, "normalized": 0})
        if book:
            # Apply search filter if provided
            if search:
                search_lower = search.lower()
                if search_lower not in book["title"].lower() and search_lower not in book["author"].lower():
                    continue
            
            entry["book"] = BookResponse(**book)
            entry["status"] = ReadingStatus(entry["status"])
            result.append(ShelfEntryResponse(**entry))
    
    return result

@api_router.put("/shelf/{entry_id}", response_model=ShelfEntryResponse)
async def update_shelf_entry(
    entry_id: str,
    update_data: ShelfEntryUpdate,
    current_user: dict = Depends(get_current_user)
):
    entry = await db.shelf_entries.find_one({
        "id": entry_id,
        "userId": current_user["id"]
    })
    if not entry:
        raise HTTPException(status_code=404, detail="Shelf entry not found")
    
    updates = {"updatedAt": datetime.now(timezone.utc).isoformat()}
    if update_data.status:
        updates["status"] = update_data.status.value
    if update_data.startedAt is not None:
        updates["startedAt"] = update_data.startedAt
    if update_data.finishedAt is not None:
        updates["finishedAt"] = update_data.finishedAt
    
    await db.shelf_entries.update_one({"id": entry_id}, {"$set": updates})
    
    updated_entry = await db.shelf_entries.find_one({"id": entry_id}, {"_id": 0})
    book = await db.books.find_one({"id": updated_entry["bookId"]}, {"_id": 0, "normalized": 0})
    
    updated_entry["status"] = ReadingStatus(updated_entry["status"])
    updated_entry["book"] = BookResponse(**book) if book else None
    
    return ShelfEntryResponse(**updated_entry)

@api_router.delete("/shelf/{entry_id}")
async def delete_shelf_entry(entry_id: str, current_user: dict = Depends(get_current_user)):
    entry = await db.shelf_entries.find_one({
        "id": entry_id,
        "userId": current_user["id"]
    })
    if not entry:
        raise HTTPException(status_code=404, detail="Shelf entry not found")
    
    # Delete the shelf entry
    await db.shelf_entries.delete_one({"id": entry_id})
    
    # Also delete associated review (MVP decision)
    await db.reviews.delete_one({
        "userId": current_user["id"],
        "bookId": entry["bookId"]
    })
    
    return {"message": "Book removed from shelf"}

# ================== REVIEW ROUTES ==================

@api_router.post("/reviews", response_model=ReviewResponse)
async def create_or_update_review(review_data: ReviewCreate, current_user: dict = Depends(get_current_user)):
    if review_data.rating and not validate_rating(review_data.rating):
        raise HTTPException(status_code=400, detail="Rating must be in 0.5 increments from 0.5 to 5.0")
    
    # Check if book exists
    book = await db.books.find_one({"id": review_data.bookId})
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")
    
    now = datetime.now(timezone.utc).isoformat()
    
    # Check for existing review
    existing = await db.reviews.find_one({
        "userId": current_user["id"],
        "bookId": review_data.bookId
    })
    
    if existing:
        # Update existing review
        updates = {"updatedAt": now}
        if review_data.rating is not None:
            updates["rating"] = review_data.rating
        if review_data.reviewText is not None:
            updates["reviewText"] = review_data.reviewText
        
        await db.reviews.update_one({"id": existing["id"]}, {"$set": updates})
        updated = await db.reviews.find_one({"id": existing["id"]}, {"_id": 0})
        return ReviewResponse(**updated)
    
    # Create new review
    review_id = str(uuid.uuid4())
    review_doc = {
        "id": review_id,
        "userId": current_user["id"],
        "bookId": review_data.bookId,
        "rating": review_data.rating,
        "reviewText": review_data.reviewText,
        "createdAt": now,
        "updatedAt": now
    }
    
    await db.reviews.insert_one(review_doc)
    
    return ReviewResponse(**review_doc)

@api_router.get("/reviews/book/{book_id}", response_model=Optional[ReviewResponse])
async def get_user_review_for_book(book_id: str, current_user: dict = Depends(get_current_user)):
    review = await db.reviews.find_one({
        "userId": current_user["id"],
        "bookId": book_id
    }, {"_id": 0})
    
    if not review:
        return None
    
    return ReviewResponse(**review)

@api_router.delete("/reviews/{review_id}")
async def delete_review(review_id: str, current_user: dict = Depends(get_current_user)):
    review = await db.reviews.find_one({
        "id": review_id,
        "userId": current_user["id"]
    })
    if not review:
        raise HTTPException(status_code=404, detail="Review not found")
    
    await db.reviews.delete_one({"id": review_id})
    return {"message": "Review deleted"}

# ================== STATS & ACTIVITY ROUTES ==================

@api_router.get("/stats", response_model=UserStats)
async def get_user_stats(current_user: dict = Depends(get_current_user)):
    user_id = current_user["id"]
    
    # Count shelf entries by status
    total = await db.shelf_entries.count_documents({"userId": user_id})
    read = await db.shelf_entries.count_documents({"userId": user_id, "status": "READ"})
    want_to_read = await db.shelf_entries.count_documents({"userId": user_id, "status": "WANT_TO_READ"})
    stuck = await db.shelf_entries.count_documents({"userId": user_id, "status": "STUCK_IN_IT"})
    
    # Calculate average rating
    reviews = await db.reviews.find({"userId": user_id, "rating": {"$ne": None}}, {"_id": 0}).to_list(1000)
    total_reviews = len(reviews)
    avg_rating = None
    if total_reviews > 0:
        ratings = [r["rating"] for r in reviews if r.get("rating")]
        if ratings:
            avg_rating = round(sum(ratings) / len(ratings), 1)
    
    return UserStats(
        totalBooks=total,
        readCount=read,
        wantToReadCount=want_to_read,
        stuckCount=stuck,
        averageRating=avg_rating,
        totalReviews=total_reviews
    )

@api_router.get("/activity", response_model=List[ActivityItem])
async def get_recent_activity(limit: int = 10, current_user: dict = Depends(get_current_user)):
    user_id = current_user["id"]
    activities = []
    
    # Get recent shelf entries
    entries = await db.shelf_entries.find(
        {"userId": user_id},
        {"_id": 0}
    ).sort("updatedAt", -1).limit(limit).to_list(limit)
    
    for entry in entries:
        book = await db.books.find_one({"id": entry["bookId"]}, {"_id": 0})
        if book:
            status_text = {
                "READ": "finished reading",
                "WANT_TO_READ": "wants to read",
                "STUCK_IN_IT": "is stuck in"
            }.get(entry["status"], "added")
            
            activities.append(ActivityItem(
                type="shelf",
                description=f"You {status_text}",
                timestamp=entry["updatedAt"],
                bookTitle=book["title"]
            ))
    
    # Get recent reviews with ratings
    reviews = await db.reviews.find(
        {"userId": user_id, "rating": {"$ne": None}},
        {"_id": 0}
    ).sort("updatedAt", -1).limit(limit).to_list(limit)
    
    for review in reviews:
        book = await db.books.find_one({"id": review["bookId"]}, {"_id": 0})
        if book:
            activities.append(ActivityItem(
                type="rating",
                description=f"You rated",
                timestamp=review["updatedAt"],
                bookTitle=book["title"],
                rating=review["rating"]
            ))
    
    # Sort by timestamp and return top N
    activities.sort(key=lambda x: x.timestamp, reverse=True)
    return activities[:limit]

# ================== HEALTH CHECK ==================

@api_router.get("/")
async def root():
    return {"message": "BookShelf Hub API is running"}

@api_router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Create indexes on startup
@app.on_event("startup")
async def create_indexes():
    # Users indexes
    await db.users.create_index("email", unique=True)
    await db.users.create_index("id", unique=True)
    
    # Books indexes
    await db.books.create_index("id", unique=True)
    await db.books.create_index("title")
    await db.books.create_index("author")
    await db.books.create_index("isbn")
    await db.books.create_index("normalized")
    
    # Shelf entries indexes
    await db.shelf_entries.create_index("id", unique=True)
    await db.shelf_entries.create_index([("userId", 1), ("bookId", 1)], unique=True)
    await db.shelf_entries.create_index([("userId", 1), ("status", 1)])
    await db.shelf_entries.create_index([("userId", 1), ("updatedAt", -1)])
    
    # Reviews indexes
    await db.reviews.create_index("id", unique=True)
    await db.reviews.create_index([("userId", 1), ("bookId", 1)], unique=True)
    await db.reviews.create_index("bookId")
    
    logger.info("Database indexes created")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
