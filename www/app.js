// 1. البيانات والتحميل
    let zikrs = JSON.parse(localStorage.getItem('zikrs')) || [
        { name: "سبحان الله", count: 0, goal: 33, total: 0 },
        { name: "الحمد لله", count: 0, goal: 33, total: 0 },
        { name: "الله أكبر", count: 0, goal: 34, total: 0 },
        { name: "لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير", count: 0, goal: 1, total: 0 }
    ];

    let currentIdx = parseInt(localStorage.getItem('currentZikrIdx')) || 0;
    let autoInterval = null;
    let dayLog = JSON.parse(localStorage.getItem('dayLog')) || {};
    let dayDetail = JSON.parse(localStorage.getItem('dayDetail')) || {};
    let vibrationEnabled = localStorage.getItem('vibrationEnabled') !== 'false';
    if (localStorage.getItem('theme') === 'dark') { document.body.classList.add('dark-mode'); document.getElementById('themeToggle').innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>'; }

    let prayerMode = localStorage.getItem('prayerMode') === 'true';
    const loadDay = new Date().toDateString();
    zikrs.forEach(z => { if (z.day !== loadDay) { z.today = 0; z.day = loadDay; } });
    const SEAL_NAME = "لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير";
    if (!zikrs.some(z => z.name === SEAL_NAME)) { zikrs.splice(3, 0, { name: SEAL_NAME, count: 0, goal: 1, total: 0, today: 0, day: loadDay }); if (currentIdx >= 3) currentIdx++; }

    const ring = document.getElementById('progressRing');
    const radius = ring.r.baseVal.value;
    const circumference = 2 * Math.PI * radius;
    ring.style.strokeDasharray = `${circumference} ${circumference}`;

    // دالة الاهتزاز - محسنة
    function doVibrate(duration = 10) {
        if (!vibrationEnabled) return;
        
        try {
            // التحقق من وجود خاصية الاهتزاز
            if (window.navigator && window.navigator.vibrate) {
                window.navigator.vibrate(duration);
            } 
            // لبعض المتصفحات على Android
            else if (window.navigator && window.navigator.webkitVibrate) {
                window.navigator.webkitVibrate(duration);
            }
            // للمتصفحات القديمة
            else if (window.navigator && window.navigator.mozVibrate) {
                window.navigator.mozVibrate(duration);
            }
        } catch(e) {
            console.log("Vibration not supported:", e);
        }
    }

    // تحديث حالة زر الاهتزاز
    function updateVibrationButton() {
        const btn = document.getElementById('vibrationToggle');
        if (!btn) return;
        if (vibrationEnabled) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    }

    // الأذكار التي تظهر لها الدائرة فقط
    const RING_ZIKRS = ["سبحان الله", "الحمد لله", "الله أكبر"];
    const RING_TARGET = 33;

    // 2. تحديث الشاشة
    function updateDisplay() {
        let z = zikrs[currentIdx];
        
        const nameEl = document.getElementById('activeZikrName');
        nameEl.innerText = z.name;
        nameEl.style.fontSize = (z.name === SEAL_NAME) ? '0.78rem' : '';
        nameEl.style.lineHeight = (z.name === SEAL_NAME) ? '1.6' : '';
        if (window._lastZikrName !== undefined && window._lastZikrName !== z.name) {
            try { nameEl.animate([{ opacity: 0, transform: 'translateY(5px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 350, easing: 'ease' }); document.getElementById('countDisplay').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 350 }); } catch(e) {}
        }
        window._lastZikrName = z.name;
        document.getElementById('countDisplay').innerText = z.count;
        const digits = String(z.count).length;
        const fontSize = digits <= 2 ? '4.5rem' : digits === 3 ? '3.5rem' : digits === 4 ? '2.8rem' : '2.2rem';
        document.getElementById('countDisplay').style.fontSize = fontSize;
        document.getElementById('recordDisplay').innerText = z.total;
        const roundSize = prayerMode ? (z.name === SEAL_NAME ? 1 : 33) : z.goal;
        const effGoal = roundSize;
        const effCount = prayerMode ? (z.name === SEAL_NAME ? z.count : ((z.today || 0) % 33)) : z.count;
        document.getElementById('currentGoalDisplay').innerText = effGoal;
        
        const remaining = prayerMode ? Math.max(0, (roundSize * 5) - (z.today || 0)) : Math.max(0, effGoal - effCount);
        document.getElementById('goalPercentText').innerText = remaining;

        // الدائرة تظهر فقط لسبحان الله والحمد لله والله أكبر وتكتمل عند 33 ثابتة
        const hasRing = RING_ZIKRS.includes(z.name);
        const isSeal = z.name === SEAL_NAME;
        if (hasRing || isSeal) {
            ring.style.opacity = '1';
            const ringProgress = z.count % RING_TARGET;
            const offset = isSeal ? 0 : circumference - ((ringProgress / RING_TARGET) * circumference);
            ring.style.strokeDashoffset = offset;
        } else {
            ring.style.opacity = '0';
            ring.style.strokeDashoffset = circumference;
        }

        const barWidth = (effCount / effGoal) * 100;
        document.getElementById('mainGoalBar').style.width = `${Math.min(barWidth, 100)}%`;
        
        localStorage.setItem('zikrs', JSON.stringify(zikrs));
        localStorage.setItem('currentZikrIdx', currentIdx);
        const dw = document.getElementById('dayProgressWrap');
        if (dw) {
            dw.style.display = prayerMode ? 'block' : 'none';
            if (prayerMode) {
                let dayTotal = 0;
                zikrs.slice(0, 4).forEach(zz => { const cap = (zz.name === SEAL_NAME ? 1 : 33) * 5; dayTotal += Math.min(zz.today || 0, cap); });
                document.getElementById('dayProgressFill').style.width = Math.min((dayTotal / 500) * 100, 100) + '%';
                document.getElementById('dayProgressText').innerText = dayTotal + ' / 500';
                document.getElementById('streakText').innerText = streakCount > 0 ? 'سلسلة الأيام المتتالية: ' + streakCount + ' يوم' : '';
            }
        }
        renderDropdown();
    }

    // 3. التسبيح مع منع التكرار المزدوج
    let processingIncrement = false;
    let lastVibrationTime = 0;

    function increment() {
        if (processingIncrement) return;
        processingIncrement = true;
        
        zikrs[currentIdx].count++;
        zikrs[currentIdx].total++;
        const dk = new Date().toDateString(); dayLog[dk] = (dayLog[dk] || 0) + 1;
if (!dayDetail[dk]) dayDetail[dk] = {};
dayDetail[dk][zikrs[currentIdx].name] = (dayDetail[dk][zikrs[currentIdx].name] || 0) + 1;
localStorage.setItem('dayLog', JSON.stringify(dayLog));
localStorage.setItem('dayDetail', JSON.stringify(dayDetail));
        const nowDay = new Date().toDateString();
        if (zikrs[currentIdx].day !== nowDay) { zikrs[currentIdx].today = 0; zikrs[currentIdx].day = nowDay; }
        if (prayerMode) zikrs[currentIdx].today = (zikrs[currentIdx].today || 0) + 1;
        
        // اهتزاز لكل تسبيحة - مع منع الاهتزاز المتكرر جداً
        const now = Date.now();
        if (now - lastVibrationTime > 30) {
            doVibrate(10);
            lastVibrationTime = now;
        }
        
        showFloatingText("+1");
        playClick();
        keepAwake();
        updateDisplay();
        const rs = prayerMode ? (zikrs[currentIdx].name === SEAL_NAME ? 1 : 33) : zikrs[currentIdx].goal;
        if (zikrs[currentIdx].count === zikrs[currentIdx].goal || (prayerMode && zikrs[currentIdx].today > 0 && zikrs[currentIdx].today % rs === 0)) { doVibrate(100); spawnConfetti(); }
        if (prayerMode && zikrs[currentIdx].today > 0 && zikrs[currentIdx].today % rs === 0) { const wasSeal = zikrs[currentIdx].name === SEAL_NAME; zikrs[currentIdx].count = 0; currentIdx = (currentIdx + 1) % zikrs.length; if (wasSeal) { updateStreak(); prayerMode = false; localStorage.setItem('prayerMode', prayerMode); updateModeButton(); currentIdx = 0; } updateDisplay(); }
        
        setTimeout(() => { processingIncrement = false; }, 50);
    }

    // الضغط المطول
    let pressTimer = null;

    function startAutoIncrement() {
        clearTimeout(pressTimer);
        if (autoInterval) clearInterval(autoInterval);
        pressTimer = setTimeout(() => {
            autoInterval = setInterval(() => {
                if (!processingIncrement) increment();
            }, 120);
        }, 600);
    }

    function stopAutoIncrement() {
        clearTimeout(pressTimer);
        if (autoInterval) {
            clearInterval(autoInterval);
            autoInterval = null;
        }
    }

    // التعامل مع أحداث اللمس والماوس
    const clickArea = document.getElementById('clickArea');
    let isTouchDevice = false;

    clickArea.addEventListener('touchstart', (e) => {
        if (e.target === clickArea && inCircle(e)) {
            e.preventDefault();
            isTouchDevice = true;
            increment();
            startAutoIncrement();
        }
    });
    clickArea.addEventListener('touchend', stopAutoIncrement);
    clickArea.addEventListener('touchcancel', stopAutoIncrement);

    clickArea.addEventListener('mousedown', (e) => {
        if (isTouchDevice) {
            isTouchDevice = false;
            return;
        }
        if (e.target === clickArea && inCircle(e)) {
            e.preventDefault();
            increment();
            startAutoIncrement();
        }
    });
    clickArea.addEventListener('mouseup', stopAutoIncrement);
    clickArea.addEventListener('mouseleave', stopAutoIncrement);

    // 4. إدارة القائمة المنسدلة
    function toggleZikrDropdown(e) {
        e.stopPropagation();
        const dropdown = document.getElementById('zikrDropdown');
        const pill = document.getElementById('activeZikrPill');
        dropdown.classList.toggle('active');
        pill.classList.toggle('open');
    }

    function closeAllDropdowns(e) {
        const dropdown = document.getElementById('zikrDropdown');
        const pill = document.getElementById('activeZikrPill');
        if (!dropdown.contains(e.target) && !pill.contains(e.target)) {
            dropdown.classList.remove('active');
            pill.classList.remove('open');
        }
    }

    document.addEventListener('click', closeAllDropdowns);
    document.addEventListener('touchstart', closeAllDropdowns, { passive: true });

    function renderDropdown() {
        const container = document.getElementById('zikrDropdown');
        const BASE_COUNT = 4;
        container.innerHTML = zikrs.map((z, i) => `
            <div class="zikr-option-wrapper">
                <button class="zikr-option ${i === currentIdx ? 'selected' : ''}" onclick="selectZikr(event, ${i})">
                    ${z.name} <small>(${z.total})</small>
                </button>
                ${i >= BASE_COUNT ? `<button class="delete-zikr-btn" onclick="deleteZikr(event, ${i})" title="حذف">✕</button>` : ''}
            </div>
        `).join('') + `<button class="add-zikr-opt" onclick="showAddZikrModal(event)">+ إضافة ذكر</button>`;
    }

    let pendingDeleteIdx = null;

    function deleteZikr(e, i) {
        e.stopPropagation();
        if (i < 4) return;
        pendingDeleteIdx = i;
        document.getElementById('deleteZikrText').innerText = `هل تريد حذف "${zikrs[i].name}"؟`;
        document.getElementById('deleteZikrModal').classList.add('active');
    }

    function hideDeleteZikrModal(e) {
        if (e) e.stopPropagation();
        document.getElementById('deleteZikrModal').classList.remove('active');
        pendingDeleteIdx = null;
    }

    function confirmDeleteZikr(e) {
        e.stopPropagation();
        const i = pendingDeleteIdx;
        if (i === null || i < 4) return;
        zikrs.splice(i, 1);
        if (currentIdx >= zikrs.length) currentIdx = zikrs.length - 1;
        if (currentIdx === i) currentIdx = 0;
        hideDeleteZikrModal();
        updateDisplay();
    }

    function selectZikr(e, i) {
        e.stopPropagation();
        currentIdx = i;
        document.getElementById('zikrDropdown').classList.remove('active');
        document.getElementById('activeZikrPill').classList.remove('open');
        updateDisplay();
    }

    // 5. وظائف الأزرار
    function toggleTheme(e) {
        e.stopPropagation();
        document.body.classList.toggle('dark-mode');
        localStorage.setItem('theme', document.body.classList.contains('dark-mode') ? 'dark' : 'light');
        document.getElementById('themeToggle').innerHTML = document.body.classList.contains('dark-mode') ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>' : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
    }
    
    // تبديل الاهتزاز
    function toggleVibration(e) {
        e.stopPropagation();
        vibrationEnabled = !vibrationEnabled;
        localStorage.setItem('vibrationEnabled', vibrationEnabled);
        updateVibrationButton();
        if (vibrationEnabled) {
            doVibrate(50);
        }
    }

   function togglePrayerMode(e) {
    if (e) e.stopPropagation();
    prayerMode = !prayerMode;
    if (prayerMode) {
        localStorage.setItem('normalCounts', JSON.stringify(zikrs.map(function(z) { return z.count; })));
        zikrs.forEach(function(z) { z.count = 0; });
    } else {
        try {
            const saved = JSON.parse(localStorage.getItem('normalCounts'));
            if (saved) { zikrs.forEach(function(z, i) { z.count = saved[i] || 0; }); }
        } catch (err) {}
        localStorage.removeItem('normalCounts');
    }
    localStorage.setItem('prayerMode', prayerMode);
    updateModeButton();
    updateDisplay();
}

    function updateModeButton() {
        const btn = document.getElementById('prayerModeBtn');
        if (!btn) return;
        if (prayerMode) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
            btn.innerText = 'وضع الصلوات';
        }
    }

    function showAddZikrModal(e) {
        e.stopPropagation();
        document.getElementById('addZikrModal').classList.add('active');
        document.getElementById('zikrDropdown').classList.remove('active');
    }

    function hideAddZikrModal(e) {
        if(e) e.stopPropagation();
        document.getElementById('addZikrModal').classList.remove('active');
    }

    function confirmAddZikr(e) {
        e.stopPropagation();
        const name = document.getElementById('newZikrInput').value.trim();
        const goal = parseInt(document.getElementById('newGoalInput').value);
        if (name && goal > 0) {
            zikrs.push({ name: name, count: 0, goal: goal, total: 0 });
            currentIdx = zikrs.length - 1;
            updateDisplay();
            hideAddZikrModal();
            document.getElementById('newZikrInput').value = '';
            document.getElementById('newGoalInput').value = '';
        }
    }

    function showHistoryModal(e) {
        e.stopPropagation();
        const content = document.getElementById('historyContent');
        content.innerHTML = '<div style="display:flex;justify-content:space-between;padding:10px;border-bottom:1px solid var(--chip-bg)"><span>سلسلة الأيام المتتالية</span><b>' + streakCount + ' يوم</b></div>' + zikrs.map(z => `<div style="display:flex;justify-content:space-between;padding:10px;border-bottom:1px solid var(--chip-bg)"><span>${z.name}</span><b>${z.total}</b></div>`).join('');
        document.getElementById('historyModal').classList.add('active');
    }

    function hideHistoryModal(e) {
        if(e) e.stopPropagation();
        document.getElementById('historyModal').classList.remove('active');
    }

    function showEditGoalModal(e) { 
        e.stopPropagation(); 
        document.getElementById('editGoalModal').classList.add('active'); 
        document.getElementById('goalInput').value = zikrs[currentIdx].goal;
    }
    function hideEditGoalModal(e) { if(e) e.stopPropagation(); document.getElementById('editGoalModal').classList.remove('active'); }
    function confirmEditGoal(e) {
        e.stopPropagation();
        const newGoal = parseInt(document.getElementById('goalInput').value);
        if (newGoal > 0) {
            zikrs[currentIdx].goal = newGoal;
            if (zikrs[currentIdx].count >= newGoal) {
                zikrs[currentIdx].count = 0;
            }
            updateDisplay();
            hideEditGoalModal();
        }
    }

    function showResetGoalModal(e) { e.stopPropagation(); document.getElementById('resetGoalModal').classList.add('active'); }
    function hideResetGoalModal(e) { if(e) e.stopPropagation(); document.getElementById('resetGoalModal').classList.remove('active'); }
    function confirmResetGoal(e) {
        e.stopPropagation();
        zikrs[currentIdx].count = 0;
        if (prayerMode) zikrs[currentIdx].today = 0;
        updateDisplay();
        hideResetGoalModal();
    }

    // تأثيرات بصرية
    function showFloatingText(txt) {
        const el = document.createElement('div');
        el.className = 'floating-text';
        el.innerText = txt;
        el.style.left = `${Math.random() * 40 + 30}%`;
        el.style.top = `45%`;
        document.body.appendChild(el);
        setTimeout(() => el.remove(), 800);
    }

    function spawnConfetti() {
        for (let i = 0; i < 30; i++) {
            const c = document.createElement('div');
            c.className = 'confetti-piece';
            c.style.left = Math.random() * 100 + 'vw';
            c.style.backgroundColor = `hsl(${Math.random() * 360}, 70%, 50%)`;
            c.style.animationDuration = (Math.random() * 2 + 1) + 's';
            document.body.appendChild(c);
            setTimeout(() => c.remove(), 3000);
        }
    }

    // الصوت وسلسلة الأيام وتقدم اليوم والشاشة المضيئة
    let soundEnabled = localStorage.getItem('soundEnabled') !== 'false';
    let audioCtx = null;
    function playClick() {
        if (!soundEnabled) return;
        try {
            if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            if (audioCtx.state === 'suspended') audioCtx.resume();
            const o = audioCtx.createOscillator();
            const g = audioCtx.createGain();
            o.type = 'sine';
            o.frequency.value = 1400;
            g.gain.setValueAtTime(0.1, audioCtx.currentTime);
            g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.05);
            o.connect(g);
            g.connect(audioCtx.destination);
            o.start();
            o.stop(audioCtx.currentTime + 0.06);
        } catch(e) {}
    }
    function updateSoundButton() {
        const b = document.getElementById('soundToggle');
        if (!b) return;
        b.style.opacity = soundEnabled ? '1' : '0.4';
    }
    function toggleSound(e) {
        if (e) e.stopPropagation();
        soundEnabled = !soundEnabled;
        localStorage.setItem('soundEnabled', soundEnabled);
        updateSoundButton();
        if (soundEnabled) playClick();
    }
    const sBtn = document.createElement('button');
    sBtn.className = 'vibration-btn';
    sBtn.id = 'soundToggle';
    sBtn.title = 'الصوت';
    sBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>';
    sBtn.addEventListener('click', toggleSound);
    const modeBtn = document.getElementById('prayerModeBtn');
    if (modeBtn && modeBtn.parentElement) modeBtn.parentElement.appendChild(sBtn);
    updateSoundButton();

    let wakeLock = null;
    async function keepAwake() {
        if (wakeLock) return;
        try { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); } catch(e) {}
    }
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') keepAwake(); });

    let streakCount = parseInt(localStorage.getItem('streakCount')) || 0;
    let streakLastDay = localStorage.getItem('streakLastDay') || '';
    function updateStreak() {
        const t = new Date().toDateString();
        const y = new Date(Date.now() - 86400000).toDateString();
        if (streakLastDay === t) return;
        streakCount = (streakLastDay === y) ? streakCount + 1 : 1;
        streakLastDay = t;
        localStorage.setItem('streakCount', streakCount);
        localStorage.setItem('streakLastDay', streakLastDay);
    }

    const dayWrap = document.createElement('div');
    dayWrap.id = 'dayProgressWrap';
    dayWrap.style.cssText = 'margin-top:16px; display:none; width:100%; max-width:350px;';
    dayWrap.innerHTML = '<div style="display:flex; justify-content:space-between; font-size:0.85rem; color:var(--text-muted); margin-bottom:6px;"><span style="white-space:nowrap;">تقدم اليوم</span><span id="dayProgressText" style="white-space:nowrap;">0 / 500</span></div><div style="height:8px; border-radius:99px; background:var(--chip-bg); overflow:hidden;"><div id="dayProgressFill" style="height:100%; width:0%; background:var(--primary); border-radius:99px; transition:width 0.3s;"></div></div><div id="streakText" style="margin-top:8px; font-size:0.85rem; color:var(--text-muted);"></div>';
    const goalBarEl = document.getElementById('mainGoalBar');
    const statsBox = goalBarEl ? goalBarEl.closest('.stats-grid-container') : null;
    if (statsBox && statsBox.parentElement) statsBox.parentElement.insertBefore(dayWrap, statsBox.nextSibling);
    else if (statsBox) statsBox.appendChild(dayWrap);

    // بدء التطبيق
    updateDisplay();
    updateVibrationButton();
    updateModeButton();
    
    // تفعيل ملء الشاشة
    function autoFullscreen() {
        try {
            if (document.documentElement.requestFullscreen) {
                document.documentElement.requestFullscreen().catch(() => {});
            }
        } catch(e) {}
        
        const enableFullscreenOnFirstClick = () => {
            if (!document.fullscreenElement) {
                document.documentElement.requestFullscreen().catch(() => {});
            }
            document.removeEventListener('click', enableFullscreenOnFirstClick);
            document.removeEventListener('touchstart', enableFullscreenOnFirstClick);
        };
        document.addEventListener('click', enableFullscreenOnFirstClick);
        document.addEventListener('touchstart', enableFullscreenOnFirstClick);
    }
    
    autoFullscreen();

    if ('serviceWorker' in navigator) { navigator.serviceWorker.register('sw.js'); }
function renderDayLog() {
    const box = document.getElementById('dayLogList');
    box.innerHTML = '';
    const keys = Object.keys(dayLog).sort((a, b) => new Date(b) - new Date(a));
    if (!keys.length) {
        const empty = document.createElement('div');
        empty.className = 'day-row';
        empty.textContent = 'لسه مفيش تسجيل';
        box.appendChild(empty);
        return;
    }
    const t = new Date().toDateString();
    const y = new Date(Date.now() - 86400000).toDateString();
    keys.forEach(function(k) {
        const det = document.createElement('div');
        det.className = 'day-detail';
        const d = dayDetail[k] || {};
        const names = Object.keys(d);
        let tracked = 0;
        names.forEach(function(n) {
            tracked += d[n];
            const r = document.createElement('div');
            r.className = 'day-detail-row';
            const a = document.createElement('span');
            a.textContent = n;
            const b = document.createElement('b');
            b.textContent = d[n];
            r.appendChild(a);
            r.appendChild(b);
            det.appendChild(r);
        });
        const rest = dayLog[k] - tracked;
        if (rest > 0) {
            const r = document.createElement('div');
            r.className = 'day-detail-row';
            const a = document.createElement('span');
            a.textContent = 'من غير تفصيل';
            const b = document.createElement('b');
            b.textContent = rest;
            r.appendChild(a);
            r.appendChild(b);
            det.appendChild(r);
        }
        const row = document.createElement('div');
        row.className = 'day-row';
        const label = document.createElement('span');
        label.textContent = k === t ? 'اليوم' : k === y ? 'أمس' : k;
        const tot = document.createElement('b');
        tot.textContent = dayLog[k];
        row.appendChild(label);
        row.appendChild(tot);
        const arrow = document.createElement('span');
arrow.className = 'day-arrow';
arrow.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';
row.appendChild(arrow);
row.onclick = function() { det.classList.toggle('open'); arrow.classList.toggle('open'); };
        const wrap = document.createElement('div');
wrap.className = 'day-block';
wrap.appendChild(row);
wrap.appendChild(det);
box.appendChild(wrap);
    });
}
function openSideMenu(e) {
    if (e) e.stopPropagation();
    renderDayLog();
    document.getElementById('sideMenu').classList.add('active');
    document.getElementById('sideOverlay').classList.add('active');
}
function closeSideMenu(e) {
    if (e) e.stopPropagation();
    document.getElementById('sideMenu').classList.remove('active');
    document.getElementById('sideOverlay').classList.remove('active');
}
function inCircle(e) {
    const w = document.querySelector('.counter-wrapper').getBoundingClientRect();
    const p = e.touches ? e.touches[0] : e;
    const dx = p.clientX - (w.left + w.width / 2);
    const dy = p.clientY - (w.top + w.height / 2);
    return Math.sqrt(dx * dx + dy * dy) <= 130;
}