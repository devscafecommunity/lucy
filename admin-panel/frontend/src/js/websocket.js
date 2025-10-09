import { io } from 'socket.io-client';

// Gerenciador de WebSocket
class WebSocketManager {
    constructor(authManager, notificationManager) {
        this.authManager = authManager;
        this.notificationManager = notificationManager;
        this.socket = null;
        this.connected = false;
        this.reconnectAttempts = 0;
        this.maxReconnectAttempts = 5;
    }

    connect() {
        if (!this.authManager.isAuthenticated()) {
            console.warn('Tentativa de conectar WebSocket sem autenticação');
            return;
        }

        const token = this.authManager.token;
        
        this.socket = io('ws://localhost:3000', {
            auth: {
                token: token
            },
            transports: ['websocket', 'polling']
        });

        this.setupEventListeners();
    }

    setupEventListeners() {
        this.socket.on('connect', () => {
            console.log('WebSocket conectado');
            this.connected = true;
            this.reconnectAttempts = 0;
            this.updateConnectionStatus(true);
            this.notificationManager.show('Conectado ao servidor', 'success');
        });

        this.socket.on('disconnect', () => {
            console.log('WebSocket desconectado');
            this.connected = false;
            this.updateConnectionStatus(false);
            this.notificationManager.show('Desconectado do servidor', 'warning');
        });

        this.socket.on('connect_error', (error) => {
            console.error('Erro de conexão WebSocket:', error);
            this.connected = false;
            this.updateConnectionStatus(false);
            
            this.reconnectAttempts++;
            if (this.reconnectAttempts <= this.maxReconnectAttempts) {
                console.log(`Tentativa de reconexão ${this.reconnectAttempts}/${this.maxReconnectAttempts}`);
                setTimeout(() => {
                    this.socket.connect();
                }, 2000 * this.reconnectAttempts);
            } else {
                this.notificationManager.show('Falha na conexão com o servidor', 'error');
            }
        });

        // Eventos específicos do bot
        this.socket.on('bot-status', (data) => {
            this.updateBotStatus(data);
        });

        this.socket.on('command-response', (data) => {
            if (data.success) {
                this.notificationManager.show(data.message, 'success');
            } else {
                this.notificationManager.show(data.message || 'Erro no comando', 'error');
            }
        });

        this.socket.on('notification', (data) => {
            this.notificationManager.show(data.message, data.type || 'info');
        });
    }

    updateConnectionStatus(connected) {
        const statusElement = document.getElementById('connection-status');
        if (statusElement) {
            statusElement.className = `connection-status ${connected ? 'connected' : 'disconnected'}`;
            statusElement.innerHTML = `
                <i class="fas fa-circle"></i>
                <span>${connected ? 'Conectado' : 'Desconectado'}</span>
            `;
        }
    }

    updateBotStatus(data) {
        // Atualizar status na página overview
        const statusElement = document.getElementById('bot-status-text');
        if (statusElement) {
            statusElement.textContent = data.status === 'online' ? 'Online' : 'Offline';
        }

        // Atualizar uptime
        const uptimeElement = document.getElementById('bot-uptime');
        if (uptimeElement && data.uptime) {
            uptimeElement.textContent = this.formatUptime(data.uptime);
        }

        // Atualizar página de status específica
        const realTimeStatus = document.getElementById('real-time-status');
        if (realTimeStatus) {
            realTimeStatus.className = `status-indicator ${data.status}`;
            realTimeStatus.innerHTML = `
                <i class="fas fa-circle"></i>
                <span>${data.status === 'online' ? 'Online' : 'Offline'}</span>
            `;
        }

        // Atualizar dados específicos se disponíveis
        if (data.ping) {
            const pingElement = document.getElementById('bot-ping');
            if (pingElement) pingElement.textContent = data.ping;
        }

        if (data.memory) {
            const memoryElement = document.getElementById('bot-memory');
            if (memoryElement) memoryElement.textContent = data.memory;
        }

        if (data.cpu) {
            const cpuElement = document.getElementById('bot-cpu');
            if (cpuElement) cpuElement.textContent = data.cpu;
        }

        if (data.guilds) {
            const guildsElement = document.getElementById('bot-guilds');
            if (guildsElement) guildsElement.textContent = data.guilds;
        }
    }

    formatUptime(seconds) {
        const hours = Math.floor(seconds / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);
        const secs = seconds % 60;

        if (hours > 0) {
            return `${hours}h ${minutes}m`;
        } else if (minutes > 0) {
            return `${minutes}m ${secs}s`;
        } else {
            return `${secs}s`;
        }
    }

    sendCommand(command, data = {}) {
        if (this.connected && this.socket) {
            this.socket.emit('admin-command', { command, ...data });
        } else {
            this.notificationManager.show('Não conectado ao servidor', 'error');
        }
    }

    disconnect() {
        if (this.socket) {
            this.socket.disconnect();
            this.socket = null;
        }
        this.connected = false;
        this.updateConnectionStatus(false);
    }
}

export default WebSocketManager;