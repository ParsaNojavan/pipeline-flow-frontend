'use client';

import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { ValveState, CommandStatus } from '@/types/api';

interface SocketTelemetryUpdate {
  flowRate: number;
  signalStrength?: number;
  valveState?: ValveState;
  timestamp: string;
}

interface SocketAckUpdate {
  event: 'command_ack';
  commandId: string;
  status: CommandStatus;
  valveState?: ValveState;
}

export function useDeviceSocket(deviceId?: string) {
  const socketRef = useRef<Socket | null>(null);
  const [telemetry, setTelemetry] = useState<SocketTelemetryUpdate | null>(null);
  const [isOnline, setIsOnline] = useState<boolean | null>(null);
  const [lastAck, setLastAck] = useState<SocketAckUpdate | null>(null);

  useEffect(() => {
    if (!deviceId) return;

    const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:3000';
    const socket = io(wsUrl, { transports: ['websocket'] });
    socketRef.current = socket;

    socket.on('connect', () => {
      socket.emit('join:device', { deviceId });
    });

    socket.on('telemetry:update', (data: any) => {
      if (data.event === 'command_ack') {
        setLastAck(data as SocketAckUpdate);
      } else {
        setTelemetry({
          flowRate: data.flowRate,
          signalStrength: data.signalStrength,
          valveState: data.valveState,
          timestamp: data.timestamp || new Date().toISOString(),
        });
      }
    });

    socket.on('device:status', (data: { deviceId: string; isOnline: boolean }) => {
      if (data.deviceId === deviceId) {
        setIsOnline(data.isOnline);
      }
    });

    return () => {
      socket.emit('leave:device', { deviceId });
      socket.disconnect();
    };
  }, [deviceId]);

  return { telemetry, isOnline, lastAck };
}
