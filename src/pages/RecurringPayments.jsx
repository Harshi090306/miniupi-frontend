import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import api from '../utils/axiosConfig';
import LoadingSpinner from '../components/LoadingSpinner';

const RecurringPayments = () => {
  const { user } = useAuth();
  const [recurringPayments, setRecurringPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingPayment, setEditingPayment] = useState(null);
  const [filter, setFilter] = useState('all');
  const [errors, setErrors] = useState({});
  
  const [formData, setFormData] = useState({
    recipientId: '',
    recipientInfo: {
      name: '',
      phoneNumber: '',
      email: ''
    },
    amount: '',
    frequency: 'monthly',
    interval: '1',
    startDate: new Date().toISOString().split('T')[0],
    endDate: '',
    maxPayments: '',
    category: 'other',
    description: '',
    notes: '',
    notificationSettings: {
      email: true,
      sms: false,
      beforeDays: 1
    }
  });

  useEffect(() => {
    fetchRecurringPayments();
  }, [filter]);

  const fetchRecurringPayments = async () => {
    try {
      setLoading(true);
      const params = filter !== 'all' ? `?status=${filter}` : '';
      const response = await api.get(`/api/recurring-payments${params}`);
      
      if (response.data.success) {
        setRecurringPayments(response.data.recurringPayments);
      }
    } catch (error) {
      console.error('Error fetching recurring payments:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePayment = async (e) => {
    e.preventDefault();
    setErrors({});

    try {
      const response = await api.post('/api/recurring-payments', formData);
      
      if (response.data.success) {
        setShowCreateForm(false);
        resetForm();
        fetchRecurringPayments();
      } else {
        setErrors(response.data.errors || { submit: response.data.message });
      }
    } catch (error) {
      setErrors({ submit: 'Failed to create recurring payment' });
    }
  };

  const handleUpdatePayment = async (e) => {
    e.preventDefault();
    setErrors({});

    try {
      const response = await api.put(`/api/recurring-payments/${editingPayment.id}`, formData);
      
      if (response.data.success) {
        setEditingPayment(null);
        setShowCreateForm(false);
        resetForm();
        fetchRecurringPayments();
      } else {
        setErrors(response.data.errors || { submit: response.data.message });
      }
    } catch (error) {
      setErrors({ submit: 'Failed to update recurring payment' });
    }
  };

  const handlePausePayment = async (paymentId) => {
    if (!confirm('Are you sure you want to pause this recurring payment?')) {
      return;
    }

    try {
      const response = await api.post(`/api/recurring-payments/${paymentId}/pause`);
      
      if (response.data.success) {
        fetchRecurringPayments();
      }
    } catch (error) {
      alert('Failed to pause recurring payment');
    }
  };

  const handleResumePayment = async (paymentId) => {
    if (!confirm('Are you sure you want to resume this recurring payment?')) {
      return;
    }

    try {
      const response = await api.post(`/api/recurring-payments/${paymentId}/resume`);
      
      if (response.data.success) {
        fetchRecurringPayments();
      }
    } catch (error) {
      alert('Failed to resume recurring payment');
    }
  };

  const handleCancelPayment = async (paymentId) => {
    if (!confirm('Are you sure you want to cancel this recurring payment? This action cannot be undone.')) {
      return;
    }

    try {
      const response = await api.delete(`/api/recurring-payments/${paymentId}`);
      
      if (response.data.success) {
        fetchRecurringPayments();
      }
    } catch (error) {
      alert('Failed to cancel recurring payment');
    }
  };

  const openEditForm = (payment) => {
    setEditingPayment(payment);
    setFormData({
      recipientId: payment.recipientPhone || '',
      recipientInfo: {
        name: payment.recipientName || '',
        phoneNumber: payment.recipientPhone || '',
        email: ''
      },
      amount: payment.amount.toString(),
      frequency: payment.frequency,
      interval: payment.interval.toString(),
      startDate: payment.nextPaymentDate ? new Date(payment.nextPaymentDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
      endDate: payment.endDate ? new Date(payment.endDate).toISOString().split('T')[0] : '',
      maxPayments: payment.maxPayments ? payment.maxPayments.toString() : '',
      category: payment.category,
      description: payment.description,
      notes: payment.notes || '',
      notificationSettings: {
        email: true,
        sms: false,
        beforeDays: 1
      }
    });
    setShowCreateForm(true);
  };

  const resetForm = () => {
    setFormData({
      recipientId: '',
      recipientInfo: {
        name: '',
        phoneNumber: '',
        email: ''
      },
      amount: '',
      frequency: 'monthly',
      interval: '1',
      startDate: new Date().toISOString().split('T')[0],
      endDate: '',
      maxPayments: '',
      category: 'other',
      description: '',
      notes: '',
      notificationSettings: {
        email: true,
        sms: false,
        beforeDays: 1
      }
    });
    setErrors({});
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount);
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'No end date';
    return new Date(dateString).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active': return 'text-green-600 bg-green-100';
      case 'paused': return 'text-yellow-600 bg-yellow-100';
      case 'completed': return 'text-blue-600 bg-blue-100';
      case 'cancelled': return 'text-red-600 bg-red-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getCategoryIcon = (category) => {
    switch (category) {
      case 'rent': return '🏠';
      case 'subscription': return '📱';
      case 'bill': return '📄';
      case 'loan': return '💰';
      case 'investment': return '📈';
      default: return '💳';
    }
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Recurring Payments
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Manage your automatic payments and subscriptions
          </p>
        </div>

        {/* Filter Tabs */}
        <div className="mb-6 border-b border-gray-200 dark:border-gray-700">
          <nav className="-mb-px flex space-x-8">
            {['all', 'active', 'paused', 'completed', 'cancelled'].map((tab) => (
              <button
                key={tab}
                onClick={() => setFilter(tab)}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  filter === tab
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </nav>
        </div>

        {/* Create Button */}
        <div className="mb-6">
          <button
            onClick={() => {
              setEditingPayment(null);
              resetForm();
              setShowCreateForm(true);
            }}
            className="w-full sm:w-auto px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium transition-colors"
          >
            Create Recurring Payment
          </button>
        </div>

        {/* Create/Edit Form */}
        {showCreateForm && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8 p-6 bg-white dark:bg-gray-800 rounded-xl shadow-lg"
          >
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              {editingPayment ? 'Edit Recurring Payment' : 'Create New Recurring Payment'}
            </h3>
            
            <form onSubmit={editingPayment ? handleUpdatePayment : handleCreatePayment} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Recipient Phone Number *
                  </label>
                  <input
                    type="tel"
                    value={formData.recipientId}
                    onChange={(e) => setFormData(prev => ({ ...prev, recipientId: e.target.value }))}
                    className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-600 dark:border-gray-500 dark:text-white"
                    placeholder="Enter phone number"
                    maxLength={10}
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Amount (₹) *
                  </label>
                  <input
                    type="number"
                    value={formData.amount}
                    onChange={(e) => setFormData(prev => ({ ...prev, amount: e.target.value }))}
                    className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-600 dark:border-gray-500 dark:text-white"
                    placeholder="1000"
                    min="1"
                    max="100000"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Frequency *
                  </label>
                  <select
                    value={formData.frequency}
                    onChange={(e) => setFormData(prev => ({ ...prev, frequency: e.target.value }))}
                    className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-600 dark:border-gray-500 dark:text-white"
                  >
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                    <option value="yearly">Yearly</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Interval (Every {formData.frequency}) *
                  </label>
                  <input
                    type="number"
                    value={formData.interval}
                    onChange={(e) => setFormData(prev => ({ ...prev, interval: e.target.value }))}
                    className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-600 dark:border-gray-500 dark:text-white"
                    placeholder="1"
                    min="1"
                    max="365"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Start Date *
                  </label>
                  <input
                    type="date"
                    value={formData.startDate}
                    onChange={(e) => setFormData(prev => ({ ...prev, startDate: e.target.value }))}
                    className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-600 dark:border-gray-500 dark:text-white"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    End Date (Optional)
                  </label>
                  <input
                    type="date"
                    value={formData.endDate}
                    onChange={(e) => setFormData(prev => ({ ...prev, endDate: e.target.value }))}
                    className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-600 dark:border-gray-500 dark:text-white"
                    min={formData.startDate}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Category *
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value }))}
                    className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-600 dark:border-gray-500 dark:text-white"
                  >
                    <option value="rent">Rent</option>
                    <option value="subscription">Subscription</option>
                    <option value="bill">Bill</option>
                    <option value="loan">Loan</option>
                    <option value="investment">Investment</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Max Payments (Optional)
                  </label>
                  <input
                    type="number"
                    value={formData.maxPayments}
                    onChange={(e) => setFormData(prev => ({ ...prev, maxPayments: e.target.value }))}
                    className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-600 dark:border-gray-500 dark:text-white"
                    placeholder="Leave empty for unlimited"
                    min="1"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Description *
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-600 dark:border-gray-500 dark:text-white"
                  rows={3}
                  placeholder="Monthly Netflix subscription"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Notes (Optional)
                </label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                  className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-600 dark:border-gray-500 dark:text-white"
                  rows={2}
                  placeholder="Additional notes about this payment"
                />
              </div>

              {errors.submit && (
                <div className="p-3 bg-red-100 border border-red-400 text-red-700 rounded-lg">
                  {errors.submit}
                </div>
              )}

              <div className="flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateForm(false);
                    setEditingPayment(null);
                    resetForm();
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium transition-colors"
                >
                  {editingPayment ? 'Update Payment' : 'Create Payment'}
                </button>
              </div>
            </form>
          </motion.div>
        )}

        {/* Recurring Payments List */}
        <div className="space-y-4">
          {recurringPayments.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-gray-400 text-6xl mb-4">🔄</div>
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                No recurring payments found
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                Create your first recurring payment to automate your regular expenses.
              </p>
            </div>
          ) : (
            recurringPayments.map((payment) => (
              <motion.div
                key={payment.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <span className="text-2xl">{getCategoryIcon(payment.category)}</span>
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                          {payment.description}
                        </h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          To: {payment.recipientName} ({payment.recipientPhone})
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(payment.status)}`}>
                        {payment.status.charAt(0).toUpperCase() + payment.status.slice(1)}
                      </span>
                      <span className="text-sm text-gray-500 dark:text-gray-400">
                        {payment.frequency} (every {payment.interval})
                      </span>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-2xl font-bold text-gray-900 dark:text-white mb-1">
                      {formatCurrency(payment.amount)}
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400 space-y-1">
                      <div>Next: {formatDate(payment.nextPaymentDate)}</div>
                      {payment.lastPaymentDate && (
                        <div>Last: {formatDate(payment.lastPaymentDate)}</div>
                      )}
                      <div>Payments: {payment.totalPayments}{payment.maxPayments && `/${payment.maxPayments}`}</div>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex justify-end space-x-2">
                  {payment.status === 'active' && (
                    <button
                      onClick={() => handlePausePayment(payment.id)}
                      className="px-3 py-1 bg-yellow-600 hover:bg-yellow-700 text-white rounded text-sm font-medium transition-colors"
                    >
                      Pause
                    </button>
                  )}
                  {payment.status === 'paused' && (
                    <button
                      onClick={() => handleResumePayment(payment.id)}
                      className="px-3 py-1 bg-green-600 hover:bg-green-700 text-white rounded text-sm font-medium transition-colors"
                    >
                      Resume
                    </button>
                  )}
                  <button
                    onClick={() => openEditForm(payment)}
                    className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-sm font-medium transition-colors"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleCancelPayment(payment.id)}
                    className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded text-sm font-medium transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </motion.div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default RecurringPayments;
