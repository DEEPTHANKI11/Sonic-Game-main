// Game configuration
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreElement = document.getElementById('score');
const highScoreElement = document.getElementById('highScore');
const gameStatusElement = document.getElementById('gameStatus');
const startButton = document.getElementById('startButton');
const restartButton = document.getElementById('restartButton');

// Game state
let gameRunning = false;
let score = 0;
let highScore = localStorage.getItem('sonicHighScore') || 0;
highScoreElement.textContent = highScore;

// Sonic (player) object
const sonic = {
    x: 100,
    y: canvas.height - 100,
    width: 40,
    height: 50,
    velocityY: 0,
    jumping: false,
    gravity: 0.8,
    jumpPower: -15,
    color: '#0066ff',
    
    draw() {
        // Draw Sonic as a simple blue character
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x, this.y, this.width, this.height);
        
        // Draw eyes
        ctx.fillStyle = 'white';
        ctx.fillRect(this.x + 10, this.y + 15, 8, 8);
        ctx.fillRect(this.x + 22, this.y + 15, 8, 8);
        
        // Draw pupils
        ctx.fillStyle = 'black';
        ctx.fillRect(this.x + 14, this.y + 17, 4, 4);
        ctx.fillRect(this.x + 26, this.y + 17, 4, 4);
        
        // Draw shoes (red)
        ctx.fillStyle = '#ff0000';
        ctx.fillRect(this.x, this.y + this.height - 10, this.width, 10);
    },
    
    update() {
        // Apply gravity
        this.velocityY += this.gravity;
        this.y += this.velocityY;
        
        // Ground collision
        const groundLevel = canvas.height - 100;
        if (this.y >= groundLevel) {
            this.y = groundLevel;
            this.velocityY = 0;
            this.jumping = false;
        }
    },
    
    jump() {
        if (!this.jumping) {
            this.velocityY = this.jumpPower;
            this.jumping = true;
        }
    },
    
    reset() {
        this.y = canvas.height - 100;
        this.velocityY = 0;
        this.jumping = false;
    }
};

// Obstacle object constructor
class Obstacle {
    constructor() {
        this.width = 30;
        this.height = 50;
        this.x = canvas.width;
        this.y = canvas.height - 100 - this.height;
        this.speed = 5;
        this.color = '#ff0000';
    }
    
    draw() {
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x, this.y, this.width, this.height);
        
        // Add some details
        ctx.strokeStyle = '#aa0000';
        ctx.lineWidth = 2;
        ctx.strokeRect(this.x, this.y, this.width, this.height);
    }
    
    update() {
        this.x -= this.speed;
    }
    
    isOffScreen() {
        return this.x + this.width < 0;
    }
    
    collidesWith(player) {
        return (
            player.x < this.x + this.width &&
            player.x + player.width > this.x &&
            player.y < this.y + this.height &&
            player.y + player.height > this.y
        );
    }
}

// Ring object constructor (collectible)
class Ring {
    constructor() {
        this.radius = 15;
        this.x = canvas.width;
        this.y = canvas.height - 100 - 80; // Higher up
        this.speed = 5;
        this.color = '#FFD700';
        this.collected = false;
    }
    
