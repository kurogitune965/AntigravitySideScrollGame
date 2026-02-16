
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
            // Support both Code (Physical) and Key (Logical)
            if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD', 'KeyW', 'KeyS'].includes(e.code) || e.key === ' ') {
                e.preventDefault();
            }
            this.keys.add(e.code);
            this.keys.add(e.key); // Add both checks
            // console.log('Key:', e.code, e.key); 
        });
        window.addEventListener('keyup', e => {
            this.keys.delete(e.code);
            this.keys.delete(e.key);
        });
    }

    isDown(code) {
        // Basic aliases for convenience
        if (code === 'Space') return this.keys.has('Space') || this.keys.has(' ');
        if (code === 'ArrowRight') return this.keys.has('ArrowRight') || this.keys.has('Right') || this.keys.has('KeyD');
        if (code === 'ArrowLeft') return this.keys.has('ArrowLeft') || this.keys.has('Left') || this.keys.has('KeyA');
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
    }

    update(blocks, enemies) {
        this.vy += GRAVITY;

        // Horizontal Movement & Collision
        this.x += this.vx;
        this.checkHorizontalCollisions(blocks);

        // Enemy vs Enemy Collision
        if (enemies) {
            for (const other of enemies) {
                if (other !== this && !other.markedForDeletion) {
                    if (this.checkCollision(this.getBounds(), other.getBounds())) {
                        // Simple bounce/turnaround
                        if (this.vx > 0 && other.x > this.x) {
                            this.vx *= -1;
                            this.x -= 2; // Separate slightly
                        } else if (this.vx < 0 && other.x < this.x) {
                            this.vx *= -1;
                            this.x += 2;
                        }
                    }
                }
            }
        }

        // Vertical Movement & Collision
        this.y += this.vy;
        this.checkVerticalCollisions(blocks);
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
        ctx.fillStyle = this.color === '#a55eea' ? '#ff0000' : 'blue';
        ctx.fillRect(this.x - cameraX + 7, this.y + 10, 4, 4);
        ctx.fillRect(this.x - cameraX + 21, this.y + 10, 4, 4);
    }
}

class ShellEnemy extends Enemy {
    constructor(x, y) {
        super(x, y);
        this.color = '#26de81'; // Greenish
        this.isStunned = false;
        this.stunTimer = 0;
    }

    update(blocks, enemies) {
        this.vy += GRAVITY;

        if (!this.isStunned) {
            this.x += this.vx;
            this.checkHorizontalCollisions(blocks);

            // Enemy vs Enemy Collision
            if (enemies) {
                for (const other of enemies) {
                    if (other !== this && !other.markedForDeletion) {
                        if (this.checkCollision(this.getBounds(), other.getBounds())) {
                            if (this.vx > 0 && other.x > this.x) {
                                this.vx *= -1;
                                this.x -= 2;
                            } else if (this.vx < 0 && other.x < this.x) {
                                this.vx *= -1;
                                this.x += 2;
                            }
                        }
                    }
                }
            }
        } else {
            // Stunned logic
            this.stunTimer--;
            if (this.stunTimer <= 0) {
                this.isStunned = false;
                this.vx = 2; // Wake up moving
            }
        }

        this.y += this.vy;
        this.checkVerticalCollisions(blocks);
    }

    hit() {
        if (this.isStunned) {
            // Kick? For now, just reset timer or kill?
            // Request says "stops moving for a certain time".
            // If already stopped, maybe kick it? Let's just reset timer for simplicity of "stops moving"
            this.stunTimer = 300; // 5 seconds at 60fps
        } else {
            this.isStunned = true;
            this.stunTimer = 300;
        }
        return false; // Do not delete
    }

