/**
 * Ollama 聊天机器人 - 前端JavaScript
 * 实现聊天功能、WebSocket通信、本地存储和用户交互
 */

class ChatBot {
    constructor() {
        this.websocket = null;
        this.messages = [];
        this.isConnected = false;
        this.currentMessageId = null;
        this.storageKey = 'ollama_chat_history';
        
        this.init();
    }
    
    /**
     * 初始化应用
     */
    init() {
        this.setupElements();
        this.setupEventListeners();
        this.loadChatHistory();
        this.connectWebSocket();
        this.updateWelcomeTime();
        
        // 定期检查WebSocket连接
        setInterval(() => {
            if (!this.isConnected) {
                this.connectWebSocket();
            }
        }, 5000);
    }
    
    /**
     * 设置DOM元素引用
     */
    setupElements() {
        this.chatHistory = document.getElementById('chatHistory');
        this.messageInput = document.getElementById('messageInput');
        this.sendButton = document.getElementById('sendButton');
        this.charCount = document.getElementById('charCount');
        this.statusIndicator = document.getElementById('statusIndicator');
        this.clearHistoryBtn = document.getElementById('clearHistory');
        this.welcomeTime = document.getElementById('welcomeTime');
    }
    
    /**
     * 设置事件监听器
     */
    setupEventListeners() {
        // 发送按钮点击
        this.sendButton.addEventListener('click', () => this.sendMessage());
        
        // 输入框事件
        this.messageInput.addEventListener('input', () => this.handleInputChange());
        this.messageInput.addEventListener('keydown', (e) => this.handleKeyDown(e));
        
        // 自动调整输入框高度
        this.messageInput.addEventListener('input', () => this.adjustTextareaHeight());
        
        // 快捷问题按钮
        document.querySelectorAll('.quick-question').forEach(btn => {
            btn.addEventListener('click', (e) => this.handleQuickQuestion(e));
        });
        
        // 清空历史按钮
        this.clearHistoryBtn.addEventListener('click', () => this.clearChatHistory());
    }
    
    /**
     * 连接WebSocket
     */
    connectWebSocket() {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const wsUrl = `${protocol}//${window.location.host}/ws/chat`;
        
        try {
            this.websocket = new WebSocket(wsUrl);
            
            this.websocket.onopen = () => {
                console.log('WebSocket连接已建立');
                this.isConnected = true;
                this.updateStatus('connected');
            };
            
            this.websocket.onmessage = (event) => {
                this.handleWebSocketMessage(event);
            };
            
            this.websocket.onclose = () => {
                console.log('WebSocket连接已关闭');
                this.isConnected = false;
                this.updateStatus('disconnected');
            };
            
            this.websocket.onerror = (error) => {
                console.error('WebSocket错误:', error);
                this.updateStatus('error');
            };
        } catch (error) {
            console.error('WebSocket连接失败:', error);
            this.updateStatus('error');
        }
    }
    
    /**
     * 更新连接状态显示
     */
    updateStatus(status) {
        const statusText = this.statusIndicator.querySelector('span:last-child');
        const statusDot = this.statusIndicator.querySelector('div');
        
        switch (status) {
            case 'connected':
                this.statusIndicator.className = 'inline-flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 rounded-full text-sm font-medium';
                statusText.textContent = '服务正常';
                statusDot.className = 'w-2 h-2 bg-green-500 rounded-full animate-pulse';
                break;
            case 'disconnected':
                this.statusIndicator.className = 'inline-flex items-center gap-2 px-4 py-2 bg-yellow-100 text-yellow-700 rounded-full text-sm font-medium';
                statusText.textContent = '连接断开，正在重连...';
                statusDot.className = 'w-2 h-2 bg-yellow-500 rounded-full';
                break;
            case 'error':
                this.statusIndicator.className = 'inline-flex items-center gap-2 px-4 py-2 bg-red-100 text-red-700 rounded-full text-sm font-medium';
                statusText.textContent = '连接错误';
                statusDot.className = 'w-2 h-2 bg-red-500 rounded-full';
                break;
        }
    }
    
