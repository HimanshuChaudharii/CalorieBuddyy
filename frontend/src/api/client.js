import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('nutriscan_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config || {};
    const status = error.response?.status;

    // Retry transient network / 502-504 errors up to 2 times for idempotent GET requests
    const isTransient = !error.response || (status >= 502 && status <= 504);
    if (isTransient && config.method === 'get' && (config.__retryCount || 0) < 2) {
      config.__retryCount = (config.__retryCount || 0) + 1;
      await new Promise((r) => setTimeout(r, 400 * config.__retryCount));
      return api(config);
    }

    if (status === 401) {
      const currentPath = window.location.pathname;
      if (!currentPath.startsWith('/auth')) {
        localStorage.removeItem('nutriscan_token');
      }
    }

    return Promise.reject(error);
  }
);

export function validateImageFile(file) {
  if (!file) {
    return { valid: false, message: 'Please choose or capture a food image first.' };
  }
  if (file.type && !ALLOWED_IMAGE_TYPES.has(file.type.toLowerCase())) {
    return {
      valid: false,
      message: `Unsupported image format (${file.type}). Please upload a JPG, PNG, or WEBP photo.`,
    };
  }
  if (file.size > MAX_IMAGE_BYTES) {
    const mb = (file.size / (1024 * 1024)).toFixed(1);
    return {
      valid: false,
      message: `Image is ${mb} MB, which exceeds the 10 MB limit. Please choose a smaller photo.`,
    };
  }
  return { valid: true };
}

export async function startFoodAnalysisUpload(file, onUploadProgress) {
  const formData = new FormData();
  formData.append('file', file);
  return api.post('/api/food/analyze/start', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: (evt) => {
      if (evt.total && typeof onUploadProgress === 'function') {
        const pct = Math.min(100, Math.round((evt.loaded / evt.total) * 100));
        onUploadProgress(pct);
      }
    },
  });
}

export function classifyApiError(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) {
    return { type: 'unknown', title: 'Unexpected Error', message: fallback };
  }
  if (!error.response) {
    return {
      type: 'network',
      title: 'Connection Interrupted',
      message: 'Unable to reach the CalorieBuddy server. Please check your internet connection and retry.',
    };
  }
  const status = error.response.status;
  const detail = error.response.data?.detail;
  if (status === 401) {
    return {
      type: 'auth',
      title: 'Session Expired',
      message: 'Your session has expired. Please sign in again to continue.',
    };
  }
  if (status === 413) {
    return {
      type: 'file_size',
      title: 'Image Too Large',
      message: detail || 'This image exceeds the 10 MB limit. Please choose a smaller photo.',
    };
  }
  if (status === 400 || status === 422) {
    return {
      type: 'validation',
      title: 'Invalid Food Image',
      message: (typeof detail === 'string' && detail) || 'Please upload a clear JPG, PNG, or WEBP photo of your meal.',
    };
  }
  if (status === 429) {
    return {
      type: 'rate_limit',
      title: 'Too Many Requests',
      message: 'You are scanning very quickly. Please wait a few seconds and try again.',
    };
  }
  return {
    type: 'server',
    title: 'Analysis Unavailable',
    message: (typeof detail === 'string' && detail.trim()) || fallback,
  };
}

export function getFriendlyErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  return classifyApiError(error, fallback).message;
}

export function resolveMediaUrl(path) {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) {
    return path;
  }
  return `${API_BASE_URL}${path}`;
}

export default api;
