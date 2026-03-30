import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import api from '../utils/axiosConfig';
import { useAuth } from '../context/AuthContext';
import { useWallet } from '../context/WalletContext';
import LoadingSpinner from '../components/LoadingSpinner';
import PaymentSuccessAnimation from '../components/PaymentSuccessAnimation';
import PaymentErrorAnimation from '../components/PaymentErrorAnimation';

const SendMoney = () => {
  const { user } = useAuth();
  const { wallet, addTransaction } = useWallet();
  
  const [formData, setFormData] = useState({
    phoneNumber: '',
    amount: '',
    description: ''
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [showUpiPin, setShowUpiPin] = useState(false);
  const [upiPin, setUpiPin] = useState('');
  const [step, setStep] = useState(1); // 1: form, 2: confirmation, 3: pin, 4: success
  const [receiverInfo, setReceiverInfo] = useState(null);
  const [validatingPhone, setValidatingPhone] = useState(false);
  const [showSuccessAnimation, setShowSuccessAnimation] = useState(false);
  const [showErrorAnimation, setShowErrorAnimation] = useState(false);
  const [lastTransactionAmount, setLastTransactionAmount] = useState(0);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));

    // Clear error for this field when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }

    // Validate phone number when it's complete
    if (name === 'phoneNumber' && value.length === 10) {
      validatePhoneNumber(value);
    } else if (name === 'phoneNumber' && value.length < 10) {
      setReceiverInfo(null);
    }
  };

  const validatePhoneNumber = async (phoneNumber) => {
    if (!/^\d{10}$/.test(phoneNumber)) {
      setReceiverInfo(null);
      return;
    }

    setValidatingPhone(true);
    try {
      const response = await api.get(`/api/transactions/user/${phoneNumber}`);
      if (response.data.success) {
        setReceiverInfo(response.data.user);
        setErrors(prev => ({ ...prev, phoneNumber: '' }));
      }
    } catch (error) {
      setReceiverInfo(null);
      if (error.response?.status === 404) {
        setErrors(prev => ({ ...prev, phoneNumber: 'User not found with this phone number' }));
      }
    } finally {
      setValidatingPhone(false);
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.phoneNumber) {
      newErrors.phoneNumber = 'Phone number is required';
    } else if (!/^\d{10}$/.test(formData.phoneNumber)) {
      newErrors.phoneNumber = 'Phone number must be exactly 10 digits';
    } else if (formData.phoneNumber === user?.phoneNumber) {
      newErrors.phoneNumber = 'Cannot send money to yourself';
    }

    if (!formData.amount) {
      newErrors.amount = 'Amount is required';
    } else if (isNaN(formData.amount) || parseFloat(formData.amount) <= 0) {
      newErrors.amount = 'Amount must be greater than 0';
    } else if (parseFloat(formData.amount) > (wallet?.balance || 0)) {
      newErrors.amount = 'Insufficient balance';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setStep(2); // Move to confirmation step
  };

  const handleConfirm = async () => {
    setStep(3); // Move to PIN entry step
  };

  const handleSendMoney = async () => {
    if (!upiPin || upiPin.length !== 4) {
      setErrors({ upiPin: 'UPI PIN is required' });
      return;
    }

    setLoading(true);
    setErrors({});

    try {
      const response = await api.post('/api/transactions/send', {
        phoneNumber: formData.phoneNumber,
        amount: parseFloat(formData.amount),
        description: formData.description,
        upiPin: upiPin
      });

      // Add transaction to context
      addTransaction(response.data.transaction);

      // Update wallet balance
      updateWalletBalance(response.data.newBalance);

      // Set up success animation
      setLastTransactionAmount(parseFloat(formData.amount));
      setShowSuccessAnimation(true);
      
      setStep(4); // Success step
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Transaction failed. Please try again.';
      setErrors({ submit: errorMessage });
      
      // Show error animation
      setShowErrorAnimation(true);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      phoneNumber: '',
      amount: '',
      description: ''
    });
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
            Send Money
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Transfer money to any phone number
          </p>
        </div>

        <div className="p-6">
          {/* Step 1: Form */}
          {step === 1 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-6"
            >
              <form onSubmit={handleSubmit}>
                {/* Phone Number */}
                <div>
                  <label htmlFor="phoneNumber" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Recipient Phone Number
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <span className="text-gray-500 sm:text-sm">+91</span>
                    </div>
                    <input
                      id="phoneNumber"
                      name="phoneNumber"
                      type="tel"
                      value={formData.phoneNumber}
                      onChange={handleChange}
                      className={`block w-full pl-12 pr-10 py-3 border rounded-lg focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white sm:text-sm ${
                        errors.phoneNumber ? 'border-red-500' : 'border-gray-300'
                      }`}
                      placeholder="9876543210"
                      maxLength={10}
                    />
                    {validatingPhone && (
                      <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
                        <LoadingSpinner size="small" />
                      </div>
                    )}
                  </div>
                  {errors.phoneNumber && (
                    <p className="mt-1 text-sm text-red-600">{errors.phoneNumber}</p>
                  )}
                  {receiverInfo && (
                    <div className="mt-2 p-2 bg-green-50 dark:bg-green-900/20 rounded-lg">
                      <p className="text-sm text-green-800 dark:text-green-200">
                        ✅ {receiverInfo.name} ({receiverInfo.phoneNumber})
                      </p>
                    </div>
                  )}
                </div>

                {/* Amount */}
                <div>
                  <label htmlFor="amount" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Amount (₹)
                  </label>
                  <input
                    id="amount"
                    name="amount"
                    type="number"
                    value={formData.amount}
                    onChange={handleChange}
                    className={`block w-full px-3 py-3 border rounded-lg focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white sm:text-sm ${
                      errors.amount ? 'border-red-500' : 'border-gray-300'
                    }`}
                    placeholder="100"
                    min="1"
                    step="0.01"
                  />
                  {errors.amount && (
                    <p className="mt-1 text-sm text-red-600">{errors.amount}</p>
                  )}
                  {wallet && (
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                      Available balance: {formatBalance(wallet.balance)}
                    </p>
                  )}
                </div>

                {/* Description */}
                <div>
                  <label htmlFor="description" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Description (Optional)
                  </label>
                  <textarea
                    id="description"
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    rows={3}
                    className="block w-full px-3 py-3 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white sm:text-sm"
                    placeholder="What's this payment for?"
                  />
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  className="w-full flex justify-center py-3 px-4 border border-transparent text-sm font-medium rounded-lg text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 transition-colors"
                >
                  Continue
                </button>
              </form>
            </motion.div>
          )}

          {/* Step 2: Confirmation */}
          {step === 2 && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center space-y-6"
            >
              <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900/20 rounded-full flex items-center justify-center mx-auto">
                <span className="text-2xl">💸</span>
              </div>
              
              <div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                  Confirm Transaction
                </h2>
                
                <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 space-y-3 text-left">
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">To:</span>
                    <span className="font-medium text-gray-900 dark:text-white">
                      +91 {formData.phoneNumber}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">Amount:</span>
                    <span className="font-semibold text-lg text-gray-900 dark:text-white">
                      {formatBalance(parseFloat(formData.amount))}
                    </span>
                  </div>
                  {formData.description && (
                    <div className="flex justify-between">
                      <span className="text-gray-600 dark:text-gray-400">Description:</span>
                      <span className="font-medium text-gray-900 dark:text-white">
                        {formData.description}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex space-x-3">
                <button
                  onClick={() => setStep(1)}
                  className="flex-1 py-3 px-4 border border-gray-300 text-sm font-medium rounded-lg text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-600"
                >
                  Back
                </button>
                <button
                  onClick={handleConfirm}
                  className="flex-1 py-3 px-4 border border-transparent text-sm font-medium rounded-lg text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 transition-colors"
                >
                  Confirm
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
                  Please enter your 4-digit UPI PIN to complete this transaction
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
                  onClick={() => {
                    setStep(2);
                    setUpiPin('');
                  }}
                  className="flex-1 py-3 px-4 border border-gray-300 text-sm font-medium rounded-lg text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-600"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSendMoney}
                  disabled={loading || upiPin.length !== 4}
                  className="flex-1 py-3 px-4 border border-transparent text-sm font-medium rounded-lg text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {loading ? <LoadingSpinner size="small" /> : 'Send Money'}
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
                  {formatBalance(parseFloat(formData.amount))} has been sent to +91 {formData.phoneNumber}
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

              <button
                onClick={resetForm}
                className="w-full py-3 px-4 border border-transparent text-sm font-medium rounded-lg text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 transition-colors"
              >
                Send Another Payment
              </button>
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

      {/* Payment Success Animation */}
      <PaymentSuccessAnimation
        isVisible={showSuccessAnimation}
        amount={lastTransactionAmount}
        recipientName={receiverInfo?.name || 'Recipient'}
        onClose={() => {
          setShowSuccessAnimation(false);
          resetForm();
        }}
      />

      {/* Payment Error Animation */}
      <PaymentErrorAnimation
        isVisible={showErrorAnimation}
        errorMessage={errors.submit}
        onClose={(cancel) => {
          setShowErrorAnimation(false);
          if (!cancel) {
            // User wants to try again
            setStep(3);
          } else {
            // User cancelled
            setStep(1);
            resetForm();
          }
        }}
      />
    </motion.div>
  );
};

export default SendMoney;
