/**
 * Student Attendance Calculator
 * All calculations happen in the browser — no backend needed.
 *
 * Phase 1: Core calculator with validation
 * Phase 2: Classes needed to reach target
 * Phase 3: Safe bunk calculator
 * Phase 4: Card-based results UI
 * Phase 5: Status system (Safe / Warning / Critical)
 * Phase 6: Progress bar
 * Phase 7: Responsive (handled in CSS)
 * Phase 8: Copy results + Reset + Dark mode
 * Phase 9: SEO (handled in HTML)
 */

(function () {
    'use strict';

    // ─── DOM REFERENCES ──────────────────────────────────────
    const form = document.getElementById('attendance-form');
    const attendedInput = document.getElementById('attended');
    const totalInput = document.getElementById('total');
    const targetInput = document.getElementById('target');
    const inputSection = document.getElementById('input-section');
    const resultsSection = document.getElementById('results-section');

    // Status
    const statusCard = document.getElementById('status-card');
    const statusIcon = document.getElementById('status-icon');
    const statusLabel = document.getElementById('status-label');
    const statusBadge = document.getElementById('status-badge');
    const statusMessage = document.getElementById('status-message');

    // Progress bar
    const progressCurrent = document.getElementById('progress-current');
    const progressTarget = document.getElementById('progress-target');
    const progressFill = document.getElementById('progress-fill');
    const progressMarker = document.getElementById('progress-marker');
    const markerLabel = document.getElementById('marker-label');

    // Stat cards
    const currentValue = document.getElementById('current-value');
    const currentDesc = document.getElementById('current-desc');
    const neededValue = document.getElementById('needed-value');
    const neededDesc = document.getElementById('needed-desc');
    const bunkableValue = document.getElementById('bunkable-value');
    const bunkableDesc = document.getElementById('bunkable-desc');

    // Projection table
    const projectionBody = document.getElementById('projection-body');

    // Buttons
    const copyBtn = document.getElementById('copy-btn');
    const copyText = document.getElementById('copy-text');
    const resetBtn = document.getElementById('reset-btn');
    const themeToggle = document.getElementById('theme-toggle');

    // Store last calculation for copy
    let lastResult = null;

    // ─── ORIGINAL HINTS (for restoring after error) ─────────
    const originalHints = {
        attended: "Total classes you've attended",
        total: 'Total classes conducted so far',
        target: 'Usually 75% for most colleges'
    };

    // ═════════════════════════════════════════════════════════
    //  PHASE 1 — CORE CALCULATOR
    // ═════════════════════════════════════════════════════════

    /**
     * Current Attendance Formula:
     *   Attendance % = (Attended / Total) × 100
     *
     * Example: 68 / 100 × 100 = 68%
     */
    function calculateAttendance(attended, total) {
        return (attended / total) * 100;
    }

    // ─── Validation ─────────────────────────────────────────

    function clearErrors() {
        document.querySelectorAll('.input-group').forEach(function (g) {
            g.classList.remove('error');
        });
        // Restore original hints
        document.getElementById('hint-attended').textContent = originalHints.attended;
        document.getElementById('hint-total').textContent = originalHints.total;
        document.getElementById('hint-target').textContent = originalHints.target;
    }

    function setError(inputEl, message) {
        var group = inputEl.closest('.input-group');
        group.classList.add('error');
        var hintId = 'hint-' + inputEl.id;
        document.getElementById(hintId).textContent = message;
    }

    /**
     * Validation handles:
     * 1. Empty inputs → "Please fill all fields"
     * 2. Negative values → "Only positive values allowed"
     * 3. Attended > Total → "Attended classes cannot exceed total classes"
     * 4. Target out of range → "Must be between 1 and 100"
     */
    function validate(attended, total, target) {
        clearErrors();
        var valid = true;

        // Check empty inputs
        if (attendedInput.value.trim() === '' || totalInput.value.trim() === '' || targetInput.value.trim() === '') {
            if (attendedInput.value.trim() === '') {
                setError(attendedInput, 'Please fill all fields');
                valid = false;
            }
            if (totalInput.value.trim() === '') {
                setError(totalInput, 'Please fill all fields');
                valid = false;
            }
            if (targetInput.value.trim() === '') {
                setError(targetInput, 'Please fill all fields');
                valid = false;
            }
            return false;
        }

        // Check negative values
        if (attended < 0) {
            setError(attendedInput, 'Only positive values allowed');
            valid = false;
        }

        if (total < 0) {
            setError(totalInput, 'Only positive values allowed');
            valid = false;
        }

        if (total === 0) {
            setError(totalInput, 'Total classes must be at least 1');
            valid = false;
        }

        if (target < 0) {
            setError(targetInput, 'Only positive values allowed');
            valid = false;
        }

        if (!valid) return false;

        // Attended > Total
        if (attended > total) {
            setError(attendedInput, 'Attended classes cannot exceed total classes');
            return false;
        }

        // Target range
        if (target < 1 || target > 100) {
            setError(targetInput, 'Must be between 1 and 100');
            return false;
        }

        return true;
    }

    // ═════════════════════════════════════════════════════════
    //  PHASE 2 — CLASSES NEEDED CALCULATOR
    // ═════════════════════════════════════════════════════════

    /**
     * How many classes must I attend to reach target?
     *
     * Solve: (A + x) / (T + x) = P/100
     *   => A + x = (P/100)(T + x)
     *   => A + x = PT/100 + Px/100
     *   => x - Px/100 = PT/100 - A
     *   => x(1 - P/100) = PT/100 - A
     *   => x = (PT/100 - A) / (1 - P/100)
     *
     * Round UP to nearest integer.
     *
     * Example: A=68, T=100, P=75 → x = (75-68)/(1-0.75) = 7/0.25 = 28
     */
    function calcClassesNeeded(attended, total, targetPct) {
        if (targetPct >= 100) return Infinity;

        var currentPct = calculateAttendance(attended, total);
        if (currentPct >= targetPct) return 0; // Already above target

        var needed = Math.ceil((targetPct / 100 * total - attended) / (1 - targetPct / 100));
        return Math.max(needed, 0);
    }

    // ═════════════════════════════════════════════════════════
    //  PHASE 3 — SAFE BUNK CALCULATOR
    // ═════════════════════════════════════════════════════════

    /**
     * How many classes can I skip while staying above target?
     *
     * Find maximum x where: Attended / (Total + x) >= Target/100
     *   => Total + x <= Attended × 100 / Target
     *   => x <= (Attended × 100 / Target) - Total
     *
     * Example: A=90, T=100, P=75 → x = (90×100/75)-100 = 120-100 = 20
     */
    function calcClassesBunkable(attended, total, targetPct) {
        if (targetPct <= 0) return Infinity;

        var canSkip = Math.floor((attended * 100 / targetPct) - total);
        return Math.max(canSkip, 0);
    }

    // ═════════════════════════════════════════════════════════
    //  PHASE 5 — ATTENDANCE STATUS SYSTEM
    // ═════════════════════════════════════════════════════════

    /**
     * Fixed thresholds:
     *   Below 60%  → Critical (red)
     *   60–75%     → Warning  (amber)
     *   Above 75%  → Safe     (green)
     */
    function getStatus(percentage) {
        if (percentage > 75) return 'safe';
        if (percentage >= 60) return 'warning';
        return 'critical';
    }

    // ═════════════════════════════════════════════════════════
    //  RENDERING
    // ═════════════════════════════════════════════════════════

    function animateCounter(el, endVal, suffix, duration) {
        var startTime = performance.now();

        function tick(now) {
            var elapsed = now - startTime;
            var progress = Math.min(elapsed / duration, 1);
            var eased = 1 - Math.pow(1 - progress, 3);
            var current = endVal * eased;
            el.textContent = current.toFixed(1) + (suffix || '');

            if (progress < 1) {
                requestAnimationFrame(tick);
            }
        }

        requestAnimationFrame(tick);
    }

    function animateIntCounter(el, endVal, duration) {
        var startTime = performance.now();

        function tick(now) {
            var elapsed = now - startTime;
            var progress = Math.min(elapsed / duration, 1);
            var eased = 1 - Math.pow(1 - progress, 3);
            el.textContent = Math.round(endVal * eased);

            if (progress < 1) {
                requestAnimationFrame(tick);
            }
        }

        requestAnimationFrame(tick);
    }

    // ─── Status Card ────────────────────────────────────────

    function renderStatus(percentage, targetPct, needed, bunkable) {
        var status = getStatus(percentage);

        statusCard.className = 'card status-card ' + status;

        var icons = { safe: '🎉', warning: '⚠️', critical: '🚨' };
        var labels = { safe: "You're Safe!", warning: 'Warning Zone', critical: 'Critical!' };
        var badges = { safe: 'Safe', warning: 'Warning', critical: 'Critical' };

        statusIcon.textContent = icons[status];
        statusLabel.textContent = labels[status];
        statusBadge.textContent = badges[status];

        // Build contextual message
        if (percentage >= targetPct) {
            statusMessage.textContent =
                'You already satisfy the target attendance! ' +
                'You\'re at ' + percentage.toFixed(1) + '% — ' +
                (percentage - targetPct).toFixed(1) + '% above your target. ' +
                'You may safely miss ' + bunkable + ' class' + (bunkable !== 1 ? 'es' : '') + '.';
        } else {
            statusMessage.textContent =
                'You\'re at ' + percentage.toFixed(1) + '%, which is ' +
                (targetPct - percentage).toFixed(1) + '% below your target. ' +
                'You must attend ' + needed + ' more class' + (needed !== 1 ? 'es' : '') +
                ' continuously to reach ' + targetPct + '%.';
        }
    }

    // ─── Progress Bar (Phase 6) ─────────────────────────────

    function renderProgress(percentage, targetPct) {
        var status = getStatus(percentage);
        var clamped = Math.min(percentage, 100);

        // Animate percentage number
        animateCounter(progressCurrent, clamped, '%', 1000);
        progressTarget.textContent = 'Target: ' + targetPct + '%';

        // Fill bar with appropriate color
        progressFill.className = 'progress-fill ' + status;

        // Delay width animation slightly for visual pop
        requestAnimationFrame(function () {
            progressFill.style.width = clamped + '%';
        });

        // Position target marker
        progressMarker.style.left = Math.min(targetPct, 100) + '%';
        markerLabel.textContent = targetPct + '%';
    }

    // ─── Stat Cards (Phase 4) ───────────────────────────────

    function renderStats(attended, total, percentage, needed, bunkable) {
        // Current attendance
        animateCounter(currentValue, percentage, '%', 900);
        currentDesc.textContent = attended + ' / ' + total + ' classes';

        // Classes needed
        if (needed === 0) {
            neededValue.textContent = '0';
            neededDesc.textContent = 'you already meet the target!';
        } else {
            animateIntCounter(neededValue, needed, 800);
            neededDesc.textContent = 'consecutive classes to attend';
        }

        // Safe bunks
        if (bunkable === 0) {
            bunkableValue.textContent = '0';
            bunkableDesc.textContent = 'no room to skip — attend every class!';
        } else {
            animateIntCounter(bunkableValue, bunkable, 800);
            bunkableDesc.textContent = 'classes you can safely miss';
        }
    }

    // ─── Projection Table ───────────────────────────────────

    function renderProjectionTable(attended, total, targetPct) {
        projectionBody.innerHTML = '';
        var steps = [1, 2, 3, 5, 10, 15, 20, 30, 50];
        var highlightedFirst = false;

        for (var i = 0; i < steps.length; i++) {
            var n = steps[i];
            var newAttended = attended + n;
            var newTotal = total + n;
            var newPct = (newAttended / newTotal) * 100;
            var status = getStatus(newPct);

            var tr = document.createElement('tr');

            // Highlight first row that crosses the target
            if (!highlightedFirst && newPct >= targetPct) {
                tr.classList.add('highlight');
                highlightedFirst = true;
            }

            var badgeClass = status === 'safe' ? 'badge-safe' : status === 'warning' ? 'badge-warning' : 'badge-critical';
            var badgeText = status === 'safe' ? '✓ Safe' : status === 'warning' ? '⚠ Warning' : '✗ Critical';

            tr.innerHTML =
                '<td>+' + n + '</td>' +
                '<td>' + newAttended + ' / ' + newTotal + '</td>' +
                '<td>' + newPct.toFixed(1) + '%</td>' +
                '<td><span class="badge ' + badgeClass + '">' + badgeText + '</span></td>';

            projectionBody.appendChild(tr);
        }
    }

    // ═════════════════════════════════════════════════════════
    //  MAIN CALCULATION
    // ═════════════════════════════════════════════════════════

    function calculate() {
        var attended = parseInt(attendedInput.value, 10);
        var total = parseInt(totalInput.value, 10);
        var target = parseInt(targetInput.value, 10);

        if (!validate(attended, total, target)) return;

        // Phase 1: Current attendance
        var percentage = calculateAttendance(attended, total);

        // Phase 2: Classes needed
        var needed = calcClassesNeeded(attended, total, target);

        // Phase 3: Safe bunks
        var bunkable = calcClassesBunkable(attended, total, target);

        // Store for copy
        lastResult = {
            attended: attended,
            total: total,
            target: target,
            percentage: percentage,
            needed: needed,
            bunkable: bunkable
        };

        // Switch views
        inputSection.style.display = 'none';
        resultsSection.hidden = false;

        // Render all sections
        renderStatus(percentage, target, needed, bunkable);
        renderProgress(percentage, target);
        renderStats(attended, total, percentage, needed, bunkable);
        renderProjectionTable(attended, total, target);

        // Scroll to results
        resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    // ═════════════════════════════════════════════════════════
    //  PHASE 8 — QUALITY IMPROVEMENTS
    // ═════════════════════════════════════════════════════════

    // ─── Copy Results ───────────────────────────────────────

    function copyResults() {
        if (!lastResult) return;

        var r = lastResult;
        var text =
            'Attendance: ' + r.percentage.toFixed(1) + '%\n' +
            'Need: ' + r.needed + ' classes\n' +
            'Safe Bunks: ' + r.bunkable + '\n' +
            'Status: ' + (getStatus(r.percentage) === 'safe' ? 'Safe ✓' : getStatus(r.percentage) === 'warning' ? 'Warning ⚠' : 'Critical 🚨') + '\n' +
            '(' + r.attended + '/' + r.total + ' classes, target: ' + r.target + '%)';

        navigator.clipboard.writeText(text).then(function () {
            copyBtn.classList.add('copied');
            copyText.textContent = 'Copied!';
            setTimeout(function () {
                copyBtn.classList.remove('copied');
                copyText.textContent = 'Copy Results';
            }, 2000);
        }).catch(function () {
            // Fallback: select and copy
            var textarea = document.createElement('textarea');
            textarea.value = text;
            document.body.appendChild(textarea);
            textarea.select();
            document.execCommand('copy');
            document.body.removeChild(textarea);

            copyBtn.classList.add('copied');
            copyText.textContent = 'Copied!';
            setTimeout(function () {
                copyBtn.classList.remove('copied');
                copyText.textContent = 'Copy Results';
            }, 2000);
        });
    }

    // ─── Reset / Clear All ──────────────────────────────────

    function reset() {
        resultsSection.hidden = true;
        inputSection.style.display = '';
        clearErrors();

        // Clear inputs (keep target default)
        attendedInput.value = '';
        totalInput.value = '';
        targetInput.value = '75';

        // Reset progress bar
        progressFill.style.width = '0%';
        lastResult = null;

        // Scroll to top
        inputSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    // ─── Dark Mode Toggle ───────────────────────────────────

    function initTheme() {
        var saved = localStorage.getItem('attendance-calc-theme');
        if (saved) {
            document.documentElement.setAttribute('data-theme', saved);
        }
        // Default is 'dark' from HTML
    }

    function toggleTheme() {
        var current = document.documentElement.getAttribute('data-theme');
        var next = current === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        localStorage.setItem('attendance-calc-theme', next);
    }

    // ═════════════════════════════════════════════════════════
    //  EVENT LISTENERS
    // ═════════════════════════════════════════════════════════

    form.addEventListener('submit', function (e) {
        e.preventDefault();
        calculate();
    });

    resetBtn.addEventListener('click', reset);
    copyBtn.addEventListener('click', copyResults);
    themeToggle.addEventListener('click', toggleTheme);

    // Live error clearing on input
    [attendedInput, totalInput, targetInput].forEach(function (input) {
        input.addEventListener('input', function () {
            var group = this.closest('.input-group');
            if (group.classList.contains('error')) {
                group.classList.remove('error');
                var hintEl = document.getElementById('hint-' + this.id);
                hintEl.textContent = originalHints[this.id] || '';
            }
        });
    });

    // Enter key on inputs triggers calculate
    [attendedInput, totalInput, targetInput].forEach(function (input) {
        input.addEventListener('keydown', function (e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                calculate();
            }
        });
    });

    // ─── Initialize ─────────────────────────────────────────
    initTheme();

})();
