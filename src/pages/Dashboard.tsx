import React, { useEffect, useState } from 'react';
import { useAuth } from '../lib/AuthContext';
import { collection, query, where, onSnapshot, orderBy } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { format } from 'date-fns';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';
import { FileText, Clock, CheckCircle, XCircle, CreditCard, User as UserIcon, Calendar } from 'lucide-react';
import { formatCurrency } from '../lib/utils';

export default function Dashboard() {
  const { user, profile } = useAuth();
  const [applications, setApplications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get('session_id');

    if (sessionId && user) {
      verifySession(sessionId);
    }
  }, [user]);

  const verifySession = async (sessionId: string) => {
    setVerifying(true);
    try {
      const response = await fetch('/api/verify-checkout-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId }),
      });
      const data = await response.json();
      if (data.status === 'paid') {
        toast.success('Payment verified successfully!');
      }
      // Remove session_id from URL
      window.history.replaceState({}, document.title, window.location.pathname);
    } catch (error) {
      console.error('Verification error:', error);
      toast.error('Failed to verify payment. Please contact support.');
    } finally {
      setVerifying(false);
    }
  };

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'applications'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const apps = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setApplications(apps);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'applications');
    });

    return unsubscribe;
  }, [user]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-700';
      case 'processing': return 'bg-blue-100 text-blue-700';
      case 'rejected': return 'bg-red-100 text-red-700';
      default: return 'bg-amber-100 text-amber-700';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return CheckCircle;
      case 'processing': return Clock;
      case 'rejected': return XCircle;
      default: return Clock;
    }
  };

  const getPaymentStatusStyles = (status: string) => {
    switch (status) {
      case 'paid': return 'bg-green-50 text-green-700 border-green-100';
      case 'verifying': return 'bg-blue-50 text-blue-700 border-blue-100';
      default: return 'bg-amber-50 text-amber-700 border-amber-100';
    }
  };

  const getPaymentStatusLabel = (status: string) => {
    switch (status) {
      case 'paid': return 'Paid';
      case 'verifying': return 'Verifying Payment';
      default: return 'Payment Pending';
    }
  };

  return (
    <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
      <div className="grid lg:grid-cols-4 gap-8">
        {/* Profile Sidebar */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 text-center">
            <div className="relative inline-block mb-4">
              {profile?.photoURL ? (
                <img src={profile.photoURL} alt="" className="w-24 h-24 rounded-full border-4 border-white shadow-md" referrerPolicy="no-referrer" />
              ) : (
                <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto border-4 border-white shadow-md">
                  <UserIcon className="w-10 h-10 text-gray-400" />
                </div>
              )}
              <div className="absolute bottom-0 right-0 w-6 h-6 bg-green-500 border-2 border-white rounded-full"></div>
            </div>
            <h2 className="text-xl font-bold text-gray-900">{profile?.displayName || 'User'}</h2>
            <p className="text-gray-500 text-sm mb-6">{profile?.email}</p>
            <div className="pt-6 border-t border-gray-50 flex justify-around">
              <div className="text-center">
                <p className="text-2xl font-bold text-gray-900">{applications.length}</p>
                <p className="text-xs text-gray-500 uppercase tracking-wider">Apps</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-gray-900">
                  {applications.filter(a => a.paymentStatus === 'paid').length}
                </p>
                <p className="text-xs text-gray-500 uppercase tracking-wider">Paid</p>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="lg:col-span-3 space-y-8">
          <div className="flex justify-between items-center">
            <h1 className="text-3xl font-bold text-gray-900">My Applications</h1>
            <div className="text-sm text-gray-500">
              Showing {applications.length} applications
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center py-20">
              <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : applications.length > 0 ? (
            <motion.div 
              initial="hidden"
              animate="visible"
              variants={{
                hidden: { opacity: 0 },
                visible: {
                  opacity: 1,
                  transition: { staggerChildren: 0.05 }
                }
              }}
              className="grid gap-6"
            >
              <AnimatePresence mode="popLayout">
                {applications.map((app) => {
                  const StatusIcon = getStatusIcon(app.status);
                  return (
                    <motion.div
                      key={app.id}
                      variants={{
                        hidden: { opacity: 0, y: 20 },
                        visible: { opacity: 1, y: 0 }
                      }}
                      whileHover={{ scale: 1.01, transition: { duration: 0.2 } }}
                      className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all"
                    >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                      <div className="flex items-start space-x-4">
                        <div className="w-12 h-12 bg-gray-50 rounded-xl flex items-center justify-center flex-shrink-0">
                          <FileText className="w-6 h-6 text-gray-400" />
                        </div>
                        <div>
                          <h3 className="text-lg font-bold text-gray-900 capitalize">
                            {app.serviceType.replace('_', ' ')} Assistance
                          </h3>
                          <div className="flex items-center text-sm text-gray-500 mt-1 space-x-4">
                            <span className="flex items-center">
                              <Calendar className="w-4 h-4 mr-1" />
                              {app.createdAt?.toDate ? format(app.createdAt.toDate(), 'MMM dd, yyyy') : 'Recently'}
                            </span>
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getPaymentStatusStyles(app.paymentStatus)}`}>
                              <CreditCard className="w-3 h-3 mr-1" />
                              {getPaymentStatusLabel(app.paymentStatus)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center space-x-4">
                        <div className={`px-4 py-2 rounded-full text-sm font-semibold flex items-center ${getStatusColor(app.status)}`}>
                          <StatusIcon className="w-4 h-4 mr-2" />
                          {app.status.charAt(0).toUpperCase() + app.status.slice(1)}
                        </div>
                        {app.paymentStatus !== 'paid' && (
                          <button className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-blue-700 transition-colors">
                            Pay Now
                          </button>
                        )}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
              </AnimatePresence>
            </motion.div>
          ) : (
            <div className="bg-white p-12 rounded-3xl border border-dashed border-gray-200 text-center">
              <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
                <FileText className="w-8 h-8 text-gray-300" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">No Applications Yet</h3>
              <p className="text-gray-500 mb-8">You haven't submitted any service requests yet.</p>
              <Link to="/services" className="inline-flex items-center bg-blue-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-blue-700 transition-all">
                Browse Services
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

import { Link } from 'react-router-dom';
