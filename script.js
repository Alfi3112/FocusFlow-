// Register offline Service Worker for PWA (Progressive Web App) support
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js')
            .then(reg => console.log('FocusFlow is now offline capable!'))
            .catch(err => console.error('Service Worker registration failed:', err));
    });
}

document.addEventListener('DOMContentLoaded', () => {

    // 🔴 DEVELOPER MODE: Always show the 3 onboarding pages while we are building the app
    localStorage.removeItem('ff_onboarded');

    /* ============================================================
       PREMIUM ONBOARDING FLOW & SPLASH LOGIC
       ============================================================ */
    const splash = document.getElementById('splash-screen');
    const onboarding = document.getElementById('onboarding');
    const hasOnboarded = localStorage.getItem('ff_onboarded');

    // Core Elements
    const nameInput = document.getElementById('ob-name-input');
    const btnContinue = document.getElementById('ob-btn-continue');
    const btnBack = document.getElementById('ob-btn-back');
    const track = document.getElementById('ob-track');
    const nameError = document.getElementById('name-error');
    const dynamicName = document.getElementById('ob-dynamic-name');
    const choiceCards = document.querySelectorAll('.ob-choice-card');

    let userName = '';

    // 1. SPLASH SCREEN SEQUENCE (0% to -33.333%)
    if (!hasOnboarded && onboarding) {
        onboarding.classList.remove('hidden');
        if (track) track.style.transform = 'translateX(0%)';

        // Auto progress to Name step after 3s
        setTimeout(() => {
            if (track) track.style.transform = 'translateX(-33.333%)';
            // Wait for 0.6s CSS transition before focusing to prevent browser auto-scroll skipping
            setTimeout(() => {
                if (nameInput) nameInput.focus({ preventScroll: true });
            }, 600);
        }, 3000);
    }

    // 2. NAME TO CHOICE ( -33.333% to -66.666% )
    const proceedToStep2 = () => {
        const inputVal = nameInput ? nameInput.value.trim() : '';

        if (!inputVal) {
            if (nameError) {
                nameError.textContent = "Please enter your name to continue.";
                nameError.classList.add('show');
            }
            if (nameInput) {
                nameInput.classList.remove('shake');
                void nameInput.offsetWidth;
                nameInput.classList.add('shake');
                nameInput.style.borderColor = '#ef4444';
                nameInput.focus({ preventScroll: true });

                setTimeout(() => {
                    nameInput.style.borderColor = 'rgba(255, 255, 255, 0.1)';
                    if (nameError) nameError.classList.remove('show');
                }, 2500);
            }
            return;
        }

        userName = inputVal;
        if (dynamicName) dynamicName.textContent = userName;

        // Slide to options
        if (track) track.style.transform = 'translateX(-66.666%)';
    };

    if (btnContinue) btnContinue.addEventListener('click', proceedToStep2);
    if (nameInput) {
        nameInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') proceedToStep2();
        });
    }

    // Back Button Logic (Go back to Name input at -33.333%)
    if (btnBack) {
        btnBack.addEventListener('click', () => {
            if (track) track.style.transform = 'translateX(-33.333%)';
        });
    }

    // ============================================================
    // APPLICATION VIEW STATE MANAGER
    // ============================================================
    const mainUI = document.getElementById('main-ui');
    const bottomNav = document.getElementById('bottom-nav');
    const allViews = document.querySelectorAll('.app-view');
    const navItems = document.querySelectorAll('.nav-item');

    const switchAppView = (viewName) => {
        // Enforce fallback if legacy or invalid viewName
        if (!['routine', 'daily', 'weekly', 'monthly'].includes(viewName)) {
            viewName = 'routine';
        }

        // Scroll to the absolute top when changing pages
        window.scrollTo(0, 0);

        // Show Master UI Frame
        if (mainUI) mainUI.classList.remove('hidden');
        if (bottomNav) bottomNav.classList.remove('hidden');

        // Toggle isolated App Views
        allViews.forEach(view => {
            view.classList.remove('active');
            view.classList.add('hidden'); // Ensure we use the global hidden system
            if (view.id === `view-${viewName}`) {
                view.classList.add('active');
                view.classList.remove('hidden'); // Reveal the target view
            }
        });

        // Sync Bottom Navigation
        navItems.forEach(nav => {
            nav.classList.remove('active');
            if (nav.dataset.target === viewName) {
                nav.classList.add('active');
            }
        });

        // Initialize Weekly Grid visually if opening it
        if (viewName === 'weekly' && typeof renderWeeklyGrid === 'function') {
            renderWeeklyGrid();
        }
        if (viewName === 'monthly' && typeof renderMonthlyGrid === 'function') {
            renderMonthlyGrid();
        }
    };

    // Bottom Navigation Listeners
    navItems.forEach(nav => {
        nav.addEventListener('click', () => {
            const tempPlan = nav.dataset.target;
            localStorage.setItem('ff_user_plan', tempPlan); // Persist across reloads
            switchAppView(tempPlan);
        });
    });

    // 3. STEP 2 -> MAIN DASHBOARD (Save & Launch)
    choiceCards.forEach(card => {
        card.addEventListener('click', () => {
            const plan = card.dataset.plan;

            // Save state
            localStorage.setItem('ff_onboarded', 'true');
            localStorage.setItem('ff_user_name', userName);
            localStorage.setItem('ff_user_plan', plan);

            updateGreeting(userName);
            switchAppView(plan);

            // Dismiss
            if (onboarding) {
                onboarding.style.opacity = '0';
                onboarding.style.transition = 'opacity 0.6s ease';
                setTimeout(() => onboarding.classList.add('hidden'), 600);
            }
        });
    });

    // Subtitle Updater Helper
    const updateGreeting = (name) => {
        const subtitle = document.querySelector('.subtitle');
        if (subtitle && name) {
            subtitle.textContent = `Good day, ${name}! Design your day, master your routine.`;
        }
    };

    // Initialize state on reload
    if (hasOnboarded) {
        // ESSENTIAL: Dismiss splash and onboarding for returning users
        if (splash) splash.classList.add('hidden');
        if (onboarding) onboarding.classList.add('hidden');

        const savedName = localStorage.getItem('ff_user_name');
        if (savedName) updateGreeting(savedName);

        const savedPlan = localStorage.getItem('ff_user_plan') || 'routine';
        switchAppView(savedPlan);
    }

    // Premium Theme Toggle Logic
    const themeToggle = document.getElementById('theme-toggle');
    const themeBtnIcon = document.getElementById('theme-btn-icon');
    const themeBtnText = document.getElementById('theme-btn-text');
    const savedTheme = localStorage.getItem('focusflow_theme') || 'light';

    const applyTheme = (theme) => {
        if (theme === 'dark') {
            document.documentElement.setAttribute('data-theme', 'dark');
            if (themeBtnIcon) themeBtnIcon.textContent = '☀️';
            if (themeBtnText) themeBtnText.textContent = 'Light Mode';
        } else {
            document.documentElement.removeAttribute('data-theme');
            if (themeBtnIcon) themeBtnIcon.textContent = '🌙';
            if (themeBtnText) themeBtnText.textContent = 'Dark Mode';
        }
    };

    // Initial state
    applyTheme(savedTheme);

    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            const isDark = document.documentElement.hasAttribute('data-theme');
            const newTheme = isDark ? 'light' : 'dark';
            localStorage.setItem('focusflow_theme', newTheme);
            applyTheme(newTheme);
        });
    }

    const routineForm = document.getElementById('add-routine-form');
    const routineInput = document.getElementById('routine-input');
    const routineTime = document.getElementById('routine-time');
    const dailyForm = document.getElementById('add-daily-form');
    const dailyInput = document.getElementById('daily-input');
    const dailyTime = document.getElementById('daily-time');

    const habitsList = document.getElementById('habits-list');
    const routinesList = document.getElementById('routines-list');

    const routineEmpty = document.getElementById('routine-empty');
    const dailyEmpty = document.getElementById('daily-empty');
    const routineCountBadge = document.getElementById('routine-count');
    const habitCountBadge = document.getElementById('habit-count');
    const timeTrackingText = document.getElementById('time-tracking-text');

    const focusTimeDisplay = document.getElementById('focus-time-display');
    const btnStart = document.getElementById('focus-start-btn');
    const btnPause = document.getElementById('focus-pause-btn');
    const btnReset = document.getElementById('focus-reset-btn');
    const focusHoursInput = document.getElementById('focus-hours-input');
    const focusMinutesInput = document.getElementById('focus-minutes-input');

    const todayProgressFill = document.getElementById('today-progress-fill');
    const todayProgressText = document.getElementById('today-progress-text');
    const dailyInsightText = document.getElementById('daily-insight-text');

    // Custom Modal Elements
    const customModal = document.getElementById('custom-modal');
    const modalTitleEl = document.getElementById('modal-title');
    const modalMessageEl = document.getElementById('modal-message');
    const btnModalConfirm = document.getElementById('modal-confirm-btn');
    const btnModalCancel = document.getElementById('modal-cancel-btn');
    let modalAction = null;

    // Helpers
    const generateId = () => {
        return (crypto.randomUUID && crypto.randomUUID()) ||
            Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    };

    const formatDateStr = (dateDate) => {
        return `${dateDate.getFullYear()}-${String(dateDate.getMonth() + 1).padStart(2, '0')}-${String(dateDate.getDate()).padStart(2, '0')}`;
    };

    const getTodayString = () => formatDateStr(new Date());

    const getYesterdayString = () => {
        const d = new Date();
        d.setDate(d.getDate() - 1);
        return formatDateStr(d);
    };

    // Data Migration
    const migrateData = () => {
        let oldHabits = JSON.parse(localStorage.getItem('focusflow_habits'));
        if (oldHabits && !localStorage.getItem('focusflow_migrated_v3')) {
            const rts = oldHabits.filter(h => (h.type || 'routine') !== 'normal');
            const dhs = oldHabits.filter(h => h.type === 'normal');
            localStorage.setItem('fixedRoutine', JSON.stringify(rts));
            localStorage.setItem('dailyHabits', JSON.stringify(dhs));
            localStorage.setItem('focusflow_migrated_v3', 'true');
        }
    };
    migrateData();

    // Data Loading
    let routines = JSON.parse(localStorage.getItem('fixedRoutine')) || [];
    let dailyHabits = JSON.parse(localStorage.getItem('dailyHabits')) || [];
    let history = JSON.parse(localStorage.getItem('focusflow_history')) || {};

    const today = getTodayString();
    let lastOpened = localStorage.getItem('focusflow_last_opened');

    // Daily System Wipe Logic
    if (lastOpened !== today) {
        dailyHabits = [];
        localStorage.setItem('dailyHabits', JSON.stringify(dailyHabits));
        localStorage.setItem('focusflow_last_opened', today);
    }

    // Save Encodings
    const saveRoutines = () => localStorage.setItem('fixedRoutine', JSON.stringify(routines));
    const saveDaily = () => localStorage.setItem('dailyHabits', JSON.stringify(dailyHabits));

    const saveChangesAndRender = () => {
        saveRoutines();
        saveDaily();
        updateGlobalProgress();
    };

    // Progression Engine
    const calculateStreak = (completedDates) => {
        if (!completedDates || completedDates.length === 0) return 0;
        const sortedDates = [...new Set(completedDates)].sort().reverse();
        let streak = 0;
        let dateToCheck = new Date();
        let todayStr = formatDateStr(dateToCheck);

        if (!sortedDates.includes(todayStr)) {
            dateToCheck.setDate(dateToCheck.getDate() - 1);
        }

        while (true) {
            let checkStr = formatDateStr(dateToCheck);
            if (sortedDates.includes(checkStr)) {
                streak++;
                dateToCheck.setDate(dateToCheck.getDate() - 1);
            } else {
                break;
            }
        }
        return streak;
    };

    const calculateProgress = (habit) => {
        const createdDate = new Date(habit.createdAt || new Date());
        createdDate.setHours(0, 0, 0, 0);
        const dayToday = new Date();
        dayToday.setHours(0, 0, 0, 0);
        const diffTime = Math.abs(dayToday - createdDate);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
        if (diffDays <= 0) return 100;
        const completedCount = (habit.completedDates || []).length;
        return Math.min(100, Math.round((completedCount / diffDays) * 100));
    };

    const calculatePastPercentage = (dateStr) => {
        let eligible = 0;
        let completed = 0;
        routines.forEach(h => {
            const hCreated = new Date(h.createdAt);
            if (hCreated.toISOString().slice(0, 10) <= dateStr) {
                eligible++;
                if ((h.completedDates || []).includes(dateStr)) completed++;
            }
        });
        if (eligible === 0) return null;
        return Math.round((completed / eligible) * 100);
    };

    // Rendering Engine
    const updateComparison = (todayPercentage) => {
        const compYesterday = document.getElementById('comp-yesterday');
        const compToday = document.getElementById('comp-today');
        const trendIcon = document.getElementById('trend-icon');
        const trendValue = document.getElementById('trend-value');
        const compDiff = document.getElementById('comp-diff');

        if (!compYesterday) return;

        const yesterday = getYesterdayString();
        let yesterdayPercent = history[yesterday];

        if (yesterdayPercent === undefined) {
            const fallback = calculatePastPercentage(yesterday);
            if (fallback !== null) {
                yesterdayPercent = fallback;
                history[yesterday] = fallback;
                localStorage.setItem('focusflow_history', JSON.stringify(history));
            }
        }

        compToday.textContent = todayPercentage + '%';

        const totalItems = routines.length + dailyHabits.length;
        if (totalItems === 0 || yesterdayPercent === undefined || yesterdayPercent === null) {
            compYesterday.textContent = '--%';
            trendIcon.textContent = '';
            trendValue.textContent = '--%';
            compDiff.className = 'comp-value trend-neutral';
            return;
        }

        compYesterday.textContent = yesterdayPercent === 0 ? 'Incomplete' : yesterdayPercent + '%';
        const diff = todayPercentage - yesterdayPercent;

        if (diff > 0) {
            compDiff.className = 'comp-value trend-up';
            trendIcon.textContent = '↑ ';
            trendValue.textContent = `${diff}%`;
        } else if (diff < 0) {
            compDiff.className = 'comp-value trend-down';
            trendIcon.textContent = '↓ ';
            trendValue.textContent = `${Math.abs(diff)}%`;
        } else {
            compDiff.className = 'comp-value trend-neutral';
            trendIcon.textContent = '— ';
            trendValue.textContent = `0%`;
        }
    };

    const loadRibbonDate = () => {
        const ribbonEl = document.getElementById('top-ribbon-date');
        if (ribbonEl) {
            const options = { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' };
            ribbonEl.textContent = new Date().toLocaleDateString('en-US', options);
        }
    };
    loadRibbonDate();

    // Custom Modal System
    const showModal = (title, message, onConfirm) => {
        if (!customModal) return;
        modalTitleEl.textContent = title;
        modalMessageEl.textContent = message;
        modalAction = onConfirm;
        customModal.classList.add('active');
    };

    const hideModal = () => {
        if (!customModal) return;
        customModal.classList.remove('active');
        modalAction = null;
    };

    if (btnModalConfirm) {
        btnModalConfirm.addEventListener('click', () => {
            if (modalAction) modalAction();
            hideModal();
        });
    }

    if (btnModalCancel) {
        btnModalCancel.addEventListener('click', hideModal);
    }

    // Close on backdrop click
    if (customModal) {
        customModal.addEventListener('click', (e) => {
            if (e.target === customModal) hideModal();
        });
    }

    // Focus Mode Logic Engine
    let focusSeconds = 25 * 60;
    let focusInterval = null;

    const formatTime = (secs) => {
        const h = Math.floor(secs / 3600);
        const m = Math.floor((secs % 3600) / 60);
        const s = secs % 60;
        return `${h < 10 ? '0' : ''}${h}:${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
    };

    const updateFocusDisplay = () => {
        if (focusTimeDisplay) focusTimeDisplay.textContent = formatTime(focusSeconds);
    };

    const syncFocusSecondsFromInputs = () => {
        if (!focusInterval) {
            const h = parseInt(focusHoursInput.value) || 0;
            const m = parseInt(focusMinutesInput.value) || 0;
            focusSeconds = (h * 3600) + (m * 60);
            updateFocusDisplay();
        }
    };

    if (focusHoursInput) {
        focusHoursInput.addEventListener('change', syncFocusSecondsFromInputs);
    }

    if (focusMinutesInput) {
        focusMinutesInput.addEventListener('change', syncFocusSecondsFromInputs);
    }

    const startFocus = () => {
        if (focusInterval) return;

        btnStart.classList.add('hidden');
        btnPause.classList.remove('hidden');

        focusInterval = setInterval(() => {
            focusSeconds--;

            if (focusSeconds <= 0) {
                clearInterval(focusInterval);
                focusInterval = null;

                const successOverlay = document.getElementById('focus-success-overlay');
                if (successOverlay) {
                    successOverlay.classList.remove('hidden');
                    void successOverlay.offsetWidth;
                    successOverlay.classList.add('active');
                }

                const dismissBtn = document.getElementById('dismiss-success-btn');
                if (dismissBtn) {
                    dismissBtn.onclick = () => {
                        if (successOverlay) {
                            successOverlay.classList.remove('active');
                            setTimeout(() => successOverlay.classList.add('hidden'), 400);
                        }
                    };
                }

                let val = parseInt(focusMinutesInput.value) || 25;
                focusSeconds = val * 60;
                btnPause.classList.add('hidden');
                btnStart.classList.remove('hidden');
            }
            updateFocusDisplay();
        }, 1000);
    };

    const pauseFocus = () => {
        if (focusInterval) {
            clearInterval(focusInterval);
            focusInterval = null;
        }
        btnPause.classList.add('hidden');
        btnStart.classList.remove('hidden');
    };

    const resetFocus = () => {
        if (focusInterval) {
            clearInterval(focusInterval);
            focusInterval = null;
        }

        // Reset inputs to zero
        if (focusHoursInput) focusHoursInput.value = 0;
        if (focusMinutesInput) focusMinutesInput.value = 0;

        focusSeconds = 0;
        updateFocusDisplay();

        btnPause.classList.add('hidden');
        btnStart.classList.remove('hidden');
    };

    if (btnStart) btnStart.addEventListener('click', startFocus);
    if (btnPause) btnPause.addEventListener('click', pauseFocus);
    if (btnReset) btnReset.addEventListener('click', resetFocus);

    updateFocusDisplay();

    const smartInsights = () => {
        const weekAvgEl = document.getElementById('week-avg');
        const weekBestDayEl = document.getElementById('week-best-day');
        const weekBestValEl = document.getElementById('week-best-val');
        const suggestionListEl = document.getElementById('suggestion-list');
        const progressMsgEl = document.getElementById('today-progress-msg');

        if (!weekAvgEl) return;

        let totalPct = 0;
        let dayCount = 0;
        let bestPct = -1;
        let bestDayName = '--';

        const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

        for (let i = 0; i < 7; i++) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            const dStr = formatDateStr(d);

            let val = history[dStr];
            if (val === undefined) {
                const fallback = calculatePastPercentage(dStr);
                if (fallback !== null) val = fallback;
            }

            if (val !== undefined && val !== null) {
                totalPct += val;
                dayCount++;
                if (val >= bestPct) {
                    bestPct = val;
                    if (i === 0) bestDayName = "Today";
                    else if (i === 1) bestDayName = "Yesterday";
                    else bestDayName = days[d.getDay()];
                }
            }
        }

        if (dayCount > 0) {
            const avg = Math.round(totalPct / dayCount);
            weekAvgEl.textContent = avg + '%';
            weekBestDayEl.textContent = bestDayName;
            weekBestValEl.textContent = bestPct + '%';
        } else {
            weekAvgEl.textContent = '--%';
            weekBestDayEl.textContent = '--';
            weekBestValEl.textContent = '--%';
        }

        const suggestionsPool = [
            "💡 Try allocating Focus Time for larger tasks.",
            "💡 Don't break your fixed routine streak!",
            "💡 Keep your daily task list short and achievable.",
            "💡 Hydrate! Drink a glass of water right now.",
            "💡 Take a 5-minute breather between intense tasks.",
            "💡 Review your goals before starting the day.",
            "💡 Focus on ONE thing at a time to maximize depth."
        ];

        const todayDateInt = new Date().getDate();
        const s1 = suggestionsPool[todayDateInt % suggestionsPool.length];
        const s2 = suggestionsPool[(todayDateInt + 3) % suggestionsPool.length];

        if (suggestionListEl) {
            suggestionListEl.innerHTML = `
                 <li>${s1}</li>
                 <li>${s2}</li>
             `;
        }

        if (progressMsgEl) {
            if (routines.length === 0 && dailyHabits.length === 0) {
                progressMsgEl.textContent = "Start building your dashboard today.";
            } else {
                const currentPct = history[today] || 0;
                let activeRoutines = routines.filter(h => calculateStreak((h.completedDates || [])) > 0).length;

                if (currentPct === 100) {
                    progressMsgEl.textContent = "🏆 Flawless! Everything is completed today.";
                } else if (currentPct === 0) {
                    progressMsgEl.textContent = "🚀 Let's get moving! Time to conquer your first task.";
                } else if (activeRoutines > 0) {
                    progressMsgEl.textContent = `🔥 Keep going! You're protecting ${activeRoutines} active streak${activeRoutines > 1 ? 's' : ''}!`;
                } else if (currentPct > 50) {
                    progressMsgEl.textContent = "💪 Over halfway there! Finish strong.";
                } else {
                    progressMsgEl.textContent = "⚡ You're building momentum. Check off one more item.";
                }
            }
        }
    };

    const updateGlobalProgress = () => {
        const totalItems = routines.length + dailyHabits.length;

        const updateDailyInsight = (pct) => {
            if (!dailyInsightText) return;
            let message = "";
            if (pct <= 25) message = "Start small, build momentum 🚀";
            else if (pct <= 75) message = "You're improving, keep going 🔥";
            else if (pct < 100) message = "Almost there! Finish strong 💪";
            else message = "Great job today! You've mastered your routine 🏆";
            dailyInsightText.textContent = message;
        };

        if (totalItems === 0) {
            todayProgressFill.style.width = '0%';
            todayProgressText.textContent = '0%';
            updateDailyInsight(0);
            if (habitCountBadge) habitCountBadge.textContent = '0';
            if (routineCountBadge) routineCountBadge.textContent = '0';
            if (timeTrackingText) timeTrackingText.style.display = 'none';
            updateComparison(0);
            return;
        }

        let completedToday = 0;
        let totalTargetHours = 0;
        let totalCompletedHours = 0;

        routines.forEach(h => {
            const isDone = (h.completedDates || []).includes(today);
            if (isDone) completedToday++;

            const hrs = parseFloat(h.targetHours) || 0;
            totalTargetHours += hrs;
            if (isDone) totalCompletedHours += hrs;
        });

        dailyHabits.forEach(h => {
            const isDone = h.isCompleted;
            if (isDone) completedToday++;

            const hrs = parseFloat(h.targetHours) || 0;
            totalTargetHours += hrs;
            if (isDone) totalCompletedHours += hrs;
        });

        if (timeTrackingText) {
            if (totalTargetHours > 0) {
                timeTrackingText.style.display = 'block';
                // formatting to 1 decimal place without floating point errors
                const tth = Math.round(totalTargetHours * 10) / 10;
                const tch = Math.round(totalCompletedHours * 10) / 10;
                timeTrackingText.textContent = `⏱️ ${tch}h / ${tth}h Dedicated Today`;
            } else {
                timeTrackingText.style.display = 'none';
            }
        }

        const percentage = Math.round((completedToday / totalItems) * 100);

        history[today] = percentage;
        localStorage.setItem('focusflow_history', JSON.stringify(history));

        todayProgressFill.style.width = `${percentage}%`;
        animateValue(todayProgressText, parseInt(todayProgressText.textContent) || 0, percentage, 800);
        updateDailyInsight(percentage);

        routineCountBadge.textContent = routines.length;
        habitCountBadge.textContent = dailyHabits.length;

        updateComparison(percentage);
        smartInsights();
    };

    const animateValue = (obj, start, end, duration) => {
        let startTimestamp = null;
        const step = (timestamp) => {
            if (!startTimestamp) startTimestamp = timestamp;
            const progress = Math.min((timestamp - startTimestamp) / duration, 1);
            const easeProgress = 1 - Math.pow(1 - progress, 4);
            const currentVal = Math.floor(easeProgress * (end - start) + start);
            obj.innerHTML = currentVal + '%';

            if (progress < 1) {
                window.requestAnimationFrame(step);
            }
        };
        window.requestAnimationFrame(step);
    };

    const toggleRoutine = (id, checkBtn, card) => {
        let isNowCompleted = false;
        routines = routines.map(h => {
            if (h.id === id) {
                const dates = h.completedDates || [];
                if (dates.includes(today)) {
                    h.completedDates = dates.filter(d => d !== today);
                    isNowCompleted = false;
                } else {
                    h.completedDates = [...dates, today];
                    isNowCompleted = true;
                }
            }
            return h;
        });

        saveChangesAndRender();
        updateVisualCardState(id, card, checkBtn, isNowCompleted, true);
    };

    const toggleDaily = (id, checkBtn, card) => {
        let isNowCompleted = false;
        dailyHabits = dailyHabits.map(h => {
            if (h.id === id) {
                h.isCompleted = !h.isCompleted;
                isNowCompleted = h.isCompleted;
            }
            return h;
        });

        saveChangesAndRender();
        updateVisualCardState(id, card, checkBtn, isNowCompleted, false);
    };

    const updateVisualCardState = (id, card, checkBtn, isNowCompleted, isRoutine) => {
        const item = isRoutine ? routines.find(h => h.id === id) : dailyHabits.find(h => h.id === id);
        if (!item) return;

        if (isNowCompleted) {
            checkBtn.classList.add('completed');
            card.classList.add('completed-card');
            card.querySelector('.habit-name').classList.add('completed-text');
            card.classList.remove('just-completed');
            void card.offsetWidth;
            card.classList.add('just-completed');
        } else {
            checkBtn.classList.remove('completed');
            card.classList.remove('completed-card');
            card.querySelector('.habit-name').classList.remove('completed-text');
        }

        if (isRoutine) {
            const streak = calculateStreak(item.completedDates);
            const progress = calculateProgress(item);
            card.querySelector('.streak-text').innerHTML = `${streak} day${streak !== 1 ? 's' : ''} streak`;
            card.querySelector('.progress-text').innerHTML = progress === 0 ? 'Incomplete' : progress + '% total';

            const streakItem = card.querySelector('.streak-stat');
            if (streak > 0) {
                streakItem.classList.add('active-streak');
            } else {
                streakItem.classList.remove('active-streak');
            }
        }
    };

    const deleteItem = (id, card, isRoutine) => {
        if (confirm("Delete this entry?")) {
            card.style.transform = 'scale(0.95)';
            card.style.opacity = '0';
            setTimeout(() => {
                if (isRoutine) {
                    routines = routines.filter(h => h.id !== id);
                } else {
                    dailyHabits = dailyHabits.filter(h => h.id !== id);
                }
                saveChangesAndRender();
                renderAll();
            }, 300);
        }
    };

    const createCardElement = (item, isRoutine, index = 0, isNew = false) => {
        const isCompletedToday = isRoutine ? (item.completedDates || []).includes(today) : item.isCompleted;

        const card = document.createElement('div');
        card.className = `habit-card animate-in ${isCompletedToday ? 'completed' : ''} ${isNew ? 'new-item' : ''}`;
        card.style.animationDelay = `${index * 0.1}s`;
        card.id = `item-${item.id}`;

        let statsHtml = '';
        let hoursHtml = item.targetHours ? `<div class="stat-item time-stat" title="Allocated Focus Time">⏱️ ${item.targetHours}h</div>` : '';

        if (isRoutine) {
            const streak = calculateStreak(item.completedDates);
            const progress = calculateProgress(item);
            statsHtml = `
            <div class="habit-stats">
                <div class="stat-item streak-stat ${streak > 0 ? 'active-streak' : ''}" title="Current streak">
                    <span class="streak-icon">🔥</span>
                    <span class="streak-text">${streak} day${streak !== 1 ? 's' : ''} streak</span>
                </div>
                <div class="stat-item" title="Overall completion rate">
                    <span class="progress-icon">📈</span>
                    <span class="progress-text">${progress === 0 ? 'Incomplete' : progress + '% total'}</span>
                </div>
                ${hoursHtml}
            </div>`;
        } else {
            statsHtml = `
            <div class="habit-stats">
                <div class="stat-item temporary-stat">
                    <span class="streak-icon">⏳</span>
                    <span class="streak-text">Expires Tomorrow</span>
                </div>
                ${hoursHtml}
            </div>`;
        }

        card.innerHTML = `
            <button class="habit-check-btn ${isCompletedToday ? 'completed' : ''}" aria-label="Mark as done"></button>
            <div class="habit-details">
                <div class="habit-name ${isCompletedToday ? 'completed-text' : ''}">${escapeHtml(item.name)}</div>
                ${statsHtml}
            </div>
            <div class="habit-actions">
                <button class="edit-btn" aria-label="Edit item" title="Edit Item">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                    </svg>
                </button>
                <button class="delete-btn" aria-label="Delete item" title="Delete Item">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <line x1="18" y1="6" x2="6" y2="18"></line>
                      <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                </button>
            </div>
        `;

        const checkBtn = card.querySelector('.habit-check-btn');
        const deleteBtn = card.querySelector('.delete-btn');
        const editBtn = card.querySelector('.edit-btn');
        const nameEl = card.querySelector('.habit-name');
        const timeBadge = card.querySelector('.time-stat');

        if (timeBadge && item.targetHours) {
            timeBadge.style.cursor = 'pointer';
            timeBadge.title = "Click to set Focus Timer";
            timeBadge.addEventListener('click', (e) => {
                e.stopPropagation();

                showModal(
                    "Sync Focus Timer",
                    `Set focus mode timer for "${item.name}" to ${item.targetHours} hours?`,
                    () => {
                        const totalMins = Math.round(item.targetHours * 60);
                        const h = Math.floor(totalMins / 60);
                        const m = totalMins % 60;

                        if (focusHoursInput && focusMinutesInput) {
                            focusHoursInput.value = h;
                            focusMinutesInput.value = m;
                            focusSeconds = totalMins * 60;
                            updateFocusDisplay();

                            // Highlight the focus section
                            const focusCard = document.querySelector('.focus-card');
                            if (focusCard) {
                                focusCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                focusCard.style.outline = '2px solid var(--primary)';
                                setTimeout(() => focusCard.style.outline = 'none', 1000);
                            }
                        }
                    }
                );
            });
        }

        checkBtn.addEventListener('click', () => isRoutine ? toggleRoutine(item.id, checkBtn, card) : toggleDaily(item.id, checkBtn, card));
        deleteBtn.addEventListener('click', () => deleteItem(item.id, card, isRoutine));
        editBtn.addEventListener('click', () => {
            const newName = prompt("Edit your item:", item.name);
            if (newName !== null && newName.trim() !== '') {
                item.name = newName.trim();
                nameEl.textContent = escapeHtml(item.name);
                saveChangesAndRender();
            }
        });

        return card;
    };

    const renderAll = () => {
        routinesList.innerHTML = '';
        habitsList.innerHTML = '';

        [...routines].reverse().forEach((rt, idx) => {
            routinesList.appendChild(createCardElement(rt, true, idx));
        });

        if (routines.length === 0) {
            routineEmpty.classList.remove('hidden');
        } else {
            routineEmpty.classList.add('hidden');
        }

        [...dailyHabits].reverse().forEach((dh, idx) => {
            habitsList.appendChild(createCardElement(dh, false, idx + routines.length));
        });

        if (dailyHabits.length === 0) {
            dailyEmpty.classList.remove('hidden');
        } else {
            dailyEmpty.classList.add('hidden');
        }

        updateGlobalProgress();
    };

    const escapeHtml = (unsafe) => {
        return unsafe.replace(/[&<"'>]/g, function (match) {
            const escape = {
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                '"': '&quot;',
                "'": '&#039;'
            };
            return escape[match];
        });
    };

    routineForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = routineInput.value.trim();
        const hrs = parseFloat(routineTime.value) || 0;
        if (name) {
            routines.push({
                id: generateId(),
                name: name,
                targetHours: hrs > 0 ? hrs : null,
                createdAt: new Date().toISOString(),
                completedDates: []
            });
            saveRoutines();
            routineInput.value = '';
            routineTime.value = '';
            renderAll();
        }
    });

    dailyForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = dailyInput.value.trim();
        const hrs = parseFloat(dailyTime.value) || 0;
        if (name) {
            dailyHabits.push({
                id: generateId(),
                name: name,
                targetHours: hrs > 0 ? hrs : null,
                createdAt: new Date().toISOString(),
                isCompleted: false
            });
            saveDaily();
            dailyInput.value = '';
            dailyTime.value = '';
            renderAll();
        }
    });

    document.getElementById('factory-reset-btn').addEventListener('click', () => {
        showModal(
            "🚨 Danger Zone",
            "Are you absolutely sure you want to reset EVERYTHING? This will delete all your routines, tasks, and streaks forever. This action cannot be undone.",
            () => {
                localStorage.clear();
                location.reload();
            }
        );
    });

    // ============================================================
    // WEEKLY AESTHETIC PLANNER LOGIC
    // ============================================================
    let weeklyTasks = JSON.parse(localStorage.getItem('ff_weekly_tasks')) || {
        mon: [], tue: [], wed: [], thu: [], fri: [], sat: [], sun: []
    };

    const saveWeekly = () => localStorage.setItem('ff_weekly_tasks', JSON.stringify(weeklyTasks));

    const renderWeeklyGrid = () => {
        const grid = document.getElementById('weekly-grid');
        if (!grid) return;

        const dayNames = {
            mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday',
            fri: 'Friday', sat: 'Saturday', sun: 'Sunday'
        };

        grid.innerHTML = '';

        Object.keys(weeklyTasks).forEach(dayKey => {
            const dayCard = document.createElement('div');
            dayCard.className = 'weekly-day-card';

            const title = document.createElement('h3');
            title.textContent = dayNames[dayKey];
            dayCard.appendChild(title);

            const taskContainer = document.createElement('div');
            taskContainer.className = 'weekly-day-tasks';

            if (weeklyTasks[dayKey].length === 0) {
                const empty = document.createElement('div');
                empty.className = 'weekly-empty-text';
                empty.textContent = 'No goals set';
                taskContainer.appendChild(empty);
            } else {
                weeklyTasks[dayKey].forEach((task, index) => {
                    const taskEl = document.createElement('div');
                    taskEl.className = 'weekly-task-item';

                    const span = document.createElement('span');
                    span.textContent = task;

                    const delBtn = document.createElement('button');
                    delBtn.className = 'weekly-task-del';
                    delBtn.innerHTML = '×';
                    delBtn.onclick = () => {
                        weeklyTasks[dayKey].splice(index, 1);
                        saveWeekly();
                        renderWeeklyGrid();
                    };

                    taskEl.appendChild(span);
                    taskEl.appendChild(delBtn);
                    taskContainer.appendChild(taskEl);
                });
            }

            dayCard.appendChild(taskContainer);
            grid.appendChild(dayCard);
        });
    };

    const weeklyForm = document.getElementById('add-weekly-form');
    if (weeklyForm) {
        weeklyForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const input = document.getElementById('weekly-input');
            const select = document.getElementById('weekly-day-select');

            const txt = input.value.trim();
            const day = select.value;

            if (txt && weeklyTasks[day]) {
                weeklyTasks[day].push(txt);
                saveWeekly();
                renderWeeklyGrid();
                input.value = '';
            }
        });
    }

    // ============================================================
    // FUNCTIONAL WEB ALARM CLOCK
    // ============================================================
    let alarmSys = JSON.parse(localStorage.getItem('ff_alarms')) || [];
    let audioCtx = null;
    let alarmInterval = null;
    let isRinging = false;
    let lastRungMinute = null;

    const alarmSettingsModal = document.getElementById('alarm-settings-modal');
    const alarmRingingOverlay = document.getElementById('alarm-ringing-overlay');
    const alarmBtn = document.getElementById('weekly-alarm-btn');
    const closeAlarmModalBtn = document.getElementById('close-alarm-modal-btn');
    const addAlarmBtn = document.getElementById('add-alarm-btn');
    const alarmTimeInput = document.getElementById('alarm-time-input');
    const activeAlarmsList = document.getElementById('active-alarms-list');
    const stopAlarmBtn = document.getElementById('stop-alarm-btn');
    const alarmBadge = document.getElementById('alarm-badge');

    // Save and Render Alarms
    const saveAlarms = () => localStorage.setItem('ff_alarms', JSON.stringify(alarmSys));

    const renderAlarmsList = () => {
        // Sync the Badge and Button State
        if (alarmBtn && alarmBadge) {
            if (alarmSys.length > 0) {
                alarmBtn.classList.add('has-alarms');
                alarmBadge.classList.remove('hidden');
                alarmBadge.textContent = alarmSys.length;
            } else {
                alarmBtn.classList.remove('has-alarms');
                alarmBadge.classList.add('hidden');
            }
        }

        if (!activeAlarmsList) return;
        activeAlarmsList.innerHTML = '';
        if (alarmSys.length === 0) {
            activeAlarmsList.innerHTML = '<span class="weekly-empty-text">No active alarms.</span>';
            return;
        }

        alarmSys.sort().forEach((timeStr, index) => {
            const row = document.createElement('div');
            row.className = 'alarm-item-row';

            // Format 24h to 12h purely for UI aesthetics
            const [h, m] = timeStr.split(':');
            let h12 = parseInt(h);
            const ampm = h12 >= 12 ? 'PM' : 'AM';
            h12 = h12 % 12 || 12;
            const timeDisp = `${h12}:${m} ${ampm}`;

            const span = document.createElement('span');
            span.className = 'alarm-time-disp';
            span.textContent = timeDisp;

            const delBtn = document.createElement('button');
            delBtn.className = 'btn-danger-outline';
            delBtn.style.padding = '0.3rem 0.6rem';
            delBtn.innerHTML = 'Del';
            delBtn.onclick = () => {
                alarmSys.splice(index, 1);
                saveAlarms();
                renderAlarmsList();
            };

            row.appendChild(span);
            row.appendChild(delBtn);
            activeAlarmsList.appendChild(row);
        });
    };

    // Synthesize Loud Buzzer
    const playBuzzer = () => {
        if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        if (audioCtx.state === 'suspended') audioCtx.resume();

        const osc = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(800, audioCtx.currentTime); // Aggressive pitch
        osc.frequency.exponentialRampToValueAtTime(300, audioCtx.currentTime + 0.5); // Drop effect
        gainNode.gain.setValueAtTime(0.5, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.5);
        osc.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.5);
    };

    // System Monitoring Loop
    const checkClock = () => {
        if (isRinging) {
            playBuzzer(); // Keep buzzing every second if ringing!
            return;
        }

        const now = new Date();
        const h = String(now.getHours()).padStart(2, '0');
        const m = String(now.getMinutes()).padStart(2, '0');
        const currentMinuteStamp = `${h}:${m}`;

        // Have we rung for this exact minute yet? (Avoid firing 60 times a minute)
        if (currentMinuteStamp !== lastRungMinute) {
            if (alarmSys.includes(currentMinuteStamp)) {
                // FIRE ALARM
                isRinging = true;
                lastRungMinute = currentMinuteStamp;
                if (alarmRingingOverlay) {
                    alarmRingingOverlay.classList.remove('hidden');
                    void alarmRingingOverlay.offsetWidth;
                    alarmRingingOverlay.classList.add('active');
                }
                playBuzzer();
            }
        }
    };

    // Core Event Wiring
    if (alarmBtn) {
        alarmBtn.addEventListener('click', () => {
            // Need user interaction to unlock Web Audio context
            if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            if (audioCtx.state === 'suspended') audioCtx.resume();

            renderAlarmsList();
            if (alarmSettingsModal) {
                alarmSettingsModal.classList.remove('hidden');
                void alarmSettingsModal.offsetWidth;
                alarmSettingsModal.classList.add('active');
            }
        });
    }

    if (closeAlarmModalBtn) {
        closeAlarmModalBtn.addEventListener('click', () => {
            if (alarmSettingsModal) {
                alarmSettingsModal.classList.remove('active');
                setTimeout(() => alarmSettingsModal.classList.add('hidden'), 400); // Wait for transition
            }
        });
    }

    if (addAlarmBtn && alarmTimeInput) {
        addAlarmBtn.addEventListener('click', () => {
            const timeVal = alarmTimeInput.value;
            if (timeVal && !alarmSys.includes(timeVal)) {
                alarmSys.push(timeVal);
                saveAlarms();
                renderAlarmsList();
                alarmTimeInput.value = '';
            }
        });
    }

    if (stopAlarmBtn) {
        stopAlarmBtn.addEventListener('click', () => {
            isRinging = false;
            if (alarmRingingOverlay) {
                alarmRingingOverlay.classList.remove('active');
                setTimeout(() => alarmRingingOverlay.classList.add('hidden'), 400);
            }
        });
    }

    // Start background background system clock loop
    setInterval(checkClock, 1000);

    // ============================================================
    // MONTHLY PLANNER LOGIC
    // ============================================================
    // MONTHLY PLANNER LOGIC
    // ============================================================
    let monthlyTasks = JSON.parse(localStorage.getItem('ff_monthly_tasks')) || [];

    const monthsArr = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const currentSystemMonth = monthsArr[new Date().getMonth()];
    let selectedPlanningMonth = currentSystemMonth;
    let isGoalHighlighted = false;

    // Build the month selector initial value
    const monthSelect = document.getElementById('monthly-month-select');
    if (monthSelect) {
        monthSelect.value = selectedPlanningMonth;
        monthSelect.addEventListener('change', (e) => {
            selectedPlanningMonth = e.target.value;
            renderMonthlyGrid();
        });
    }

    // Migration: Ensure all tasks have month and highlighter properties
    monthlyTasks = monthlyTasks.map(task => {
        if (typeof task === 'string') {
            return { id: Date.now() + Math.random(), text: task, category: '🚀 Life', completed: false, month: currentSystemMonth, isHighlighted: false };
        }
        if (!task.month) task.month = currentSystemMonth;
        if (task.isHighlighted === undefined) task.isHighlighted = false;
        return task;
    });

    let selectedMonthlyCategory = '💼 Work';
    const categoryChips = document.querySelectorAll('.category-chip');
    categoryChips.forEach(chip => {
        chip.addEventListener('click', () => {
            categoryChips.forEach(c => c.classList.remove('active'));
            chip.classList.add('active');
            selectedMonthlyCategory = chip.dataset.cat;
        });
    });

    // Highlighter toggle logic
    const highlightBtn = document.getElementById('monthly-highlight-btn');
    if (highlightBtn) {
        highlightBtn.addEventListener('click', () => {
            isGoalHighlighted = !isGoalHighlighted;
            highlightBtn.classList.toggle('active', isGoalHighlighted);
        });
    }

    const saveMonthly = () => localStorage.setItem('ff_monthly_tasks', JSON.stringify(monthlyTasks));

    const renderMonthlyGrid = () => {
        const grid = document.getElementById('monthly-grid');
        const monthTitle = document.getElementById('dynamic-month-title');
        const progFill = document.getElementById('monthly-progress-fill');
        const progText = document.getElementById('monthly-progress-text');

        if (!grid) return;

        // Dynamic Month Injection
        if (monthTitle) {
            monthTitle.textContent = `✨ ${selectedPlanningMonth} Targets`;
        }

        // Filter tasks for the selected month
        const filteredTasks = monthlyTasks.filter(t => t.month === selectedPlanningMonth);

        // Progress Calculation (based on filtered month)
        if (filteredTasks.length > 0) {
            const completedCount = filteredTasks.filter(t => t.completed).length;
            const percent = Math.round((completedCount / filteredTasks.length) * 100);
            if (progFill) progFill.style.width = `${percent}%`;
            if (progText) progText.textContent = `${percent}%`;
        } else {
            if (progFill) progFill.style.width = `0%`;
            if (progText) progText.textContent = `0%`;
        }

        grid.innerHTML = '';

        if (filteredTasks.length === 0) {
            grid.innerHTML = `<div class="weekly-empty-text" style="text-align: center; font-size: 1.1rem; padding: 2rem;">No strategic targets for ${selectedPlanningMonth}. Dream big!</div>`;
            return;
        }

        filteredTasks.forEach((goal) => {
            const card = document.createElement('div');
            card.className = `monthly-goal-card ${goal.completed ? 'completed' : ''} ${goal.isHighlighted ? 'highlighted' : ''}`;

            // Checkbox
            const checkContainer = document.createElement('div');
            checkContainer.className = 'monthly-checkbox-container';
            const checkbox = document.createElement('div');
            checkbox.className = 'monthly-checkbox';
            checkContainer.appendChild(checkbox);
            checkContainer.onclick = () => {
                goal.completed = !goal.completed;
                saveMonthly();
                renderMonthlyGrid();
            };

            // Tag
            const tag = document.createElement('span');
            tag.className = 'monthly-category-tag';
            tag.textContent = goal.category || '🚀 Life';

            const text = document.createElement('div');
            text.className = 'monthly-goal-text';
            text.textContent = goal.text;

            const delBtn = document.createElement('button');
            delBtn.className = 'monthly-delete-btn';
            delBtn.innerHTML = '×';
            delBtn.onclick = (e) => {
                e.stopPropagation();
                const actualIndex = monthlyTasks.findIndex(t => t.id === goal.id);
                if (actualIndex > -1) {
                    monthlyTasks.splice(actualIndex, 1);
                    saveMonthly();
                    renderMonthlyGrid();
                }
            };

            card.appendChild(checkContainer);
            card.appendChild(tag);
            card.appendChild(text);
            card.appendChild(delBtn);
            grid.appendChild(card);
        });
    };

    const addMonthlyForm = document.getElementById('add-monthly-form');
    if (addMonthlyForm) {
        addMonthlyForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const input = document.getElementById('monthly-input');
            const val = input.value.trim();
            if (val) {
                monthlyTasks.push({
                    id: Date.now(),
                    text: val,
                    category: selectedMonthlyCategory,
                    completed: false,
                    month: selectedPlanningMonth,
                    isHighlighted: isGoalHighlighted
                });
                saveMonthly();

                // Reset highlight state after add
                isGoalHighlighted = false;
                if (highlightBtn) highlightBtn.classList.remove('active');

                renderMonthlyGrid();
                input.value = '';
            }
        });
        
        // Ensure input stays visible on mobile keyboards
        const monthlyInput = document.getElementById('monthly-input');
        if (monthlyInput) {
            monthlyInput.addEventListener('focus', () => {
                setTimeout(() => {
                    monthlyInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }, 300);
            });
        }
    }

    renderAlarmsList(); // Initialize alarm badge accurately
    renderMonthlyGrid(); // Initialize monthly grid

    // ============================================================
    // FOCUSFLOW POWER PACK: INTEGRATED LOGIC
    // ============================================================


    // 2. CIRCADIAN THEME LOGIC
    const initCircadianTheme = () => {
        const hour = new Date().getHours();
        if (hour >= 20 || hour < 7) {
            document.documentElement.setAttribute("data-theme", "dark");
            localStorage.setItem("focusflow_theme", "dark");
        }
    };

    // 3. DAILY WIN JOURNALING
    const handleDailyWin = () => {
        const form = document.getElementById("daily-win-form");
        const input = document.getElementById("daily-win-input");
        const display = document.getElementById("saved-win-display");
        const winText = document.getElementById("win-text-content");
        const editBtn = document.getElementById("edit-win-btn");
        
        if (!form || !display || !winText || !editBtn) return;
        
        const today = new Date().toDateString();
        const saved = JSON.parse(localStorage.getItem("ff_daily_wins") || "{}");
        
        const showWin = (text) => {
            form.classList.add("hidden");
            winText.textContent = text;
            display.classList.remove("hidden");
        };

        if (saved[today]) showWin(saved[today]);

        form.addEventListener("submit", (e) => {
            e.preventDefault();
            const win = input.value.trim();
            if (win) {
                saved[today] = win;
                localStorage.setItem("ff_daily_wins", JSON.stringify(saved));
                showWin(win);
                if (navigator.vibrate) navigator.vibrate(50);
            }
        });

        editBtn.addEventListener("click", () => {
            input.value = saved[today] || "";
            display.classList.add("hidden");
            form.classList.remove("hidden");
            input.focus();
        });
    };

    // 4. HEATMAP RENDERER
    const renderHeatmap = () => {
        const grid = document.getElementById("habit-heatmap");
        if (!grid) return;
        grid.innerHTML = "";
        
        const history = JSON.parse(localStorage.getItem("ff_habit_history") || "[]");
        const today = new Date().toDateString();
        
        for (let i = 27; i >= 0; i--) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            const dayStr = d.toDateString();
            
            const dayBox = document.createElement("div");
            dayBox.className = "heatmap-day";
            if (dayStr === today) dayBox.classList.add("today");
            if (history.includes(dayStr)) dayBox.classList.add("active");
            grid.appendChild(dayBox);
        }
    };

    // Boot Power Pack
    initCircadianTheme();
    handleDailyWin();
    renderHeatmap();

}); // End DOMContentLoaded
