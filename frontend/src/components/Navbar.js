import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { BookOpen, User, LogOut, Plus, Library } from 'lucide-react';
import { Button } from './ui/button';

export const Navbar = () => {
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const isActive = (path) => location.pathname === path;

  if (!isAuthenticated) return null;

  return (
    <nav className="navbar" data-testid="navbar">
      <div className="navbar-content">
        <Link 
          to="/dashboard" 
          className="flex items-center gap-3 hover:opacity-80 transition-opacity"
          data-testid="logo-link"
        >
          <div className="w-10 h-10 bg-teal-500 rounded-lg flex items-center justify-center">
            <BookOpen size={22} className="text-slate-950" />
          </div>
          <span className="font-serif text-xl font-bold text-slate-100">
            BookShelf Hub
          </span>
        </Link>

        <div className="flex items-center gap-2">
          <Link to="/dashboard">
            <Button
              variant="ghost"
              className={`text-slate-400 hover:text-teal-400 hover:bg-teal-500/10 ${
                isActive('/dashboard') ? 'text-teal-400 bg-teal-500/10' : ''
              }`}
              data-testid="nav-shelves"
            >
              <Library size={18} className="mr-2" />
              My Shelves
            </Button>
          </Link>

          <Link to="/add-book">
            <Button
              variant="ghost"
              className={`text-slate-400 hover:text-teal-400 hover:bg-teal-500/10 ${
                isActive('/add-book') ? 'text-teal-400 bg-teal-500/10' : ''
              }`}
              data-testid="nav-add-book"
            >
              <Plus size={18} className="mr-2" />
              Add Book
            </Button>
          </Link>

          <Link to="/profile">
            <Button
              variant="ghost"
              className={`text-slate-400 hover:text-teal-400 hover:bg-teal-500/10 ${
                isActive('/profile') ? 'text-teal-400 bg-teal-500/10' : ''
              }`}
              data-testid="nav-profile"
            >
              <User size={18} className="mr-2" />
              {user?.displayName || 'Profile'}
            </Button>
          </Link>

          <Button
            variant="ghost"
            onClick={handleLogout}
            className="text-slate-400 hover:text-red-400 hover:bg-red-500/10"
            data-testid="nav-logout"
          >
            <LogOut size={18} />
          </Button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
