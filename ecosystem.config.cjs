// single instance only (a second instance breaks the WhatsApp session): fork mode, no cluster
module.exports = {
  apps: [{
    name: 'tanjiro-bot',
    script: 'index.js',
    time: true,
    instances: 1,
    exec_mode: 'fork',
    node_args: '--max-old-space-size=4096',
    autorestart: true,
    restart_delay: 3000,
    env: { PORT: 3100, UV_THREADPOOL_SIZE: 8, NODE_ENV: 'production' }
  }]
}
