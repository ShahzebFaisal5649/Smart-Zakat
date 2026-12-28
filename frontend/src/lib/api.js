import axios from 'axios';

// Empty in development, where Vite proxies /api to the backend.
export const API = import.meta.env.VITE_API_URL || '';

export const getUser = () => {
  try {
    return JSON.parse(localStorage.getItem('user'));
  } catch {
    return null;
  }
};

export const authConfig = () => ({ headers: { Authorization: `Bearer ${getUser()?.token || ''}` } });

export const formatPKR = (value) => `PKR ${Number(value || 0).toLocaleString('en-US')}`;

export const formatDate = (value) =>
  new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

const saveBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export async function downloadPdf(path, filename, config) {
  const res = await axios.get(`${API}${path}`, { ...config, responseType: 'blob' });
  saveBlob(res.data, filename);
}

// Private documents need the Authorization header, so they cannot be plain links.
export async function openPrivateFile(path) {
  const res = await axios.get(`${API}${path}`, { ...authConfig(), responseType: 'blob' });
  const url = URL.createObjectURL(res.data);
  window.open(url, '_blank', 'noopener');
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

// An expired or deleted session sends the user back to the login page.
axios.interceptors.response.use(undefined, (error) => {
  if (error.response?.status === 401 && error.config?.headers?.Authorization) {
    localStorage.removeItem('user');
    window.location.assign('/login');
  }
  return Promise.reject(error);
});
