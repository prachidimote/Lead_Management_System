import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api';

const axiosClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    Accept: 'application/json',
  },
});

axiosClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('lms_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    if (status === 401 && !error.config?.url?.includes('/auth/login')) {
      localStorage.removeItem('lms_token');
      localStorage.removeItem('lms_user');
      window.dispatchEvent(new Event('lms:unauthorized'));
    }
    return Promise.reject(error);
  }
);

export function extractApiError(error, fallback = 'Something went wrong. Please try again.') {
  const data = error?.response?.data;
  return {
    message: data?.message || error?.message || fallback,
    fieldErrors: data?.errors || {},
    status: error?.response?.status || 0,
  };
}

export default axiosClient;
