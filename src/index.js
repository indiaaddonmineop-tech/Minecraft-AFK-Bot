const mineflayer = require('mineflayer');

const CONFIG = {
  host: process.env.MC_HOST || 'INDIA-MC.aternos.me',
  port: Number(process.env.MC_PORT || 49521),
  username: process.env.BOT_USERNAME || 'RudraAFK',
  owner: process.env.OWNER_USERNAME || 'YOUR_MINECRAFT_NAME',
  version: '26.1',
  auth: 'offline'
};

let bot;
let running = false;
let moveTimer;
let reconnectTimer;
let reconnectDelay = 10000;

function stopMoving() {
  running = false;
  clearTimeout(moveTimer);
  if (bot) bot.clearControlStates();
}

function moveRandomly() {
  if (!bot || !bot.entity || !running) return;

  bot.clearControlStates();

  const directions = ['forward', 'back', 'left', 'right'];
  const direction = directions[Math.floor(Math.random() * directions.length)];

  bot.setControlState(direction, true);
  bot.setControlState('jump', Math.random() < 0.5);

  moveTimer = setTimeout(() => {
    if (!bot) return;
    bot.clearControlStates();
    moveTimer = setTimeout(moveRandomly, 3000);
  }, 2500);
}

function startMoving() {
  if (running) return;
  running = true;
  console.log('Bot movement started.');
  moveRandomly();
}

function connect() {
  console.log('Connecting to Minecraft server...');

  bot = mineflayer.createBot(CONFIG);

  bot.once('spawn', () => {
    console.log('Bot joined the server!');
    reconnectDelay = 10000;
    bot.chat('Hello! I am online.');
  });

  bot.on('chat', (username, message) => {
    if (username === bot.username) return;
    if (username !== CONFIG.owner) return;

    const command = message.trim().toLowerCase();

    if (command === '!bot start') {
      startMoving();
      bot.chat('Bot movement started.');
    }

    if (command === '!bot stop') {
      stopMoving();
      bot.chat('Bot movement stopped.');
    }

    if (command === '!bot status') {
      bot.chat(running ? 'Bot is moving.' : 'Bot is standing still.');
    }

    if (command === '!bot jump') {
      bot.setControlState('jump', true);
      setTimeout(() => {
        if (bot) bot.setControlState('jump', false);
      }, 500);
    }

    if (command === '!bot come') {
      const player = bot.players[username]?.entity;
      if (!player) {
        bot.chat('I cannot see you.');
        return;
      }

      bot.lookAt(player.position.offset(0, 1, 0), true);
      bot.setControlState('forward', true);

      setTimeout(() => {
        if (bot) bot.clearControlStates();
      }, 2000);
    }
  });

  bot.on('kicked', reason => {
    console.log('Kicked:', reason);
  });

  bot.on('error', error => {
    console.log('Bot error:', error.message);
  });

  bot.on('end', () => {
    stopMoving();
    console.log('Disconnected. Reconnecting in', reconnectDelay / 1000, 'seconds.');

    clearTimeout(reconnectTimer);
    reconnectTimer = setTimeout(connect, reconnectDelay);
    reconnectDelay = Math.min(reconnectDelay * 2, 60000);
  });
}

connect();
