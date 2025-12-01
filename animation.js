document.addEventListener('DOMContentLoaded', function() {  
   
    const API_URL = 'tracker.php'; 
    const ANIM_SPEED = 20; 
    const MOVE_SPEED = 3;  
    
    const workLayer = document.getElementById('work-layer');
    const animBox = document.getElementById('anim-box');
    const btnPlay = document.getElementById('btn-play'); // Кнопка на головній
    const btnClose = document.getElementById('btn-close');
    const btnStart = document.getElementById('btn-start');
    const btnReload = document.getElementById('btn-reload');
    const logMsg = document.getElementById('log-message');
    const resultsTable = document.getElementById('results-table');
    
    const circleBlue = document.getElementById('circle-blue');
    const circleOrange = document.getElementById('circle-orange');
    
    let timerId = null;
    let eventCounter = 0;
    
    let ball1 = { el: circleBlue, x: 0, y: 0, dx: 0, dy: 0, r: 10, color: 'Blue' };
    let ball2 = { el: circleOrange, x: 0, y: 0, dx: 0, dy: 0, r: 10, color: 'Orange' };

    let boxW = 0;
    let boxH = 0;
    
    // Відкрити вікно анімації
    btnPlay.addEventListener('click', () => {
        workLayer.classList.remove('hidden');
        
        
        btnPlay.disabled = true;
        btnPlay.style.opacity = "0.5";
        btnPlay.style.cursor = "not-allowed";
        
        resetGame();
        
        // Спробуємо очистити сервер, але не блокуємо гру, якщо не вийде
        fetch(API_URL + '?action=clear', { method: 'POST' }).catch(e => console.log('Server clear failed (local?)'));
        localStorage.removeItem('local_logs');
        eventCounter = 0;
        logEvent("Вікно відкрито");
    });

    // Закрити вікно і показати звіт
    btnClose.addEventListener('click', () => {
        stopAnimation();
        workLayer.classList.add('hidden');
                
        btnPlay.disabled = false;
        btnPlay.style.opacity = "1";
        btnPlay.style.cursor = "pointer";
        
        logEvent("Вікно закрито");
        showResults(); 
    });

    // Старт анімації
    btnStart.addEventListener('click', () => {
        btnStart.disabled = true;
        btnStart.style.opacity = "0.5";
        logEvent("Натиснуто START");
        startAnimation();
    });

    // Перезапуск
    btnReload.addEventListener('click', () => {
        resetGame();
        btnReload.classList.add('hidden');
        btnStart.classList.remove('hidden');
        btnStart.disabled = false;
        btnStart.style.opacity = "1";
        logEvent("Натиснуто RELOAD");
    });  

    function resetGame() {
        boxW = animBox.clientWidth;
        boxH = animBox.clientHeight;

        ball1.x = Math.random() * (boxW - 40) + 20; 
        ball1.y = 20; 

        ball2.x = Math.random() * (boxW - 40) + 20;
        ball2.y = boxH - 40; 

        setRandomVelocity(ball1);
        setRandomVelocity(ball2);

        updateView();
    }

    function setRandomVelocity(ball) {
        let angle = Math.random() * Math.PI * 2;
        ball.dx = Math.cos(angle) * MOVE_SPEED;
        ball.dy = Math.sin(angle) * MOVE_SPEED;
    }

    function startAnimation() {
        if (timerId) return;
        timerId = setInterval(updatePhysics, ANIM_SPEED);
    }

    function stopAnimation() {
        if (timerId) {
            clearInterval(timerId);
            timerId = null;
        }
    }

    function updatePhysics() {
        moveBall(ball1);
        moveBall(ball2);
        checkCollision(ball1, ball2);

        let halfH = boxH / 2;
        let bothTop = (ball1.y + 20 < halfH) && (ball2.y + 20 < halfH);
        let bothBottom = (ball1.y > halfH) && (ball2.y > halfH);

        if (bothTop || bothBottom) {
            stopAnimation();
            logEvent("Анімацію зупинено (Умова виконана)");
            btnStart.classList.add('hidden');
            btnReload.classList.remove('hidden');
        }
        updateView();
    }

    function moveBall(b) {
        let nextX = b.x + b.dx;
        let nextY = b.y + b.dy;
        let bounced = false;

        if (nextX <= 0 || nextX + 20 >= boxW) {
            b.dx = -b.dx;
            nextX = b.x + b.dx;
            bounced = true;
        }
        if (nextY <= 0 || nextY + 20 >= boxH) {
            b.dy = -b.dy;
            nextY = b.y + b.dy;
            bounced = true;
        }

        b.x = nextX;
        b.y = nextY;

        let msg = `Move ${b.color} to (${Math.round(b.x)}, ${Math.round(b.y)})`;
        if (bounced) msg += " + WALL HIT";
        
        logEvent(msg);
    }

    function checkCollision(b1, b2) {
        let dx = (b1.x + 10) - (b2.x + 10);
        let dy = (b1.y + 10) - (b2.y + 10);
        let distance = Math.sqrt(dx * dx + dy * dy);

        if (distance < 20) { 
            b1.dx = -b1.dx;
            b1.dy = -b1.dy;
            b2.dx = -b2.dx;
            b2.dy = -b2.dy;
            
            b1.x += b1.dx; 
            b1.y += b1.dy;
            b2.x += b2.dx;
            b2.y += b2.dy;

            logEvent("COLLISION between circles!");
        }
    }

    function updateView() {
        ball1.el.style.left = ball1.x + 'px';
        ball1.el.style.top = ball1.y + 'px';
        ball2.el.style.left = ball2.x + 'px';
        ball2.el.style.top = ball2.y + 'px';
    } 

    function logEvent(message) {
        eventCounter++;
        let now = new Date();
        let timeString = now.toLocaleTimeString() + '.' + now.getMilliseconds();
        
        if (logMsg) logMsg.textContent = `Event #${eventCounter}: ${message}`;

        let eventData = {
            id: eventCounter,
            client_time: timeString,
            msg: message
        };

        // LocalStorage
        try {
            let localLogs = JSON.parse(localStorage.getItem('local_logs') || '[]');
            localLogs.push(eventData);
            localStorage.setItem('local_logs', JSON.stringify(localLogs));
        } catch (e) {
            console.error("Local storage error:", e);
        }

        // Server (Fire and forget)
        // Локально це буде фейлитися, на сервері працюватиме
        fetch(API_URL, {
            method: 'POST',
            body: JSON.stringify(eventData)
        }).catch(() => {}); // Ігноруємо помилки мережі під час гри
    }

    async function showResults() {
        resultsTable.innerHTML = "<p>Завантаження даних...</p>";

        let serverLogs = [];
        let serverError = false;

        // Спроба отримати дані з сервера
        try {
            let resp = await fetch(API_URL);
            if (!resp.ok) throw new Error("Server error");
            
            // --- ТУТ ЗМІНА: Просто читаємо JSON ---
            serverLogs = await resp.json(); 
            
        } catch (e) {
            console.warn("Помилка отримання даних з сервера:", e);
            serverError = true;
        }

        // Отримуємо логи з LocalStorage
        let localLogs = JSON.parse(localStorage.getItem('local_logs') || '[]');

        // Заголовок таблиці
        let html = `
            <h3>Звіт про події</h3>
            ${serverError ? '<p style="color:red; font-size:12px;">Помилка читання JSON з сервера. Перевірте консоль.</p>' : ''}
            <div style="max-height: 400px; overflow-y: auto;">
            <table>
                <thead>
                    <tr>
                        <th colspan="3">SERVER</th>
                        <th colspan="2">LOCAL</th>
                    </tr>
                    <tr>
                        <th>ID</th>
                        <th>Server Time</th>
                        <th>Message</th>
                        <th>Client Time</th>
                        <th>Message</th>
                    </tr>
                </thead>
                <tbody>
        `;

        if (serverLogs.length === 0 && localLogs.length === 0) {
            resultsTable.innerHTML = "<p>Немає записаних подій.</p>";
            return;
        }

        let maxLen = Math.max(serverLogs.length, localLogs.length);
        
        for (let i = 0; i < maxLen; i++) {
            let sRow = serverLogs[i] || { id: '-', server_time: '-', msg: '-' };
            let lRow = localLogs[i] || { id: '-', client_time: '-', msg: '-' };

            let diffStyle = (sRow.msg !== lRow.msg && sRow.msg !== '-') ? 'background: #522;' : '';

            html += `
                <tr style="${diffStyle}">
                    <td>${sRow.id}</td>
                    <td>${sRow.server_time || '-'}</td>
                    <td>${sRow.msg}</td>
                    <td>${lRow.client_time || '-'}</td>
                    <td>${lRow.msg}</td>
                </tr>
            `;
        }

        html += `</tbody></table></div>`;
        html += `<p style="margin-top:10px; font-size:12px;">Подій локально: ${localLogs.length}, На сервері: ${serverLogs.length}</p>`;
        
        resultsTable.innerHTML = html;
        resultsTable.scrollIntoView({ behavior: 'smooth' });
    }
});