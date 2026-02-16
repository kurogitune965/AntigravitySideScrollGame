
/**
 * Main Game Script
 */

// --- Constants ---
const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 600;
const GRAVITY = 0.5;
const PLAYER_SPEED = 5;
const JUMP_FORCE = -12;
const TILE_SIZE = 40;

// --- Input Handler ---
class InputHandler {
    constructor() {
        this.keys = new Set();
        window.addEventListener('keydown', e => {
            if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].indexOf(e.code) > -1) {
                e.preventDefault(); // Prevent scrolling
            }
            this.keys.add(e.code);
        });
        window.addEventListener('keyup', e => {
            this.keys.delete(e.code);
        });
    }

    isDown(code) {
        return this.keys.has(code);
    }
}

// --- Entities ---
class Entity {
    constructor(x, y, width, height, color) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.color = color;
        this.vx = 0;
        this.vy = 0;
        this.markedForDeletion = false;
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
    }

    draw(ctx, cameraX) {
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x - cameraX, this.y, this.width, this.height);
    }

    getBounds() {
        return {
            left: this.x,
            right: this.x + this.width,
            top: this.y,
            bottom: this.y + this.height
        };
    }
}

class Player extends Entity {
    constructor(x, y) {
        super(x, y, 32, 32, '#ff4757');
        this.grounded = false;
        this.facingRight = true;
    }

    update(input, blocks) {
        // Horizontal Movement
        if (input.isDown('ArrowRight')) {
            this.vx = PLAYER_SPEED;
            this.facingRight = true;
        } else if (input.isDown('ArrowLeft')) {
            this.vx = -PLAYER_SPEED;
            this.facingRight = false;
        } else {
            this.vx = 0;
        }

        // Jump
        if (input.isDown('Space') && this.grounded) {
            this.vy = JUMP_FORCE;
            this.grounded = false;
        }

        // Gravity
        this.vy += GRAVITY;

        // Apply Velocity
        this.x += this.vx;
        this.checkHorizontalCollisions(blocks);

        this.y += this.vy;
        this.grounded = false; // Assume falling until collision proves otherwise
        this.checkVerticalCollisions(blocks);

        // Bounds Check (Bottom - Fall off world)
        if (this.y > CANVAS_HEIGHT + 100) {
            // Will be handled by Game class
        }
    }

    checkHorizontalCollisions(blocks) {
        const bounds = this.getBounds();
        for (const block of blocks) {
            const blockBounds = block.getBounds();
            if (this.checkCollision(bounds, blockBounds)) {
                if (this.vx > 0) {
                    this.x = block.x - this.width;
                } else if (this.vx < 0) {
                    this.x = block.x + block.width;
                }
                this.vx = 0;
            }
        }
    }

    checkVerticalCollisions(blocks) {
        const bounds = this.getBounds();
        for (const block of blocks) {
            const blockBounds = block.getBounds();
            if (this.checkCollision(bounds, blockBounds)) {
                if (this.vy > 0) {
                    this.y = block.y - this.height;
                    this.grounded = true;
                    this.vy = 0;
                } else if (this.vy < 0) {
                    this.y = block.y + block.height;
                    this.vy = 0;
                }
            }
        }
    }

    checkCollision(rect1, rect2) {
        return (
            rect1.left < rect2.right &&
            rect1.right > rect2.left &&
            rect1.top < rect2.bottom &&
            rect1.bottom > rect2.top
        );
    }

    draw(ctx, cameraX) {
        // Simple body
        ctx.fillStyle = this.color;

        // shadow
        ctx.fillStyle = 'rgba(0,0,0,0.2)';
        ctx.fillRect(this.x - cameraX + 4, this.y + 4, this.width, this.height);

        // main body
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x - cameraX, this.y, this.width, this.height);

        // Eyes
        ctx.fillStyle = 'white';
        const eyeOffsetX = this.facingRight ? 20 : 4;
        ctx.fillRect(this.x - cameraX + eyeOffsetX, this.y + 6, 8, 8);
        ctx.fillStyle = 'black';
        const pupilOffsetX = this.facingRight ? 24 : 6;
        ctx.fillRect(this.x - cameraX + pupilOffsetX, this.y + 8, 4, 4);
    }
}

class Enemy extends Entity {
    constructor(x, y) {
        super(x, y, 32, 32, '#a55eea'); // Purple
        this.vx = -2;
        this.patrolStart = x - 100;
        this.patrolEnd = x + 100;
    }


    update(blocks) {
        this.vy += GRAVITY;

        // Horizontal Movement & Collision
        this.x += this.vx;
        this.checkHorizontalCollisions(blocks);

        // Vertical Movement & Collision
        this.y += this.vy;
        this.checkVerticalCollisions(blocks);

        // Patrol Output Bounds (Simple turnaround)
        if (this.x <= this.patrolStart && this.vx < 0) {
            this.vx *= -1;
        } else if (this.x >= this.patrolEnd && this.vx > 0) {
            this.vx *= -1;
        }
    }

