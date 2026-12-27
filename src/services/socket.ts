import { io, Socket } from 'socket.io-client';
import { SOCKET_URL } from '../config';

let socket: Socket | null = null;

export function connectRiderSocket(token: string, onOrderEvent: (payload: any) => void) {
  if (socket) socket.disconnect();
  socket = io(SOCKET_URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
  });
  socket.on('order:updated', onOrderEvent);
  socket.on('order:new', onOrderEvent);
  return socket;
}

export function disconnectRiderSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
