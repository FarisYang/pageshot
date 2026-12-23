'use strict';

const { spawn } = require('child_process');

if (process.getuid() === 0) {
  process.setgroups([]);
  process.setgid('pageshotman');
  process.setuid('pageshotman');
}
if (process.getuid() === 0 || process.getgid() === 0 || process.getgroups().includes(0)) {
  throw new Error('Refusing to launch pageshot as root');
}

process.env.HOME = '/app';
process.env.MOCK_HOME_DIR = '/app';
process.env.XDG_CACHE_HOME = '/app/.cache';
console.log(`pageshot running as uid=${process.getuid()} gid=${process.getgid()}`);

const [ command, ...args ] = process.argv.slice(2);
if (!command) throw new Error('Missing pageshot start command');

const child = spawn(command, args, { stdio: 'inherit' });
for (const signal of [ 'SIGTERM', 'SIGINT' ]) {
  process.on(signal, () => child.kill(signal));
}
child.on('error', error => {
  console.error('Failed to start pageshot:', error);
  process.exitCode = 1;
});
child.on('exit', (code, signal) => {
  process.exitCode = signal || code === null ? 1 : code;
});
