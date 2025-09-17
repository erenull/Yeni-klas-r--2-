// ==================== NOTES SPECIFIC FUNCTIONALITY ==================== //

// Additional note-related functionality and enhancements
document.addEventListener('DOMContentLoaded', function() {
    initializeNotesPage();
});

function initializeNotesPage() {
    // Auto-save functionality
    setupAutoSave();
    
    // Enhanced search
    setupEnhancedSearch();
    
    // Note statistics
    updateNoteStats();
    
    // Keyboard navigation
    setupKeyboardNavigation();
    
    // Context menu for notes
    setupContextMenu();
}

// ==================== AUTO-SAVE FUNCTIONALITY ==================== //

let autoSaveTimeout;
let hasUnsavedChanges = false;

function setupAutoSave() {
    const titleInput = document.getElementById('note-title');
    const contentInput = document.getElementById('note-content');
    
    if (!titleInput || !contentInput) return;
    
    [titleInput, contentInput].forEach(input => {
        input.addEventListener('input', () => {
            hasUnsavedChanges = true;
            updateSaveButtonState();
            
            // Clear existing timeout
            clearTimeout(autoSaveTimeout);
            
            // Set new auto-save timeout (5 seconds)
            autoSaveTimeout = setTimeout(() => {
                if (hasUnsavedChanges) {
                    autoSaveNote();
                }
            }, 5000);
        });
    });
    
    // Warn before leaving with unsaved changes
    window.addEventListener('beforeunload', (e) => {
        if (hasUnsavedChanges) {
            e.preventDefault();
            e.returnValue = 'Kaydedilmemiş değişiklikler var. Sayfadan ayrılmak istediğinizden emin misiniz?';
        }
    });
}

function updateSaveButtonState() {
    const saveBtn = document.getElementById('save-note-btn');
    if (!saveBtn) return;
    
    if (hasUnsavedChanges) {
        saveBtn.innerHTML = '<i class="fas fa-save"></i> Kaydet *';
        saveBtn.classList.add('has-changes');
    } else {
        saveBtn.innerHTML = '<i class="fas fa-save"></i> Kaydet';
        saveBtn.classList.remove('has-changes');
    }
}

async function autoSaveNote() {
    const noteId = document.getElementById('note-id')?.value;
    if (!noteId) return; // Don't auto-save new notes
    
    try {
        const title = document.getElementById('note-title').value;
        const content = document.getElementById('note-content').value;
        
        const validatedData = validateNoteData(title, content);
        
        await apiRequest(`/api/notes/${noteId}`, {
            method: 'PUT',
            body: JSON.stringify(validatedData)
        });
        
        hasUnsavedChanges = false;
        updateSaveButtonState();
        
        // Show subtle auto-save indicator
        showAutoSaveIndicator();
        
    } catch (error) {
        console.error('Auto-save error:', error);
        // Don't show error toast for auto-save failures
    }
}

function showAutoSaveIndicator() {
    const indicator = document.createElement('div');
    indicator.className = 'auto-save-indicator';
    indicator.innerHTML = '<i class="fas fa-check"></i> Otomatik kaydedildi';
    
    document.body.appendChild(indicator);
    
    setTimeout(() => {
        indicator.classList.add('show');
    }, 100);
    
    setTimeout(() => {
        indicator.classList.remove('show');
        setTimeout(() => {
            document.body.removeChild(indicator);
        }, 300);
    }, 2000);
}

// ==================== ENHANCED SEARCH ==================== //

let searchHistory = loadFromStorage('searchHistory', []);

function setupEnhancedSearch() {
    const searchInput = document.getElementById('search-input');
    if (!searchInput) return;
    
    // Search suggestions
    createSearchSuggestions();
    
    // Search history
    searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
            handleSearchNavigation(e);
        }
    });
    
    // Save search to history
    searchInput.addEventListener('change', () => {
        const term = searchInput.value.trim();
        if (term && !searchHistory.includes(term)) {
            searchHistory.unshift(term);
            searchHistory = searchHistory.slice(0, 10); // Keep last 10 searches
            saveToStorage('searchHistory', searchHistory);
        }
    });
}

function createSearchSuggestions() {
    const searchInput = document.getElementById('search-input');
    const container = searchInput.parentNode;
    
    const suggestions = document.createElement('div');
    suggestions.className = 'search-suggestions';
    suggestions.innerHTML = searchHistory.map(term => 
        `<div class="suggestion-item" data-term="${term}">${term}</div>`
    ).join('');
    
    container.appendChild(suggestions);
    
    // Show suggestions on focus
    searchInput.addEventListener('focus', () => {
        if (searchHistory.length > 0) {
            suggestions.classList.add('show');
        }
    });
    
    // Hide suggestions on blur
    searchInput.addEventListener('blur', () => {
        setTimeout(() => suggestions.classList.remove('show'), 200);
    });
    
    // Handle suggestion clicks
    suggestions.addEventListener('click', (e) => {
        if (e.target.classList.contains('suggestion-item')) {
            searchInput.value = e.target.dataset.term;
            suggestions.classList.remove('show');
            handleSearch();
        }
    });
}

