import React from "react";
import ReactDOM from "react-dom/client";
import axios from 'axios';
import App from "./App.jsx";
import "./index.css";
import { Provider } from "react-redux";
import { createStore } from "redux";

// Simple root reducer (replace with your actual reducer)
const initialState = {};
function rootReducer(state = initialState, action) {
  switch (action.type) {
    default:
      return state;
  }
}

const store = createStore(rootReducer);

const root = ReactDOM.createRoot(document.getElementById("root"));
// Configure axios default baseURL.
// During development we want requests to go to the backend server on port 5000.
// In production we leave it empty so relative '/api/...' calls go to same origin.
const API_BASE = process.env.REACT_APP_API_URL || (process.env.NODE_ENV === 'development' ? 'http://localhost:5000' : '');
axios.defaults.baseURL = API_BASE;

root.render(
  <React.StrictMode>
    <Provider store={store}>
      <App />
    </Provider>
  </React.StrictMode>
);