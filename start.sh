#!/bin/bash
set -e

if [ "$(id -u)" -eq 0 ]; then
  if compgen -G '.fonts/*' > /dev/null; then
    cp .fonts/* /usr/share/fonts/
  fi
  fc-cache -fv

  PAGESHOT_UID="$(id -u nobody)"
  PAGESHOT_GID="$(id -g nobody)"
  export PAGESHOT_UID PAGESHOT_GID
  HOME="$(mktemp -d /tmp/pageshot.XXXXXX)"
  export HOME XDG_CACHE_HOME="$HOME/.cache" MOCK_HOME_DIR="$HOME"
  mkdir -p data/logs run
  chown -R "$PAGESHOT_UID:$PAGESHOT_GID" "$HOME" data/logs run

  exec node - <<'NODE'
const { spawn } = require('child_process');
process.setgroups([]);
process.setgid(Number(process.env.PAGESHOT_GID));
process.setuid(Number(process.env.PAGESHOT_UID));
if (process.getuid() === 0 || process.getgid() === 0 || process.getgroups().includes(0)) {
  throw new Error('Refusing to start pageshot as root');
}
console.log(`pageshot running as uid=${process.getuid()} gid=${process.getgid()}`);
const child = spawn('npm', ['start'], { stdio: 'inherit' });
for (const signal of ['SIGTERM', 'SIGINT']) {
  process.on(signal, () => child.kill(signal));
}
child.on('error', error => {
  console.error('Failed to start pageshot:', error);
  process.exitCode = 1;
});
child.on('exit', (code, signal) => {
  process.exitCode = signal || code === null ? 1 : code;
});
NODE
fi

if [ -z "${HOME:-}" ] || [ ! -w "$HOME" ]; then
  HOME="$(mktemp -d /tmp/pageshot.XXXXXX)"
  export HOME
fi
export XDG_CACHE_HOME="$HOME/.cache" MOCK_HOME_DIR="$HOME"
if compgen -G '.fonts/*' > /dev/null; then
  mkdir -p "$HOME/.local/share/fonts"
  cp .fonts/* "$HOME/.local/share/fonts/"
fi
fc-cache -fv
exec npm start