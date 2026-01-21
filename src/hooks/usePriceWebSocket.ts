import { useEffect, useRef, useState, useCallback } from 'react';

export enum MessageType {
  SUBSCRIBE = 'SUBSCRIBE',
  UNSUBSCRIBE = 'UNSUBSCRIBE'
}

export interface WebSocketClientMessage {
  type: MessageType;
  symbols: string[];
}

export interface PriceUpdateMessage {
  symbol: string;
  price: number;
}

const WS_URL = process.env.REACT_APP_WS_URL || 'ws://localhost:8080/ws/prices';

export const usePriceWebSocket = (symbols: string[]) => {
  const [prices, setPrices] = useState<Record<string, number>>({});
  const socketRef = useRef<WebSocket | null>(null);
  const symbolsRef = useRef<string[]>(symbols);

  useEffect(() => {
    symbolsRef.current = symbols;
  }, [symbols]);

  const subscribe = useCallback((ws: WebSocket, syms: string[]) => {
    if (ws.readyState === WebSocket.OPEN && syms.length > 0) {
      const message: WebSocketClientMessage = {
        type: MessageType.SUBSCRIBE,
        symbols: syms
      };
      ws.send(JSON.stringify(message));
    }
  }, []);

  useEffect(() => {
    if (symbolsRef.current.length === 0) return;

    const connect = () => {
      const ws = new WebSocket(WS_URL);
      socketRef.current = ws;

      ws.onopen = () => {
        console.log('[WS] Connected to prices');
        subscribe(ws, symbolsRef.current);
      };

      ws.onmessage = (event) => {
        try {
          const data: PriceUpdateMessage = JSON.parse(event.data);
          if (data.symbol && typeof data.price === 'number') {
            setPrices((prev) => ({
              ...prev,
              [data.symbol]: data.price
            }));
          }
        } catch (err) {
          console.error('[WS] Failed to parse message', err);
        }
      };

      ws.onclose = () => {
        console.log('[WS] Disconnected');
        // Simple reconnect logic
        setTimeout(() => {
          if (symbolsRef.current.length > 0) {
            connect();
          }
        }, 5000);
      };

      ws.onerror = (err) => {
        console.error('[WS] WebSocket error', err);
        ws.close();
      };
    };

    connect();

    return () => {
      if (socketRef.current) {
        if (socketRef.current.readyState === WebSocket.OPEN) {
          const message: WebSocketClientMessage = {
            type: MessageType.UNSUBSCRIBE,
            symbols: symbolsRef.current
          };
          socketRef.current.send(JSON.stringify(message));
        }
        socketRef.current.close();
        socketRef.current = null;
      }
    };
  }, [subscribe]);

  return prices;
};
