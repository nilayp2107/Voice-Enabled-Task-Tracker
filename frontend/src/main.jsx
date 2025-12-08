// src/main.jsx (or index.jsx)
import React from 'react';
import ReactDOM from 'react-dom/client';

// Assuming you have an App component you want to render
import App from './App.jsx'; 

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
