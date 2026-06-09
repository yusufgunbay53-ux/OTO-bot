import express from "express";
import cors from "cors";
import { createServer as createHttpServer } from "http";
import { WebSocketServer } from "ws";
import { createServer as createViteServer } from "vite";
import path from "path";
import browserApi from "./src/server/routes/browserApi";
import aiApi from "./src/server/routes/aiApi";
import { browserService } from "./src/server/browser/BrowserService";

async function startServer() {
  const app = express();
  const PORT = parseInt(process.env.PORT || '3000', 10);
  
  const httpServer = createHttpServer(app);
  const wss = new WebSocketServer({ server: httpServer, path: '/api/browser/stream' });

  wss.on('connection', (ws, req) => {
    const url = new URL(req.url!, `http://${req.headers.host}`);
    const sessionId = url.searchParams.get('sessionId');
    
    if (!sessionId) {
      ws.close();
      return;
    }
    
    // Attach WebSocket to session
    browserService.attachWebSocket(sessionId, ws);
  });

  app.use(cors());
  app.use(express.json());

  // Pre-warm browser in the background
  browserService.init().catch(err => console.error("Failed to pre-warm browser", err));

  // Mount Headless Browser API
  app.use("/api/browser", browserApi);
  
  // Mount AI Proxy API
  app.use("/api/ai", aiApi);

  // Applet specific start page
  app.get("/start-page", (req, res) => {
    res.send(`
      <!DOCTYPE html>
      <html lang="tr">
      <head>
        <meta charset="UTF-8">
        <title>Otobot Search</title>
        <style>
          body {
            margin: 0;
            padding: 0;
            background-color: #0F172A; /* Tailwind slate-900 */
            color: #FFFFFF;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            height: 100vh;
          }
          .logo-container {
             display: flex;
             align-items: center;
             gap: 1rem;
             margin-bottom: 2rem;
          }
          .logo-icon {
             width: 80px;
             height: 80px;
             color: #818CF8; /* Tailwind indigo-400 */
             display: flex;
          }
          h1 {
            font-size: 4rem;
            margin: 0;
            color: #F8FAFC;
            font-weight: 800;
          }
          .search-box {
            width: 90%;
            max-width: 600px;
            display: flex;
            background: #1E293B; /* Tailwind slate-800 */
            border-radius: 9999px;
            padding: 0.5rem;
            border: 1px solid #334155; /* Tailwind slate-700 */
            box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.3);
          }
          .search-box:focus-within {
            border-color: #818CF8;
          }
          input {
            flex-grow: 1;
            background: transparent;
            border: none;
            color: white;
            padding: 0.75rem 1.5rem;
            font-size: 1.1rem;
            outline: none;
            width: 100%;
          }
          button {
            background: #6366F1; /* Tailwind indigo-500 */
            color: white;
            border: none;
            padding: 0.75rem 2rem;
            border-radius: 9999px;
            font-weight: bold;
            font-size: 1rem;
            cursor: pointer;
            transition: background 0.2s;
          }
          button:hover {
            background: #818CF8;
          }
        </style>
      </head>
      <body>
        <div class="logo-container">
           <svg class="logo-icon" viewBox="0 0 512 512" fill="currentColor">
              <path d="M150.25 19.97c-114.48-.574-139.972 184.95 20.563 212.124-29.5.534-55.382 8.11-91.75 25.97C-19.2 306.313.665 462.966 100.874 446c34.48-5.838 51.21-50.325.875-65.375 16.515 29.61-27.968 47.1-41.906 1.938-11.262-36.49 21.145-74.914 52.468-85 30.5-9.82 55.244-10.86 82.47-5.844-36.585 34.247-56.547 80.465-42.376 123.624 44.522 135.595 192.146 82.52 162.844-6.72-10.346-31.506-41.408-46.505-68-10.155 35.164-8.854 50.45 38.75 18.188 49.342-26.355 8.655-60.212-13.527-66.032-41.343-7.82-37.39 19.77-77.195 54.78-95.25 22.176 35.37 38.812 48.68 83.22 72.186 85.843 45.436 212.957-36.54 143.906-110.53-22.626-24.244-54.574-30.02-67.5 13.124 30.188-20.09 60.748 26.8 33.875 47.563-21.95 16.96-61.503 19.135-86.437 5.5-30.797-16.842-53.79-37.798-70.188-66.532 57.07 13.69 119.584-1.065 143-45.342 45.72-86.45-7.046-152.467-59.125-153.375-20.378-.356-40.654 9.237-54.875 31.5-17.85 27.946-9.815 61.533 35.157 59.124-29.11-21.628-1.9-63.623 26.717-45.343 23.378 14.932 22.494 51.88 9.75 77.28-15.165 30.23-60.573 50.738-95.062 24.657-3.008-5.71-5.563-11.683-7.78-17.843 8.99-6.49 14.874-17.028 14.874-28.875 0-17.772-13.252-32.64-30.345-35.218-9.763-47.134-23.34-92.648-84.844-112.594-13.64-4.424-26.437-6.472-38.28-6.53zm117.844 137.405c9.463 0 16.937 7.474 16.937 16.938 0 9.463-7.473 16.937-16.936 16.937-9.463 0-16.906-7.474-16.906-16.938 0-9.463 7.443-16.937 16.906-16.937zm-65.406 10.5c9.463 0 16.937 7.474 16.937 16.938 0 9.463-7.474 16.937-16.938 16.937-9.463 0-16.937-7.474-16.937-16.938 0-9.463 7.474-16.937 16.938-16.937z" />
           </svg>
           <h1>Otobot</h1>
        </div>
        <div class="search-box">
          <input type="text" id="searchInput" placeholder="Web'de arama yapın veya URL girin...">
          <button id="searchButton" type="button" onclick="performSearch()">Git</button>
        </div>
        <script>
          function performSearch() {
            const val = document.getElementById('searchInput').value;
            if (val) {
              if (val.startsWith('http://') || val.startsWith('https://')) {
                window.location.href = val;
              } else {
                window.location.href = 'https://duckduckgo.com/?q=' + encodeURIComponent(val);
              }
            }
          }
          document.getElementById('searchInput').addEventListener('keypress', function (e) {
            if (e.key === 'Enter') {
              performSearch();
            }
          });
        </script>
      </body>
      </html>
    `);
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