    /**
     * 处理WebSocket消息
     */
    handleWebSocketMessage(event) {
        const data = JSON.parse(event.data);
        
        switch (data.type) {
            case 'typing':
                this.showTypingIndicator(data.id);
                break;
            case 'stream':
                this.updateStreamingMessage(data.id, data.content);
                break;
            case 'complete':
                this.completeStreamingMessage(data.id, data.content, data.timestamp);
                break;
            case 'error':
                this.showError(data.error, data.id);
                break;
        }
    }
    
    /**
     * 发送消息
     */
    sendMessage() {
        const message = this.messageInput.value.trim();
        
        if (!message || !this.isConnected) {
            return;
        }
        
        // 生成消息ID
        const messageId = this.generateMessageId();
        this.currentMessageId = messageId;
        
        // 添加用户消息到界面
        this.addMessage('user', message, new Date().toISOString(), messageId);
        
        // 保存到本地存储
        this.saveMessageToHistory('user', message, new Date().toISOString());
        
        // 清空输入框
        this.messageInput.value = '';
        this.adjustTextareaHeight();
        this.updateCharCount();
        this.updateSendButtonState();
        
        // 滚动到底部
        this.scrollToBottom();
        
        // 通过WebSocket发送消息
        const messageData = {
            id: messageId,
            message: message,
            model: 'llama3.1:latest'
        };
        
        this.websocket.send(JSON.stringify(messageData));
    }
    
    /**
     * 处理输入框变化
     */
    handleInputChange() {
        this.updateCharCount();
        this.updateSendButtonState();
    }
    