function handleSearchNavigation(e) {
    // Implement arrow key navigation for search suggestions
    e.preventDefault();
    // Implementation would go here
}

// ==================== NOTE STATISTICS ==================== //

function updateNoteStats() {
    if (!currentNotes) return;
    
    const stats = {
        total: currentNotes.length,
        today: currentNotes.filter(note => isToday(note.created_at)).length,
        thisWeek: currentNotes.filter(note => isThisWeek(note.created_at)).length,
        totalChars: currentNotes.reduce((sum, note) => sum + note.content.length, 0)
    };
    
    // Update stats display if element exists
    const statsElement = document.getElementById('note-stats');
    if (statsElement) {
        statsElement.innerHTML = `
            <span>${stats.total} not</span>
            <span>${stats.today} bugün</span>
            <span>${stats.thisWeek} bu hafta</span>
        `;
    }
}

function isToday(dateString) {
    const date = new Date(dateString);
    const today = new Date();
    return date.toDateString() === today.toDateString();
}

function isThisWeek(dateString) {
    const date = new Date(dateString);
    const today = new Date();
    const weekStart = new Date(today.setDate(today.getDate() - today.getDay()));
    return date >= weekStart;
}

// ==================== KEYBOARD NAVIGATION ==================== //

let selectedNoteIndex = -1;

function setupKeyboardNavigation() {
    document.addEventListener('keydown', handleNotesKeyboard);
}

function handleNotesKeyboard(e) {
    // Only handle if not in input/textarea and no modal is open
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    if (document.querySelector('.modal.active')) return;
    
    const noteCards = document.querySelectorAll('.note-card');
    
    switch (e.key) {
        case 'ArrowDown':
            e.preventDefault();
            selectedNoteIndex = Math.min(selectedNoteIndex + 1, noteCards.length - 1);
            updateSelectedNote();
            break;
            
        case 'ArrowUp':
            e.preventDefault();
            selectedNoteIndex = Math.max(selectedNoteIndex - 1, 0);
            updateSelectedNote();
            break;
            
        case 'Enter':
            if (selectedNoteIndex >= 0) {
                e.preventDefault();
                const selectedCard = noteCards[selectedNoteIndex];
                if (selectedCard) {
                    selectedCard.click();
                }
            }
            break;
            
        case 'Delete':
            if (selectedNoteIndex >= 0) {
                e.preventDefault();
                const selectedCard = noteCards[selectedNoteIndex];
                if (selectedCard) {
                    const noteId = selectedCard.dataset.noteId;
                    confirmDeleteNote(noteId);
                }
            }
            break;
    }
}

function updateSelectedNote() {
    const noteCards = document.querySelectorAll('.note-card');
    
    noteCards.forEach((card, index) => {
        card.classList.toggle('selected', index === selectedNoteIndex);
    });
    
    // Scroll selected note into view
    if (selectedNoteIndex >= 0 && noteCards[selectedNoteIndex]) {
        noteCards[selectedNoteIndex].scrollIntoView({
            behavior: 'smooth',
            block: 'center'
        });
    }
}

// ==================== CONTEXT MENU ==================== //

function setupContextMenu() {
    let contextMenu = null;
    
    document.addEventListener('contextmenu', (e) => {
        const noteCard = e.target.closest('.note-card');
        if (!noteCard) return;
        
        e.preventDefault();
        
        // Remove existing context menu
        if (contextMenu) {
            document.body.removeChild(contextMenu);
        }
        
        // Create context menu
        contextMenu = createContextMenu(noteCard);
        document.body.appendChild(contextMenu);
        
        // Position context menu
        positionContextMenu(contextMenu, e.clientX, e.clientY);
        
        // Show context menu
        setTimeout(() => contextMenu.classList.add('show'), 10);
    });
    
    // Hide context menu on click outside
    document.addEventListener('click', () => {
        if (contextMenu) {
            contextMenu.classList.remove('show');
            setTimeout(() => {
                if (contextMenu && contextMenu.parentNode) {
                    document.body.removeChild(contextMenu);
                }
                contextMenu = null;
            }, 300);
        }
    });
}

function createContextMenu(noteCard) {
    const noteId = noteCard.dataset.noteId;
    const note = currentNotes.find(n => n.id == noteId);
    
    const menu = document.createElement('div');
    menu.className = 'context-menu';
    menu.innerHTML = `
        <div class="context-menu-item" data-action="edit">
            <i class="fas fa-edit"></i>
            Düzenle
        </div>
        <div class="context-menu-item" data-action="share">
            <i class="fas fa-share"></i>
            Paylaş
        </div>
        <div class="context-menu-item" data-action="duplicate">
            <i class="fas fa-copy"></i>
            Kopyala
        </div>
        <div class="context-menu-divider"></div>
        <div class="context-menu-item danger" data-action="delete">
            <i class="fas fa-trash"></i>
            Sil
        </div>
    `;
    
    // Handle context menu actions
    menu.addEventListener('click', (e) => {
        const action = e.target.closest('.context-menu-item')?.dataset.action;
        if (!action) return;
        
        switch (action) {
            case 'edit':
                openEditNoteModal(noteId);
                break;
            case 'share':
                openShareModal(noteId);
                break;
            case 'duplicate':
                duplicateNote(note);
                break;
            case 'delete':
                confirmDeleteNote(noteId);
                break;
        }
        
        // Hide context menu
        menu.classList.remove('show');
    });
    
    return menu;
}

