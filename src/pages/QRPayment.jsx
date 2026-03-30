import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useWallet } from '../context/WalletContext';
import api from '../utils/axiosConfig';
import QRScanner from '../components/QRScanner';
import LoadingSpinner from '../components/LoadingSpinner';

const QRPayment = () => {
  const { user } = useAuth();
  const { wallet } = useWallet();
  const navigate = useNavigate();
  
  const [showScanner, setShowScanner] = useState(false);
  const [qrData, setQrData] = useState(null);
  const [paymentData, setPaymentData] = useState({
    amount: '',
    description: ''
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [showUpiPin, setShowUpiPin] = useState(false);
  const [upiPin, setUpiPin] = useState('');
  const [step, setStep] = useState(1); // 1: scan, 2: confirm, 3: pin, 4: success

  useEffect(() => {
    // Check if we have QR data from navigation state
    const state = window.history.state;
    if (state && state.usr && state.usr.qrData) {
      handleQRScanSuccess(state.usr.qrData);
    }
  }, []);

  const handleQRScanSuccess = (decodedText) => {
    try {
      // Parse QR data
      let parsedData;
      
      // Try to parse as JSON first (for our custom QR format)
      try {
        parsedData = JSON.parse(decodedText);
      } catch {
        // If not JSON, try to parse as UPI URI
        parsedData = parseUPIURI(decodedText);
      }

      setQrData(parsedData);
      
      // Pre-fill payment form
      setPaymentData({
        amount: parsedData.amount || '',
        description: parsedData.description || `Payment to ${parsedData.name || parsedData.upi}`
      });

      setStep(2); // Move to confirmation step
    } catch (error) {
      console.error('QR parse error:', error);
      setErrors({ qr: 'Invalid QR code format' });
    }
  };

  const parseUPIURI = (uri) => {
    // Parse UPI URI format: upi://pay?pa=upi@upi&pn=Name&am=Amount&tn=Note
    const url = new URL(uri);
    const params = new URLSearchParams(url.search);
    
    return {
      upi: params.get('pa'),
      name: params.get('pn'),
      amount: params.get('am'),
      description: params.get('tn')
    };
  };

  const handleQRScanFailure = (errorMessage) => {
    console.error('QR scan failed:', errorMessage);
    setErrors({ qr: 'Failed to scan QR code. Please try again.' });
  };

  const handleConfirm = () => {
    setStep(3); // Move to PIN entry step
  };

  const handlePayment = async () => {
    if (!upiPin || upiPin.length !== 4) {
      setErrors({ upiPin: 'UPI PIN is required' });
      return;
    }

    setLoading(true);
    setErrors({});

    try {
      // For now, we'll use the phone number from QR data
      // In a real implementation, you'd resolve the UPI ID to phone number
      const phoneNumber = qrData.upi || qrData.phoneNumber;
      
      if (!phoneNumber) {
        throw new Error('Invalid recipient information in QR code');
      }

      const response = await api.post('/api/transactions/send', {
        phoneNumber: phoneNumber.replace('@upi', ''), // Remove @upi suffix if present
        amount: parseFloat(paymentData.amount),
        description: paymentData.description,
        upiPin: upiPin
      });

      if (response.data.success) {
        setStep(4); // Success step
      } else {
        throw new Error(response.data.message || 'Payment failed');
      }
    } catch (error) {
      setErrors({ submit: error.message });
    } finally {
      setLoading(false);
    }
  };

  const resetPayment = () => {
    setQrData(null);
    setPaymentData({ amount: '', description: '' });
    setUpiPin('');
    setStep(1);
    setErrors({});
  };

  const formatBalance = (balance) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(balance);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="max-w-2xl mx-auto"
    >
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700">
        {/* Header */}
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            QR Payment
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Scan QR code or upload image to make payment
          </p>
        </div>

        <div className="p-6">
          {/* Step 1: Scan QR */}
          {step === 1 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center space-y-6"
            >
              <div className="py-8">
                <div className="w-24 h-24 bg-blue-100 dark:bg-blue-900/20 rounded-full flex items-center justify-center mx-auto mb-6">
                  <span className="text-4xl">📷</span>
                </div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                  Scan QR Code
                </h2>
                <p className="text-gray-600 dark:text-gray-400">
                  Scan a QR code to automatically fill payment details
                </p>
              </div>

              <button
                onClick={() => setShowScanner(true)}
                className="w-full py-4 px-6 bg-primary-600 hover:bg-primary-700 text-white rounded-xl font-medium transition-colors flex items-center justify-center"
              >
                <svg className="w-6 h-6 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                Open QR Scanner
              </button>

              {errors.qr && (
                <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                  <p className="text-sm text-red-600 dark:text-red-400">{errors.qr}</p>
                </div>
              )}
            </motion.div>
          )}

          {/* Step 2: Confirm Payment */}
          {step === 2 && qrData && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-6"
            >
              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                <h3 className="font-medium text-gray-900 dark:text-white mb-3">
                  Payment Details
                </h3>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">Pay to:</span>
                    <span className="font-medium text-gray-900 dark:text-white">
                      {qrData.name || 'Unknown'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">UPI ID:</span>
                    <span className="font-mono text-sm text-gray-900 dark:text-white">
                      {qrData.upi || qrData.phoneNumber}
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Amount (₹)
                </label>
                <input
                  type="number"
                  value={paymentData.amount}
                  onChange={(e) => setPaymentData(prev => ({ ...prev, amount: e.target.value }))}
                  className="block w-full px-3 py-3 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  placeholder="Enter amount"
                  min="1"
                  step="0.01"
                />
                {wallet && (
                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    Available balance: {formatBalance(wallet.balance)}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Description (Optional)
                </label>
                <textarea
                  value={paymentData.description}
                  onChange={(e) => setPaymentData(prev => ({ ...prev, description: e.target.value }))}
                  rows={3}
                  className="block w-full px-3 py-3 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  placeholder="What's this payment for?"
                />
              </div>

              <div className="flex space-x-3">
                <button
                  onClick={resetPayment}
                  className="flex-1 py-3 px-4 border border-gray-300 text-sm font-medium rounded-lg text-gray-700 bg-white hover:bg-gray-50 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-600"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirm}
                  disabled={!paymentData.amount || parseFloat(paymentData.amount) <= 0}
                  className="flex-1 py-3 px-4 border border-transparent text-sm font-medium rounded-lg text-white bg-primary-600 hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Continue
                </button>
              </div>
            </motion.div>
          )}

          {/* Step 3: UPI PIN */}
          {step === 3 && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center space-y-6"
            >
              <div className="w-16 h-16 bg-orange-100 dark:bg-orange-900/20 rounded-full flex items-center justify-center mx-auto">
                <span className="text-2xl">🔐</span>
              </div>
              
              <div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                  Enter UPI PIN
                </h2>
                <p className="text-gray-600 dark:text-gray-400">
                  Enter your 4-digit UPI PIN to complete this payment
                </p>
              </div>

              <div>
                <div className="relative max-w-xs mx-auto">
                  <input
                    type={showUpiPin ? 'text' : 'password'}
                    value={upiPin}
                    onChange={(e) => {
                      const value = e.target.value.replace(/\D/g, '').slice(0, 4);
                      setUpiPin(value);
                    }}
                    className={`block w-full px-3 py-3 text-center text-lg tracking-widest border rounded-lg focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white ${
                      errors.upiPin ? 'border-red-500' : 'border-gray-300'
                    }`}
                    placeholder="••••"
                    maxLength={4}
                  />
                  <button
                    type="button"
                    className="absolute inset-y-0 right-0 pr-3 flex items-center"
                    onClick={() => setShowUpiPin(!showUpiPin)}
                  >
                    {showUpiPin ? (
                      <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                      </svg>
                    ) : (
                      <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                    )}
                  </button>
                </div>
                {errors.upiPin && (
                  <p className="mt-1 text-sm text-red-600">{errors.upiPin}</p>
                )}
              </div>

              <div className="flex space-x-3">
                <button
                  onClick={() => setStep(2)}
                  className="flex-1 py-3 px-4 border border-gray-300 text-sm font-medium rounded-lg text-gray-700 bg-white hover:bg-gray-50 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-600"
                >
                  Cancel
                </button>
                <button
                  onClick={handlePayment}
                  disabled={loading || upiPin.length !== 4}
                  className="flex-1 py-3 px-4 border border-transparent text-sm font-medium rounded-lg text-white bg-primary-600 hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {loading ? <LoadingSpinner size="small" /> : 'Pay Now'}
                </button>
              </div>
            </motion.div>
          )}

          {/* Step 4: Success */}
          {step === 4 && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center space-y-6"
            >
              <div className="w-16 h-16 bg-green-100 dark:bg-green-900/20 rounded-full flex items-center justify-center mx-auto">
                <span className="text-2xl">✅</span>
              </div>
              
              <div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                  Payment Successful!
                </h2>
                <p className="text-gray-600 dark:text-gray-400">
                  {formatBalance(parseFloat(paymentData.amount))} has been sent to {qrData.name || 'recipient'}
                </p>
              </div>

              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 space-y-2 text-left">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-400">Transaction ID:</span>
                  <span className="font-mono text-gray-900 dark:text-white">
                    UPI{Date.now()}1234
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-400">Date & Time:</span>
                  <span className="text-gray-900 dark:text-white">
                    {new Date().toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              <div className="flex space-x-3">
                <button
                  onClick={() => navigate('/dashboard')}
                  className="flex-1 py-3 px-4 border border-gray-300 text-sm font-medium rounded-lg text-gray-700 bg-white hover:bg-gray-50 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-600"
                >
                  Go to Dashboard
                </button>
                <button
                  onClick={resetPayment}
                  className="flex-1 py-3 px-4 border border-transparent text-sm font-medium rounded-lg text-white bg-primary-600 hover:bg-primary-700 transition-colors"
                >
                  Scan Another QR
                </button>
              </div>
            </motion.div>
          )}

          {/* Error Display */}
          {errors.submit && (
            <div className="mt-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
              <p className="text-sm text-red-600 dark:text-red-400">{errors.submit}</p>
            </div>
          )}
        </div>
      </div>

      {/* QR Scanner Modal */}
      {showScanner && (
        <QRScanner
          onScanSuccess={handleQRScanSuccess}
          onScanFailure={handleQRScanFailure}
          onClose={() => setShowScanner(false)}
        />
      )}
    </motion.div>
  );
};

export default QRPayment;