    checkHorizontalCollisions(blocks) {
        const bounds = this.getBounds();
        for (const block of blocks) {
            const blockBounds = block.getBounds();
            if (this.checkCollision(bounds, blockBounds)) {
                if (this.vx > 0) {
                    this.x = block.x - this.width;
                    this.vx *= -1; // Bounce
                } else if (this.vx < 0) {
                    this.x = block.x + block.width;
                    this.vx *= -1; // Bounce
                }
            }
        }
    }

    checkVerticalCollisions(blocks) {
        const bounds = this.getBounds();

        for (const block of blocks) {
            const blockBounds = block.getBounds();
            if (this.checkCollision(bounds, blockBounds)) {
                if (this.vy > 0) {
                    this.y = block.y - this.height;
                    this.vy = 0;
                }
            }
        }
    }
    checkCollision(rect1, rect2) {
        return (
            rect1.left < rect2.right &&
            rect1.right > rect2.left &&
            rect1.top < rect2.bottom &&
            rect1.bottom > rect2.top
        );
    }

    draw(ctx, cameraX) {
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x - cameraX, this.y, this.width, this.height);

        // Evil eyes
        ctx.fillStyle = 'white';
        ctx.fillRect(this.x - cameraX + 5, this.y + 8, 8, 8);
        ctx.fillRect(this.x - cameraX + 19, this.y + 8, 8, 8);
        ctx.fillStyle = '#ff0000';
        ctx.fillRect(this.x - cameraX + 7, this.y + 10, 4, 4);
        ctx.fillRect(this.x - cameraX + 21, this.y + 10, 4, 4);
    }
}

class Block extends Entity {
    constructor(x, y, type = 'normal') {
        super(x, y, TILE_SIZE, TILE_SIZE, '#2f3542');
        this.type = type;
        if (type === 'ground') this.color = '#7bed9f';
        if (type === 'brick') this.color = '#e17055';
    }

    draw(ctx, cameraX) {
        ctx.fillStyle = this.color;
        // Bevel effect
        ctx.fillRect(this.x - cameraX, this.y, this.width, this.height);
        ctx.lineWidth = 2;
        ctx.strokeStyle = 'rgba(0,0,0,0.2)';
        ctx.strokeRect(this.x - cameraX, this.y, this.width, this.height);
    }
}

class Goal extends Entity {
    constructor(x, y) {
        super(x, y, 40, 80, '#f1c40f');
    }
    draw(ctx, cameraX) {
        ctx.fillStyle = this.color;
        // Pole
        ctx.fillRect(this.x - cameraX + 15, this.y, 10, 80);
        // Flag
        ctx.fillStyle = 'red';
        ctx.beginPath();
        ctx.moveTo(this.x - cameraX + 25, this.y);
        ctx.lineTo(this.x - cameraX + 55, this.y + 15);
        ctx.lineTo(this.x - cameraX + 25, this.y + 30);
        ctx.fill();
    }
}

// --- Level Data ---
const LEVEL_1 = [
    "..................................................",
    "..................................................",
    "..................................................",
    "..................................................",
    "..................................................",
    "..................................................",
    ".....BBB..........................................",
    ".........................EEE......................",
    "...............BBB.......###......................",
    ".P...........BB.............................G.....",
    "GGGGGG.......GG.....GGG......GGGGGGGGGGGGGGGGGGGGG",
    "GGGGGG.......GG.....GGG......GGGGGGGGGGGGGGGGGGGGG",
    "GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG",
];

