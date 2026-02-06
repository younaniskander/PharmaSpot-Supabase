/**
 * API Helper Module
 * Provides utilities for managing JWT authentication and API calls
 */

const Store = require("electron-store");
const storage = new Store();

/**
 * Get the JWT token from local storage
 * @returns {string|null} JWT token or null if not authenticated
 */
function getAuthToken() {
  const user = storage.get("user");
  return user?.token || null;
}

/**
 * Get headers object with Authorization token for authenticated requests
 * @returns {Object} headers object with Authorization header
 */
function getAuthHeaders() {
  const token = getAuthToken();
  const headers = {
    "Content-Type": "application/json",
  };
  
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  
  return headers;
}

/**
 * Setup jQuery AJAX to automatically include auth token in all requests
 */
function setupAjaxAuth() {
  $.ajaxSetup({
    beforeSend: function (xhr) {
      const token = getAuthToken();
      if (token) {
        xhr.setRequestHeader("Authorization", `Bearer ${token}`);
      }
    },
  });
}

/**
 * API call wrapper for GET requests
 * @param {string} url - API endpoint URL
 * @param {Function} successCallback - Success callback
 * @param {Function} errorCallback - Error callback (optional)
 */
function apiGet(url, successCallback, errorCallback) {
  $.ajax({
    url,
    type: "GET",
    headers: getAuthHeaders(),
    success: successCallback,
    error: errorCallback || handleApiError,
  });
}

/**
 * API call wrapper for POST requests
 * @param {string} url - API endpoint URL
 * @param {Object} data - Request body data
 * @param {Function} successCallback - Success callback
 * @param {Function} errorCallback - Error callback (optional)
 */
function apiPost(url, data, successCallback, errorCallback) {
  $.ajax({
    url,
    type: "POST",
    headers: getAuthHeaders(),
    data: JSON.stringify(data),
    contentType: "application/json; charset=utf-8",
    processData: false,
    cache: false,
    success: successCallback,
    error: errorCallback || handleApiError,
  });
}

/**
 * API call wrapper for PUT/UPDATE requests
 * @param {string} url - API endpoint URL
 * @param {Object} data - Request body data
 * @param {Function} successCallback - Success callback
 * @param {Function} errorCallback - Error callback (optional)
 */
function apiPut(url, data, successCallback, errorCallback) {
  $.ajax({
    url,
    type: "PUT",
    headers: getAuthHeaders(),
    data: JSON.stringify(data),
    contentType: "application/json; charset=utf-8",
    processData: false,
    cache: false,
    success: successCallback,
    error: errorCallback || handleApiError,
  });
}

/**
 * API call wrapper for DELETE requests
 * @param {string} url - API endpoint URL
 * @param {Function} successCallback - Success callback
 * @param {Function} errorCallback - Error callback (optional)
 */
function apiDelete(url, successCallback, errorCallback) {
  $.ajax({
    url,
    type: "DELETE",
    headers: getAuthHeaders(),
    success: successCallback,
    error: errorCallback || handleApiError,
  });
}

/**
 * Default error handler for API calls
 * @param {Object} xhr - XMLHttpRequest object
 * @param {string} status - Status text
 * @param {string} error - Error message
 */
function handleApiError(xhr, status, error) {
  console.error("API Error:", { status, error, response: xhr.responseJSON });
  
  // Handle 401 Unauthorized (token expired or invalid)
  if (xhr.status === 401) {
    console.warn("Authentication failed. Please log in again.");
    // Optionally trigger re-authentication
  }
  
  // Handle 403 Forbidden (insufficient permissions)
  if (xhr.status === 403) {
    console.warn("Permission denied for this action.");
  }
}

/**
 * Map old NeDB field names to new Supabase field names
 * @param {Object} obj - Object to transform
 * @param {string} context - Data context (e.g., 'category', 'customer', 'transaction', 'settings')
 * @returns {Object} Transformed object with new field names
 */
function mapFieldNames(obj, context = "") {
  const mapped = { ...obj };

  // Map _id to id (used across all resources)
  if (mapped._id !== undefined && mapped.id === undefined) {
    mapped.id = mapped._id;
    delete mapped._id;
  }

  // Settings-specific mappings (flattened structure)
  if (context === "settings" || context === "settings-form") {
    if (mapped.settings) {
      // Flatten settings object
      const settings = mapped.settings;
      mapped.app_name = settings.app;
      mapped.store_name = settings.store;
      mapped.address_one = settings.address_one;
      mapped.address_two = settings.address_two;
      mapped.contact = settings.contact;
      mapped.tax = settings.tax;
      mapped.symbol = settings.symbol;
      mapped.percentage = settings.percentage;
      mapped.charge_tax = settings.charge_tax;
      mapped.footer = settings.footer;
      mapped.logo_url = settings.img;
      delete mapped.settings;
    } else {
      // When sending form data, reverse the mapping
      if (mapped.app) mapped.app_name = mapped.app;
      if (mapped.store) mapped.store_name = mapped.store;
      if (mapped.img) mapped.logo_url = mapped.img;
    }
  }

  // Transaction-specific mappings
  if (context === "transaction") {
    if (mapped.customer !== undefined && mapped.customer_id === undefined) {
      mapped.customer_id = mapped.customer;
      delete mapped.customer;
    }
    if (mapped.till !== undefined && !mapped.till_id) {
      // till stays as is, just normalize
    }
  }

  // Customer-specific mappings
  if (context === "customer") {
    // No special mappings needed, but preserve structure
  }

  return mapped;
}

/**
 * Reverse map: Transform Supabase field names back to old field names for display
 * (Useful for frontend display compatibility with existing code)
 * @param {Object} obj - Object to transform
 * @param {string} context - Data context
 * @returns {Object} Transformed object with old field names
 */
function reverseMapFieldNames(obj, context = "") {
  const mapped = { ...obj };

  // Settings-specific reverse mappings
  if (context === "settings") {
    mapped.settings = {
      app: mapped.app_name,
      store: mapped.store_name,
      address_one: mapped.address_one,
      address_two: mapped.address_two,
      contact: mapped.contact,
      tax: mapped.tax,
      symbol: mapped.symbol,
      percentage: mapped.percentage,
      charge_tax: mapped.charge_tax,
      footer: mapped.footer,
      img: mapped.logo_url,
    };
    // Remove top-level keys
    delete mapped.app_name;
    delete mapped.store_name;
    delete mapped.address_one;
    delete mapped.address_two;
    delete mapped.contact;
    delete mapped.tax;
    delete mapped.symbol;
    delete mapped.percentage;
    delete mapped.charge_tax;
    delete mapped.footer;
    delete mapped.logo_url;
  }

  // Transaction-specific reverse mappings
  if (context === "transaction") {
    if (mapped.customer_id !== undefined) {
      mapped.customer = mapped.customer_id;
    }
  }

  // Map id back to _id for compatibility with existing code
  if (mapped.id !== undefined && mapped._id === undefined && context !== "user") {
    mapped._id = mapped.id;
  }

  return mapped;
}

module.exports = {
  getAuthToken,
  getAuthHeaders,
  setupAjaxAuth,
  apiGet,
  apiPost,
  apiPut,
  apiDelete,
  handleApiError,
  mapFieldNames,
  reverseMapFieldNames,
};
