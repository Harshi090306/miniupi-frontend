import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useWallet } from '../context/WalletContext';

const AnimatedBalance = ({ className = "" }) => {
  const { wallet } = useWallet();
  const [displayBalance, setDisplayBalance] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    if (wallet?.balance !== undefined && wallet?.balance !== null) {
      setIsAnimating(true);
      
      // Simple count-up animation
      const start = displayBalance;
      const end = wallet.balance;
      const duration = 1000;
      const startTime = Date.now();
      
      const animate = () => {
        const now = Date.now();
        const progress = Math.min((now - startTime) / duration, 1);
        const current = Math.floor(start + (end - start) * progress);
        
        setDisplayBalance(current);
        
        if (progress < 1) {
          requestAnimationFrame(animate);
        } else {
          setIsAnimating(false);
        }
      };
      
      requestAnimationFrame(animate);
    }
  }, [wallet?.balance]);

  const formatBalance = (balance) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(balance);
  };

  return (
    <motion.div
      className={`${className}`}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <motion.div
        className="text-3xl font-bold text-gray-900 dark:text-white"
        key={displayBalance}
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ 
          type: "spring", 
          stiffness: 300, 
          damping: 20,
          duration: 0.3
        }}
      >
        {formatBalance(displayBalance)}
      </motion.div>
      
      {/* Animation indicator */}
      {isAnimating && (
        <motion.div
          className="text-xs text-primary-600 dark:text-primary-400"
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 1, 0] }}
          transition={{ duration: 1 }}
        >
          Updating...
        </motion.div>
      )}
    </motion.div>
  );
};

export default AnimatedBalance;
