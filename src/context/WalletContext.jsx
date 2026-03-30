import React, { createContext, useContext, useReducer, useEffect } from 'react';
import api from '../utils/axiosConfig';
import { toast } from 'react-toastify';

// Initial state
const initialState = {
  wallet: null,
  transactions: [],
  stats: null,
  loading: false,
  transactionsLoading: false,
  error: null
};

// Action types
const WALLET_ACTIONS = {
  FETCH_WALLET_START: 'FETCH_WALLET_START',
  FETCH_WALLET_SUCCESS: 'FETCH_WALLET_SUCCESS',
  FETCH_WALLET_FAILURE: 'FETCH_WALLET_FAILURE',
  ADD_MONEY_START: 'ADD_MONEY_START',
  ADD_MONEY_SUCCESS: 'ADD_MONEY_SUCCESS',
  ADD_MONEY_FAILURE: 'ADD_MONEY_FAILURE',
  FETCH_TRANSACTIONS_START: 'FETCH_TRANSACTIONS_START',
  FETCH_TRANSACTIONS_SUCCESS: 'FETCH_TRANSACTIONS_SUCCESS',
  FETCH_TRANSACTIONS_FAILURE: 'FETCH_TRANSACTIONS_FAILURE',
  FETCH_STATS_START: 'FETCH_STATS_START',
  FETCH_STATS_SUCCESS: 'FETCH_STATS_SUCCESS',
  FETCH_STATS_FAILURE: 'FETCH_STATS_FAILURE',
  UPDATE_WALLET_BALANCE: 'UPDATE_WALLET_BALANCE',
  ADD_TRANSACTION: 'ADD_TRANSACTION',
  CLEAR_ERROR: 'CLEAR_ERROR'
};

// Reducer function
const walletReducer = (state, action) => {
  switch (action.type) {
    case WALLET_ACTIONS.FETCH_WALLET_START:
    case WALLET_ACTIONS.ADD_MONEY_START:
    case WALLET_ACTIONS.FETCH_STATS_START:
      return {
        ...state,
        loading: true,
        error: null
      };

    case WALLET_ACTIONS.FETCH_TRANSACTIONS_START:
      return {
        ...state,
        transactionsLoading: true,
        error: null
      };

    case WALLET_ACTIONS.FETCH_WALLET_SUCCESS:
      return {
        ...state,
        wallet: action.payload,
        loading: false,
        error: null
      };

    case WALLET_ACTIONS.ADD_MONEY_SUCCESS:
      return {
        ...state,
        wallet: action.payload.wallet,
        loading: false,
        error: null
      };

    case WALLET_ACTIONS.FETCH_TRANSACTIONS_SUCCESS:
      return {
        ...state,
        transactions: action.payload.transactions,
        transactionsLoading: false,
        error: null
      };

    case WALLET_ACTIONS.FETCH_STATS_SUCCESS:
      return {
        ...state,
        stats: action.payload,
        loading: false,
        error: null
      };

    case WALLET_ACTIONS.FETCH_WALLET_FAILURE:
    case WALLET_ACTIONS.ADD_MONEY_FAILURE:
    case WALLET_ACTIONS.FETCH_STATS_FAILURE:
      return {
        ...state,
        loading: false,
        error: action.payload
      };

    case WALLET_ACTIONS.FETCH_TRANSACTIONS_FAILURE:
      return {
        ...state,
        transactionsLoading: false,
        error: action.payload
      };

    case WALLET_ACTIONS.UPDATE_WALLET_BALANCE:
      return {
        ...state,
        wallet: state.wallet ? {
          ...state.wallet,
          balance: action.payload.newBalance
        } : null
      };

    case WALLET_ACTIONS.ADD_TRANSACTION:
      return {
        ...state,
        transactions: [action.payload, ...state.transactions]
      };

    case WALLET_ACTIONS.CLEAR_ERROR:
      return {
        ...state,
        error: null
      };

    default:
      return state;
  }
};

// Create context
const WalletContext = createContext();

