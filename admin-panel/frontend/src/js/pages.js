// Gerenciador de páginas
class PageManager {
    constructor(authManager, notificationManager) {
        this.authManager = authManager;
        this.notificationManager = notificationManager;
        this.currentPage = 'overview';
        this.setupEventListeners();
    }

    setupEventListeners() {
        // Menu lateral
        document.querySelectorAll('[data-page]').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const page = e.currentTarget.dataset.page;
                this.showPage(page);
            });
        });
    }

    showPage(pageName) {
        // Atualizar menu ativo
        document.querySelectorAll('[data-page]').forEach(link => {
            link.classList.remove('active');
        });
        
        const activeLink = document.querySelector(`[data-page="${pageName}"]`);
        if (activeLink) {
            activeLink.classList.add('active');
        }

        // Atualizar páginas
        document.querySelectorAll('.page').forEach(page => {
            page.classList.remove('active');
        });

        const targetPage = document.getElementById(`page-${pageName}`);
        if (targetPage) {
            targetPage.classList.add('active');
        }

        // Atualizar título
        const pageTitle = document.getElementById('page-title');
        if (pageTitle) {
            pageTitle.textContent = this.getPageTitle(pageName);
        }

        // Carregar dados da página se necessário
        this.loadPageData(pageName);

        this.currentPage = pageName;
    }

    getPageTitle(pageName) {
        const titles = {
            'overview': 'Visão Geral',
            'bot-status': 'Status do Bot',
            'commands': 'Comandos',
            'users': 'Usuários',
            'logs': 'Logs',
            'settings': 'Configurações'
        };
        
        return titles[pageName] || 'Painel Administrativo';
    }

    async loadPageData(pageName) {
        try {
            switch (pageName) {
                case 'overview':
                    await this.loadOverviewData();
                    break;
                case 'bot-status':
                    await this.loadBotStatusData();
                    break;
                case 'commands':
                    await this.loadCommandsData();
                    break;
                case 'users':
                    await this.loadUsersData();
                    break;
                case 'logs':
                    await this.loadLogsData();
                    break;
            }
        } catch (error) {
            console.error(`Erro ao carregar dados da página ${pageName}:`, error);
            this.notificationManager.error(`Erro ao carregar dados da página: ${error.message}`);
        }
    }

    async loadOverviewData() {
        try {
            const [statsResponse, statusResponse] = await Promise.all([
                fetch('/api/bot/stats', {
                    headers: this.authManager.getAuthHeaders()
                }),
                fetch('/api/bot/status', {
                    headers: this.authManager.getAuthHeaders()
                })
            ]);

            if (!statsResponse.ok || !statusResponse.ok) {
                throw new Error('Erro ao carregar dados do overview');
            }

            const stats = await statsResponse.json();
            const status = await statusResponse.json();

            // Atualizar elementos da interface
            this.updateElement('total-users', stats.users.total);
            this.updateElement('commands-today', stats.commands.today);
            this.updateElement('bot-status-text', status.status === 'online' ? 'Online' : 'Offline');
            this.updateElement('bot-uptime', status.uptime);

        } catch (error) {
            console.error('Erro ao carregar overview:', error);
        }
    }

    async loadBotStatusData() {
        try {
            const response = await fetch('/api/bot/status', {
                headers: this.authManager.getAuthHeaders()
            });

            if (!response.ok) {
                throw new Error('Erro ao carregar status do bot');
            }

            const status = await response.json();

            // Atualizar elementos de status
            this.updateElement('bot-ping', status.ping);
            this.updateElement('bot-memory', status.memory);
            this.updateElement('bot-cpu', status.cpu);
            this.updateElement('bot-guilds', status.guilds);

        } catch (error) {
            console.error('Erro ao carregar status do bot:', error);
        }
    }

    async loadCommandsData() {
        try {
            const response = await fetch('/api/commands', {
                headers: this.authManager.getAuthHeaders()
            });

            if (!response.ok) {
                throw new Error('Erro ao carregar comandos');
            }

            const commands = await response.json();
            const container = document.getElementById('commands-list');
            
            if (container) {
                container.innerHTML = commands.map(command => `
                    <div class="command-item">
                        <div>
                            <strong>${command.name}</strong>
                            <p>${command.description}</p>
                            <small>Categoria: ${command.category} | Usos: ${command.usage_count}</small>
                        </div>
                        <div>
                            <span class="badge ${command.enabled ? 'badge-success' : 'badge-danger'}">
                                ${command.enabled ? 'Ativo' : 'Inativo'}
                            </span>
                        </div>
                    </div>
                `).join('');
            }

        } catch (error) {
            console.error('Erro ao carregar comandos:', error);
        }
    }

    async loadUsersData() {
        try {
            const response = await fetch('/api/users', {
                headers: this.authManager.getAuthHeaders()
            });

            if (!response.ok) {
                throw new Error('Erro ao carregar usuários');
            }

            const users = await response.json();
            const container = document.getElementById('users-list');
            
            if (container) {
                container.innerHTML = users.map(user => `
                    <div class="user-item">
                        <div class="user-info">
                            <img src="${user.avatar}" alt="Avatar" style="width: 32px; height: 32px; border-radius: 50%; margin-right: 10px;">
                            <div>
                                <strong>${user.username}#${user.discriminator}</strong>
                                <p>Entrou em: ${new Date(user.joined_at).toLocaleDateString('pt-BR')}</p>
                                <small>Cargos: ${user.roles.join(', ')}</small>
                            </div>
                        </div>
                        <div>
                            <span class="badge badge-${user.status === 'online' ? 'success' : 'secondary'}">
                                ${user.status}
                            </span>
                        </div>
                    </div>
                `).join('');
            }

        } catch (error) {
            console.error('Erro ao carregar usuários:', error);
        }
    }

    async loadLogsData() {
        try {
            const response = await fetch('/api/logs', {
                headers: this.authManager.getAuthHeaders()
            });

            if (!response.ok) {
                throw new Error('Erro ao carregar logs');
            }

            const logs = await response.json();
            const container = document.getElementById('logs-list');
            
            if (container) {
                container.innerHTML = logs.map(log => `
                    <div class="log-item">
                        <div>
                            <span class="badge badge-${this.getLogLevelClass(log.level)}">${log.level.toUpperCase()}</span>
                            <strong>${log.source}</strong>
                            <p>${log.message}</p>
                        </div>
                        <div>
                            <small>${new Date(log.timestamp).toLocaleString('pt-BR')}</small>
                        </div>
                    </div>
                `).join('');
            }

        } catch (error) {
            console.error('Erro ao carregar logs:', error);
        }
    }

    getLogLevelClass(level) {
        const classes = {
            'error': 'danger',
            'warn': 'warning',
            'info': 'primary',
            'debug': 'secondary'
        };
        return classes[level] || 'secondary';
    }

    updateElement(id, value) {
        const element = document.getElementById(id);
        if (element) {
            element.textContent = value;
        }
    }
}

// Adicionar estilos para badges se não existirem
if (!document.querySelector('#badgeStyles')) {
    const style = document.createElement('style');
    style.id = 'badgeStyles';
    style.textContent = `
        .badge {
            display: inline-block;
            padding: 0.25rem 0.5rem;
            font-size: 0.75rem;
            font-weight: 600;
            border-radius: 0.375rem;
            text-transform: uppercase;
        }
        
        .badge-success {
            background-color: #d4edda;
            color: #155724;
        }
        
        .badge-danger {
            background-color: #f8d7da;
            color: #721c24;
        }
        
        .badge-warning {
            background-color: #fff3cd;
            color: #856404;
        }
        
        .badge-primary {
            background-color: #cce7ff;
            color: #004085;
        }
        
        .badge-secondary {
            background-color: #e2e3e5;
            color: #383d41;
        }
        
        .user-info {
            display: flex;
            align-items: center;
        }
        
        .user-item, .command-item, .log-item {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 1rem;
            margin-bottom: 0.5rem;
            border: 1px solid #dee2e6;
            border-radius: 8px;
            background: white;
        }
        
        .user-item:hover, .command-item:hover, .log-item:hover {
            background: #f8f9fa;
        }
    `;
    document.head.appendChild(style);
}

export default PageManager;