import React from 'react';
import { motion } from 'framer-motion';
import { useTheme } from '../context/ThemeContext';

const DarkModeToggle = () => {
  const { darkMode, toggleDarkMode } = useTheme();

  return (
    <motion.button
      onClick={toggleDarkMode}
      className="relative inline-flex items-center justify-center w-12 h-6 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
      style={{
        backgroundColor: darkMode ? '#1f2937' : '#e5e7eb'
      }}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
    >
      <motion.div
        className="inline-block w-5 h-5 bg-white rounded-full shadow-lg"
        animate={{
          x: darkMode ? 24 : 2
        }}
        transition={{
          type: "spring",
          stiffness: 500,
          damping: 30
        }}
      />
      
      {/* Sun icon for light mode */}
      <motion.svg
        className="absolute w-4 h-4 text-yellow-500"
        style={{
          left: darkMode ? '-20px' : '4px',
          opacity: darkMode ? 0 : 1
        }}
        animate={{
          opacity: darkMode ? 0 : 1,
          scale: darkMode ? 0.5 : 1
        }}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        viewBox="0 0 24 24"
        stroke="currentColor"
      >
        <path d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
      </motion.svg>

      {/* Moon icon for dark mode */}
      <motion.svg
        className="absolute w-4 h-4 text-blue-300"
        style={{
          right: darkMode ? '4px' : '-20px',
          opacity: darkMode ? 1 : 0
        }}
        animate={{
          opacity: darkMode ? 1 : 0,
          scale: darkMode ? 1 : 0.5
        }}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        viewBox="0 0 24 24"
        stroke="currentColor"
      >
        <path d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
      </motion.svg>
    </motion.button>
  );
};

export default DarkModeToggle;
