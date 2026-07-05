const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');

const PORT = 3000;

const MIME_TYPES = {
    '.html': 'text/html',
    '.css': 'text/css',
    '.js': 'text/javascript',
    '.mp3': 'audio/mpeg',
    '.json': 'application/json'
};

const server = http.createServer((req, res) => {
    // 1. Proxy Audio Stream from Google Drive
    if (req.url.startsWith('/stream?id=')) {
        const driveId = new URL(req.url, `http://localhost:${PORT}`).searchParams.get('id');
        
        if (!driveId) {
            res.writeHead(400);
            return res.end('Missing drive ID');
        }

        const driveUrl = `https://drive.usercontent.google.com/download?id=${driveId}&export=download&authuser=0`;

        https.get(driveUrl, (proxyRes) => {
            // Forward the status and headers from Google Drive
            res.writeHead(proxyRes.statusCode, {
                'Content-Type': proxyRes.headers['content-type'] || 'audio/mpeg',
                'Accept-Ranges': 'bytes',
                'Cache-Control': 'no-cache'
            });
            // Pipe the raw audio data directly to the browser
            proxyRes.pipe(res);
        }).on('error', (err) => {
            console.error('Proxy error:', err);
            res.writeHead(500);
            res.end('Proxy error');
        });
        return;
    }

    // 2. Serve Static Files (index.html, style.css, script.js)
    let filePath = '.' + req.url;
    if (filePath === './') {
        filePath = './index.html';
    }

    const extname = path.extname(filePath);
    let contentType = MIME_TYPES[extname] || 'application/octet-stream';

    fs.readFile(filePath, (error, content) => {
        if (error) {
            if(error.code == 'ENOENT') {
                res.writeHead(404);
                res.end('File not found');
            } else {
                res.writeHead(500);
                res.end('Server error: ' + error.code);
            }
        } else {
            res.writeHead(200, { 'Content-Type': contentType });
            res.end(content, 'utf-8');
        }
    });
});

server.listen(PORT, () => {
    console.log(`\n========================================`);
    console.log(`🚀 Server running at http://localhost:${PORT}`);
    console.log(`🎵 The Google Drive audio proxy is ACTIVE.`);
    console.log(`========================================\n`);
});
