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
  // "/" entrega index.html; cualquier otra ruta busca ese archivo en public/
  const urlPath = req.url === '/' ? '/index.html' : req.url.split('?')[0];
  const filePath = path.join(__dirname, 'public', urlPath);

  // Evita que alguien pida archivos fuera de public/
  if (!filePath.startsWith(path.join(__dirname, 'public'))) {
    res.writeHead(403, { 'Content-Type': 'text/plain' });
    res.end('Prohibido');
    return;
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('No encontrado');
      return;
    }
    const type = filePath.endsWith('.js') ? 'application/javascript' : 'text/html';
    res.writeHead(200, { 'Content-Type': type });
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
