import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import api from '../utils/axiosConfig';
import LoadingSpinner from '../components/LoadingSpinner';

const Contacts = () => {
  const { user } = useAuth();
  const [contacts, setContacts] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [frequent, setFrequent] = useState([]);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingContact, setEditingContact] = useState(null);
  const [activeTab, setActiveTab] = useState('all'); // 'all', 'favorites', 'frequent', 'recent'
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState('asc');
  const [formData, setFormData] = useState({
    name: '',
    phoneNumber: '',
    email: '',
    nickname: '',
    isFavorite: false,
    tags: [],
    notes: ''
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    fetchContacts();
    fetchFavorites();
    fetchFrequent();
    fetchRecent();
  }, [activeTab, searchTerm, sortBy, sortOrder]);

  const fetchContacts = async () => {
    try {
      const params = new URLSearchParams({
        search: searchTerm,
        sortBy: sortBy,
        sortOrder: sortOrder
      });
      
      const response = await api.get(`/api/contacts?${params}`);
      if (response.data.success) {
        setContacts(response.data.contacts);
      }
    } catch (error) {
      console.error('Error fetching contacts:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchFavorites = async () => {
    try {
      const response = await api.get('/api/contacts/favorites');
      if (response.data.success) {
        setFavorites(response.data.contacts);
      }
    } catch (error) {
      console.error('Error fetching favorites:', error);
    }
  };

  const fetchFrequent = async () => {
    try {
      const response = await api.get('/api/contacts/frequent');
      if (response.data.success) {
        setFrequent(response.data.contacts);
      }
    } catch (error) {
      console.error('Error fetching frequent contacts:', error);
    }
  };

  const fetchRecent = async () => {
    try {
      const response = await api.get('/api/contacts/recent');
      if (response.data.success) {
        setRecent(response.data.contacts);
      }
    } catch (error) {
      console.error('Error fetching recent contacts:', error);
    }
  };

  const handleCreateContact = async (e) => {
    e.preventDefault();
    setErrors({});

    try {
      const response = await api.post('/api/contacts', formData);
      
      if (response.data.success) {
        setShowCreateForm(false);
        setFormData({
          name: '',
          phoneNumber: '',
          email: '',
          tags: [],
          notes: ''
        });
        fetchContacts();
        fetchFavorites();
      } else {
        setErrors(response.data.errors || { submit: response.data.message });
      }
    } catch (error) {
      setErrors({ submit: 'Failed to create contact' });
    }
  };

  const handleUpdateContact = async (e) => {
    e.preventDefault();
    setErrors({});

    try {
      const response = await api.put(`/api/contacts/${editingContact._id}`, formData);
      
      if (response.data.success) {
        setEditingContact(null);
        setShowCreateForm(false);
        setFormData({
          name: '',
          phoneNumber: '',
          email: '',
          tags: [],
          notes: ''
        });
        fetchContacts();
        fetchFavorites();
      } else {
        setErrors(response.data.errors || { submit: response.data.message });
      }
    } catch (error) {
      setErrors({ submit: 'Failed to update contact' });
    }
  };

  const handleDeleteContact = async (contactId) => {
    if (!confirm('Are you sure you want to delete this contact?')) {
      return;
    }

    try {
      const response = await api.delete(`/api/contacts/${contactId}`);
      
      if (response.data.success) {
        fetchContacts();
        fetchFavorites();
        fetchFrequent();
        fetchRecent();
      } else {
        alert(response.data.message || 'Failed to delete contact');
      }
    } catch (error) {
      alert('Failed to delete contact');
    }
  };

  const handleToggleFavorite = async (contactId) => {
    try {
      const response = await api.post(`/api/contacts/${contactId}/favorite`);
      
      if (response.data.success) {
        fetchContacts();
        fetchFavorites();
      }
    } catch (error) {
      alert('Failed to toggle favorite status');
    }
  };

  const openEditForm = (contact) => {
    setEditingContact(contact);
    setFormData({
      name: contact.name,
      phoneNumber: contact.phoneNumber,
      email: contact.email || '',
      nickname: contact.nickname || '',
      isFavorite: contact.isFavorite,
      tags: contact.tags || [],
      notes: contact.notes || ''
    });
  };

  const getDisplayContacts = () => {
    switch (activeTab) {
      case 'favorites':
        return favorites;
      case 'frequent':
        return frequent;
      case 'recent':
        return recent;
      default:
        return contacts;
    }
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
                Contacts
              </h1>
              <p className="text-gray-600 dark:text-gray-400 mt-1">
                Manage your frequent payees
              </p>
            </div>
            <button
              onClick={() => setShowCreateForm(true)}
              className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium transition-colors"
            >
              Add Contact
            </button>
          </div>
        </div>

        <div className="p-6">
          {/* Search and Filters */}
          <div className="mb-6 space-y-4">
            {/* Search */}
            <div>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search contacts by name, phone, or email..."
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              />
            </div>

            {/* Tabs */}
            <div className="flex space-x-1 bg-gray-100 dark:bg-gray-700 rounded-lg p-1">
              {['all', 'favorites', 'frequent', 'recent'].map((tab) => (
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

            {/* Sort Options */}
            <div className="flex items-center space-x-4">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              >
                <option value="name">Sort by Name</option>
                <option value="phoneNumber">Sort by Phone</option>
                <option value="lastTransactionDate">Sort by Last Transaction</option>
                <option value="totalTransactions">Sort by Transaction Count</option>
              </select>
              
              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              >
                <option value="asc">Ascending</option>
                <option value="desc">Descending</option>
              </select>
            </div>
          </div>

          {/* Create/Edit Contact Form */}
          {(showCreateForm || editingContact) && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="mb-6 p-6 bg-gray-50 dark:bg-gray-700 rounded-xl"
            >
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                {editingContact ? 'Edit Contact' : 'Create New Contact'}
              </h3>
              
              <form onSubmit={editingContact ? handleUpdateContact : handleCreateContact} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Name *
                    </label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                      className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-600 dark:border-gray-500 dark:text-white"
                      placeholder="John Doe"
                      required
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Phone Number *
                    </label>
                    <input
                      type="tel"
                      value={formData.phoneNumber}
                      onChange={(e) => setFormData(prev => ({ ...prev, phoneNumber: e.target.value }))}
                      className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-600 dark:border-gray-500 dark:text-white"
                      placeholder="9876543210"
                      maxLength={10}
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Email
                    </label>
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                      className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-600 dark:border-gray-500 dark:text-white"
                      placeholder="john@example.com"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Nickname
                    </label>
                    <input
                      type="text"
                      value={formData.nickname}
                      onChange={(e) => setFormData(prev => ({ ...prev, nickname: e.target.value }))}
                      className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-600 dark:border-gray-500 dark:text-white"
                      placeholder="Johnny"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Notes
                  </label>
                  <textarea
                    value={formData.notes}
                    onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                    className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-600 dark:border-gray-500 dark:text-white"
                    rows={3}
                    placeholder="Additional notes about this contact"
                  />
                </div>

                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="isFavorite"
                    checked={formData.isFavorite}
                    onChange={(e) => setFormData(prev => ({ ...prev, isFavorite: e.target.checked }))}
                    className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                  />
                  <label htmlFor="isFavorite" className="ml-2 block text-sm text-gray-700 dark:text-gray-300">
                    Mark as favorite
                  </label>
                </div>

                <div className="flex space-x-3">
                  <button
                    type="submit"
                    className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium transition-colors"
                  >
                    {editingContact ? 'Update Contact' : 'Create Contact'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreateForm(false);
                      setEditingContact(null);
                      setFormData({
                        name: '',
                        phoneNumber: '',
                        email: '',
                        nickname: '',
                        isFavorite: false,
                        tags: [],
                        notes: ''
                      });
                    }}
                    className="px-4 py-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-600 dark:hover:bg-gray-500 text-gray-700 dark:text-gray-300 rounded-lg font-medium transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </motion.div>
          )}

          {/* Contacts List */}
          {getDisplayContacts().length === 0 ? (
            <div className="text-center py-12">
              <div className="w-20 h-20 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-3xl">👥</span>
              </div>
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                No contacts found
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-4">
                {activeTab === 'all' 
                  ? "You haven't added any contacts yet"
                  : `No ${activeTab} contacts found`
                }
              </p>
              <button
                onClick={() => setShowCreateForm(true)}
                className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium transition-colors"
              >
                Add Contact
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {getDisplayContacts().map((contact, index) => (
                <motion.div
                  key={contact._id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="p-4 bg-gray-50 dark:bg-gray-700 rounded-xl hover:shadow-md transition-all duration-200 border border-gray-200 dark:border-gray-600"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-primary-100 dark:bg-primary-900/20 rounded-full flex items-center justify-center">
                        <span className="text-primary-600 dark:text-primary-400 font-medium">
                          {contact.name.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900 dark:text-white">
                          {contact.name}
                        </h3>
                        {contact.nickname && (
                          <p className="text-sm text-gray-500 dark:text-gray-400">
                            "{contact.nickname}"
                          </p>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() => handleToggleFavorite(contact._id)}
                      className="text-yellow-500 hover:text-yellow-600 transition-colors"
                    >
                      {contact.isFavorite ? '⭐' : '☆'}
                    </button>
                  </div>

                  <div className="space-y-2 text-sm">
                    <div className="flex items-center text-gray-600 dark:text-gray-400">
                      <span className="mr-2">📱</span>
                      <span>{contact.phoneNumber}</span>
                    </div>
                    
                    {contact.email && (
                      <div className="flex items-center text-gray-600 dark:text-gray-400">
                        <span className="mr-2">✉️</span>
                        <span className="truncate">{contact.email}</span>
                      </div>
                    )}

                    {contact.lastTransactionDate && (
                      <div className="flex items-center text-gray-600 dark:text-gray-400">
                        <span className="mr-2">📅</span>
                        <span>Last: {formatDate(contact.lastTransactionDate)}</span>
                      </div>
                    )}

                    {contact.totalTransactions > 0 && (
                      <div className="flex items-center text-gray-600 dark:text-gray-400">
                        <span className="mr-2">💰</span>
                        <span>{contact.totalTransactions} transactions</span>
                      </div>
                    )}
                  </div>

                  {contact.notes && (
                    <div className="mt-3 p-2 bg-gray-100 dark:bg-gray-600 rounded text-xs text-gray-600 dark:text-gray-400">
                      {contact.notes}
                    </div>
                  )}

                  <div className="mt-4 flex space-x-2">
                    <button
                      onClick={() => openEditForm(contact)}
                      className="flex-1 px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-sm font-medium transition-colors"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDeleteContact(contact._id)}
                      className="flex-1 px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded text-sm font-medium transition-colors"
                    >
                      Delete
                    </button>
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

export default Contacts;
