import AuthManager from './auth.js';
import WebSocketManager from './websocket.js';
import NotificationManager from './notifications.js';
import PageManager from './pages.js';

// Classe principal da aplicação
class AdminPanelApp {
    constructor() {
        this.authManager = new AuthManager();
        this.notificationManager = new NotificationManager();
        this.webSocketManager = new WebSocketManager(this.authManager, this.notificationManager);
        this.pageManager = new PageManager(this.authManager, this.notificationManager);
        
        this.init();
    }

    async init() {
        console.log('Inicializando painel administrativo...');
        
        // Mostrar loading
        this.showLoading();
        
        // Verificar autenticação
        const isAuthenticated = await this.authManager.verifyToken();
        
        if (isAuthenticated) {
            console.log('Usuário autenticado, mostrando dashboard');
            await this.showDashboard();
        } else {
            console.log('Usuário não autenticado, mostrando login');
            this.showLogin();
        }
        
        this.hideLoading();
    }

    showLoading() {
        document.getElementById('loading-screen').classList.remove('hidden');
        document.getElementById('login-screen').classList.add('hidden');
        document.getElementById('dashboard').classList.add('hidden');
    }

    hideLoading() {
        document.getElementById('loading-screen').classList.add('hidden');
    }

    showLogin() {
        document.getElementById('login-screen').classList.remove('hidden');
        document.getElementById('dashboard').classList.add('hidden');
        
        this.setupLoginForm();
    }

    async showDashboard() {
        document.getElementById('login-screen').classList.add('hidden');
        document.getElementById('dashboard').classList.remove('hidden');
        
        // Atualizar info do usuário
        const usernameDisplay = document.getElementById('username-display');
        if (usernameDisplay && this.authManager.user) {
            usernameDisplay.textContent = this.authManager.user.username;
        }
        
        // Conectar WebSocket
        this.webSocketManager.connect();
        
        // Carregar dados iniciais
        await this.pageManager.loadPageData('overview');
        
        this.setupDashboardEvents();
    }

    setupLoginForm() {
        const loginForm = document.getElementById('login-form');
        const errorDiv = document.getElementById('login-error');
        
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const username = document.getElementById('username').value;
            const password = document.getElementById('password').value;
            
            if (!username || !password) {
                this.showLoginError('Por favor, preencha todos os campos');
                return;
            }
            
            try {
                errorDiv.classList.add('hidden');
                
                // Desabilitar botão durante login
                const submitBtn = loginForm.querySelector('button[type="submit"]');
                submitBtn.disabled = true;
                submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Entrando...';
                
                await this.authManager.login(username, password);
                
                this.notificationManager.success('Login realizado com sucesso!');
                await this.showDashboard();
                
            } catch (error) {
                this.showLoginError(error.message);
            } finally {
                const submitBtn = loginForm.querySelector('button[type="submit"]');
                submitBtn.disabled = false;
                submitBtn.innerHTML = '<i class="fas fa-sign-in-alt"></i> Entrar';
            }
        });
    }

    showLoginError(message) {
        const errorDiv = document.getElementById('login-error');
        errorDiv.textContent = message;
        errorDiv.classList.remove('hidden');
    }

    setupDashboardEvents() {
        // Logout
        const logoutBtn = document.getElementById('logout-btn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', async () => {
                try {
                    await this.authManager.logout();
                    this.webSocketManager.disconnect();
                    this.showLogin();
                    this.notificationManager.info('Logout realizado com sucesso');
                } catch (error) {
                    console.error('Erro no logout:', error);
                    this.notificationManager.error('Erro ao fazer logout');
                }
            });
        }

        // Refresh automático dos dados a cada 30 segundos
        setInterval(() => {
            if (this.authManager.isAuthenticated() && this.webSocketManager.connected) {
                this.pageManager.loadPageData(this.pageManager.currentPage);
            }
        }, 30000);
    }

    // Método para ser chamado externamente se necessário
    reconnectWebSocket() {
        if (this.authManager.isAuthenticated()) {
            this.webSocketManager.disconnect();
            setTimeout(() => {
                this.webSocketManager.connect();
            }, 1000);
        }
    }
}

// Aguardar carregamento do DOM
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM carregado, iniciando aplicação...');
    
    // Criar instância global da aplicação
    window.adminApp = new AdminPanelApp();
});

// Gerenciar erros globais
window.addEventListener('error', (event) => {
    console.error('Erro global capturado:', event.error);
    if (window.adminApp && window.adminApp.notificationManager) {
        window.adminApp.notificationManager.error('Erro inesperado na aplicação');
    }
});

// Gerenciar conexão offline/online
window.addEventListener('online', () => {
    console.log('Conexão restaurada');
    if (window.adminApp && window.adminApp.notificationManager) {
        window.adminApp.notificationManager.success('Conexão com a internet restaurada');
        window.adminApp.reconnectWebSocket();
    }
});

window.addEventListener('offline', () => {
    console.log('Conexão perdida');
    if (window.adminApp && window.adminApp.notificationManager) {
        window.adminApp.notificationManager.warning('Conexão com a internet perdida');
    }
});

export default AdminPanelApp;