function positionContextMenu(menu, x, y) {
    const rect = menu.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    
    let left = x;
    let top = y;
    
    // Adjust if menu would go off-screen
    if (left + rect.width > viewportWidth) {
        left = viewportWidth - rect.width - 10;
    }
    
    if (top + rect.height > viewportHeight) {
        top = viewportHeight - rect.height - 10;
    }
    
    menu.style.left = `${left}px`;
    menu.style.top = `${top}px`;
}

// ==================== NOTE OPERATIONS ==================== //

async function duplicateNote(note) {
    try {
        const duplicatedNote = {
            title: `${note.title} (Kopya)`,
            content: note.content
        };
        
        await apiRequest('/api/notes', {
            method: 'POST',
            body: JSON.stringify(duplicatedNote)
        });
        
        showToast('Not kopyalandı', 'success');
        loadNotes();
        
    } catch (error) {
        console.error('Duplicate note error:', error);
        showToast('Not kopyalanırken hata oluştu', 'error');
    }
}

// ==================== NOTE EXPORT ==================== //

function exportNote(note, format = 'txt') {
    const content = `${note.title}\n${'='.repeat(note.title.length)}\n\n${note.content}\n\nOluşturulma: ${formatDate(note.created_at)}\nGüncellenme: ${formatDate(note.updated_at)}`;
    
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `${note.title.replace(/[^\w\s-]/g, '')}.${format}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    
    URL.revokeObjectURL(url);
    showToast('Not dışa aktarıldı', 'success');
}

// ==================== ADDITIONAL STYLES ==================== //

// Add dynamic styles for enhanced features
const additionalStyles = `
.note-card.selected {
    border-color: var(--accent-primary) !important;
    transform: translateY(-2px);
    box-shadow: var(--shadow-medium), 0 0 0 2px rgba(66, 133, 244, 0.2);
}

.search-suggestions {
    position: absolute;
    top: 100%;
    left: 0;
    right: 0;
    background: var(--bg-card);
    border: 1px solid var(--border-primary);
    border-top: none;
    border-radius: 0 0 var(--radius-md) var(--radius-md);
    max-height: 200px;
    overflow-y: auto;
    z-index: 100;
    opacity: 0;
    visibility: hidden;
    transform: translateY(-10px);
    transition: var(--transition);
}

.search-suggestions.show {
    opacity: 1;
    visibility: visible;
    transform: translateY(0);
}

.suggestion-item {
    padding: 0.75rem 1rem;
    cursor: pointer;
    transition: var(--transition);
    border-bottom: 1px solid var(--border-primary);
}

.suggestion-item:hover {
    background: var(--bg-hover);
}

.suggestion-item:last-child {
    border-bottom: none;
}

.context-menu {
    position: absolute;
    background: var(--bg-card);
    border: 1px solid var(--border-primary);
    border-radius: var(--radius-md);
    box-shadow: var(--shadow-heavy);
    min-width: 160px;
    z-index: 2000;
    opacity: 0;
    visibility: hidden;
    transform: scale(0.95);
    transition: var(--transition);
}

.context-menu.show {
    opacity: 1;
    visibility: visible;
    transform: scale(1);
}

.context-menu-item {
    padding: 0.75rem 1rem;
    display: flex;
    align-items: center;
    gap: 0.5rem;
    cursor: pointer;
    transition: var(--transition);
    color: var(--text-primary);
}

.context-menu-item:hover {
    background: var(--bg-hover);
}

.context-menu-item.danger {
    color: var(--accent-danger);
}

.context-menu-item.danger:hover {
    background: var(--accent-danger);
    color: white;
}

.context-menu-divider {
    height: 1px;
    background: var(--border-primary);
    margin: 0.25rem 0;
}

.auto-save-indicator {
    position: fixed;
    bottom: 6rem;
    right: 2rem;
    background: var(--accent-secondary);
    color: white;
    padding: 0.5rem 1rem;
    border-radius: var(--radius-md);
    font-size: 0.875rem;
    z-index: 1000;
    opacity: 0;
    transform: translateY(20px);
    transition: var(--transition);
}

.auto-save-indicator.show {
    opacity: 1;
    transform: translateY(0);
}

.btn.has-changes {
    background: var(--accent-warning) !important;
    color: white !important;
}

mark {
    background: rgba(251, 188, 4, 0.3);
    color: inherit;
    padding: 0 0.2em;
    border-radius: 2px;
}

@media (max-width: 768px) {
    .context-menu {
        min-width: 140px;
    }
    
    .auto-save-indicator {
        bottom: 5rem;
        right: 1rem;
        font-size: 0.8rem;
    }
}
`;

// Inject additional styles
const styleSheet = document.createElement('style');
styleSheet.textContent = additionalStyles;
document.head.appendChild(styleSheet);
