const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

app.use(cors());
app.use(express.json());

// Store connected users
const connectedUsers = new Map();

io.on('connection', (socket) => {
  console.log('A user connected:', socket.id);

  // Handle user joining
  socket.on('join', (data) => {
    const username = data.username;
    connectedUsers.set(socket.id, username);
    
    console.log(`${username} joined the chat`);
    
    // Broadcast to all clients that a user joined
    socket.broadcast.emit('userJoined', { username });
    
    // Send welcome message to the user
    socket.emit('message', {
      id: Date.now().toString(),
      type: 'system',
      content: `Welcome to the chat, ${username}!`,
      timestamp: new Date().toLocaleTimeString()
    });
  });

  // Handle incoming messages
  socket.on('message', (message) => {
    console.log('Message received:', message);
    
    // Broadcast the message to all connected clients
    io.emit('message', message);
  });

  // Handle disconnection
  socket.on('disconnect', () => {
    const username = connectedUsers.get(socket.id);
    if (username) {
      console.log(`${username} disconnected`);
      
      // Broadcast to all clients that a user left
      socket.broadcast.emit('userLeft', { username });
      
      // Remove user from connected users
      connectedUsers.delete(socket.id);
    }
  });
});

const PORT = process.env.PORT || 3001;

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
