import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/AuthContext';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { toast } from 'sonner';
import { motion } from 'motion/react';
import { FileText, MapPin, HelpCircle, Upload, ArrowRight, Shield, CreditCard, QrCode } from 'lucide-react';

export default function ServiceForm() {
  const { type } = useParams();
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    fullName: '',
    panNumber: '',
    correctionType: '',
    mobileNumber: '',
    oldAddress: '',
    newAddress: '',
    idProof: '',
  });

  const [paymentMethod, setPaymentMethod] = useState<'stripe' | 'qr'>('stripe');
  const [transactionId, setTransactionId] = useState('');

  if (!user) {
    return (
      <div className="max-w-2xl mx-auto py-20 px-4 text-center">
        <div className="bg-white p-12 rounded-3xl shadow-xl border border-gray-100">
          <Shield className="w-16 h-16 text-blue-600 mx-auto mb-6" />
          <h2 className="text-3xl font-bold text-gray-900 mb-4">Authentication Required</h2>
          <p className="text-gray-600 mb-8 text-lg">Please sign in to access our document assistance services.</p>
          <button
            onClick={login}
            className="bg-blue-600 text-white px-10 py-4 rounded-xl font-bold text-lg hover:bg-blue-700 transition-all shadow-lg shadow-blue-200"
          >
            Sign In with Google
          </button>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (paymentMethod === 'qr' && !transactionId) {
      toast.error('Please enter the Transaction ID after payment');
      return;
    }

    setLoading(true);

    try {
      const applicationData: any = {
        userId: user.uid,
        serviceType: type,
        status: 'pending',
        paymentStatus: paymentMethod === 'qr' ? 'verifying' : 'unpaid',
        formData: { ...formData },
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      if (paymentMethod === 'qr') {
        applicationData.transactionId = transactionId;
      }

      const docRef = await addDoc(collection(db, 'applications'), applicationData);
      
      if (paymentMethod === 'stripe') {
        // Proceed to Stripe payment
        const response = await fetch('/api/create-checkout-session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            applicationId: docRef.id,
            userId: user.uid,
            serviceType: type,
          }),
        });

        const session = await response.json();
        if (session.id) {
          window.location.href = `https://checkout.stripe.com/pay/${session.id}`;
        } else {
          toast.success('Application submitted! Please contact support for payment.');
          navigate('/dashboard');
        }
      } else {
        toast.success('Application submitted! Our team will verify your payment.');
        navigate('/dashboard');
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'applications');
    } finally {
      setLoading(false);
    }
  };

  const renderForm = () => {
    switch (type) {
      case 'pan':
        return (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Full Name (as per records)</label>
              <input
                type="text"
                required
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                value={formData.fullName}
                onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">PAN Number</label>
              <input
                type="text"
                required
                placeholder="ABCDE1234F"
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all uppercase"
                value={formData.panNumber}
                onChange={(e) => setFormData({ ...formData, panNumber: e.target.value.toUpperCase() })}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Correction Type</label>
              <select
                required
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                value={formData.correctionType}
                onChange={(e) => setFormData({ ...formData, correctionType: e.target.value })}
              >
                <option value="">Select correction type</option>
                <option value="name">Name Correction</option>
                <option value="dob">Date of Birth Correction</option>
                <option value="photo">Photo Update</option>
                <option value="signature">Signature Update</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Mobile Number</label>
              <input
                type="tel"
                required
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                value={formData.mobileNumber}
                onChange={(e) => setFormData({ ...formData, mobileNumber: e.target.value })}
              />
            </div>
          </div>
        );
      case 'address':
        return (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Full Name</label>
              <input
                type="text"
                required
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                value={formData.fullName}
                onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Old Address</label>
              <textarea
                required
                rows={3}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                value={formData.oldAddress}
                onChange={(e) => setFormData({ ...formData, oldAddress: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">New Address</label>
              <textarea
                required
                rows={3}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                value={formData.newAddress}
                onChange={(e) => setFormData({ ...formData, newAddress: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Mobile Number</label>
              <input
                type="tel"
                required
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                value={formData.mobileNumber}
                onChange={(e) => setFormData({ ...formData, mobileNumber: e.target.value })}
              />
            </div>
          </div>
        );
      default:
        return (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Full Name</label>
              <input
                type="text"
                required
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                value={formData.fullName}
                onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Service Description</label>
              <textarea
                required
                rows={4}
                placeholder="Describe the assistance you need..."
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                value={formData.oldAddress}
                onChange={(e) => setFormData({ ...formData, oldAddress: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Mobile Number</label>
              <input
                type="tel"
                required
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                value={formData.mobileNumber}
                onChange={(e) => setFormData({ ...formData, mobileNumber: e.target.value })}
              />
            </div>
          </div>
        );
    }
  };

  const getServiceInfo = () => {
    switch (type) {
      case 'pan':
        return { title: 'PAN Card Correction', icon: FileText, color: 'text-blue-600 bg-blue-50' };
      case 'address':
        return { title: 'Address Update', icon: MapPin, color: 'text-green-600 bg-green-50' };
      default:
        return { title: 'Other Document Services', icon: HelpCircle, color: 'text-purple-600 bg-purple-50' };
    }
  };

  const info = getServiceInfo();

  return (
    <div className="max-w-3xl mx-auto py-12 px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden"
      >
        <div className="p-8 sm:p-12">
          <div className="flex items-center space-x-4 mb-8">
            <div className={`w-16 h-16 ${info.color} rounded-2xl flex items-center justify-center`}>
              <info.icon className="w-8 h-8" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">{info.title}</h1>
              <p className="text-gray-500">Professional Assistance Service</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-8">
            {renderForm()}

            <div className="space-y-4">
              <label className="block text-sm font-semibold text-gray-700 mb-2">Upload Supporting Documents</label>
              <div className="border-2 border-dashed border-gray-200 rounded-2xl p-8 text-center hover:border-blue-400 transition-colors cursor-pointer group">
                <Upload className="w-10 h-10 text-gray-400 mx-auto mb-4 group-hover:text-blue-500 transition-colors" />
                <p className="text-gray-600 font-medium">Click to upload or drag and drop</p>
                <p className="text-gray-400 text-sm mt-1">PDF, JPG, PNG (Max 5MB)</p>
              </div>
            </div>

            <div className="bg-blue-50 p-6 rounded-2xl border border-blue-100">
              <div className="flex justify-between items-center mb-6">
                <span className="text-blue-900 font-medium">Assistance Fee</span>
                <span className="text-2xl font-bold text-blue-900">₹500.00</span>
              </div>
              
              <div className="space-y-4">
                <label className="block text-sm font-semibold text-blue-900 mb-2">Select Payment Method</label>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('stripe')}
                    className={`p-4 rounded-xl border-2 transition-all flex flex-col items-center gap-2 ${
                      paymentMethod === 'stripe' ? 'border-blue-600 bg-white shadow-md' : 'border-blue-100 bg-blue-50/50'
                    }`}
                  >
                    <CreditCard className="w-6 h-6 text-blue-600" />
                    <span className="text-sm font-bold text-blue-900">Card/UPI (Stripe)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('qr')}
                    className={`p-4 rounded-xl border-2 transition-all flex flex-col items-center gap-2 ${
                      paymentMethod === 'qr' ? 'border-blue-600 bg-white shadow-md' : 'border-blue-100 bg-blue-50/50'
                    }`}
                  >
                    <QrCode className="w-6 h-6 text-blue-600" />
                    <span className="text-sm font-bold text-blue-900">PhonePe QR</span>
                  </button>
                </div>
              </div>

              {paymentMethod === 'qr' && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="mt-6 p-6 bg-white rounded-xl border border-blue-100 text-center"
                >
                  <p className="text-sm text-gray-600 mb-4 font-medium">Scan the QR code below to pay ₹500</p>
                  <div className="bg-gray-50 p-4 rounded-xl inline-block mb-4">
                    {/* Placeholder for QR code provided by user */}
                    <img 
                      src="https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=upi://pay?pa=anshu09121266@ybl%26pn=Trading%20Services%20Portal%26am=500%26cu=INR" 
                      alt="Payment QR Code" 
                      className="w-48 h-48 mx-auto"
                    />
                  </div>
                  <div className="text-left">
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Transaction ID / UTR Number</label>
                    <input
                      type="text"
                      placeholder="Enter 12-digit UTR number"
                      className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:ring-2 focus:ring-blue-500"
                      value={transactionId}
                      onChange={(e) => setTransactionId(e.target.value)}
                    />
                    <p className="text-[10px] text-gray-400 mt-2 italic">
                      * Application will be processed only after verification of Transaction ID.
                    </p>
                  </div>
                </motion.div>
              )}

              <p className="text-blue-700 text-sm mt-6">
                This fee covers our professional assistance, document verification, and application processing.
              </p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 text-white px-8 py-4 rounded-xl font-bold text-lg hover:bg-blue-700 transition-all shadow-lg shadow-blue-200 flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  Submit & Pay
                  <ArrowRight className="ml-2 w-5 h-5" />
                </>
              )}
            </button>
          </form>
        </div>
      </motion.div>
    </div>
  );
}