// Wallet provider component
export const WalletProvider = ({ children }) => {
  const [state, dispatch] = useReducer(walletReducer, initialState);

  // Fetch wallet data
  const fetchWallet = async () => {
    try {
      dispatch({ type: WALLET_ACTIONS.FETCH_WALLET_START });
      const response = await api.get('/api/wallet');
      
      dispatch({
        type: WALLET_ACTIONS.FETCH_WALLET_SUCCESS,
        payload: response.data.wallet
      });
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Failed to fetch wallet';
      
      dispatch({
        type: WALLET_ACTIONS.FETCH_WALLET_FAILURE,
        payload: errorMessage
      });
    }
  };

  // Add money to wallet
  const addMoney = async (amount) => {
    try {
      dispatch({ type: WALLET_ACTIONS.ADD_MONEY_START });
      const response = await api.post('/api/wallet/add-money', { amount });
      
      dispatch({
        type: WALLET_ACTIONS.ADD_MONEY_SUCCESS,
        payload: {
          wallet: response.data.wallet,
          transaction: response.data.transaction
        }
      });

      // Add transaction to the list
      dispatch({
        type: WALLET_ACTIONS.ADD_TRANSACTION,
        payload: response.data.transaction
      });

      toast.success(`₹${amount} added to wallet successfully!`);
      return { success: true };
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Failed to add money';
      
      dispatch({
        type: WALLET_ACTIONS.ADD_MONEY_FAILURE,
        payload: errorMessage
      });

      toast.error(errorMessage);
      return { success: false, error: errorMessage };
    }
  };

  // Fetch transactions
  const fetchTransactions = async (page = 1, limit = 20, filters = {}) => {
    try {
      dispatch({ type: WALLET_ACTIONS.FETCH_TRANSACTIONS_START });
      
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
        ...filters
      });

      const response = await api.get(`/api/wallet/transactions?${params}`);
      
      dispatch({
        type: WALLET_ACTIONS.FETCH_TRANSACTIONS_SUCCESS,
        payload: {
          transactions: response.data.transactions,
          pagination: response.data.pagination
        }
      });

      return { success: true, data: response.data };
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Failed to fetch transactions';
      
      dispatch({
        type: WALLET_ACTIONS.FETCH_TRANSACTIONS_FAILURE,
        payload: errorMessage
      });

      toast.error(errorMessage);
      return { success: false, error: errorMessage };
    }
  };

  // Fetch transaction statistics
  const fetchStats = async (period = 'month') => {
    try {
      dispatch({ type: WALLET_ACTIONS.FETCH_STATS_START });
      
      const response = await api.get(`/api/wallet/stats?period=${period}`);
      
      dispatch({
        type: WALLET_ACTIONS.FETCH_STATS_SUCCESS,
        payload: response.data.stats
      });

      return { success: true, data: response.data.stats };
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Failed to fetch statistics';
      
      dispatch({
        type: WALLET_ACTIONS.FETCH_STATS_FAILURE,
        payload: errorMessage
      });

      toast.error(errorMessage);
      return { success: false, error: errorMessage };
    }
  };

  // Update wallet balance (for real-time updates)
  const updateWalletBalance = (newBalance) => {
    dispatch({
      type: WALLET_ACTIONS.UPDATE_WALLET_BALANCE,
      payload: { newBalance }
    });
  };

  // Add new transaction (for real-time updates)
  const addTransaction = (transaction) => {
    dispatch({
      type: WALLET_ACTIONS.ADD_TRANSACTION,
      payload: transaction
    });
  };

  // Clear error
  const clearError = () => {
    dispatch({ type: WALLET_ACTIONS.CLEAR_ERROR });
  };

  const value = {
    ...state,
    fetchWallet,
    addMoney,
    fetchTransactions,
    fetchStats,
    updateWalletBalance,
    addTransaction,
    clearError
  };

  return (
    <WalletContext.Provider value={value}>
      {children}
    </WalletContext.Provider>
  );
};

// Custom hook to use wallet context
export const useWallet = () => {
  const context = useContext(WalletContext);
  if (!context) {
    throw new Error('useWallet must be used within a WalletProvider');
  }
  return context;
};

export default WalletContext;
