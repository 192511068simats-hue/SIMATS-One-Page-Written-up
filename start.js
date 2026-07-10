const { spawn } = require('child_process');
const path = require('path');

console.log('🚀 Starting SIMATS Capstone Generator (Frontend + Backend)...');

// Start Backend on Port 3001
const backend = spawn('npm', ['run', 'dev'], {
  cwd: path.join(__dirname, 'backend'),
  shell: true,
  stdio: 'inherit'
});

// Start Frontend on Port 5173
const frontend = spawn('npm', ['run', 'dev', '--', '--host'], {
  cwd: path.join(__dirname, 'frontend'),
  shell: true,
  stdio: 'inherit'
});

// Handle graceful shutdown
const cleanup = () => {
  console.log('\nStopping servers...');
  backend.kill();
  frontend.kill();
  process.exit();
};

process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);
