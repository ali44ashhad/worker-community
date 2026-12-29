import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router-dom';
import {
  Calendar,
  Building2,
  Heart,
  Home,
  LogOut,
  Megaphone,
  PhoneCall,
  User,
  UserPlus,
  Users2,
  Wrench,
  X,
  MessageCircle,
  Store,
  Bell,
  HeartHandshake,
  Stethoscope,
} from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { logoutUser } from '../features/authSlice';
import { motion } from 'framer-motion';
import SidebarPanelGreeting from './SidebarPanelGreeting';
import SidebarNavBadge from './SidebarNavBadge';
import { useInboxBadges } from '../hooks/useInboxBadges';
import { canBecomeProvider } from '../utils/userHelpers';

const CustomerSidebar = ({ isOpen = true, onClose }) => {
  const portalContainerRef = useRef(null);
  const [portalReady, setPortalReady] = useState(false);

  useEffect(() => {
    const container = document.createElement('div');
    container.id = 'customer-sidebar-portal';
    container.style.cssText =
      'position: static; transform: none; -webkit-transform: none; isolation: isolate; will-change: auto;';
    document.body.appendChild(container);
    portalContainerRef.current = container;
    setPortalReady(true);
    return () => {
      if (portalContainerRef.current?.parentNode) {
        portalContainerRef.current.parentNode.removeChild(portalContainerRef.current);
      }
      portalContainerRef.current = null;
      setPortalReady(false);
    };
  }, []);

  const location = useLocation();
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const communityFeatures = useSelector((state) => state.community.features);
  const isPublicMember = Boolean(user?.isPublicMember);
  const inboxCounts = useInboxBadges();
  const unreadNotificationCount = Object.values(inboxCounts).reduce((total, count) => total + Number(count || 0), 0);

  const menuItems = [
    { icon: Home, label: 'Home', path: '/' },
    { icon: Bell, label: 'Notifications', path: '/notifications', notificationCount: unreadNotificationCount },
    ...(isPublicMember || communityFeatures.hasCommunity
      ? [
          { icon: Wrench, label: 'Services', path: '/community/services', inboxCategory: 'registration' },
        ]
      : []),
    ...(!isPublicMember && communityFeatures.hasCommunity
      ? [

          { icon: MessageCircle, label: 'Communities', path: '/community/communities', inboxCategory: 'communities' },
        ]
      : []),
    ...(communityFeatures.broadcast
      ? [{ icon: Megaphone, label: 'Broadcast', path: '/community/broadcast', inboxCategory: 'broadcast' }]
      : []),
    ...(communityFeatures.events
      ? [{ icon: Calendar, label: 'Events', path: '/community/events', inboxCategory: 'events' }]
      : []),
    { icon: HeartHandshake, label: 'Home Help', path: '/community/home-help' },
    { icon: Stethoscope, label: 'Doctors', path: '/community/doctors' },
    ...(!isPublicMember
      ? [
          { icon: Store, label: 'Local Businesses', path: '/community/local-businesses' },
          { icon: Users2, label: 'Vendors', path: '/community/vendors' },
          { icon: Building2, label: 'Directories', path: '/community/directory' },
          { icon: PhoneCall, label: 'Emergency Contacts', path: '/community/emergency-contacts' },
        ]
      : []),
    ...(user?._id ? [{ icon: Heart, label: 'Wishlist', path: '/community/wishlist' }] : []),
    { icon: User, label: 'Update Profile', path: '/community/update-profile' },
    ...(canBecomeProvider(user)
      ? [{ icon: UserPlus, label: 'Become Provider', path: '/community/become-provider' }]
      : []),
  ];

  const handleLogout = () => {
    dispatch(logoutUser());
  };

  const handleNavClick = () => {
    if (typeof onClose === 'function') onClose();
  };

  const sidebarContent = (
    <div
      className="fixed left-0 top-0 z-50 flex h-screen w-64 flex-col overflow-hidden border-r border-purple-100/60 bg-white/95 shadow-lg shadow-purple-500/5 backdrop-blur-sm"
      style={{
        transform: isOpen ? 'translateX(0) translateZ(0)' : 'translateX(-100%) translateZ(0)',
        transition: 'transform 0.3s ease-in-out',
      }}
    >
      <motion.div
        className="flex items-center justify-between gap-3 border-b border-purple-100/60 p-5"
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
      >
        <div className="min-w-0">
          <Link to="/" onClick={handleNavClick} className="inline-flex items-center gap-2">
            <img src="/CommuN-logo.png" alt="CommuN" className="sidebar-logo" />
          </Link>
          <p className="mt-2 text-xs font-medium uppercase tracking-wide text-[var(--purple-primary)]">
            Customer Panel
          </p>
          <SidebarPanelGreeting user={user} />
        </div>
        {onClose && (
          <button
            type="button"
            className="rounded-xl border border-purple-100 p-2 text-[var(--text-secondary)] transition-colors hover:bg-purple-50 hover:text-[var(--purple-primary)] lg:hidden"
            onClick={onClose}
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </motion.div>

      <nav className="flex-1 overflow-y-auto p-3">
        <ul className="space-y-1">
          {menuItems.map((item, index) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <motion.li
                key={item.path}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.04 }}
              >
                <Link
                  to={item.path}
                  onClick={handleNavClick}
                  className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm transition-all ${
                    isActive
                      ? 'bg-gradient-to-r from-[var(--purple-primary)] to-[var(--magenta)] font-semibold text-white shadow-sm shadow-purple-500/20'
                      : 'font-medium text-[var(--text-secondary)] hover:bg-purple-50 hover:text-[var(--purple-primary)]'
                  }`}
                >
                  <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-white' : ''}`} />
                  <span className="min-w-0 flex-1 truncate">{item.label}</span>
                  {item.notificationCount ? (
                    <SidebarNavBadge count={item.notificationCount} active={isActive} />
                  ) : item.inboxCategory ? (
                    <SidebarNavBadge count={inboxCounts[item.inboxCategory]} active={isActive} />
                  ) : null}
                </Link>
              </motion.li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-purple-100/60 p-3">
        <button
          type="button"
          onClick={() => {
            handleLogout();
            handleNavClick();
          }}
          className="flex w-full items-center gap-3 rounded-xl border border-purple-100 px-3.5 py-2.5 text-sm font-medium text-red-600 transition-colors hover:bg-red-50"
        >
          <LogOut className="h-4 w-4" />
          Logout
        </button>
      </div>
    </div>
  );

  if (!portalReady || !portalContainerRef.current) return null;
  return createPortal(sidebarContent, portalContainerRef.current);
};

export default CustomerSidebar;
