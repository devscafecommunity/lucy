// Gerenciador de autenticação
class AuthManager {
    constructor() {
        this.token = localStorage.getItem('admin_token');
        this.user = null;
    }

    async login(username, password) {
        try {
            const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ username, password }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Erro no login');
            }

            this.token = data.token;
            this.user = data.user;
            localStorage.setItem('admin_token', this.token);

            return data;
        } catch (error) {
            console.error('Erro no login:', error);
            throw error;
        }
    }

    async logout() {
        try {
            if (this.token) {
                await fetch('/api/auth/logout', {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${this.token}`,
                    },
                });
            }
        } catch (error) {
            console.error('Erro no logout:', error);
        } finally {
            this.token = null;
            this.user = null;
            localStorage.removeItem('admin_token');
        }
    }

    async verifyToken() {
        if (!this.token) return false;

        try {
            const response = await fetch('/api/auth/me', {
                headers: {
                    'Authorization': `Bearer ${this.token}`,
                },
            });

            if (!response.ok) {
                throw new Error('Token inválido');
            }

            const data = await response.json();
            this.user = data.user;
            return true;
        } catch (error) {
            console.error('Erro na verificação do token:', error);
            this.logout();
            return false;
        }
    }

    isAuthenticated() {
        return !!this.token;
    }

    getAuthHeaders() {
        return {
            'Authorization': `Bearer ${this.token}`,
            'Content-Type': 'application/json',
        };
    }
}

export default AuthManager;