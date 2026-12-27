import { io, Socket } from 'socket.io-client';
import { SOCKET_URL } from '../config';
import { getAccessToken } from './api';

let socket: Socket | null = null;

export function connectRiderSocket(
  token: string,
  onOrderEvent: (payload: any) => void,
  onBrandingUpdate?: (payload: any) => void
) {
  if (socket) socket.disconnect();
  socket = io(SOCKET_URL, {
    auth: (cb) => cb({ token: getAccessToken() || token }),
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionDelay: 1500,
    reconnectionDelayMax: 15000,
  });
  socket.on('order:updated', onOrderEvent);
  socket.on('order:new', onOrderEvent);
  if (onBrandingUpdate) socket.on('branding:updated', onBrandingUpdate);
  return socket;
}

export function disconnectRiderSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