    draw(ctx, cameraX) {
        ctx.fillStyle = this.color;
        if (this.isStunned) {
            ctx.fillRect(this.x - cameraX, this.y + 10, this.width, this.height - 10); // Shell shape
        } else {
            ctx.fillRect(this.x - cameraX, this.y, this.width, this.height);
            // Eyes
            ctx.fillStyle = 'white';
            ctx.fillRect(this.x - cameraX + 5, this.y + 8, 8, 8);
            ctx.fillRect(this.x - cameraX + 19, this.y + 8, 8, 8);
            ctx.fillStyle = 'black';
            ctx.fillRect(this.x - cameraX + 7, this.y + 10, 4, 4);
            ctx.fillRect(this.x - cameraX + 21, this.y + 10, 4, 4);
        }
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
    "....................................................................................................",
    "....................................................................................................",
    "....................................................................................................",
    "....................................................................................................",
    "..........................................BBB.......BBB.............................................",
    ".................................................................................BBB................",
    ".....BBB.................EEE...........................................###...............BBB........",
    "...............BBB.......###.....S.............BBB.......###.....E......E.......S.......BBB...E....B",
    ".P...........BB.......E...................S...........E.............E.......E......S..B.....E...E..B",
    "GGGGGG.......GG.....GGG......GGGGGGGGGG.......GG.........GGGGGG.............GGGGGGGGGGGGGGGGGGGGGGGG",
    "GGGGGG.......GG.....GGG......GGGGGGGGGG.......GG.........GGGGGG.............GGGGGGGGGGGGGGGGGGGGGGGG",
    "GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG...GGGGGGGGGGGGGGGGGGGGGG...GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG",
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
        const startAction = (e) => {
            if (e.type === 'touchstart') e.preventDefault();
            if (this.state === 'START') this.start();
            else if (this.state === 'GAMEOVER' || this.state === 'VICTORY') this.start();
        };

        this.screens.start.addEventListener('click', startAction);
        this.screens.start.addEventListener('touchstart', startAction, { passive: false });

        this.screens.gameover.addEventListener('click', startAction);
        this.screens.gameover.addEventListener('touchstart', startAction, { passive: false });

        this.screens.victory.addEventListener('click', startAction);
        this.screens.victory.addEventListener('touchstart', startAction, { passive: false });

        this.init();
        try {
            window.requestAnimationFrame(() => this.loop());
        } catch (e) {
            console.error("Game loop failed to start:", e);
        }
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

        // Safety check: ensure player exists
        if (!this.player) {
            console.warn("Player spawn point not found in level data. Spawning at default location.");
            this.player = new Player(100, 300);
        }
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
                } else if (char === 'S') {
                    this.enemies.push(new ShellEnemy(x, y));
                }
            }
        }
        this.goal = new Goal(3800, 320); // Corrected Y position to sit on ground (400 - 80)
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
        this.enemies.forEach(enemy => enemy.update(this.blocks, this.enemies));

        // Check Enemy Collisions
        const playerBounds = this.player.getBounds();
        for (const enemy of this.enemies) {
            const enemyBounds = enemy.getBounds();
            if (this.checkCollision(playerBounds, enemyBounds)) {
                // Improved stomp detection:
                // Check if player was falling AND player's bottom is relatively high compared to enemy center

                // Allow stomping if player's bottom is within the top 50% of the enemy
                // and player is moving down or effectively stationary vertically (start of jump arc fallback)

                const hitTop = this.player.vy > -5 && (this.player.y + this.player.height) < (enemy.y + enemy.height * 0.7);

                if (hitTop) {
                    // Success Hit
                    this.player.vy = -8; // Bounce
                    this.score += 100;

                    // Polymorphic handling
                    if (enemy.hit) {
                        const shouldDelete = enemy.hit();
                        if (shouldDelete) enemy.markedForDeletion = true;
                    } else {
                        // Default behavior if hit method missing
                        enemy.markedForDeletion = true;
                    }
                } else {
                    if (enemy.isStunned) {
                        // Safe to touch if stunned
                        // Maybe kick it? For now, do nothing (pass through/push)
                    } else {
                        // Die
                        this.state = 'GAMEOVER';
                        this.updateUI();
                    }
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
