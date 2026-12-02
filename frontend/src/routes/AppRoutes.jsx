import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

import AuthLayout from '../layout/AuthLayout';
import MainLayout from '../layout/MainLayout';
import ProtectedRoute from './ProtectedRoute';

import Home from '../pages/Home';
import Login from '../pages/Login';
import Register from '../pages/Register';
import Onboarding from '../pages/Onboarding';
import Dashboard from '../pages/Dashboard';
import Profile from '../pages/Profile';
import Wardrobe from '../pages/Wardrobe';
import OutfitRecommendations from '../pages/OutfitRecommendations';
import FashionCritic from '../pages/FashionCritic';
import ColorAnalyzer from '../pages/ColorAnalyzer';
import SmartRecommendations from '../pages/SmartRecommendations';
import ClothesFinder from '../pages/ClothesFinder';
import BudgetPlanner from '../pages/BudgetPlanner';
import LocationFinds from '../pages/LocationFinds';
import FindsOverview from '../pages/FindsOverview';
import ReverseFashionSearch from '../pages/ReverseFashionSearch';
import TryOn from '../pages/TryOn';
import StyleMakeover from '../pages/StyleMakeover';
import OutfitPlanner from '../pages/OutfitPlanner';
import WardrobeInsights from '../pages/WardrobeInsights';
import Chatbot from '../pages/Chatbot';
import SavedItems from '../pages/SavedItems';
import Settings from '../pages/Settings';

// Trends & Tips loads on demand: it carries its own styles, content and 3D scenes.
const TTLayout = lazy(() => import('../features/trends/components/TTLayout'));
const TrendsOverview = lazy(() => import('../features/trends/pages/TrendsOverview'));
const FashionTrends = lazy(() => import('../features/trends/pages/FashionTrends'));
const FashionStandards = lazy(() => import('../features/trends/pages/FashionStandards'));
const StandardsLocation = lazy(() => import('../features/trends/pages/StandardsLocation'));
const StandardsCompare = lazy(() => import('../features/trends/pages/StandardsCompare'));
const Tips = lazy(() => import('../features/trends/pages/Tips'));

function RedirectIfAuth({ children }) {
  const { isAuthenticated, loading, authInProgress } = useAuth();
  if (loading) return null;
  if (isAuthenticated && !authInProgress) return <Navigate to="/dashboard" replace />;
  return children;
}

// Moves an old URL to its new home, keeping ?q= and other search params
// (Wardrobe Insights and the landing page link to the Clothes Finder with ?q=).
function RedirectKeepingQuery({ to }) {
  const { search } = useLocation();
  return <Navigate to={`${to}${search}`} replace />;
}

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public routes */}
      <Route element={<AuthLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<RedirectIfAuth><Login /></RedirectIfAuth>} />
        <Route path="/register" element={<RedirectIfAuth><Register /></RedirectIfAuth>} />
      </Route>

      {/* Onboarding (protected, but outside main sidebar layout) */}
      <Route
        path="/onboarding"
        element={
          <ProtectedRoute>
            <Onboarding />
          </ProtectedRoute>
        }
      />

      {/* Protected routes */}
      <Route
        element={
          <ProtectedRoute>
            <MainLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/wardrobe" element={<Wardrobe />} />
        <Route path="/outfits" element={<OutfitRecommendations />} />
        <Route path="/recommendations" element={<SmartRecommendations />} />
        <Route path="/fashion-critic" element={<FashionCritic />} />
        <Route path="/colors" element={<ColorAnalyzer />} />
        <Route path="/shopping/budget" element={<BudgetPlanner />} />

        {/* Finds: location, text and image-based discovery */}
        <Route path="/finds" element={<FindsOverview />} />
        <Route path="/finds/location" element={<LocationFinds />} />
        <Route path="/finds/clothes" element={<ClothesFinder />} />
        <Route path="/finds/reverse-search" element={<ReverseFashionSearch />} />

        {/* Trends & Tips: fashion trends, fashion standards, tips */}
        <Route path="/trends" element={<Suspense fallback={<div className="tt-loading" />}><TTLayout /></Suspense>}>
          <Route index element={<TrendsOverview />} />
          <Route path="fashion" element={<FashionTrends />} />
          <Route path="standards" element={<FashionStandards />} />
          <Route path="standards/compare" element={<StandardsCompare />} />
          <Route path="standards/:slug" element={<StandardsLocation />} />
          <Route path="tips" element={<Tips />} />
        </Route>

        {/* Old URLs from before the pages were consolidated */}
        <Route path="/wardrobe/analyzer" element={<Navigate to="/wardrobe" replace />} />
        <Route path="/styling/occasion" element={<Navigate to="/recommendations" replace />} />
        <Route path="/shopping/finder" element={<RedirectKeepingQuery to="/finds/clothes" />} />
        <Route path="/location-finds" element={<RedirectKeepingQuery to="/finds/location" />} />
        <Route path="/products" element={<Navigate to="/finds/clothes" replace />} />
        <Route path="/shopping/assistant" element={<Navigate to="/finds/clothes" replace />} />
        <Route path="/shopping" element={<Navigate to="/shopping/budget" replace />} />
        <Route path="/try-on" element={<TryOn />} />
        <Route path="/makeover" element={<StyleMakeover />} />
        <Route path="/planner" element={<OutfitPlanner />} />
        <Route path="/insights" element={<WardrobeInsights />} />
        <Route path="/chat" element={<Chatbot />} />
        <Route path="/saved" element={<SavedItems />} />
        <Route path="/settings" element={<Settings />} />
      </Route>

      {/* Catch-all */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
