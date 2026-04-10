import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './lib/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Toaster } from 'sonner';
import { motion, AnimatePresence } from 'motion/react';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import ServiceForm from './pages/ServiceForm';
import Dashboard from './pages/Dashboard';
import AdminPanel from './pages/AdminPanel';
import Contact from './pages/Contact';

function ProtectedRoute({ children, adminOnly = false }: { children: React.ReactNode, adminOnly?: boolean }) {
  const { user, loading, isAdmin } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) return <Navigate to="/" />;
  if (adminOnly && !isAdmin) return <Navigate to="/" />;

  return <>{children}</>;
}

function AppContent() {
  const location = useLocation();

  return (
    <div className="min-h-screen bg-[#FAFAFA] font-sans text-gray-900">
      <Navbar />
      <main>
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3, ease: "easeInOut" }}
          >
            <Routes location={location}>
              <Route path="/" element={<Home />} />
              <Route path="/services" element={<Home />} />
              <Route path="/services/:type" element={<ServiceForm />} />
              <Route 
                path="/dashboard" 
                element={
                  <ProtectedRoute>
                    <Dashboard />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/admin" 
                element={
                  <ProtectedRoute adminOnly>
                    <AdminPanel />
                  </ProtectedRoute>
                } 
              />
              <Route path="/contact" element={<Contact />} />
              <Route path="*" element={<Navigate to="/" />} />
            </Routes>
          </motion.div>
        </AnimatePresence>
      </main>
      
      <footer className="bg-white border-t border-gray-100 py-12 mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="flex items-center justify-center space-x-2 mb-6">
            <div className="w-6 h-6 bg-blue-600 rounded flex items-center justify-center">
              <span className="text-white text-[10px] font-bold">TP</span>
            </div>
            <span className="font-bold text-gray-900">Trading Services Portal</span>
          </div>
          <p className="text-gray-500 text-sm mb-4 max-w-md mx-auto">
            Professional document assistance services. Not affiliated with any government authority.
          </p>
          <div className="mb-8 space-y-2">
            <p className="text-sm text-gray-600 font-medium">Support: +91 8076826060</p>
            <p className="text-sm text-gray-600 font-medium">Email: manojkumarup138787manoj@gmail.com</p>
          </div>
          <div className="flex justify-center space-x-6 text-sm font-medium text-gray-400">
            <Link to="/" className="hover:text-gray-600">Privacy Policy</Link>
            <Link to="/" className="hover:text-gray-600">Terms of Service</Link>
            <Link to="/" className="hover:text-gray-600">Contact Us</Link>
          </div>
          <div className="mt-8 pt-8 border-t border-gray-50 text-xs text-gray-400">
            © {new Date().getFullYear()} Trading Services Portal. All rights reserved.
          </div>
        </div>
      </footer>
      <Toaster position="top-center" richColors />
    </div>
  );
}

import { Link } from 'react-router-dom';

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <Router>
          <AppContent />
        </Router>
      </AuthProvider>
    </ErrorBoundary>
  );
}
