import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';

const PORT = 3001;

// En módulos ES no existe __dirname, así que lo calculamos
const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Historia 1: servidor HTTP que entrega index.html
const server = http.createServer((req, res) => {
  fs.readFile(path.join(__dirname, 'public', 'index.html'), (err, data) => {
    if (err) {
      res.writeHead(500, { 'Content-Type': 'text/plain' });
      res.end('Error al cargar index.html');
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(data);
  });
});

// Historia 2: servidor WebSocket montado sobre el HTTP
const wss = new WebSocketServer({ server });

// Envía un objeto a todos los clientes conectados
function broadcast(data) {
  const message = JSON.stringify(data);
  for (const client of wss.clients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  }
}

// Historia 3: cada conexión nueva
wss.on('connection', (socket, req) => {
  // Historia 4: leer el username de la URL y avisar a todos
  const username = new URL(req.url, 'http://localhost').searchParams.get('username');
  broadcast({ type: 'system', text: `${username} joined` });

  // Historia 5: recibir mensajes y reenviarlos a todos
  socket.on('message', (raw) => {
    const data = JSON.parse(raw.toString());
    broadcast({ type: 'chat', username: data.username, text: data.text });
  });

  // Historia 6: avisar cuando se desconecta
  socket.on('close', () => {
    broadcast({ type: 'system', text: `${username} left` });
  });
});

// Historia 7: iniciar el servidor
server.listen(PORT, () => {
  console.log(`Chat server running at http://localhost:${PORT}`);
});