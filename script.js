// --- BACKEND URL ---
// Change this to your deployed URL later if not running locally
const API_URL = window.location.hostname.includes('localhost') ? 'http://localhost:3000/api' : '/api';

// --- NAVIGATION ---
function openScreen(screenId, title) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById('screen-' + screenId).classList.add('active');
    
    document.getElementById('page-title').textContent = title;
    document.getElementById('back-btn').style.display = 'block';

    if(screenId === 'dersler') loadDersler();
    if(screenId === 'muzik') loadMusicList();
}

function goHome() {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById('screen-home').classList.add('active');
    
    document.getElementById('page-title').textContent = 'FOR ILAYDA';
    document.getElementById('back-btn').style.display = 'none';
}

// --- DERSLER ---
async function loadDersler() {
    const container = document.getElementById('ders-list');
    container.innerHTML = '<p style="text-align: center;">> YUKLENIYOR...</p>';

    try {
        const response = await fetch(`${API_URL}/dersler`);
        const dersler = await response.json();
        
        container.innerHTML = ''; // clear

        dersler.forEach(ders => {
            const row = document.createElement('div');
            row.className = 'ders-row';
            row.innerHTML = `
                <div class="ders-title">${ders.name}</div>
                <div class="ders-inputs">
                    <div class="ders-side">
                        <label>ILAYDA</label>
                        <input type="number" id="me_${ders.dersId}" value="${ders.myScore}" min="0" max="100" onchange="saveDers('${ders.dersId}')" onkeyup="updateColors('${ders.dersId}')">
                    </div>
                    <div class="ders-side">
                        <label>HUSEYIN</label>
                        <input type="number" id="you_${ders.dersId}" value="${ders.yourScore}" min="0" max="100" onchange="saveDers('${ders.dersId}')" onkeyup="updateColors('${ders.dersId}')">
                    </div>
                </div>
            `;
            container.appendChild(row);
        });
        
        dersler.forEach(ders => {
            updateColors(ders.dersId);
        });
        
        calculateDersSummary();
    } catch (error) {
        console.error("Dersler yüklenirken hata:", error);
        container.innerHTML = '<p style="color: red; text-align: center;">> SUNUCU BAGLANTISI KOPTU</p>';
    }
}

function updateColors(id) {
    const meInput = document.getElementById(`me_${id}`);
    const youInput = document.getElementById(`you_${id}`);
    
    if(!meInput || !youInput) return;

    const meVal = parseFloat(meInput.value);
    const youVal = parseFloat(youInput.value);

    // Default border
    meInput.style.borderColor = '#555';
    youInput.style.borderColor = '#555';
    meInput.style.boxShadow = 'none';
    youInput.style.boxShadow = 'none';

    if (!isNaN(meVal) && !isNaN(youVal)) {
        if (meVal > youVal) {
            meInput.style.borderColor = 'var(--win-color)';
            meInput.style.boxShadow = '0 0 10px var(--win-color)';
            youInput.style.borderColor = 'var(--lose-color)';
        } else if (youVal > meVal) {
            meInput.style.borderColor = 'var(--lose-color)';
            youInput.style.borderColor = 'var(--win-color)';
            youInput.style.boxShadow = '0 0 10px var(--win-color)';
        } else {
            meInput.style.color = "var(--tie-color)";
            youInput.style.color = "var(--tie-color)";
        }
    }
    
    calculateDersSummary();
}

