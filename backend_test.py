import requests
import sys
import json
from datetime import datetime

class BookShelfHubTester:
    def __init__(self, base_url="https://page-tracker-14.preview.emergentagent.com"):
        self.base_url = base_url
        self.token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name}")
        else:
            print(f"❌ {name} - {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details
        })

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/api/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        
        if headers:
            test_headers.update(headers)

        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers)

            success = response.status_code == expected_status
            details = f"Status: {response.status_code}, Expected: {expected_status}"
            
            if not success:
                try:
                    error_data = response.json()
                    details += f", Response: {error_data}"
                except:
                    details += f", Response: {response.text[:200]}"
            
            self.log_test(name, success, details)
            return success, response.json() if success and response.content else {}

        except Exception as e:
            self.log_test(name, False, f"Exception: {str(e)}")
            return False, {}

    def test_auth_flow(self):
        """Test complete authentication flow"""
        print("\n🔐 Testing Authentication Flow...")
        
        # Generate unique test user
        timestamp = datetime.now().strftime('%H%M%S')
        test_email = f"test_user_{timestamp}@bookshelf.test"
        test_password = "TestPass123!"
        test_name = f"Test User {timestamp}"

        # Test registration
        success, response = self.run_test(
            "User Registration",
            "POST",
            "auth/register",
            200,
            {
                "email": test_email,
                "password": test_password,
                "displayName": test_name
            }
        )
        
        if success and 'token' in response:
            self.token = response['token']
            self.user_id = response['user']['id']
            print(f"   📝 Registered user: {test_email}")
        else:
            print("   ❌ Registration failed, stopping auth tests")
            return False

        # Test login
        success, response = self.run_test(
            "User Login",
            "POST",
            "auth/login",
            200,
            {
                "email": test_email,
                "password": test_password
            }
        )
        
        if success and 'token' in response:
            self.token = response['token']
            print(f"   🔑 Login successful")
        else:
            print("   ❌ Login failed")
            return False

        # Test get current user
        success, response = self.run_test(
            "Get Current User",
            "GET",
            "auth/me",
            200
        )
        
        if success:
            print(f"   👤 User profile retrieved: {response.get('displayName')}")
        
        return True

    def test_book_operations(self):
        """Test book CRUD operations"""
        print("\n📚 Testing Book Operations...")
        
        # Test create book
        book_data = {
            "title": "Test Book for API Testing",
            "author": "Test Author",
            "isbn": "978-0123456789",
            "publicationYear": 2024,
            "description": "A test book for API validation",
            "tags": ["test", "api", "validation"]
        }
        
        success, response = self.run_test(
            "Create Book",
            "POST",
            "books",
            200,
            book_data
        )
        
        book_id = None
        if success and 'id' in response:
            book_id = response['id']
            print(f"   📖 Created book: {response['title']} (ID: {book_id})")
        else:
            print("   ❌ Book creation failed")
            return None

        # Test search books
        success, response = self.run_test(
            "Search Books",
            "GET",
            "books?search=Test Book",
            200
        )
        
        if success and isinstance(response, list):
            print(f"   🔍 Search returned {len(response)} books")
        
        # Test get specific book
        success, response = self.run_test(
            "Get Book by ID",
            "GET",
            f"books/{book_id}",
            200
        )
        
        if success:
            print(f"   📋 Retrieved book details: {response.get('title')}")
        
        return book_id

    def test_shelf_operations(self, book_id):
        """Test shelf CRUD operations"""
        print("\n📚 Testing Shelf Operations...")
        
        if not book_id:
            print("   ⚠️ No book ID available, skipping shelf tests")
            return None
        
        # Test add to shelf
        success, response = self.run_test(
            "Add Book to Shelf",
            "POST",
            "shelf",
            200,
            {
                "bookId": book_id,
                "status": "WANT_TO_READ"
            }
        )
        
        shelf_entry_id = None
        if success and 'id' in response:
            shelf_entry_id = response['id']
            print(f"   ➕ Added to shelf with status: {response['status']}")
        else:
            print("   ❌ Failed to add to shelf")
            return None

        # Test get shelf with filter
        success, response = self.run_test(
            "Get Shelf (All)",
            "GET",
            "shelf",
            200
        )
        
        if success and isinstance(response, list):
            print(f"   📚 Shelf contains {len(response)} books")

        # Test get shelf with status filter
        success, response = self.run_test(
            "Get Shelf (Want to Read)",
            "GET",
            "shelf?status=WANT_TO_READ",
            200
        )
        
        if success and isinstance(response, list):
            print(f"   📖 Want to Read shelf: {len(response)} books")

        # Test update shelf entry
        success, response = self.run_test(
            "Update Shelf Entry Status",
            "PUT",
            f"shelf/{shelf_entry_id}",
            200,
            {
                "status": "READ"
            }
        )
        
        if success:
            print(f"   ✏️ Updated status to: {response.get('status', 'READ')}")

        return shelf_entry_id

    def test_review_operations(self, book_id):
        """Test review operations"""
        print("\n⭐ Testing Review Operations...")
        
        if not book_id:
            print("   ⚠️ No book ID available, skipping review tests")
            return None
        
        # Test create review with rating
        success, response = self.run_test(
            "Create Review with Rating",
            "POST",
            "reviews",
            200,
            {
                "bookId": book_id,
                "rating": 4.5,
                "reviewText": "This is a test review for API validation. Great book!"
            }
        )
        
        review_id = None
        if success and 'id' in response:
            review_id = response['id']
            print(f"   ⭐ Created review with rating: {response.get('rating')}")
        else:
            print("   ❌ Failed to create review")
            return None

        # Test get user review for book
        success, response = self.run_test(
            "Get User Review for Book",
            "GET",
            f"reviews/book/{book_id}",
            200
        )
        
        if success and response:
            print(f"   📝 Retrieved review: {response.get('rating')} stars")
        
        return review_id

    def test_stats_and_activity(self):
        """Test stats and activity endpoints"""
        print("\n📊 Testing Stats & Activity...")
        
        # Test get user stats
        success, response = self.run_test(
            "Get User Stats",
            "GET",
            "stats",
            200
        )
        
        if success:
            stats = response
            print(f"   📈 Stats - Total: {stats.get('totalBooks')}, Read: {stats.get('readCount')}")
            print(f"   📊 Average Rating: {stats.get('averageRating')}, Reviews: {stats.get('totalReviews')}")

        # Test get recent activity
        success, response = self.run_test(
            "Get Recent Activity",
            "GET",
            "activity?limit=5",
            200
        )
        
        if success and isinstance(response, list):
            print(f"   🎯 Recent activity: {len(response)} items")

    def test_cleanup(self, shelf_entry_id, review_id):
        """Clean up test data"""
        print("\n🧹 Cleaning up test data...")
        
        # Delete shelf entry (this should also delete the review)
        if shelf_entry_id:
            success, response = self.run_test(
                "Delete Shelf Entry",
                "DELETE",
                f"shelf/{shelf_entry_id}",
                200
            )
            
            if success:
                print("   🗑️ Cleaned up shelf entry and associated review")

    def run_all_tests(self):
        """Run complete test suite"""
        print("🚀 Starting BookShelf Hub API Tests")
        print(f"📡 Testing against: {self.base_url}")
        
        # Test health check first
        success, _ = self.run_test(
            "API Health Check",
            "GET",
            "",
            200
        )
        
        if not success:
            print("❌ API is not responding, stopping tests")
            return self.get_summary()

        # Run test sequence
        if not self.test_auth_flow():
            print("❌ Authentication failed, stopping tests")
            return self.get_summary()
        
        book_id = self.test_book_operations()
        shelf_entry_id = self.test_shelf_operations(book_id)
        review_id = self.test_review_operations(book_id)
        self.test_stats_and_activity()
        self.test_cleanup(shelf_entry_id, review_id)
        
        return self.get_summary()

    def get_summary(self):
        """Get test summary"""
        print(f"\n📋 Test Summary:")
        print(f"   Tests Run: {self.tests_run}")
        print(f"   Tests Passed: {self.tests_passed}")
        print(f"   Success Rate: {(self.tests_passed/self.tests_run*100):.1f}%" if self.tests_run > 0 else "0%")
        
        if self.tests_passed < self.tests_run:
            print("\n❌ Failed Tests:")
            for result in self.test_results:
                if not result['success']:
                    print(f"   - {result['test']}: {result['details']}")
        
        return {
            "total_tests": self.tests_run,
            "passed_tests": self.tests_passed,
            "success_rate": (self.tests_passed/self.tests_run*100) if self.tests_run > 0 else 0,
            "failed_tests": [r for r in self.test_results if not r['success']]
        }

def main():
    tester = BookShelfHubTester()
    summary = tester.run_all_tests()
    
    # Return appropriate exit code
    return 0 if summary['success_rate'] >= 90 else 1

if __name__ == "__main__":
    sys.exit(main())