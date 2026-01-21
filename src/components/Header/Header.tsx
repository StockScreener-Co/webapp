import React from 'react';
import { useLocation, Link } from 'react-router-dom';
import { UserDropdown } from '../UserDropdown/UserDropdown';
import { PortfolioDropdown } from '../PortfolioDropdown/PortfolioDropdown';
import { useAuth } from '../../context/AuthContext';
import './Header.scss';

export const Header = () => {
  const location = useLocation();
  const { isLoggedIn } = useAuth();
  const isHomePage = location.pathname === '/';

  if (isHomePage) {
    return null;
  }

  return (
    <header className="Header">
      <div className="container Header__container">
        <div className="Header__left">
          {!isLoggedIn && (
            <Link to="/" className="Header__logo">
              <div className="Header__logo-icon">SS</div>
              <span className="Header__logo-text">StockScreener</span>
            </Link>
          )}
        </div>
        
        <div className="Header__right">
          {isLoggedIn ? (
            <>
              <PortfolioDropdown />

              <button className="Header__icon-btn">
                <svg 
                  width="20" 
                  height="20" 
                  viewBox="0 0 24 24" 
                  fill="none" 
                  stroke="currentColor" 
                  strokeWidth="2" 
                  strokeLinecap="round" 
                  strokeLinejoin="round"
                >
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
                  <polyline points="22,6 12,13 2,6"></polyline>
                </svg>
              </button>

              <UserDropdown />
            </>
          ) : (
            <div className="Header__auth-links">
              <Link to="/login" className="Header__auth-link">Login</Link>
              <Link to="/registration" className="Header__auth-btn">Sign Up</Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