    /**
     * 处理键盘事件
     */
    handleKeyDown(e) {
        // Enter键发送消息（Shift+Enter换行）
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            this.sendMessage();
        }
    }
    
    /**
     * 处理快捷问题
     */
    handleQuickQuestion(e) {
        const button = e.target.closest('.quick-question');
        const question = button.textContent.trim();
        this.messageInput.value = question;
        this.adjustTextareaHeight();
        this.updateCharCount();
        this.updateSendButtonState();
        this.messageInput.focus();
    }
    
    /**
     * 更新字符计数
     */
    updateCharCount() {
        const count = this.messageInput.value.length;
        this.charCount.textContent = count;
        
        // 根据字符数改变颜色
        if (count > 1800) {
            this.charCount.className = 'text-red-500';
        } else if (count > 1500) {
            this.charCount.className = 'text-yellow-500';
        } else {
            this.charCount.className = 'text-gray-400';
        }
    }
    
    /**
     * 更新发送按钮状态
     */
    updateSendButtonState() {
        const hasContent = this.messageInput.value.trim().length > 0;
        const isConnected = this.isConnected;
        
        this.sendButton.disabled = !hasContent || !isConnected;
        
        if (this.sendButton.disabled) {
            this.sendButton.className = 'px-6 py-3 bg-gray-300 text-gray-500 rounded-xl font-medium cursor-not-allowed';
        } else {
            this.sendButton.className = 'px-6 py-3 bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-xl font-medium hover:from-blue-600 hover:to-indigo-700 transition-all duration-200 transform hover:scale-105 active:scale-95 shadow-lg hover:shadow-xl';
        }
    }
    
    /**
     * 调整文本框高度
     */
    adjustTextareaHeight() {
        this.messageInput.style.height = 'auto';
        this.messageInput.style.height = Math.min(this.messageInput.scrollHeight, 200) + 'px';
    }
    
    /**
     * 生成消息ID
     */
    generateMessageId() {
        return `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }
    
    /**
     * 添加消息到界面
     */
    addMessage(role, content, timestamp, messageId = null) {
        const messageDiv = document.createElement('div');
        messageDiv.className = 'message-enter';
        messageDiv.dataset.messageId = messageId || this.generateMessageId();
        
        const timeString = this.formatTime(timestamp);
        
        if (role === 'user') {
            messageDiv.innerHTML = `
                <div class="flex items-start gap-3 justify-end">
                    <div class="message-bubble bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-2xl rounded-tr-none px-4 py-3 shadow-sm">
                        <p class="whitespace-pre-wrap">${this.escapeHtml(content)}</p>
                        <span class="text-xs text-blue-200 mt-2 block text-right">
                            <i class="far fa-clock mr-1"></i>
                            ${timeString}
                        </span>
                    </div>
                    <div class="w-8 h-8 bg-gradient-to-br from-purple-500 to-pink-600 rounded-full flex items-center justify-center flex-shrink-0">
                        <i class="fas fa-user text-white text-xs"></i>
                    </div>
                </div>
            `;
        } else {
            messageDiv.innerHTML = `
                <div class="flex items-start gap-3">
                    <div class="w-8 h-8 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center flex-shrink-0">
                        <i class="fas fa-robot text-white text-xs"></i>
                    </div>
                    <div class="message-bubble bg-white rounded-2xl rounded-tl-none px-4 py-3 shadow-sm">
                        <p class="text-gray-700 whitespace-pre-wrap">${this.escapeHtml(content)}</p>
                        <span class="text-xs text-gray-500 mt-2 block">
                            <i class="far fa-clock mr-1"></i>
                            ${timeString}
                        </span>
                    </div>
                </div>
            `;
        }
        
        this.chatHistory.appendChild(messageDiv);
        this.scrollToBottom();
    }
    
    /**
     * 显示打字指示器
     */
    showTypingIndicator(messageId) {
        // 移除之前的打字指示器
        this.removeTypingIndicator();
        
        const typingDiv = document.createElement('div');
        typingDiv.className = 'typing-indicator-container message-enter';
        typingDiv.dataset.messageId = messageId;
        
        typingDiv.innerHTML = `
            <div class="flex items-start gap-3">
                <div class="w-8 h-8 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center flex-shrink-0">
                    <i class="fas fa-robot text-white text-xs"></i>
                </div>
                <div class="bg-white rounded-2xl rounded-tl-none px-4 py-3 shadow-sm">
                    <div class="typing-indicator">
                        <span></span>
                        <span></span>
                        <span></span>
                    </div>
                </div>
            </div>
        `;
        
        this.chatHistory.appendChild(typingDiv);
        this.scrollToBottom();
    }
    
    /**
     * 移除打字指示器
     */
    removeTypingIndicator() {
        const indicator = this.chatHistory.querySelector('.typing-indicator-container');
        if (indicator) {
            indicator.remove();
        }
    }
    
    /**
     * 更新流式消息
     */
    updateStreamingMessage(messageId, content) {
        // 移除打字指示器
        this.removeTypingIndicator();
        
        // 查找现有的消息元素
        let messageElement = this.chatHistory.querySelector(`[data-message-id="${messageId}"]`);
        
        if (!messageElement) {
            // 如果消息元素不存在，创建一个新的
            messageElement = document.createElement('div');
            messageElement.className = 'message-enter';
            messageElement.dataset.messageId = messageId;
            this.chatHistory.appendChild(messageElement);
        }
        
        const timeString = this.formatTime(new Date().toISOString());
        
        messageElement.innerHTML = `
            <div class="flex items-start gap-3">
                <div class="w-8 h-8 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center flex-shrink-0">
                    <i class="fas fa-robot text-white text-xs"></i>
                </div>
                <div class="message-bubble bg-white rounded-2xl rounded-tl-none px-4 py-3 shadow-sm">
                    <p class="text-gray-700 whitespace-pre-wrap">${this.escapeHtml(content)}</p>
                    <span class="text-xs text-gray-500 mt-2 block">
                        <i class="far fa-clock mr-1"></i>
                        ${timeString}
                    </span>
                </div>
            </div>
        `;
        
        this.scrollToBottom();
    }
    
    /**
     * 完成流式消息
     */
    completeStreamingMessage(messageId, content, timestamp) {
        this.removeTypingIndicator();
        this.saveMessageToHistory('assistant', content, timestamp);
    }
    
    /**
     * 显示错误消息
     */
    showError(error, messageId = null) {
        this.removeTypingIndicator();
        
        const errorDiv = document.createElement('div');
        errorDiv.className = 'message-enter';
        errorDiv.dataset.messageId = messageId || this.generateMessageId();
        
        errorDiv.innerHTML = `
            <div class="flex items-start gap-3">
                <div class="w-8 h-8 bg-gradient-to-br from-red-500 to-pink-600 rounded-full flex items-center justify-center flex-shrink-0">
                    <i class="fas fa-exclamation-triangle text-white text-xs"></i>
                </div>
                <div class="message-bubble bg-red-50 border border-red-200 rounded-2xl rounded-tl-none px-4 py-3">
                    <p class="text-red-700">${this.escapeHtml(error)}</p>
                    <span class="text-xs text-red-500 mt-2 block">
                        <i class="far fa-clock mr-1"></i>
                        ${this.formatTime(new Date().toISOString())}
                    </span>
                </div>
            </div>
        `;
        
        this.chatHistory.appendChild(errorDiv);
        this.scrollToBottom();
    }
    
    /**
     * 保存消息到历史记录
     */
    saveMessageToHistory(role, content, timestamp) {
        const message = {
            id: this.generateMessageId(),
            role: role,
            content: content,
            timestamp: timestamp
        };
        
        this.messages.push(message);
        
        // 限制历史记录数量
        if (this.messages.length > 100) {
            this.messages = this.messages.slice(-100);
        }
        
        // 保存到localStorage
        try {
            localStorage.setItem(this.storageKey, JSON.stringify(this.messages));
        } catch (error) {
            console.error('保存聊天历史失败:', error);
        }
    }
    
    /**
     * 加载聊天历史
     */
    loadChatHistory() {
        try {
            const saved = localStorage.getItem(this.storageKey);
            if (saved) {
                this.messages = JSON.parse(saved);
                
                // 清空当前聊天历史（保留欢迎消息）
                const welcomeMessage = this.chatHistory.firstElementChild;
                this.chatHistory.innerHTML = '';
                this.chatHistory.appendChild(welcomeMessage);
                
                // 加载历史消息
                this.messages.forEach(message => {
                    this.addMessage(message.role, message.content, message.timestamp, message.id);
                });
            }
        } catch (error) {
            console.error('加载聊天历史失败:', error);
            this.messages = [];
        }
    }
    
    /**
     * 清空聊天历史
     */
    clearChatHistory() {
        if (confirm('确定要清空所有聊天历史吗？此操作不可恢复。')) {
            this.messages = [];
            localStorage.removeItem(this.storageKey);
            
            // 保留欢迎消息
            const welcomeMessage = this.chatHistory.firstElementChild;
            this.chatHistory.innerHTML = '';
            this.chatHistory.appendChild(welcomeMessage);
        }
    }
    
    /**
     * 滚动到底部
     */
    scrollToBottom() {
        setTimeout(() => {
            this.chatHistory.scrollTop = this.chatHistory.scrollHeight;
        }, 100);
    }
    
    /**
     * 格式化时间
     */
    formatTime(timestamp) {
        const date = new Date(timestamp);
        const now = new Date();
        const diff = now - date;
        
        // 如果是今天，显示时间
        if (diff < 24 * 60 * 60 * 1000 && date.toDateString() === now.toDateString()) {
            return date.toLocaleTimeString('zh-CN', {
                hour: '2-digit',
                minute: '2-digit'
            });
        } else {
            // 否则显示日期和时间
            return date.toLocaleString('zh-CN', {
                month: '2-digit',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit'
            });
        }
    }
    
    /**
     * 更新欢迎时间
     */
    updateWelcomeTime() {
        this.welcomeTime.textContent = this.formatTime(new Date().toISOString());
    }
    
    /**
     * HTML转义
     */
    escapeHtml(text) {
        const map = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        };
        
        return text.replace(/[&<>"']/g, m => map[m]);
    }
}

// 页面加载完成后初始化聊天机器人
document.addEventListener('DOMContentLoaded', () => {
    new ChatBot();
});
