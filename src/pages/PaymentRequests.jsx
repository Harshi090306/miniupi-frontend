import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import api from '../utils/axiosConfig';
import LoadingSpinner from '../components/LoadingSpinner';

const PaymentRequests = () => {
  const { user } = useAuth();
  const [paymentRequests, setPaymentRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [activeTab, setActiveTab] = useState('all'); // 'all', 'sent', 'received'
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    amount: '',
    requestedFrom: '',
    dueDate: '',
    category: 'other'
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    fetchPaymentRequests();
  }, [activeTab]);

  const fetchPaymentRequests = async () => {
    try {
      const queryParams = new URLSearchParams({
        type: activeTab === 'all' ? '' : activeTab
      });
      
      const response = await api.get(`/api/payment-requests?${queryParams}`);
      if (response.data.success) {
        setPaymentRequests(response.data.paymentRequests);
      }
    } catch (error) {
      console.error('Error fetching payment requests:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePaymentRequest = async (e) => {
    e.preventDefault();
    console.log('Form submitted with data:', formData);
    setErrors({});

    try {
      console.log('Making API call...');
      const response = await api.post('/api/payment-requests', formData);
      console.log('API response:', response.data);
      
      if (response.data.success) {
        setShowCreateForm(false);
        setFormData({
          title: '',
          description: '',
          amount: '',
          requestedFrom: '',
          dueDate: '',
          category: 'other'
        });
        fetchPaymentRequests();
      } else {
        console.log('API error:', response.data);
        setErrors(response.data.errors || { submit: response.data.message });
      }
    } catch (error) {
      console.error('Form submission error:', error);
      if (error.response && error.response.data) {
        console.error('Error details:', error.response.data);
        console.error('Full errors array:', error.response.data.errors);
        console.error('First error details:', error.response.data.errors[0]);
        
        if (error.response.data.errors && error.response.data.errors.length > 0) {
          const errorMessages = error.response.data.errors.map(err => err.msg || err.message).join(', ');
          setErrors({ submit: errorMessages });
        } else {
          setErrors(error.response.data.errors || { submit: error.response.data.message });
        }
      } else {
        setErrors({ submit: 'Failed to create payment request' });
      }
    }
  };

  const handleAcceptRequest = async (requestId) => {
    try {
      const response = await api.post(`/api/payment-requests/${requestId}/accept`);
      
      if (response.data.success) {
        fetchPaymentRequests();
      } else {
        alert(response.data.message || 'Failed to accept request');
      }
    } catch (error) {
      alert('Failed to accept request. Please try again.');
    }
  };

  const handleDeclineRequest = async (requestId) => {
    try {
      const response = await api.post(`/api/payment-requests/${requestId}/decline`);
      
      if (response.data.success) {
        fetchPaymentRequests();
      } else {
        alert(response.data.message || 'Failed to decline request');
      }
    } catch (error) {
      alert('Failed to decline request. Please try again.');
    }
  };

  const handleCancelRequest = async (requestId) => {
    try {
      const response = await api.post(`/api/payment-requests/${requestId}/cancel`);
      
      if (response.data.success) {
        fetchPaymentRequests();
      } else {
        alert(response.data.message || 'Failed to cancel request');
      }
    } catch (error) {
      alert('Failed to cancel request. Please try again.');
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount);
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400';
      case 'accepted':
        return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400';
      case 'declined':
        return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400';
      case 'cancelled':
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="max-w-6xl mx-auto"
    >
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700">
        {/* Header */}
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                Payment Requests
              </h1>
              <p className="text-gray-600 dark:text-gray-400 mt-1">
                Request and manage payment requests
              </p>
            </div>
            <button
              onClick={() => setShowCreateForm(true)}
              className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium transition-colors"
            >
              Request Payment
            </button>
          </div>
        </div>

        <div className="p-6">
          {/* Tabs */}
          <div className="flex space-x-1 mb-6 bg-gray-100 dark:bg-gray-700 rounded-lg p-1">
            {['all', 'sent', 'received'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex-1 py-2 px-4 rounded-md font-medium transition-colors ${
                  activeTab === tab
                    ? 'bg-white dark:bg-gray-600 text-primary-600 dark:text-primary-400 shadow-sm'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>

          {/* Create Payment Request Form */}
          {showCreateForm && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="mb-6 p-6 bg-gray-50 dark:bg-gray-700 rounded-xl"
            >
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Create New Payment Request
              </h3>
              
              <form onSubmit={handleCreatePaymentRequest} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Title *
                    </label>
                    <input
                      type="text"
                      value={formData.title}
                      onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                      className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-600 dark:border-gray-500 dark:text-white"
                      placeholder="Lunch bill"
                      required
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Amount *
                    </label>
                    <input
                      type="number"
                      value={formData.amount}
                      onChange={(e) => setFormData(prev => ({ ...prev, amount: e.target.value }))}
                      className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-600 dark:border-gray-500 dark:text-white"
                      placeholder="500"
                      min="1"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Request From (Phone Number) *
                  </label>
                  <input
                    type="tel"
                    value={formData.requestedFrom}
                    onChange={(e) => setFormData(prev => ({ ...prev, requestedFrom: e.target.value }))}
                    className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-600 dark:border-gray-500 dark:text-white"
                    placeholder="9876543210"
                    maxLength={10}
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Description
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-600 dark:border-gray-500 dark:text-white"
                    rows={3}
                    placeholder="Payment for lunch at restaurant"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Category
                    </label>
                    <select
                      value={formData.category}
                      onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value }))}
                      className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-600 dark:border-gray-500 dark:text-white"
                    >
                      <option value="food">Food</option>
                      <option value="transport">Transport</option>
                      <option value="shopping">Shopping</option>
                      <option value="bills">Bills</option>
                      <option value="entertainment">Entertainment</option>
                      <option value="other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Due Date (Optional)
                    </label>
                    <input
                      type="date"
                      value={formData.dueDate}
                      onChange={(e) => setFormData(prev => ({ ...prev, dueDate: e.target.value }))}
                      className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-600 dark:border-gray-500 dark:text-white"
                    />
                  </div>
                </div>

                <div className="flex space-x-3">
                  <button
                    type="submit"
                    className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium transition-colors"
                  >
                    Create Request
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCreateForm(false)}
                    className="px-4 py-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-600 dark:hover:bg-gray-500 text-gray-700 dark:text-gray-300 rounded-lg font-medium transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </form>
              
              {/* Error Display */}
              {errors.submit && (
                <div className="mt-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                  <p className="text-sm text-red-600 dark:text-red-400">{errors.submit}</p>
                </div>
              )}
            </motion.div>
          )}

          {/* Payment Requests List */}
          {paymentRequests.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-20 h-20 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-3xl">💳</span>
              </div>
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                No payment requests
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-4">
                {activeTab === 'sent' 
                  ? "You haven't sent any payment requests yet"
                  : activeTab === 'received'
                  ? "You don't have any payment requests"
                  : "No payment requests found"
                }
              </p>
              <button
                onClick={() => setShowCreateForm(true)}
                className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium transition-colors"
              >
                Create Payment Request
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {paymentRequests.map((request, index) => (
                <motion.div
                  key={request._id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="p-6 bg-gray-50 dark:bg-gray-700 rounded-xl hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
                        {request.title}
                      </h3>
                      {request.description && (
                        <p className="text-gray-600 dark:text-gray-400 mb-3">
                          {request.description}
                        </p>
                      )}
                      
                      <div className="flex items-center space-x-4 text-sm text-gray-600 dark:text-gray-400 mb-3">
                        <span className="font-semibold text-lg text-gray-900 dark:text-white">
                          {formatCurrency(request.amount)}
                        </span>
                        <span>•</span>
                        <span>
                          {activeTab === 'sent' 
                            ? `To: ${request.requestedFrom.name}`
                            : `From: ${request.requestedBy.name}`
                          }
                        </span>
                        <span>•</span>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(request.status)}`}>
                          {request.status}
                        </span>
                      </div>

                      {request.dueDate && (
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          Due: {formatDate(request.dueDate)}
                        </p>
                      )}
                    </div>

                    {/* Action Buttons */}
                    <div className="ml-4 flex flex-col space-y-2">
                      {activeTab === 'received' && request.status === 'pending' && (
                        <>
                          <button
                            onClick={() => handleAcceptRequest(request._id)}
                            className="px-3 py-1 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-medium transition-colors"
                          >
                            Accept
                          </button>
                          <button
                            onClick={() => handleDeclineRequest(request._id)}
                            className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium transition-colors"
                          >
                            Decline
                          </button>
                        </>
                      )}
                      
                      {activeTab === 'sent' && request.status === 'pending' && (
                        <button
                          onClick={() => handleCancelRequest(request._id)}
                          className="px-3 py-1 bg-gray-600 hover:bg-gray-700 text-white rounded-lg text-sm font-medium transition-colors"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};

export default PaymentRequests;
