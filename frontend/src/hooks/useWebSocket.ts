// 'use client';

// import { useEffect, useRef, useState, useCallback } from 'react';

// interface WebSocketHookProps {
//   token: string | null;
//   onMessageReceived: (data: any) => void;
// }

// export function useWebSocket({ token, onMessageReceived }: WebSocketHookProps) {
//   const [isConnected, setIsConnected] = useState(false);
//   const socketRef = useRef<WebSocket | null>(null);
//   const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);

//   const connect = useCallback(() => {
//     if (!token) return;

//     // Clean up any existing connection
//     if (socketRef.current) {
//       socketRef.current.close();
//     }

//     const wsUrl = `${process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:8000'}/ws?token=${encodeURIComponent(token)}`;
//     const ws = new WebSocket(wsUrl);
//     socketRef.current = ws;

//     ws.onopen = () => {
//       setIsConnected(true);
//       console.log('WebSocket connection established.');
//     };

//     ws.onmessage = (event) => {
//       try {
//         const data = JSON.parse(event.data);
//         onMessageReceived(data);
//       } catch (err) {
//         console.error('Failed to parse incoming WebSocket frame', err);
//       }
//     };

//     ws.onclose = () => {
//       setIsConnected(false);
//       console.log('WebSocket disconnected. Attempting reconnect...');
//       // Exponential backoff or simple interval reconnection
//       reconnectTimeoutRef.current = setTimeout(() => {
//         connect();
//       }, 3000);
//     };

//     ws.onerror = (error) => {
//       console.error('WebSocket error encountered:', error);
//     };
//   }, [token, onMessageReceived]);

//   useEffect(() => {
//     connect();

//     return () => {
//       if (socketRef.current) {
//         socketRef.current.close();
//       }
//       if (reconnectTimeoutRef.current) {
//         clearTimeout(reconnectTimeoutRef.current);
//       }
//     };
//   }, [connect]);

//   const sendEvent = useCallback((payload: object) => {
//     if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
//       socketRef.current.send(JSON.stringify(payload));
//     } else {
//       console.warn('Cannot send event. WebSocket is not open.');
//     }
//   }, []);

//   return { isConnected, sendEvent };
// }


// 'use client';

// import { useEffect, useRef, useState, useCallback } from 'react';

// interface WebSocketHookProps {
//   token: string | null;
//   onMessageReceived: (data: any) => void;
// }

// export function useWebSocket({ token, onMessageReceived }: WebSocketHookProps) {
//   const [isConnected, setIsConnected] = useState(false);
//   const socketRef = useRef<WebSocket | null>(null);
//   const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  
//   // Keep latest message callback in a ref to prevent recreating connect on every render
//   const messageCallbackRef = useRef(onMessageReceived);
//   messageCallbackRef.current = onMessageReceived;

//   const connect = useCallback(() => {
//     // Crucial: do not connect if there is no valid token stored yet
//     if (!token || token.trim() === '') {
//       return;
//     }

//     // Clean up any existing connection
//     if (socketRef.current) {
//       socketRef.current.close();
//       socketRef.current = null;
//     }

//     // Use 127.0.0.1 directly to avoid IPv6 (::1) localhost resolution issues on Windows
//     const baseWsUrl = process.env.NEXT_PUBLIC_WS_URL || 'ws://127.0.0.1:8000';
//     const wsUrl = `${baseWsUrl}/ws?token=${encodeURIComponent(token)}`;
    
//     console.log('[WebSocket] Connecting to:', baseWsUrl + '/ws');
//     const ws = new WebSocket(wsUrl);
//     socketRef.current = ws;

//     ws.onopen = () => {
//       setIsConnected(true);
//       console.log('✅ [WebSocket] Connection established successfully.');
//     };

//     ws.onmessage = (event) => {
//       try {
//         const data = JSON.parse(event.data);
//         messageCallbackRef.current(data);
//       } catch (err) {
//         console.error('[WebSocket] Failed to parse message frame:', err);
//       }
//     };

//     ws.onclose = (event) => {
//       setIsConnected(false);
//       console.log(`⚠️ [WebSocket] Disconnected (code: ${event.code}, reason: ${event.reason || 'none'}). Reconnecting in 3s...`);
      
//       // Only reconnect if token is still present and valid
//       if (localStorage.getItem('token')) {
//         reconnectTimeoutRef.current = setTimeout(() => {
//           connect();
//         }, 3000);
//       }
//     };

//     ws.onerror = (error) => {
//       console.error('[WebSocket] Socket error event:', error);
//     };
//   }, [token]);

//   useEffect(() => {
//     connect();

//     return () => {
//       if (socketRef.current) {
//         socketRef.current.close();
//         socketRef.current = null;
//       }
//       if (reconnectTimeoutRef.current) {
//         clearTimeout(reconnectTimeoutRef.current);
//       }
//     };
//   }, [connect]);

//   const sendEvent = useCallback((payload: object) => {
//     if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
//       socketRef.current.send(JSON.stringify(payload));
//     } else {
//       console.warn('[WebSocket] Cannot send event. Socket not open.');
//     }
//   }, []);

//   return { isConnected, sendEvent };
// }












'use client';

import { useEffect, useRef, useState, useCallback } from 'react';

interface WebSocketHookProps {
  token: string | null;
  onMessageReceived: (data: any) => void;
}

export function useWebSocket({ token, onMessageReceived }: WebSocketHookProps) {
  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const messageCallbackRef = useRef(onMessageReceived);
  messageCallbackRef.current = onMessageReceived;

  const connect = useCallback(() => {
    // STRICT GUARD: Do not attempt connection without a valid JWT token string
    if (!token || token === 'null' || token === 'undefined' || token.trim() === '') {
      return;
    }

    // Close any previous socket
    if (socketRef.current) {
      socketRef.current.close();
      socketRef.current = null;
    }

    // Clear any existing reconnect timer
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }

    const baseWsUrl = process.env.NEXT_PUBLIC_WS_URL || 'ws://127.0.0.1:8000';
    const wsUrl = `${baseWsUrl}/ws?token=${encodeURIComponent(token)}`;

    try {
      const ws = new WebSocket(wsUrl);
      socketRef.current = ws;

      ws.onopen = () => {
        setIsConnected(true);
        console.log('✅ [WebSocket] Connected successfully to', baseWsUrl);
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          messageCallbackRef.current(data);
        } catch (err) {
          console.error('[WebSocket] Failed to parse message frame:', err);
        }
      };

      ws.onclose = (event) => {
        setIsConnected(false);
        socketRef.current = null;

        // Only schedule reconnect if the tab still has a token and wasn't a deliberate policy close
        if (event.code !== 4008 && typeof window !== 'undefined' && localStorage.getItem('token')) {
          reconnectTimeoutRef.current = setTimeout(() => {
            connect();
          }, 3000);
        }
      };

      ws.onerror = (error) => {
        // Suppress unhandled noisy logs when socket closes gracefully
        console.warn('[WebSocket] Connection state notice:', ws.readyState);
      };
    } catch (err) {
      console.warn('[WebSocket] Init skipped:', err);
    }
  }, [token]);

  useEffect(() => {
    connect();

    return () => {
      if (socketRef.current) {
        socketRef.current.close();
        socketRef.current = null;
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = null;
      }
    };
  }, [connect]);

  const sendEvent = useCallback((payload: object) => {
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify(payload));
    } else {
      console.warn('[WebSocket] Cannot send: socket not in OPEN state.');
    }
  }, []);

  return { isConnected, sendEvent };
}