// --- Game Engine ---
class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.canvas.width = CANVAS_WIDTH;
        this.canvas.height = CANVAS_HEIGHT;

        this.input = new InputHandler();
        this.state = 'START'; // START, PLAYING, GAMEOVER, VICTORY

        this.score = 0;
        this.cameraX = 0;

        this.screens = {
            start: document.getElementById('start-screen'),
            gameover: document.getElementById('game-over-screen'),
            victory: document.getElementById('victory-screen')
        };
        this.scoreEl = document.getElementById('score');
        this.finalScoreEl = document.getElementById('final-score');

        // Allow clicking to start
        this.screens.start.addEventListener('click', () => {
            if (this.state === 'START') this.start();
        });

        // Restart on click for gameover/victory
        this.screens.gameover.addEventListener('click', () => {
            if (this.state === 'GAMEOVER') this.start();
        });
        this.screens.victory.addEventListener('click', () => {
            if (this.state === 'VICTORY') this.start();
        });

        this.init();
        window.requestAnimationFrame(() => this.loop());
    }

    init() {
        this.player = null;
        this.enemies = [];
        this.blocks = [];
        this.goal = null;
        this.particles = [];
        this.cameraX = 0;
        this.score = 0;
        this.loadLevel(LEVEL_1);
    }

    loadLevel(layout) {
        this.blocks = [];
        this.enemies = [];
        for (let row = 0; row < layout.length; row++) {
            for (let col = 0; col < layout[row].length; col++) {
                const char = layout[row][col];
                const x = col * TILE_SIZE;
                const y = row * TILE_SIZE;

                if (char === 'G') {
                    this.blocks.push(new Block(x, y, 'ground'));
                } else if (char === 'B') {
                    this.blocks.push(new Block(x, y, 'brick'));
                } else if (char === '#') {
                    this.blocks.push(new Block(x, y, 'brick'));
                } else if (char === 'P') {
                    this.player = new Player(x, y);
                } else if (char === 'E') {
                    this.enemies.push(new Enemy(x, y));
                }
            }
        }
        this.goal = new Goal(1900, 360); // Adjusted goal position
    }

    reset() {
        this.init();
        this.state = 'START';
        this.updateUI();
    }

    start() {
        this.init();
        this.state = 'PLAYING';
        this.updateUI();
    }

    update() {
        if (this.state !== 'PLAYING') {
            if (this.input.isDown('Space') && this.state === 'START') this.start();
            if (this.input.isDown('KeyR') && (this.state === 'GAMEOVER' || this.state === 'VICTORY')) this.start();
            return;
        }

        // Update Player
        this.player.update(this.input, this.blocks);

        // Update Camera
        // Center player
        this.cameraX = this.player.x - CANVAS_WIDTH / 2;
        // Clamp camera
        this.cameraX = Math.max(0, this.cameraX);
        // todo: max width clamp

        // Update Enemies
        this.enemies.forEach(enemy => enemy.update(this.blocks));

        // Check Enemy Collisions
        const playerBounds = this.player.getBounds();
        for (const enemy of this.enemies) {
            const enemyBounds = enemy.getBounds();
            if (this.checkCollision(playerBounds, enemyBounds)) {
                // Mario logic: jump on top to kill
                const hitTop = this.player.vy > 0 && this.player.y < enemy.y;

                if (hitTop) {
                    // Kill enemy
                    enemy.markedForDeletion = true;
                    this.player.vy = -8; // Bounce
                    this.score += 100;
                } else {
                    // Die
                    this.state = 'GAMEOVER';
                    this.updateUI();
                }
            }
        }
        this.enemies = this.enemies.filter(e => !e.markedForDeletion);

        // Check Goal
        if (this.checkCollision(playerBounds, this.goal.getBounds())) {
            this.state = 'VICTORY';
            this.updateUI();
        }

        // Check Fall
        if (this.player.y > CANVAS_HEIGHT + 100) {
            this.state = 'GAMEOVER';
            this.updateUI();
        }

        this.scoreEl.innerText = this.score;
    }

    draw() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        // Background (Parallax placeholder)
        // this.ctx.fillStyle = '#81ecec';
        // this.ctx.fillRect(0,0,CANVAS_WIDTH, CANVAS_HEIGHT);

        this.ctx.save();
        // Camera Transform handled in object draw methods or here?
        // Let's pass cameraX to draw methods for simple objects, or translate context
        // Translate context is easier generally
        // But I implemented draw(ctx, cameraX) in classes. adhering to that.

        // Draw Blocks
        this.blocks.forEach(block => block.draw(this.ctx, this.cameraX));

        // Draw Goal
        if (this.goal) this.goal.draw(this.ctx, this.cameraX);

        // Draw Enemies
        this.enemies.forEach(enemy => enemy.draw(this.ctx, this.cameraX));

        // Draw Player
        if (this.player) this.player.draw(this.ctx, this.cameraX);

        this.ctx.restore();
    }

    loop() {
        this.update();
        this.draw();
        window.requestAnimationFrame(() => this.loop());
    }

    updateUI() {
        this.screens.start.className = this.state === 'START' ? 'overlay active' : 'overlay hidden';
        this.screens.gameover.className = this.state === 'GAMEOVER' ? 'overlay active' : 'overlay hidden';
        this.screens.victory.className = this.state === 'VICTORY' ? 'overlay active' : 'overlay hidden';
        if (this.state === 'VICTORY') this.finalScoreEl.innerText = this.score;
    }

    checkCollision(rect1, rect2) {
        return (
            rect1.left < rect2.right &&
            rect1.right > rect2.left &&
            rect1.top < rect2.bottom &&
            rect1.bottom > rect2.top
        );
    }
}

// Start Game
window.addEventListener('load', () => {
    new Game();
});