function calculateDersSummary() {
    let ilaydaCount = 0;
    let huseyinCount = 0;
    let tieCount = 0;

    const rows = document.querySelectorAll('.ders-row');
    rows.forEach(row => {
        const inputs = row.querySelectorAll('input[type="number"]');
        if(inputs.length === 2) {
            let ilaydaVal = parseInt(inputs[0].value) || 0;
            let huseyinVal = parseInt(inputs[1].value) || 0;
            
            if(ilaydaVal > huseyinVal) ilaydaCount++;
            else if(huseyinVal > ilaydaVal) huseyinCount++;
            else tieCount++;
        }
    });

    const summaryDiv = document.getElementById('ders-summary');
    if(!summaryDiv) return;
    
    summaryDiv.style.display = 'block';

    if (ilaydaCount > huseyinCount) {
        summaryDiv.innerHTML = `<h3 style="color:var(--win-color); font-family:var(--font-arcade); font-size: 1.1rem; margin-bottom:15px; text-shadow: 0 2px 4px rgba(0,0,0,0.8);">ILAYDA ONDE!</h3>
        <p style="font-size: 1.1rem;">İlayda: <b>${ilaydaCount}</b> | Hüseyin: <b>${huseyinCount}</b> | Berabere: <b>${tieCount}</b></p>`;
    } else if (huseyinCount > ilaydaCount) {
        summaryDiv.innerHTML = `<h3 style="color:#59d2fe; font-family:var(--font-arcade); font-size: 1.1rem; margin-bottom:15px; text-shadow: 0 2px 4px rgba(0,0,0,0.8);">HUSEYIN FARK ATIYOR!</h3>
        <p style="font-size: 1.1rem;">İlayda: <b>${ilaydaCount}</b> | Hüseyin: <b>${huseyinCount}</b> | Berabere: <b>${tieCount}</b></p>`;
    } else {
        summaryDiv.innerHTML = `<h3 style="color:var(--tie-color); font-family:var(--font-arcade); font-size: 1.1rem; margin-bottom:15px; text-shadow: 0 2px 4px rgba(0,0,0,0.8);">TANSIYON YUKSEK, DURUM BERABERE!</h3>
        <p style="font-size: 1.1rem;">İlayda: <b>${ilaydaCount}</b> | Hüseyin: <b>${huseyinCount}</b> | Berabere: <b>${tieCount}</b></p>`;
    }
}

