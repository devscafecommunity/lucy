// Gerenciador de notificações
class NotificationManager {
    constructor() {
        this.container = document.getElementById('notifications');
        this.notifications = [];
    }

    show(message, type = 'info', duration = 5000) {
        const notification = this.create(message, type);
        this.container.appendChild(notification);
        this.notifications.push(notification);

        // Auto remove após duração especificada
        setTimeout(() => {
            this.remove(notification);
        }, duration);

        return notification;
    }

    create(message, type) {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        
        notification.innerHTML = `
            <div class="notification-content">
                <div class="notification-message">${message}</div>
                <button class="notification-close" onclick="this.parentElement.parentElement.remove()">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        `;

        // Adicionar estilos específicos se não existirem
        if (!document.querySelector('.notification-content')) {
            const style = document.createElement('style');
            style.textContent = `
                .notification-content {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                }
                
                .notification-close {
                    background: none;
                    border: none;
                    color: #666;
                    cursor: pointer;
                    padding: 0;
                    margin-left: 1rem;
                }
                
                .notification-close:hover {
                    color: #333;
                }
            `;
            document.head.appendChild(style);
        }

        return notification;
    }

    remove(notification) {
        if (notification && notification.parentElement) {
            notification.style.animation = 'slideOut 0.3s ease-in forwards';
            setTimeout(() => {
                if (notification.parentElement) {
                    notification.parentElement.removeChild(notification);
                }
                const index = this.notifications.indexOf(notification);
                if (index > -1) {
                    this.notifications.splice(index, 1);
                }
            }, 300);
        }
    }

    clear() {
        this.notifications.forEach(notification => {
            this.remove(notification);
        });
    }

    success(message, duration = 5000) {
        return this.show(message, 'success', duration);
    }

    error(message, duration = 8000) {
        return this.show(message, 'error', duration);
    }

    warning(message, duration = 6000) {
        return this.show(message, 'warning', duration);
    }

    info(message, duration = 5000) {
        return this.show(message, 'info', duration);
    }
}

// Adicionar animação de saída se não existir
if (!document.querySelector('#slideOutAnimation')) {
    const style = document.createElement('style');
    style.id = 'slideOutAnimation';
    style.textContent = `
        @keyframes slideOut {
            from {
                transform: translateX(0);
                opacity: 1;
            }
            to {
                transform: translateX(100%);
                opacity: 0;
            }
        }
    `;
    document.head.appendChild(style);
}

export default NotificationManager;