import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import './UserDropdown.scss';

export const UserDropdown = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { logout } = useAuth();
  const navigate = useNavigate();
  const dropdownRef = useRef<HTMLDivElement>(null);

  const toggleDropdown = () => setIsOpen(!isOpen);

  const handleLogout = () => {
    logout();
    setIsOpen(false);
    navigate('/');
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="UserDropdown" ref={dropdownRef}>
      <button className="UserDropdown__trigger" onClick={toggleDropdown}>
        <div className="UserDropdown__avatar">
          <img src="https://i.pravatar.cc/150?u=mostafa" alt="Mostafa" />
        </div>
        <span className="UserDropdown__name">Mostafa</span>
        <svg 
          className={`UserDropdown__arrow ${isOpen ? 'UserDropdown__arrow--open' : ''}`}
          width="12" 
          height="12" 
          viewBox="0 0 24 24" 
          fill="none" 
          stroke="currentColor" 
          strokeWidth="2" 
          strokeLinecap="round" 
          strokeLinejoin="round"
        >
          <polyline points="6 9 12 15 18 9"></polyline>
        </svg>
      </button>
      
      {isOpen && (
        <div className="UserDropdown__menu">
          <Link to="/portfolio" className="UserDropdown__item" onClick={() => setIsOpen(false)}>
            Portfolio
          </Link>
          <Link to="/settings" className="UserDropdown__item" onClick={() => setIsOpen(false)}>
            Settings
          </Link>
          <button className="UserDropdown__item UserDropdown__item--logout" onClick={handleLogout}>
            Logout
          </button>
        </div>
      )}
    </div>
  );
};
