window.DentalCatcherGame = (function() {
    let canvas, ctx;
    let animationId;
    let isRunning = false;

    // Game State
    let score = 0;
    let items = [];
    let frameRate = 0;
    let spawnRate = 60;
    
    // Player Image
    let faceImg = new Image();
    faceImg.src = 'ilayda.png';
    
    // Basket (Player)
    let basket = {
        x: 100,
        y: 350,
        width: 80,
        height: 25
    };

    function init(c) {
        canvas = c;
        ctx = canvas.getContext('2d');
        basket.y = canvas.height - 40; // Pin to bottom
        reset();
    }

    function reset() {
        score = 0;
        items = [];
        frameRate = 0;
        spawnRate = 60;
        basket.x = canvas.width / 2 - basket.width / 2;
        document.getElementById('game-score').innerText = 'Skor: 0';
    }

    function start() {
        if(isRunning) return;
        isRunning = true;
        reset();
        
        // Listeners for dragging basket
        canvas.addEventListener('touchmove', touchMove, {passive: false});
        canvas.addEventListener('mousemove', mouseMove);
        canvas.addEventListener('touchstart', touchMove, {passive: false});

        loop();
    }

    function stop() {
        isRunning = false;
        cancelAnimationFrame(animationId);
        canvas.removeEventListener('touchmove', touchMove);
        canvas.removeEventListener('mousemove', mouseMove);
        canvas.removeEventListener('touchstart', touchMove);
    }

    function moveBasketTo(clientX, e) {
        const rect = canvas.getBoundingClientRect();
        let scaleX = canvas.width / rect.width;
        let x = (clientX - rect.left) * scaleX;
        
        // Center basket on cursor
        basket.x = x - basket.width / 2;
        
        // Clamp to screen bounds
        if(basket.x < 0) basket.x = 0;
        if(basket.x + basket.width > canvas.width) basket.x = canvas.width - basket.width;
    }

    function touchMove(e) {
        e.preventDefault();
        moveBasketTo(e.touches[0].clientX, e);
    }

    function mouseMove(e) {
        moveBasketTo(e.clientX, e);
    }

    function update() {
        frameRate++;

        // Spawn Items
        if(frameRate % spawnRate === 0) {
            let isGood = Math.random() > 0.4; // 60% chance for an Apple/Tooth (Good), 40% for Candy (Bad)
            items.push({
                x: Math.random() * (canvas.width - 20),
                y: -20,
                size: 20,
                type: isGood ? 'good' : 'bad',
                speed: Math.random() * 2 + 1.5 + (score / 30) // Speeds up slowly
            });
        }

        for(let i = 0; i < items.length; i++) {
            let item = items[i];
            item.y += item.speed;

            // Check collision with basket
            if(item.x < basket.x + basket.width &&
               item.x + item.size > basket.x &&
               item.y + item.size > basket.y &&
               item.y < basket.y + basket.height) {
                
                // Caught!
                if(item.type === 'good') {
                    score += 1;
                    if (window.playSFX) window.playSFX('score');
                    document.getElementById('game-score').innerText = 'Skor: ' + score;
                    // Increase difficulty
                    if(score % 10 === 0 && spawnRate > 25) spawnRate -= 5;
                } else {
                    // Bad item caught -> Game Over
                    gameOver();
                }
                
                items.splice(i, 1);
                i--;
                continue;
            }

            // Missed item
            if(item.y > canvas.height) {
                if(item.type === 'good') {
                    // Missed a good item! You could deduct points, but for now just delete.
                    // Or end game. Let's make it forgiving.
                }
                items.splice(i, 1);
                i--;
            }
        }
    }

    function draw() {
        // Bg Gradient (Sky and Sun)
        let grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
        grad.addColorStop(0, '#59d2fe'); // Light blue sky
        grad.addColorStop(1, '#e8f9fd'); // Horizon white
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Draw Sun
        ctx.fillStyle = '#fce803';
        ctx.beginPath();
        ctx.arc(40, 40, 25, 0, Math.PI*2);
        ctx.fill();

        // Draw Player (Ilayda Face holding basket)
        // Basket Tray
        ctx.fillStyle = '#ff85a1'; // Pink tray
        ctx.beginPath();
        ctx.roundRect(basket.x, basket.y, basket.width, basket.height, [5, 5, 20, 20]);
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 3;
        ctx.stroke();

        // Face Image below/behind basket
        if (faceImg.complete && faceImg.naturalWidth !== 0) {
            ctx.save();
            ctx.beginPath();
            // Draw a circle centered below the basket
            let faceRadius = 25;
            let faceX = basket.x + basket.width / 2;
            let faceY = basket.y + faceRadius + 5;
            
            ctx.arc(faceX, faceY, faceRadius, 0, Math.PI * 2);
            ctx.clip();
            ctx.drawImage(faceImg, faceX - faceRadius, faceY - faceRadius, faceRadius * 2, faceRadius * 2);
            ctx.restore();
            
            // Draw arms reaching to tray
            ctx.strokeStyle = '#ffccaa'; // skin tone
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(faceX - faceRadius + 5, faceY);
            ctx.lineTo(basket.x + 10, basket.y + basket.height);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(faceX + faceRadius - 5, faceY);
            ctx.lineTo(basket.x + basket.width - 10, basket.y + basket.height);
            ctx.stroke();
        }

        // Draw Items
        for(let i=0; i<items.length; i++) {
            let item = items[i];
            
            if(item.type === 'good') {
                // Drawing a tooth as the "good" item
                ctx.fillStyle = '#fff';
                ctx.beginPath();
                ctx.fillRect(item.x, item.y, item.size, item.size - 5);
                ctx.fillRect(item.x, item.y + item.size - 5, item.size / 2 - 2, 5); // left root
                ctx.fillRect(item.x + item.size / 2 + 2, item.y + item.size - 5, item.size / 2 - 2, 5); // right root
                
                ctx.strokeStyle = '#555';
                ctx.lineWidth = 1;
                ctx.strokeRect(item.x, item.y, item.size, item.size - 5);
            } else {
                // Drawing a poisoned purple candy block
                ctx.fillStyle = '#8a2be2'; 
                ctx.beginPath();
                ctx.arc(item.x + item.size/2, item.y + item.size/2, item.size/2, 0, Math.PI*2);
                ctx.fill();
                
                // wrapper tails (Greenish toxic)
                ctx.fillStyle = '#adff02';
                ctx.beginPath();
                ctx.moveTo(item.x, item.y + item.size/2);
                ctx.lineTo(item.x - 5, item.y);
                ctx.lineTo(item.x - 5, item.y + item.size);
                ctx.fill();
                
                ctx.beginPath();
                ctx.moveTo(item.x + item.size, item.y + item.size/2);
                ctx.lineTo(item.x + item.size + 5, item.y);
                ctx.lineTo(item.x + item.size + 5, item.y + item.size);
                ctx.fill();
            }
        }
    }

    function loop() {
        if(!isRunning) return;
        update();
        draw();
        animationId = requestAnimationFrame(loop);
    }

    function gameOver() {
        stop();
        if (window.playSFX) window.playSFX('die');
        
        let insults = [
            "Zehirli şekeri yedin! Sepetin delindi.",
            "Görme bozukluğun mu var? O şeker mor renkliydi!",
            "Diş hekimisin ama çürük yiyorsun, tebrikler!",
            "Elindeki sepeti tutmaktan acizsin...",
            "Biraz daha hızlı olsan belki yakalardın :)",
            "Kaya bunu gözü kapalı oynuyor vallahi."
        ];
        let randInsult = insults[Math.floor(Math.random() * insults.length)];
        window.showGameOver(randInsult);
    }

    return {
        init, start, stop
    };
})();