async function saveDers(dersId) {
    let me = parseInt(document.getElementById(`me_${dersId}`).value) || 0;
    let you = parseInt(document.getElementById(`you_${dersId}`).value) || 0;

    if (me > 100) me = 100;
    if (me < 0) me = 0;
    if (you > 100) you = 100;
    if (you < 0) you = 0;

    document.getElementById(`me_${dersId}`).value = me;
    document.getElementById(`you_${dersId}`).value = you;
    
    updateColors(dersId);
    calculateDersSummary();

    try {
        await fetch(`${API_URL}/dersler/${dersId}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                myScore: me,
                yourScore: you
            })
        });
    } catch (error) {
        console.error("Ders kaydedilemedi:", error);
    }
}

// --- MÜZİK ---
async function addMusic() {
    const singerInput = document.getElementById('music-singer');
    const songInput = document.getElementById('music-song');

    const singer = singerInput.value.trim();
    const song = songInput.value.trim();

    if (!singer || !song) {
        alert("HATA: EKSIK VERI GIRISI");
        return;
    }

    try {
        await fetch(`${API_URL}/muzik`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                singer: singer,
                song: song,
                date: new Date().toLocaleString('tr-TR')
            })
        });

        // Clear inputs
        singerInput.value = '';
        songInput.value = '';

        // Reload
        loadMusicList();
    } catch (error) {
        console.error("Müzik kaydedilemedi:", error);
    }
}

async function loadMusicList() {
    const container = document.getElementById('music-list');
    container.innerHTML = '<p style="text-align: center;">> VERI GETIRILIYOR...</p>';

    try {
        const response = await fetch(`${API_URL}/muzik`);
        const musicList = await response.json();

        container.innerHTML = '';

        if(musicList.length === 0) {
            container.innerHTML = '<p style="text-align: center;">> KAYIT BULUNAMADI.</p>';
            return;
        }

        musicList.forEach(m => {
            const div = document.createElement('div');
            div.className = 'music-item';
            div.innerHTML = `
                <div style="display:flex; justify-content:space-between; align-items:center;">
                    <div class="music-item-title">${m.singer} - ${m.song}</div>
                    <button onclick="deleteMusic('${m.id}')" style="background:red; color:white; border:none; padding:5px 10px; border-radius:5px; cursor:pointer;">Sil</button>
                </div>
                <div class="music-item-date">${m.date}</div>
            `;
            container.appendChild(div);
        });
    } catch (error) {
        console.error("Müzikler yüklenirken hata:", error);
        container.innerHTML = '<p style="color: red; text-align: center;">> SUNUCU BAGLANTISI KOPTU</p>';
    }
}

async function deleteMusic(id) {
    if(!confirm("Silmek istediğine emin misin?")) return;
    try {
        await fetch(`${API_URL}/muzik/${id}`, { method: 'DELETE' });
        loadMusicList();
    } catch (err) {
        console.error(err);
    }
}

// --- OYUNLAR (GAMES) ---
let currentGame = null;

function showGameOver(insult) {
    document.getElementById('game-overlay').style.display = 'flex';
    document.getElementById('game-title').innerText = 'OYUN BITTI';
    
    // Check if there is an insult string passed
    if (insult) {
        let sc = document.getElementById('game-score');
        sc.innerHTML = sc.innerText + `<br><br><span style="color:var(--lose-color); font-size:0.8rem;">${insult}</span>`;
    }
}

function startFlappyTooth() {
    document.getElementById('game-menu').style.display = 'none';
    document.getElementById('game-container').style.display = 'block';
    document.getElementById('game-overlay').style.display = 'none';
    
    const instr = document.getElementById('game-instructions');
    instr.style.display = 'block';
    instr.innerHTML = "<strong>Amacın:</strong> Ekrana dokunarak kuşu (veya kendini) uçurmak.<br>Yeşil borulara çarparsan düşersin!";

    const canvas = document.getElementById('gameCanvas');
    window.FlappyToothGame.init(canvas);
    currentGame = window.FlappyToothGame;
    currentGame.start();
}

function startDentalCatcher() {
    document.getElementById('game-menu').style.display = 'none';
    document.getElementById('game-container').style.display = 'block';
    document.getElementById('game-overlay').style.display = 'none';
    
    const instr = document.getElementById('game-instructions');
    instr.style.display = 'block';
    instr.innerHTML = "<strong>Amacın:</strong> Sepeti sağa sola sürükleyerek düşen temiz dişleri yakalamak.<br>Zehirli şekerleri (mor) yersen oyun biter!";

    const canvas = document.getElementById('gameCanvas');
    window.DentalCatcherGame.init(canvas);
    currentGame = window.DentalCatcherGame;
    currentGame.start();
}

function restartCurrentGame() {
    document.getElementById('game-overlay').style.display = 'none';
    if(currentGame) {
        currentGame.start();
    }
}

function exitGame() {
    if(currentGame) {
        currentGame.stop();
        currentGame = null;
    }
    document.getElementById('game-container').style.display = 'none';
    document.getElementById('game-instructions').style.display = 'none';
    document.getElementById('game-menu').style.display = 'block';
}

// --- SES EFEKTLERİ (SFX) ---
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

window.playSFX = function(type) {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    
    if (type === 'jump') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(300, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(600, audioCtx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.1);
    } else if (type === 'score') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(800, audioCtx.currentTime);
        osc.frequency.setValueAtTime(1200, audioCtx.currentTime + 0.05);
        gain.gain.setValueAtTime(0.05, audioCtx.currentTime);
        gain.gain.linearRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.1);
    } else if (type === 'die') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(150, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(40, audioCtx.currentTime + 0.3);
        gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.3);
    }
};

// --- HAPTIC FEEDBACK (TİTREŞİM) ---
// Ekrana her dokunulduğunda çok hafif bir titreşim sağlar (Mobil cihazlar destekliyorsa)
function triggerHaptic() {
    if (navigator.vibrate) {
        navigator.vibrate(15); // 15ms short tick
    }
}

document.body.addEventListener('touchstart', triggerHaptic, { passive: true });
document.body.addEventListener('mousedown', triggerHaptic, { passive: true });
