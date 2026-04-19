window.FlappyToothGame = (function () {
    let canvas, ctx;
    let animationId;
    let isRunning = false;

    // Game Variables
    let frames = 0;
    let score = 0;
    let tooth = {};
    let pipes = [];

    // Image Resources
    let faceImg = new Image();
    faceImg.src = 'ilayda.png'; // Make sure this exists in the folder

    // Constants
    const gravity = 0.25;
    const jump = -5;
    const speed = 2.5;
    const pipeWidth = 60;
    const pipeGap = 130;
    const groundHeight = 50;

    function init(c) {
        canvas = c;
        ctx = canvas.getContext('2d');
        reset();
    }

    function reset() {
        frames = 0;
        score = 0;
        tooth = { x: 60, y: 150, radius: 18, velocity: 0 };
        pipes = [];
    }

    function start() {
        if (isRunning) return;
        isRunning = true;
        reset();

        // Touch/Click listener
        canvas.addEventListener('touchstart', flap, { passive: false });
        canvas.addEventListener('mousedown', flap);

        loop();
    }

    function stop() {
        isRunning = false;
        cancelAnimationFrame(animationId);
        canvas.removeEventListener('touchstart', flap);
        canvas.removeEventListener('mousedown', flap);
    }

    function flap(e) {
        if (e) e.preventDefault();
        tooth.velocity = jump;
        if (window.playSFX) window.playSFX('jump');
    }

    function update() {
        // Physics
        tooth.velocity += gravity;
        tooth.y += tooth.velocity;

        // Ground collision
        if (tooth.y + tooth.radius >= canvas.height - groundHeight) {
            tooth.y = canvas.height - groundHeight - tooth.radius;
            gameOver();
        }
        // Ceiling
        if (tooth.y - tooth.radius <= 0) {
            tooth.y = tooth.radius;
            tooth.velocity = 0;
        }

        // Generate Pipes
        if (frames > 0 && frames % 100 === 0) {
            let maxTopPipeHeight = canvas.height - groundHeight - pipeGap - 20;
            let topHeight = Math.random() * (maxTopPipeHeight - 40) + 40;

            pipes.push({ x: canvas.width, y: 0, w: pipeWidth, h: topHeight, passed: false, type: 'top' });
            pipes.push({ x: canvas.width, y: topHeight + pipeGap, w: pipeWidth, h: canvas.height - groundHeight - (topHeight + pipeGap), passed: false, type: 'bottom' });
        }

        // Update Pipes
        for (let i = 0; i < pipes.length; i++) {
            let p = pipes[i];
            p.x -= speed;

            // Collision Check (Circle vs Rectangle)
            let closestX = clamp(tooth.x, p.x, p.x + p.w);
            let closestY = clamp(tooth.y, p.y, p.y + p.h);
            let distanceX = tooth.x - closestX;
            let distanceY = tooth.y - closestY;
            let distanceSquared = (distanceX * distanceX) + (distanceY * distanceY);

            if (distanceSquared < (tooth.radius * tooth.radius)) {
                gameOver();
            }

            // Score logic
            if (p.type === 'top' && !p.passed && tooth.x > p.x + p.w) {
                p.passed = true;
                score += 1;
                if (window.playSFX) window.playSFX('score');
            }

            // Remove off-screen pipes
            if (p.x + p.w < 0) {
                pipes.splice(i, 1);
                i--;
            }
        }
    }

    function clamp(val, min, max) {
        return Math.max(min, Math.min(max, val));
    }

    function draw() {
        // 1. Sky Background (Classic Flappy Bird Blue)
        ctx.fillStyle = '#70c5ce';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Clouds (Simple circles)
        ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.beginPath();
        ctx.arc(50, 100, 20, 0, Math.PI * 2);
        ctx.arc(80, 100, 30, 0, Math.PI * 2);
        ctx.arc(110, 100, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(200, 150, 20, 0, Math.PI * 2);
        ctx.arc(230, 150, 30, 0, Math.PI * 2);
        ctx.fill();

        // 2. Pipes (Classic Green)
        for (let i = 0; i < pipes.length; i++) {
            let p = pipes[i];

            // Pipe Body
            ctx.fillStyle = '#73bf2e';
            ctx.fillRect(p.x, p.y, p.w, p.h);

            // Pipe Border & Shading
            ctx.lineWidth = 2;
            ctx.strokeStyle = '#543847';
            ctx.strokeRect(p.x, p.y, p.w, p.h);
            ctx.fillStyle = '#9ce659'; // Highlight
            ctx.fillRect(p.x + 5, p.y, 5, p.h);

            // Pipe Cap (Lip)
            let capHeight = 20;
            let capWidth = p.w + 10;
            let capX = p.x - 5;
            let capY = p.type === 'top' ? (p.y + p.h - capHeight) : p.y;

            ctx.fillStyle = '#73bf2e';
            ctx.fillRect(capX, capY, capWidth, capHeight);
            ctx.strokeRect(capX, capY, capWidth, capHeight);
            ctx.fillStyle = '#9ce659';
            ctx.fillRect(capX + 5, capY, 5, capHeight);
        }

        // 3. Ground
        let groundOffset = (frames * speed) % 30; // Scrolling dirt effect
        ctx.fillStyle = '#ded895';
        ctx.fillRect(0, canvas.height - groundHeight, canvas.width, groundHeight);
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#543847';
        ctx.beginPath();
        ctx.moveTo(0, canvas.height - groundHeight);
        ctx.lineTo(canvas.width, canvas.height - groundHeight);
        ctx.stroke();

        // Ground Stripes
        ctx.strokeStyle = '#73bf2e';
        ctx.lineWidth = 15;
        for (let i = -30; i < canvas.width + 30; i += 30) {
            ctx.beginPath();
            ctx.moveTo(i - groundOffset, canvas.height - groundHeight);
            ctx.lineTo(i - groundOffset - 15, canvas.height - groundHeight + 15);
            ctx.stroke();
        }

        // 4. Draw Player (Face cropped into circle + Wing)
        ctx.save();
        ctx.translate(tooth.x, tooth.y);

        // Rotation based on velocity
        let rotation = Math.min(Math.PI / 4, Math.max(-Math.PI / 4, (tooth.velocity * 0.1)));
        ctx.rotate(rotation);

        // Circular clipping mask for the face
        ctx.beginPath();
        ctx.arc(0, 0, tooth.radius, 0, Math.PI * 2);
        ctx.clip();

        if (faceImg.complete && faceImg.naturalWidth !== 0) {
            // Draw custom face
            ctx.drawImage(faceImg, -tooth.radius, -tooth.radius, tooth.radius * 2, tooth.radius * 2);
        } else {
            // Fallback (White Bird/Tooth)
            ctx.fillStyle = '#fafafa';
            ctx.fill();
            // Eye
            ctx.fillStyle = '#000';
            ctx.beginPath();
            ctx.arc(8, -5, 3, 0, Math.PI * 2);
            ctx.fill();
        }

        // Draw little Wing
        ctx.restore(); // Undo clip to draw wing outside boundary
        ctx.save();
        ctx.translate(tooth.x, tooth.y);
        ctx.rotate(rotation);
        ctx.fillStyle = '#fce803'; // Yellow flappy wing
        ctx.beginPath();
        let wingY = (frames % 10 < 5) ? 5 : -5; // Flapping anim
        ctx.ellipse(-10, wingY, 8, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();

        // 5. Draw Helper Text / Score Messages
        let message = "";
        if (score === 0) message = "ZIPlAMAK ICIN DOKUN!";
        else if (score >= 1 && score < 5) message = "Aferin böyle devam!";
        else if (score >= 5 && score < 10) message = "Uçuyorsun güzellik...";
        else if (score >= 10 && score < 20) message = "Süpersin bebeğim!";
        else if (score >= 20 && score < 30) message = "Seni çok seviyorum ❤️";
        else if (score >= 30) message = "Harikasın aşkım!";

        if (score === 0 && frames % 60 < 30) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
            ctx.font = "bold 20px sans-serif";
            ctx.textAlign = "center";
            ctx.fillText(message, canvas.width / 2, canvas.height - groundHeight - 50);
        } else if (score > 0) {
            ctx.fillStyle = 'rgba(255, 0, 127, 0.9)'; // bold pink
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 3;
            ctx.font = "bold 22px 'Outfit', sans-serif";
            ctx.textAlign = "center";
            ctx.strokeText(message, canvas.width / 2, canvas.height - groundHeight - 50);
            ctx.fillText(message, canvas.width / 2, canvas.height - groundHeight - 50);
        }

        // 6. Draw Massive Live Score
        ctx.fillStyle = '#fff';
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 5;
        ctx.font = "bold 40px 'Press Start 2P', monospace";
        ctx.textAlign = "center";

        let scoreStr = score.toString();
        // Drop shadow / stroke
        ctx.strokeText(scoreStr, canvas.width / 2, 70);
        ctx.fillText(scoreStr, canvas.width / 2, 70);
    }

    function loop() {
        if (!isRunning) return;
        update();
        draw();
        frames++;
        animationId = requestAnimationFrame(loop);
    }

    function gameOver() {
        stop();
        if (window.playSFX) window.playSFX('die');

        let insults = [
            "Beceriksiz kız, bi uçuramadın!",
            "Boruyu boydan görmedin galiba",
            "Gözün körelmiş senin İlayda =)",
            "Bu ne hız yiğidim, hemen çakıldın?",
            "Şaşı mısın ağaç yaşken eğilir, kuş uçarken dirilir!",
            "Böyle oynarsan sana kız mız yok!",
            "Pek de nazlı uçuyordun, noldu yapıştırdın suratı boruya!"
        ];
        let randInsult = insults[Math.floor(Math.random() * insults.length)];
        window.showGameOver(randInsult);
    }

    return {
        init, start, stop
    };
})();
