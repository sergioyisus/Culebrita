const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreElement = document.getElementById('score');
const highScoreElement = document.getElementById('highScore');
const gameOverMsg = document.getElementById('gameOverMsg');

// Setup grid
const gridSize = 20;
const tileCount = canvas.width / gridSize;

// Game state
let snake = [
    {x: 10, y: 10}
];
let food = {x: 15, y: 15};
let dx = 0;
let dy = 0;
let score = 0;
let highScore = localStorage.getItem('snakeHighScore') || 0;
highScoreElement.textContent = highScore;
let isGameOver = false;
let gameSpeed = 100;
let inputQueue = [];

// Nokia Colors
const colorBg = '#879571';
const colorFg = '#1b2a1a';

function main() {
    if (isGameOver) return;
    
    setTimeout(() => {
        requestAnimationFrame(main);
    }, gameSpeed);

    update();
    draw();
}

function update() {
    // Process input queue
    if (inputQueue.length > 0) {
        const nextInput = inputQueue.shift();
        if (nextInput.dx !== 0 && dx === -nextInput.dx && snake.length > 1) {
            // Ignore reverse
        } else if (nextInput.dy !== 0 && dy === -nextInput.dy && snake.length > 1) {
            // Ignore reverse
        } else {
            dx = nextInput.dx;
            dy = nextInput.dy;
        }
    }

    if (dx === 0 && dy === 0) return; // Not started yet

    // Calculate new head
    const head = {x: snake[0].x + dx, y: snake[0].y + dy};

    // Collision with walls
    if (head.x < 0 || head.x >= tileCount || head.y < 0 || head.y >= tileCount) {
        gameOver();
        return;
    }

    // Collision with self
    for (let i = 0; i < snake.length; i++) {
        if (head.x === snake[i].x && head.y === snake[i].y) {
            gameOver();
            return;
        }
    }

    snake.unshift(head);

    // Check food collision
    if (head.x === food.x && head.y === food.y) {
        score += 10;
        scoreElement.textContent = score;
        if (score > highScore) {
            highScore = score;
            highScoreElement.textContent = highScore;
            localStorage.setItem('snakeHighScore', highScore);
        }
        // Increase speed slightly
        if (gameSpeed > 50) {
            gameSpeed -= 2;
        }
        spawnFood();
    } else {
        snake.pop(); // Remove tail if no food eaten
    }
}

function draw() {
    // Clear canvas
    ctx.fillStyle = colorBg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw grid points (optional, for visual texture)
    ctx.fillStyle = 'rgba(27, 42, 26, 0.1)';
    for (let i = 0; i < tileCount; i++) {
        for (let j = 0; j < tileCount; j++) {
            ctx.fillRect(i * gridSize + 1, j * gridSize + 1, 2, 2);
        }
    }

    // Draw snake
    ctx.fillStyle = colorFg;
    snake.forEach((part, index) => {
        // Leave a 1px gap between segments to look like discrete blocks
        ctx.fillRect(part.x * gridSize + 1, part.y * gridSize + 1, gridSize - 2, gridSize - 2);
    });

    // Draw food
    ctx.fillStyle = colorFg;
    // Food can be a slightly different shape, e.g., a smaller square
    ctx.fillRect(food.x * gridSize + 3, food.y * gridSize + 3, gridSize - 6, gridSize - 6);
}

function spawnFood() {
    let newFood;
    let isOnSnake = true;
    while (isOnSnake) {
        newFood = {
            x: Math.floor(Math.random() * tileCount),
            y: Math.floor(Math.random() * tileCount)
        };
        // Check if new food is on snake
        isOnSnake = snake.some(part => part.x === newFood.x && part.y === newFood.y);
    }
    food = newFood;
}

function gameOver() {
    isGameOver = true;
    gameOverMsg.style.display = 'block';
}

function resetGame() {
    snake = [{x: 10, y: 10}];
    score = 0;
    scoreElement.textContent = score;
    dx = 0;
    dy = 0;
    gameSpeed = 100;
    inputQueue = [];
    isGameOver = false;
    gameOverMsg.style.display = 'none';
    spawnFood();
    main();
}

// Input handling
document.addEventListener('keydown', (e) => {
    // Prevent default scrolling for arrow keys
    if(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].indexOf(e.code) > -1) {
        e.preventDefault();
    }

    if (isGameOver) {
        if (e.code === 'Space' || e.code === 'Enter') {
            resetGame();
        }
        return;
    }

    switch (e.key) {
        case 'ArrowUp':
        case 'w':
            inputQueue.push({dx: 0, dy: -1}); break;
        case 'ArrowDown':
        case 's':
            inputQueue.push({dx: 0, dy: 1}); break;
        case 'ArrowLeft':
        case 'a':
            inputQueue.push({dx: -1, dy: 0}); break;
        case 'ArrowRight':
        case 'd':
            inputQueue.push({dx: 1, dy: 0}); break;
    }
});

// On-screen controls
function setDirection(newDx, newDy) {
    if (isGameOver) {
        resetGame();
        return;
    }
    inputQueue.push({dx: newDx, dy: newDy});
}

['touchstart', 'mousedown'].forEach(evt => {
    document.getElementById('btn-up').addEventListener(evt, (e) => { e.preventDefault(); setDirection(0, -1); });
    document.getElementById('btn-down').addEventListener(evt, (e) => { e.preventDefault(); setDirection(0, 1); });
    document.getElementById('btn-left').addEventListener(evt, (e) => { e.preventDefault(); setDirection(-1, 0); });
    document.getElementById('btn-right').addEventListener(evt, (e) => { e.preventDefault(); setDirection(1, 0); });
});

// Swipe controls for canvas
let touchStartX = 0;
let touchStartY = 0;

canvas.addEventListener('touchstart', e => {
    touchStartX = e.changedTouches[0].screenX;
    touchStartY = e.changedTouches[0].screenY;
}, {passive: true});

canvas.addEventListener('touchend', e => {
    let touchEndX = e.changedTouches[0].screenX;
    let touchEndY = e.changedTouches[0].screenY;
    handleSwipe(touchStartX, touchStartY, touchEndX, touchEndY);
}, {passive: true});

function handleSwipe(startX, startY, endX, endY) {
    if (isGameOver) {
        resetGame();
        return;
    }
    const diffX = endX - startX;
    const diffY = endY - startY;
    
    if (Math.abs(diffX) > Math.abs(diffY)) {
        if (Math.abs(diffX) > 30) {
            if (diffX > 0) setDirection(1, 0);
            else setDirection(-1, 0);
        }
    } else {
        if (Math.abs(diffY) > 30) {
            if (diffY > 0) setDirection(0, 1);
            else setDirection(0, -1);
        }
    }
}

gameOverMsg.addEventListener('click', () => { if (isGameOver) resetGame(); });
gameOverMsg.addEventListener('touchstart', (e) => { e.preventDefault(); if (isGameOver) resetGame(); });

// Start the game initially
spawnFood();
main();
