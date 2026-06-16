document.addEventListener('DOMContentLoaded', () => {
    const gridElement = document.getElementById('grid');
    const scoreElement = document.getElementById('score');
    const bestScoreElement = document.getElementById('best-score');
    const gridSize = 8; 

    // Pobieranie elementów okienek (Bezpieczne)
    const modalOverlay = document.getElementById('modal-overlay');
    const gameOverModal = document.getElementById('game-over-modal');
    const rankingModal = document.getElementById('ranking-modal');
    const finalScoreSpan = document.getElementById('final-score');
    const playerNameInput = document.getElementById('player-name');
    const rankingList = document.getElementById('ranking-list');

    let score = 0;
    let currentCombo = 0; 
    let movesWithoutClear = 0; 
    const maxMovesForCombo = 3; 
    let bestScore = localStorage.getItem('blockBlastBestScore') || 0;
    bestScoreElement.innerText = bestScore;

    const palettes = [
        { color: '#00cec9', border: '#019b98' }, 
        { color: '#fd79a8', border: '#e84393' }, 
        { color: '#a29bfe', border: '#6c5ce7' }, 
        { color: '#ffeaa7', border: '#fdcb6e' }, 
        { color: '#55efc4', border: '#00b894' }, 
        { color: '#ff7675', border: '#d63031' }  
    ];
    let currentThemeIndex = 0;

    // --- BEZPIECZNE PRZYPINANIE EVENTÓW DO OKIENEK ---
    const btnShowRanking = document.getElementById('btn-show-ranking');
    if (btnShowRanking) {
        btnShowRanking.addEventListener('click', () => {
            renderLeaderboard();
            modalOverlay.classList.remove('hidden');
            rankingModal.classList.remove('hidden');
        });
    }

    const btnCloseRanking = document.getElementById('btn-close-ranking');
    if (btnCloseRanking) {
        btnCloseRanking.addEventListener('click', () => {
            modalOverlay.classList.add('hidden');
            rankingModal.classList.add('hidden');
        });
    }

    const btnSaveScore = document.getElementById('btn-save-score');
    if (btnSaveScore) {
        btnSaveScore.addEventListener('click', () => {
            const name = playerNameInput.value.trim();
            saveToLeaderboard(name, score);
            closeGameOverAndRestart();
        });
    }

    const btnRestart = document.getElementById('btn-restart');
    if (btnRestart) {
        btnRestart.addEventListener('click', () => {
            closeGameOverAndRestart();
        });
    }

    // Funkcje Rankingu
    function getLeaderboard() {
        const data = localStorage.getItem('blockBlastLeaderboard');
        return data ? JSON.parse(data) : [];
    }

    function saveToLeaderboard(name, finalScore) {
        if (finalScore === 0) return; 
        const board = getLeaderboard();
        board.push({ name: name || "Anonim", score: finalScore });
        board.sort((a, b) => b.score - a.score);
        const top10 = board.slice(0, 10);
        localStorage.setItem('blockBlastLeaderboard', JSON.stringify(top10));
    }

    function renderLeaderboard() {
        const board = getLeaderboard();
        rankingList.innerHTML = '';
        if (board.length === 0) {
            rankingList.innerHTML = '<li>Brak wyników. Zagraj pierwszy!</li>';
            return;
        }
        board.forEach((entry, index) => {
            const li = document.createElement('li');
            li.innerHTML = `<span>#${index + 1} ${entry.name}</span> <span>${entry.score} pkt</span>`;
            rankingList.appendChild(li);
        });
    }

    function showGameOver() {
        // Zabezpieczenie: jeśli brakuje HTML-a, wyświetli systemowy alert zamiast psuć grę
        if (!gameOverModal || !modalOverlay) {
            alert(`Koniec Gry! Twój wynik: ${score}\n\n(Uwaga: Twój plik index.html nie został podmieniony, brakuje okienka w kodzie!)`);
            resetGame();
            return;
        }
        finalScoreSpan.innerText = score;
        playerNameInput.value = '';
        modalOverlay.classList.remove('hidden');
        gameOverModal.classList.remove('hidden');
    }

    function closeGameOverAndRestart() {
        if (modalOverlay) modalOverlay.classList.add('hidden');
        if (gameOverModal) gameOverModal.classList.add('hidden');
        resetGame();
    }

    function changeTheme() {
        currentThemeIndex = (currentThemeIndex + 1) % palettes.length;
        const theme = palettes[currentThemeIndex];
        document.documentElement.style.setProperty('--block-color', theme.color);
        document.documentElement.style.setProperty('--block-border', theme.border);
    }

    function createBoard() {
        gridElement.innerHTML = ''; 
        for (let i = 0; i < gridSize * gridSize; i++) {
            const cell = document.createElement('div');
            cell.classList.add('cell');
            cell.dataset.row = Math.floor(i / gridSize);
            cell.dataset.col = i % gridSize;
            gridElement.appendChild(cell);
        }
    }

    const shapes = [
        [[1]], 
        [[1, 1]], [[1], [1]], 
        [[1, 1, 1]], [[1], [1], [1]], 
        [[1, 1, 1, 1]], [[1], [1], [1], [1]], 
        [[1, 1, 1, 1, 1]], [[1], [1], [1], [1], [1]], 
        [[1, 1], [1, 1]], 
        [[1, 1, 1], [1, 1, 1], [1, 1, 1]], 
        [[1, 1, 1], [1, 1, 1]], 
        [[1, 1], [1, 1], [1, 1]], 
        [[1, 0], [1, 1]], 
        [[0, 1], [1, 1]], 
        [[1, 1], [1, 0]], 
        [[1, 1], [0, 1]], 
        [[1, 1, 1], [0, 0, 1], [0, 0, 1]], 
        [[1, 1, 1], [1, 0, 0], [1, 0, 0]], 
        [[1, 0, 0], [1, 0, 0], [1, 1, 1]], 
        [[0, 0, 1], [0, 0, 1], [1, 1, 1]], 
        [[0, 1, 0], [1, 1, 1]], 
        [[1, 1, 1], [0, 1, 0]], 
        [[1, 1, 0], [0, 1, 1]], 
        [[0, 1, 1], [1, 1, 0]] 
    ];

    let draggedShape = null;
    let offsetX = 0;
    let offsetY = 0;
    let originalSlot = null;

    function createShapeElement(shapeMatrix) {
        const shapeDiv = document.createElement('div');
        shapeDiv.classList.add('shape');
        
        shapeDiv.style.gridTemplateColumns = `repeat(${shapeMatrix[0].length}, var(--block-size))`;
        shapeDiv.dataset.matrix = JSON.stringify(shapeMatrix);

        shapeMatrix.forEach(row => {
            row.forEach(value => {
                const block = document.createElement('div');
                if (value === 1) {
                    block.classList.add('shape-block'); 
                } else {
                    block.classList.add('shape-empty'); 
                }
                shapeDiv.appendChild(block);
            });
        });

        shapeDiv.addEventListener('pointerdown', startDrag);
        return shapeDiv;
    }

    function getPlayableShapes() {
        const playable = [];
        for (let shape of shapes) {
            let canFitSomewhere = false;
            for (let r = 0; r < gridSize; r++) {
                for (let c = 0; c < gridSize; c++) {
                    if (canShapeFitAt(shape, r, c)) {
                        canFitSomewhere = true;
                        break;
                    }
                }
                if (canFitSomewhere) break;
            }
            if (canFitSomewhere) playable.push(shape);
        }
        return playable;
    }

    function fillTray() {
        const slots = [
            document.getElementById('slot-1'), 
            document.getElementById('slot-2'), 
            document.getElementById('slot-3')
        ];
        
        let availableShapes = getPlayableShapes();
        
        slots.forEach(slot => {
            slot.innerHTML = ''; 
            let randomShape;
            
            if (availableShapes.length > 0) {
                randomShape = availableShapes[Math.floor(Math.random() * availableShapes.length)];
            } else {
                randomShape = shapes[Math.floor(Math.random() * shapes.length)];
            }
            
            const shapeElement = createShapeElement(randomShape);
            slot.appendChild(shapeElement);
        });
    }

    function startDrag(e) {
        draggedShape = e.currentTarget;
        originalSlot = draggedShape.parentElement;

        const firstBoardCell = document.querySelector('.cell');
        const actualCellSize = firstBoardCell.getBoundingClientRect().width;

        const rect = draggedShape.getBoundingClientRect();
        
        const scaleDiff = actualCellSize / 16; 
        offsetX = (e.clientX - rect.left) * scaleDiff;
        offsetY = (e.clientY - rect.top) * scaleDiff;

        draggedShape.style.setProperty('--block-size', `${actualCellSize}px`);
        draggedShape.classList.add('dragging');
        document.body.appendChild(draggedShape);
        
        moveShape(e.clientX, e.clientY);
        updatePreview(); 
    }

    function onDragMove(e) {
        if (!draggedShape) return;
        moveShape(e.clientX, e.clientY);
        updatePreview();
    }

    function moveShape(x, y) {
        draggedShape.style.left = `${x - offsetX}px`;
        draggedShape.style.top = `${y - offsetY}px`;
    }

    function getTargetCells() {
        if (!draggedShape) return null;

        const firstBoardCell = document.querySelector('.cell');
        const actualCellSize = firstBoardCell.getBoundingClientRect().width;
        const stride = actualCellSize + 2; 

        const gridRect = gridElement.getBoundingClientRect();
        const shapeRect = draggedShape.getBoundingClientRect();

        const startCol = Math.round((shapeRect.left - gridRect.left - 4) / stride);
        const startRow = Math.round((shapeRect.top - gridRect.top - 4) / stride);

        const matrix = JSON.parse(draggedShape.dataset.matrix);
        let targetCells = [];

        for (let r = 0; r < matrix.length; r++) {
            for (let c = 0; c < matrix[r].length; c++) {
                if (matrix[r][c] === 1) {
                    const targetRow = startRow + r;
                    const targetCol = startCol + c;

                    if (targetRow < 0 || targetRow >= gridSize || targetCol < 0 || targetCol >= gridSize) {
                        return null; 
                    }

                    const cell = document.querySelector(`.cell[data-row="${targetRow}"][data-col="${targetCol}"]`);
                    if (!cell || cell.classList.contains('filled')) {
                        return null; 
                    }
                    targetCells.push(cell);
                }
            }
        }
        return targetCells;
    }

    function updatePreview() {
        if (!draggedShape) return;

        document.querySelectorAll('.cell').forEach(c => {
            c.classList.remove('preview');
            c.classList.remove('highlight-clear');
        });

        const targetCells = getTargetCells();

        if (targetCells) {
            targetCells.forEach(cell => cell.classList.add('preview'));
            checkSimulatedLines(targetCells);
        }
    }

    function showFloatingText(text, x, y, color = '#ff9f43', fontSize = '1.5rem') {
        const floatEl = document.createElement('div');
        floatEl.innerText = text;
        floatEl.classList.add('floating-text');
        floatEl.style.left = `${x}px`;
        floatEl.style.top = `${y}px`;
        floatEl.style.color = color;
        floatEl.style.fontSize = fontSize;
        document.body.appendChild(floatEl);

        setTimeout(() => {
            floatEl.remove();
        }, 800);
    }

    function stopDrag(e) {
        if (!draggedShape) return;

        document.querySelectorAll('.cell').forEach(c => {
            c.classList.remove('preview');
            c.classList.remove('highlight-clear');
        });

        const targetCells = getTargetCells();
        const dropX = e.clientX; 
        const dropY = e.clientY;

        if (targetCells) {
            targetCells.forEach(cell => cell.classList.add('filled'));
            draggedShape.remove(); 
            
            updateScore(targetCells.length, false, dropX, dropY);
            checkLines(dropX, dropY);
            checkIfTrayIsEmpty();

            // Zabezpieczony Game Over po wstawieniu klocka
            setTimeout(() => {
                if (!canAnyShapeFit()) {
                    showGameOver();
                }
            }, 100);

        } else {
            // Klocek wrócił na miejsce (złe miejsce/plansza zablokowana)
            draggedShape.style.removeProperty('--block-size');
            draggedShape.classList.remove('dragging');
            draggedShape.style.left = '';
            draggedShape.style.top = '';
            originalSlot.appendChild(draggedShape);
            
            // Zabezpieczenie Game Over, jeśli gracz bezmyślnie szarpie klockami po zablokowaniu
            setTimeout(() => {
                if (!canAnyShapeFit()) {
                    showGameOver();
                }
            }, 100);
        }

        draggedShape = null;
    }

    function checkSimulatedLines(simulatedCells) {
        simulatedCells.forEach(c => c.classList.add('temp-filled'));
        let linesToClear = new Set();

        for (let r = 0; r < gridSize; r++) {
            let rowCells = [];
            let isFull = true;
            for (let c = 0; c < gridSize; c++) {
                const cell = document.querySelector(`.cell[data-row="${r}"][data-col="${c}"]`);
                if (!cell.classList.contains('filled') && !cell.classList.contains('temp-filled')) {
                    isFull = false;
                    break;
                }
                rowCells.push(cell);
            }
            if (isFull) rowCells.forEach(cell => linesToClear.add(cell));
        }

        for (let c = 0; c < gridSize; c++) {
            let colCells = [];
            let isFull = true;
            for (let r = 0; r < gridSize; r++) {
                const cell = document.querySelector(`.cell[data-row="${r}"][data-col="${c}"]`);
                if (!cell.classList.contains('filled') && !cell.classList.contains('temp-filled')) {
                    isFull = false;
                    break;
                }
                colCells.push(cell);
            }
            if (isFull) colCells.forEach(cell => linesToClear.add(cell));
        }

        linesToClear.forEach(cell => cell.classList.add('highlight-clear'));
        simulatedCells.forEach(c => c.classList.remove('temp-filled'));
    }

    function updateScore(points, isLineClear, x, y, isPerfectClear = false) {
        if (isPerfectClear) {
            score += points; 
            showFloatingText(`+${points} PERFECT!`, x, y - 90, '#e84393', '2.5rem');
        } else if (isLineClear) {
            const earned = points * currentCombo;
            score += earned;
            showFloatingText(`+${earned}`, x, y - 30, '#feca57', '2rem');
            
            if (currentCombo > 1) {
                setTimeout(() => {
                    showFloatingText(`x${currentCombo} COMBO!`, x, y - 60, '#ff9f43', '1.8rem');
                }, 200);
            }
        } else {
            score += points; 
            showFloatingText(`+${points}`, x, y, palettes[currentThemeIndex].color, '1.2rem');
        }

        scoreElement.innerText = score;
        if (score > bestScore) {
            bestScore = score;
            bestScoreElement.innerText = bestScore;
            localStorage.setItem('blockBlastBestScore', bestScore);
        }
    }

    function checkLines(x, y) {
        let cellsToClear = new Set();
        let linesCleared = 0;

        for (let r = 0; r < gridSize; r++) {
            let rowCells = [];
            let isFull = true;
            for (let c = 0; c < gridSize; c++) {
                const cell = document.querySelector(`.cell[data-row="${r}"][data-col="${c}"]`);
                if (!cell.classList.contains('filled')) {
                    isFull = false;
                    break;
                }
                rowCells.push(cell);
            }
            if (isFull) {
                linesCleared++;
                rowCells.forEach(cell => cellsToClear.add(cell));
            }
        }

        for (let c = 0; c < gridSize; c++) {
            let colCells = [];
            let isFull = true;
            for (let r = 0; r < gridSize; r++) {
                const cell = document.querySelector(`.cell[data-row="${r}"][data-col="${c}"]`);
                if (!cell.classList.contains('filled')) {
                    isFull = false;
                    break;
                }
                colCells.push(cell);
            }
            if (isFull) {
                linesCleared++;
                colCells.forEach(cell => cellsToClear.add(cell));
            }
        }

        cellsToClear.forEach(cell => {
            cell.classList.remove('filled');
            cell.classList.add('clearing');
            setTimeout(() => {
                cell.classList.remove('clearing');
            }, 300);
        });

        if (linesCleared > 0) {
            currentCombo++; 
            movesWithoutClear = 0; 
            updateScore(linesCleared * 10, true, x, y); 

            const remainingFilled = document.querySelectorAll('.cell.filled').length;
            if (remainingFilled === 0) {
                setTimeout(() => {
                    updateScore(100, false, x, y, true); 
                    changeTheme(); 
                }, 350); 
            }

        } else {
            movesWithoutClear++; 
            if (movesWithoutClear >= maxMovesForCombo) {
                currentCombo = 0;
            }
        }
    }

    function canShapeFitAt(matrix, startRow, startCol) {
        for (let r = 0; r < matrix.length; r++) {
            for (let c = 0; c < matrix[r].length; c++) {
                if (matrix[r][c] === 1) {
                    const targetRow = startRow + r;
                    const targetCol = startCol + c;
                    if (targetRow >= gridSize || targetCol >= gridSize) return false;
                    const cell = document.querySelector(`.cell[data-row="${targetRow}"][data-col="${targetCol}"]`);
                    if (!cell || cell.classList.contains('filled')) return false;
                }
            }
        }
        return true;
    }

    function canAnyShapeFit() {
        const slots = [
            document.getElementById('slot-1'), 
            document.getElementById('slot-2'), 
            document.getElementById('slot-3')
        ];

        for (let slot of slots) {
            if (slot.children.length > 0) {
                const matrix = JSON.parse(slot.children[0].dataset.matrix);
                for (let r = 0; r < gridSize; r++) {
                    for (let c = 0; c < gridSize; c++) {
                        if (canShapeFitAt(matrix, r, c)) return true; 
                    }
                }
            }
        }
        return false; 
    }

    function resetGame() {
        score = 0;
        currentCombo = 0;
        movesWithoutClear = 0;
        scoreElement.innerText = score;
        
        currentThemeIndex = 0;
        document.documentElement.style.setProperty('--block-color', palettes[0].color);
        document.documentElement.style.setProperty('--block-border', palettes[0].border);
        
        createBoard();
        fillTray();
    }

    function checkIfTrayIsEmpty() {
        const slots = [
            document.getElementById('slot-1'), 
            document.getElementById('slot-2'), 
            document.getElementById('slot-3')
        ];
        
        const isEmpty = slots.every(slot => slot.children.length === 0);
        if (isEmpty) {
            fillTray(); 
        }
    }

    document.addEventListener('pointermove', onDragMove);
    document.addEventListener('pointerup', stopDrag);

    createBoard();
    fillTray();
});