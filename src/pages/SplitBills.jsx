import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../utils/axiosConfig';
import LoadingSpinner from '../components/LoadingSpinner';

const SplitBills = () => {
  const { user } = useAuth();
  const [splitBills, setSplitBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    totalAmount: '',
    splitType: 'equal',
    participants: [],
    dueDate: '',
    category: 'other'
  });
  const [errors, setErrors] = useState({});
  const [newParticipant, setNewParticipant] = useState('');

  useEffect(() => {
    fetchSplitBills();
  }, []);

  const fetchSplitBills = async () => {
    try {
      const response = await api.get('/api/split-bills');
      if (response.data.success) {
        setSplitBills(response.data.splitBills);
      }
    } catch (error) {
      console.error('Error fetching split bills:', error);
    } finally {
      setLoading(false);
    }
  };

  const addParticipant = () => {
    if (newParticipant.trim()) {
      setFormData(prev => ({
        ...prev,
        participants: [...prev.participants, { userId: newParticipant.trim(), amount: 0 }]
      }));
      setNewParticipant('');
    }
  };

  const removeParticipant = (index) => {
    setFormData(prev => ({
      ...prev,
      participants: prev.participants.filter((_, i) => i !== index)
    }));
  };

  const updateParticipantAmount = (index, amount) => {
    const updatedParticipants = [...formData.participants];
    updatedParticipants[index].amount = parseFloat(amount) || 0;
    setFormData(prev => ({
      ...prev,
      participants: updatedParticipants
    }));
  };

  const handleCreateSplitBill = async (e) => {
    e.preventDefault();
    setErrors({});

    try {
      const response = await api.post('/api/split-bills', formData);
      
      if (response.data.success) {
        setShowCreateForm(false);
        setFormData({
          title: '',
          description: '',
          totalAmount: '',
          splitType: 'equal',
          participants: [],
          dueDate: '',
          category: 'other'
        });
        fetchSplitBills();
      } else {
        setErrors(response.data.errors || { submit: response.data.message });
      }
    } catch (error) {
      setErrors({ submit: 'Failed to create split bill' });
    }
  };

  const handlePaySplitBill = async (splitBillId) => {
    try {
      const response = await api.post(`/api/split-bills/${splitBillId}/pay`);
      
      if (response.data.success) {
        fetchSplitBills();
      } else {
        alert(response.data.message || 'Payment failed');
      }
    } catch (error) {
      alert('Payment failed. Please try again.');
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
                Split Bills
              </h1>
              <p className="text-gray-600 dark:text-gray-400 mt-1">
                Manage and track shared expenses
              </p>
            </div>
            <button
              onClick={() => setShowCreateForm(true)}
              className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium transition-colors"
            >
              Create Split Bill
            </button>
          </div>
        </div>

        <div className="p-6">
          {/* Create Split Bill Form */}
          {showCreateForm && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="mb-6 p-6 bg-gray-50 dark:bg-gray-700 rounded-xl"
            >
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Create New Split Bill
              </h3>
              
              <form onSubmit={handleCreateSplitBill} className="space-y-4">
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
                      placeholder="Dinner at restaurant"
                      required
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Total Amount *
                    </label>
                    <input
                      type="number"
                      value={formData.totalAmount}
                      onChange={(e) => setFormData(prev => ({ ...prev, totalAmount: e.target.value }))}
                      className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-600 dark:border-gray-500 dark:text-white"
                      placeholder="1000"
                      min="1"
                      required
                    />
                  </div>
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
                    placeholder="Split the dinner bill among friends"
                  />
                </div>

                {/* Participants Section */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Participants *
                  </label>
                  
                  {/* Add Participant */}
                  <div className="flex space-x-2 mb-3">
                    <input
                      type="tel"
                      value={newParticipant}
                      onChange={(e) => setNewParticipant(e.target.value)}
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-600 dark:border-gray-500 dark:text-white"
                      placeholder="Enter phone number (e.g., 9789476871)"
                      maxLength={10}
                    />
                    <button
                      type="button"
                      onClick={addParticipant}
                      className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium transition-colors"
                    >
                      Add
                    </button>
                  </div>

                  {/* Participants List */}
                  {formData.participants.length > 0 && (
                    <div className="space-y-2">
                      {formData.participants.map((participant, index) => (
                        <div key={index} className="flex items-center space-x-2 p-2 bg-gray-50 dark:bg-gray-600 rounded-lg">
                          <span className="flex-1 text-sm text-gray-700 dark:text-gray-300">
                            {participant.userId}
                          </span>
                          {formData.splitType === 'custom' && (
                            <input
                              type="number"
                              value={participant.amount || ''}
                              onChange={(e) => updateParticipantAmount(index, e.target.value)}
                              className="w-24 px-2 py-1 border border-gray-300 rounded text-sm dark:bg-gray-700 dark:border-gray-500 dark:text-white"
                              placeholder="Amount"
                              min="0"
                              step="0.01"
                            />
                          )}
                          {formData.splitType === 'equal' && formData.totalAmount && (
                            <span className="text-sm text-gray-600 dark:text-gray-400">
                              ₹{Math.round((parseFloat(formData.totalAmount) / formData.participants.length) * 100) / 100}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => removeParticipant(index)}
                            className="px-2 py-1 bg-red-600 hover:bg-red-700 text-white rounded text-sm font-medium transition-colors"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  
                  {formData.participants.length === 0 && (
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      Add at least one participant to create a split bill
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Split Type
                    </label>
                    <select
                      value={formData.splitType}
                      onChange={(e) => setFormData(prev => ({ ...prev, splitType: e.target.value }))}
                      className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-600 dark:border-gray-500 dark:text-white"
                    >
                      <option value="equal">Equal Split</option>
                      <option value="custom">Custom Amounts</option>
                    </select>
                  </div>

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
                    Create Split Bill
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
            </motion.div>
          )}

          {/* Split Bills List */}
          {splitBills.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-20 h-20 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-3xl">🧾</span>
              </div>
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                No split bills yet
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-4">
                Create your first split bill to start sharing expenses
              </p>
              <button
                onClick={() => setShowCreateForm(true)}
                className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium transition-colors"
              >
                Create Split Bill
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {splitBills.map((splitBill, index) => (
                <motion.div
                  key={splitBill._id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="p-6 bg-gray-50 dark:bg-gray-700 rounded-xl hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
                        {splitBill.title}
                      </h3>
                      {splitBill.description && (
                        <p className="text-gray-600 dark:text-gray-400 mb-3">
                          {splitBill.description}
                        </p>
                      )}
                      
                      <div className="flex items-center space-x-4 text-sm text-gray-600 dark:text-gray-400">
                        <span>Total: {formatCurrency(splitBill.totalAmount)}</span>
                        <span>•</span>
                        <span>{splitBill.participants.length} participants</span>
                        <span>•</span>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          splitBill.status === 'completed' 
                            ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
                            : splitBill.status === 'active'
                            ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400'
                            : 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400'
                        }`}>
                          {splitBill.status}
                        </span>
                      </div>

                      <div className="mt-3 space-y-2">
                        {splitBill.participants.map((participant, idx) => (
                          <div key={idx} className="flex items-center justify-between text-sm">
                            <span className="text-gray-700 dark:text-gray-300">
                              {participant.userId.name} ({participant.userId.phoneNumber})
                            </span>
                            <div className="flex items-center space-x-2">
                              <span className="font-medium">
                                {formatCurrency(participant.amount)}
                              </span>
                              <span className={`px-2 py-1 rounded-full text-xs ${
                                participant.status === 'paid'
                                  ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
                                  : participant.status === 'declined'
                                  ? 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
                                  : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400'
                              }`}>
                                {participant.status}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {splitBill.participants.some(p => 
                      p.userId._id === user._id && p.status === 'pending'
                    ) && (
                      <button
                        onClick={() => handlePaySplitBill(splitBill._id)}
                        className="ml-4 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium transition-colors"
                      >
                        Pay Now
                      </button>
                    )}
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

export default SplitBills;
