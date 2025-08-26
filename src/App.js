import React, { useState, useEffect, useRef } from 'react';
import io from 'socket.io-client';
import { v4 as uuidv4 } from 'uuid';
import './App.css';

const socket = io('http://localhost:3001', {
  transports: ['websocket']
});

function App() {
  const [messages, setMessages] = useState([]);
  const [messageInput, setMessageInput] = useState('');
  const [username, setUsername] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const [showUsernameModal, setShowUsernameModal] = useState(true);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    socket.on('connect', () => {
      setIsConnected(true);
      console.log('Connected to server');
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
      console.log('Disconnected from server');
    });

    socket.on('message', (message) => {
      setMessages(prev => [...prev, message]);
    });

    socket.on('userJoined', (data) => {
      setMessages(prev => [...prev, {
        id: uuidv4(),
        type: 'system',
        content: `${data.username} joined the chat`,
        timestamp: new Date().toLocaleTimeString()
      }]);
    });

    socket.on('userLeft', (data) => {
      setMessages(prev => [...prev, {
        id: uuidv4(),
        type: 'system',
        content: `${data.username} left the chat`,
        timestamp: new Date().toLocaleTimeString()
      }]);
    });

    return () => {
      socket.off('connect');
      socket.off('disconnect');
      socket.off('message');
      socket.off('userJoined');
      socket.off('userLeft');
    };
  }, []);

  const handleUsernameSubmit = (e) => {
    e.preventDefault();
    if (username.trim()) {
      setShowUsernameModal(false);
      socket.emit('join', { username: username.trim() });
    }
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (messageInput.trim() && username) {
      const message = {
        id: uuidv4(),
        content: messageInput.trim(),
        username: username,
        timestamp: new Date().toLocaleTimeString(),
        type: 'user'
      };
      
      socket.emit('message', message);
      setMessageInput('');
    }
  };

  const formatTime = (timestamp) => {
    return timestamp;
  };

  if (showUsernameModal) {
    return (
      <div className="username-modal">
        <div className="modal-content">
          <h2>Welcome to ChatApp</h2>
          <p>Enter your username to start chatting</p>
          <form onSubmit={handleUsernameSubmit}>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter your username"
              maxLength={20}
              required
            />
            <button type="submit">Join Chat</button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="chat-app">
      <div className="chat-header">
        <h1>💬 ChatApp</h1>
        <div className="connection-status">
          <span className={`status-dot ${isConnected ? 'connected' : 'disconnected'}`}></span>
          {isConnected ? 'Connected' : 'Disconnected'}
        </div>
      </div>

      <div className="chat-messages">
        {messages.map((message) => (
          <div key={message.id} className={`message ${message.type}`}>
            {message.type === 'user' ? (
              <div className="message-content">
                <div className="message-header">
                  <span className="username">{message.username}</span>
                  <span className="timestamp">{formatTime(message.timestamp)}</span>
                </div>
                <div className="message-text">{message.content}</div>
              </div>
            ) : (
              <div className="system-message">
                <span>{message.content}</span>
                <span className="timestamp">{formatTime(message.timestamp)}</span>
              </div>
            )}
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      <form className="message-input-form" onSubmit={handleSendMessage}>
        <input
          type="text"
          value={messageInput}
          onChange={(e) => setMessageInput(e.target.value)}
          placeholder="Type your message..."
          maxLength={500}
          disabled={!isConnected}
        />
        <button type="submit" disabled={!isConnected || !messageInput.trim()}>
          Send
        </button>
      </form>
    </div>
  );
}

export default App;
