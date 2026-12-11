import Cookies from 'js-cookie';
import { jwtDecode } from 'jwt-decode';
import { apiClient } from './apiClient';

export interface DecodedToken {
  sub: string;
  email: string;
  role: 'SUPER' | 'ADMIN';
  exp: number;
}

export const authService = {
  async login(email: string, password: string) {
    const response = await apiClient.post('/auth/login', { email, password });
    const access_token  = response.data.accessToken;
    console.log(access_token)

    const decoded = jwtDecode<DecodedToken>(access_token);

    Cookies.set('token', access_token, { expires: 7, path: '/' });
    Cookies.set('user_role', decoded.role, { expires: 7, path: '/' });

    localStorage.setItem('token', access_token);
    localStorage.setItem('user', JSON.stringify(decoded));

    return decoded;
  },

  logout() {
    Cookies.remove('token');
    Cookies.remove('user_role');
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/login';
  },

  getUser(): DecodedToken | null {
    if (typeof window === 'undefined') return null;
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  }
};
