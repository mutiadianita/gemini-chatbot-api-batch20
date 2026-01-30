document.addEventListener('DOMContentLoaded', () => {
    // --- Element Selections ---
    const chatForm = document.getElementById('chat-form');
    const userInput = document.getElementById('user-input');
    const chatBox = document.getElementById('chat-box');
    const themeCheckbox = document.getElementById('theme-checkbox');

    // --- State Management ---
    const conversation = [];

    // --- Theme Switcher Logic ---
    const currentTheme = localStorage.getItem('theme');

    if (currentTheme) {
        document.body.classList.add(currentTheme);
        if (currentTheme === 'dark-mode') {
            themeCheckbox.checked = true;
        }
    }

    themeCheckbox.addEventListener('change', () => {
        if (themeCheckbox.checked) {
            document.body.classList.add('dark-mode');
            localStorage.setItem('theme', 'dark-mode');
        } else {
            document.body.classList.remove('dark-mode');
            localStorage.setItem('theme', 'light');
        }
    });

    // --- Helper Functions ---

    /**
     * Formats the raw text response from the bot into safe HTML.
     * @param {string} text - The raw text from the API.
     * @returns {string} The formatted HTML string.
     */
    const formatBotResponse = (text) => {
        const tempDiv = document.createElement('div');
        tempDiv.textContent = text;
        let safeText = tempDiv.innerHTML;

        safeText = safeText.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        safeText = safeText.replace(/---/g, '<hr>');

        const lines = safeText.split(/\n/);
        let html = '';
        let inList = false;

        lines.forEach(line => {
            line = line.trim();
            if (line.startsWith('* ')) {
                const listItem = '<li>' + line.substring(2) + '</li>';
                if (!inList) {
                    html += '<ul>' + listItem;
                    inList = true;
                } else {
                    html += listItem;
                }
            } else {
                if (inList) {
                    html += '</ul>';
                    inList = false;
                }
                if (line) {
                    html += '<p>' + line + '</p>';
                }
            }
        });

        if (inList) {
            html += '</ul>';
        }

        return html.replace(/<p><hr><\/p>/g, '<hr>');
    };

    /**
     * Adds a message to the chat box UI.
     * @param {string} role - The sender's role ('user' or 'bot').
     * @param {string} text - The message content.
     * @returns {HTMLElement} The new message element.
     */
    const addMessageToChatBox = (role, text) => {
        const messageElement = document.createElement('div');
        messageElement.classList.add('chat-message', `${role}-message`);

        if (role === 'bot' || role === 'model') {
            messageElement.innerHTML = formatBotResponse(text);
        } else {
            messageElement.textContent = text;
        }

        chatBox.appendChild(messageElement);
        chatBox.scrollTop = chatBox.scrollHeight;
        return messageElement;
    };

    // --- Main Chat Logic ---
    chatForm.addEventListener('submit', async (event) => {
        event.preventDefault();

        const userText = userInput.value.trim();
        if (!userText) {
            return;
        }

        addMessageToChatBox('user', userText);
        conversation.push({ role: 'user', text: userText });

        userInput.value = '';

        const thinkingMessage = addMessageToChatBox('bot', 'Thinking...');

        try {
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ conversation }),
            });

            if (!response.ok) {
                throw new Error('Failed to get response from server.');
            }

            const data = await response.json();

            if (data.result) {
                thinkingMessage.innerHTML = formatBotResponse(data.result);
                conversation.push({ role: 'model', text: data.result });
            } else {
                thinkingMessage.textContent = 'Sorry, no response received.';
            }
        } catch (error) {
            console.error('Chat Error:', error);
            thinkingMessage.textContent = error.message;
        }
    });
});