    draw() {
        if (!this.collected) {
            ctx.fillStyle = this.color;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
            ctx.fill();
            
            // Inner circle
            ctx.fillStyle = '#FFA500';
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius - 5, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    
    update() {
        this.x -= this.speed;
    }
    
    isOffScreen() {
        return this.x + this.radius < 0;
    }
    
    collidesWith(player) {
        if (this.collected) return false;
        
        const distX = this.x - (player.x + player.width / 2);
        const distY = this.y - (player.y + player.height / 2);
        const distance = Math.sqrt(distX * distX + distY * distY);
        
        return distance < this.radius + player.width / 2;
    }
}

// Game objects
let obstacles = [];
let rings = [];
let frameCount = 0;
let obstacleFrequency = 100;
let ringFrequency = 150;

// Draw ground
function drawGround() {
    ctx.fillStyle = '#8B4513';
    ctx.fillRect(0, canvas.height - 50, canvas.width, 50);
    
    // Ground details
    ctx.fillStyle = '#654321';
    for (let i = 0; i < canvas.width; i += 40) {
        ctx.fillRect(i, canvas.height - 50, 30, 5);
    }
}

// Draw background
function drawBackground() {
    // Sky (already in CSS background)
    
    // Clouds
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.beginPath();
    ctx.arc(150 - (frameCount * 0.5) % canvas.width, 50, 30, 0, Math.PI * 2);
    ctx.arc(170 - (frameCount * 0.5) % canvas.width, 45, 35, 0, Math.PI * 2);
    ctx.arc(190 - (frameCount * 0.5) % canvas.width, 50, 30, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.beginPath();
    ctx.arc(450 - (frameCount * 0.3) % canvas.width, 80, 25, 0, Math.PI * 2);
    ctx.arc(470 - (frameCount * 0.3) % canvas.width, 75, 30, 0, Math.PI * 2);
    ctx.arc(490 - (frameCount * 0.3) % canvas.width, 80, 25, 0, Math.PI * 2);
    ctx.fill();
}

// Spawn obstacles
function spawnObstacle() {
    if (frameCount % obstacleFrequency === 0) {
        obstacles.push(new Obstacle());
    }
}

// Spawn rings
function spawnRing() {
    if (frameCount % ringFrequency === 0 && Math.random() > 0.5) {
        rings.push(new Ring());
    }
}

// Update score
function updateScore() {
    score++;
    scoreElement.textContent = score;
    
    // Update high score
    if (score > highScore) {
        highScore = score;
        highScoreElement.textContent = highScore;
        localStorage.setItem('sonicHighScore', highScore);
    }
    
    // Increase difficulty
    if (score % 500 === 0 && obstacleFrequency > 60) {
        obstacleFrequency -= 5;
    }
}

// Check collisions
function checkCollisions() {
    // Check obstacle collisions
    for (let obstacle of obstacles) {
        if (obstacle.collidesWith(sonic)) {
            gameOver();
        }
    }
    
    // Check ring collisions
    for (let ring of rings) {
        if (ring.collidesWith(sonic)) {
            ring.collected = true;
            score += 50;
            scoreElement.textContent = score;
        }
    }
}

// Game over
function gameOver() {
    gameRunning = false;
    gameStatusElement.textContent = `Game Over! Final Score: ${score}`;
    startButton.style.display = 'none';
    restartButton.style.display = 'inline-block';
}

// Reset game
function resetGame() {
    score = 0;
    frameCount = 0;
    obstacles = [];
    rings = [];
    obstacleFrequency = 100;
    sonic.reset();
    scoreElement.textContent = score;
}

// Start game
function startGame() {
    if (!gameRunning) {
        gameRunning = true;
        resetGame();
        gameStatusElement.textContent = 'Running! Jump to avoid obstacles!';
        startButton.style.display = 'none';
        restartButton.style.display = 'none';
        gameLoop();
    }
}

// Main game loop
function gameLoop() {
    if (!gameRunning) return;
    
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Draw background elements
    drawBackground();
    drawGround();
    
    // Update and draw Sonic
    sonic.update();
    sonic.draw();
    
    // Spawn obstacles and rings
    spawnObstacle();
    spawnRing();
    
    // Update and draw obstacles
    obstacles = obstacles.filter(obstacle => {
        obstacle.update();
        obstacle.draw();
        return !obstacle.isOffScreen();
    });
    
    // Update and draw rings
    rings = rings.filter(ring => {
        ring.update();
        ring.draw();
        return !ring.isOffScreen();
    });
    
    // Check collisions
    checkCollisions();
    
    // Update score
    if (frameCount % 5 === 0) {
        updateScore();
    }
    
    frameCount++;
    
    // Continue game loop
    requestAnimationFrame(gameLoop);
}

// Event listeners
startButton.addEventListener('click', startGame);
restartButton.addEventListener('click', startGame);

// Jump controls
document.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && gameRunning) {
        e.preventDefault();
        sonic.jump();
    } else if (e.code === 'Space' && !gameRunning) {
        e.preventDefault();
        startGame();
    }
});

canvas.addEventListener('click', () => {
    if (gameRunning) {
        sonic.jump();
    } else {
        startGame();
    }
});

// Initial draw
drawBackground();
drawGround();
sonic.draw();
