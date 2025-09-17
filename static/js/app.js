// ==================== MAIN APPLICATION ==================== //

// Global state
let currentNotes = [];
let currentSearchTerm = '';
let currentSortBy = 'updated_at';

// DOM Elements
let elements = {};

// Initialize application
document.addEventListener('DOMContentLoaded', function() {
    initializeElements();
    setupEventListeners();
    
    // Load notes if on main page
    if (document.getElementById('notes-grid')) {
        loadNotes();
    }
});

function initializeElements() {
    elements = {
        // Search and sort
        searchInput: document.getElementById('search-input'),
        clearSearchBtn: document.getElementById('clear-search'),
        sortBtn: document.getElementById('sort-btn'),
        sortMenu: document.getElementById('sort-menu'),
        
        // Notes
        notesGrid: document.getElementById('notes-grid'),
        emptyState: document.getElementById('empty-state'),
        addNoteBtn: document.getElementById('add-note-btn'),
        
        // Note modal
        noteModal: document.getElementById('note-modal'),
        noteForm: document.getElementById('note-form'),
        noteId: document.getElementById('note-id'),
        noteTitle: document.getElementById('note-title'),
        noteContent: document.getElementById('note-content'),
        modalTitle: document.getElementById('modal-title'),
        saveNoteBtn: document.getElementById('save-note-btn'),
        deleteNoteBtn: document.getElementById('delete-note-btn'),
        shareNoteBtn: document.getElementById('share-note-btn'),
        cancelBtn: document.getElementById('cancel-btn'),
        closeModalBtn: document.getElementById('close-modal'),
        
        // Share modal
        shareModal: document.getElementById('share-modal'),
        shareForm: document.getElementById('share-form'),
        sharePasswordEnabled: document.getElementById('share-password-enabled'),
        shareName: document.getElementById('share-name'),
        sharePassword: document.getElementById('share-password'),
        passwordGroup: document.getElementById('password-group'),
        shareDuration: document.getElementById('share-duration'),
        shareCanEdit: document.getElementById('share-can-edit'),
        shareCanShare: document.getElementById('share-can-share'),
        sharesSearchInput: document.getElementById('shares-search-input'),
        createShareBtn: document.getElementById('create-share-btn'),
        cancelShareBtn: document.getElementById('cancel-share-btn'),
        closeShareModalBtn: document.getElementById('close-share-modal'),
        existingShares: document.getElementById('existing-shares'),
        sharesList: document.getElementById('shares-list'),
        
        // Share success modal
        shareSuccessModal: document.getElementById('share-success-modal'),
        shareUrl: document.getElementById('share-url'),
        copyUrlBtn: document.getElementById('copy-url-btn'),
        closeSuccessModalBtn: document.getElementById('close-success-modal'),
        closeSuccessBtn: document.getElementById('close-success-btn')
    };
}

function setupEventListeners() {
    // Search functionality
    if (elements.searchInput) {
        elements.searchInput.addEventListener('input', 
            debounce(handleSearch, 300));
        
        elements.searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                handleSearch();
            }
        });
    }
    
    if (elements.clearSearchBtn) {
        elements.clearSearchBtn.addEventListener('click', clearSearch);
    }
    
    // Sort functionality
    if (elements.sortBtn && elements.sortMenu) {
        setupDropdown('sort-btn', 'sort-menu');
        
        elements.sortMenu.addEventListener('click', (e) => {
            if (e.target.classList.contains('dropdown-item')) {
                handleSort(e.target.dataset.sort);
            }
        });
    }
    
    // Add note button
    if (elements.addNoteBtn) {
        elements.addNoteBtn.addEventListener('click', openAddNoteModal);
    }
    
    // Note modal events
    if (elements.saveNoteBtn) {
        elements.saveNoteBtn.addEventListener('click', saveNote);
    }
    
    if (elements.deleteNoteBtn) {
        elements.deleteNoteBtn.addEventListener('click', deleteNote);
    }
    
    if (elements.shareNoteBtn) {
        elements.shareNoteBtn.addEventListener('click', () => {
            const noteId = elements.noteId.value;
            if (noteId) {
                openShareModal(noteId);
            } else {
                showToast('Önce notu kaydedin', 'warning');
            }
        });
    }
    
    if (elements.cancelBtn) {
        elements.cancelBtn.addEventListener('click', () => closeModal('note-modal'));
    }
    
    if (elements.closeModalBtn) {
        elements.closeModalBtn.addEventListener('click', () => closeModal('note-modal'));
    }
    
    // Share modal events
    if (elements.sharePasswordEnabled) {
        elements.sharePasswordEnabled.addEventListener('change', togglePasswordField);
    }
    
    if (elements.createShareBtn) {
        elements.createShareBtn.addEventListener('click', createShare);
    }
    
    if (elements.cancelShareBtn) {
        elements.cancelShareBtn.addEventListener('click', () => closeModal('share-modal'));
    }
    
    if (elements.closeShareModalBtn) {
        elements.closeShareModalBtn.addEventListener('click', () => closeModal('share-modal'));
    }
    
    // Shares search functionality
    if (elements.sharesSearchInput) {
        elements.sharesSearchInput.addEventListener('input', 
            debounce(filterShares, 300));
    }
    
    // Share success modal events
    if (elements.copyUrlBtn) {
        elements.copyUrlBtn.addEventListener('click', copyShareUrl);
    }
    
    if (elements.closeSuccessModalBtn) {
        elements.closeSuccessModalBtn.addEventListener('click', () => closeModal('share-success-modal'));
    }
    
    if (elements.closeSuccessBtn) {
        elements.closeSuccessBtn.addEventListener('click', () => closeModal('share-success-modal'));
    }
    
    // Form submission
    if (elements.noteForm) {
        elements.noteForm.addEventListener('submit', (e) => {
            e.preventDefault();
            saveNote();
        });
    }
    
    if (elements.shareForm) {
        elements.shareForm.addEventListener('submit', (e) => {
            e.preventDefault();
            createShare();
        });
    }
    
    // Keyboard shortcuts
    document.addEventListener('keydown', handleKeyboardShortcuts);
}

// ==================== NOTES FUNCTIONALITY ==================== //

async function loadNotes() {
    try {
        const params = new URLSearchParams({
            search: currentSearchTerm,
            sort: currentSortBy
        });
        
        const notes = await apiRequest(`/api/notes?${params}`);
        currentNotes = notes;
        renderNotes(notes);
        updateSearchUI();
    } catch (error) {
        console.error('Load notes error:', error);
        showToast('Notlar yüklenirken hata oluştu', 'error');
    }
}

function renderNotes(notes) {
    if (!elements.notesGrid) return;
    
    if (notes.length === 0) {
        elements.notesGrid.innerHTML = '';
        elements.emptyState?.classList.remove('hidden');
        return;
    }
    
    elements.emptyState?.classList.add('hidden');
    
    elements.notesGrid.innerHTML = notes.map(note => createNoteCard(note)).join('');
    
    // Add event listeners to note cards
    elements.notesGrid.querySelectorAll('.note-card').forEach(card => {
        const noteId = card.dataset.noteId;
        
        card.addEventListener('click', (e) => {
            // Don't open if clicking on action buttons
            if (e.target.closest('.note-action-btn')) return;
            openEditNoteModal(noteId);
        });
    });
    
    // Add event listeners to action buttons
    elements.notesGrid.querySelectorAll('.note-action-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const action = btn.dataset.action;
            const noteId = btn.closest('.note-card').dataset.noteId;
            
            if (action === 'edit') {
                openEditNoteModal(noteId);
            } else if (action === 'share') {
                openShareModal(noteId);
            } else if (action === 'delete') {
                confirmDeleteNote(noteId);
            }
        });
    });
}

function createNoteCard(note) {
    const truncatedContent = truncateText(note.content, 150);
    const formattedDate = formatDate(note.updated_at);
    
    return `
        <div class="note-card fade-in-up" data-note-id="${note.id}">
            <h3 class="note-title">${highlightSearchTerm(note.title, currentSearchTerm)}</h3>
            <div class="note-content">${nl2br(highlightSearchTerm(truncatedContent, currentSearchTerm))}</div>
            <div class="note-meta">
                <span class="note-date">
                    <i class="fas fa-clock"></i>
                    ${formattedDate}
                </span>
                <div class="note-actions">
                    <button type="button" class="note-action-btn" data-action="edit" title="Düzenle">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button type="button" class="note-action-btn" data-action="share" title="Paylaş">
                        <i class="fas fa-share"></i>
                    </button>
                    <button type="button" class="note-action-btn danger" data-action="delete" title="Sil">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        </div>
    `;
}

function openAddNoteModal() {
    clearNoteForm();
    elements.modalTitle.textContent = 'Yeni Not';
    elements.deleteNoteBtn?.classList.add('hidden');
    openModal('note-modal');
}

function openEditNoteModal(noteId) {
    const note = currentNotes.find(n => n.id == noteId);
    if (!note) return;
    
    elements.noteId.value = note.id;
    elements.noteTitle.value = note.title;
    elements.noteContent.value = note.content;
    elements.modalTitle.textContent = 'Notu Düzenle';
    elements.deleteNoteBtn?.classList.remove('hidden');
    
    openModal('note-modal');
}

function clearNoteForm() {
    elements.noteId.value = '';
    elements.noteTitle.value = '';
    elements.noteContent.value = '';
}

async function saveNote() {
    try {
        const noteId = elements.noteId.value;
        const title = elements.noteTitle.value;
        const content = elements.noteContent.value;
        
        const validatedData = validateNoteData(title, content);
        
        const url = noteId ? `/api/notes/${noteId}` : '/api/notes';
        const method = noteId ? 'PUT' : 'POST';
        
        const savedNote = await apiRequest(url, {
            method,
            body: JSON.stringify(validatedData)
        });
        
        showToast(noteId ? 'Not güncellendi' : 'Not oluşturuldu', 'success');
        closeModal('note-modal');
        loadNotes();
        
    } catch (error) {
        console.error('Save note error:', error);
        showToast(error.message || 'Not kaydedilirken hata oluştu', 'error');
    }
}

function confirmDeleteNote(noteId) {
    const note = currentNotes.find(n => n.id == noteId);
    if (!note) return;
    
    const confirmed = confirm(`"${note.title}" notunu silmek istediğinizden emin misiniz?`);
    if (confirmed) {
        deleteNoteById(noteId);
    }
}

async function deleteNote() {
    const noteId = elements.noteId.value;
    if (!noteId) return;
    
    const note = currentNotes.find(n => n.id == noteId);
    if (!note) return;
    
    const confirmed = confirm(`"${note.title}" notunu silmek istediğinizden emin misiniz?`);
    if (confirmed) {
        await deleteNoteById(noteId);
        closeModal('note-modal');
    }
}

async function deleteNoteById(noteId) {
    try {
        await apiRequest(`/api/notes/${noteId}`, { method: 'DELETE' });
        showToast('Not silindi', 'success');
        loadNotes();
    } catch (error) {
        console.error('Delete note error:', error);
        showToast('Not silinirken hata oluştu', 'error');
    }
}

// ==================== SEARCH & SORT ==================== //

function handleSearch() {
    const searchTerm = elements.searchInput.value.trim();
    currentSearchTerm = searchTerm;
    loadNotes();
}

function clearSearch() {
    elements.searchInput.value = '';
    currentSearchTerm = '';
    loadNotes();
}

function updateSearchUI() {
    if (elements.clearSearchBtn) {
        if (currentSearchTerm) {
            elements.clearSearchBtn.classList.remove('hidden');
        } else {
            elements.clearSearchBtn.classList.add('hidden');
        }
    }
}

function handleSort(sortBy) {
    currentSortBy = sortBy;
    
    // Update active state
    elements.sortMenu.querySelectorAll('.dropdown-item').forEach(item => {
        item.classList.toggle('active', item.dataset.sort === sortBy);
    });
    
    // Close dropdown
    elements.sortMenu.classList.remove('active');
    
    loadNotes();
}

// ==================== SHARING FUNCTIONALITY ==================== //

function openShareModal(noteId) {
    if (noteId) {
        // Called from note card or note modal with explicit noteId
        currentNoteForSharing = currentNotes.find(n => n.id == noteId);
    } else {
        // Called from note modal without noteId
        const currentNoteId = elements.noteId.value;
        if (currentNoteId) {
            currentNoteForSharing = currentNotes.find(n => n.id == currentNoteId);
        }
    }
    
    if (!currentNoteForSharing) {
        showToast('Not bulunamadı veya henüz kaydedilmemiş', 'error');
        return;
    }
    
    clearShareForm();
    loadExistingShares(currentNoteForSharing.id);
    openModal('share-modal');
}

function clearShareForm() {
    elements.shareName.value = '';
    elements.sharePasswordEnabled.checked = false;
    elements.sharePassword.value = '';
    elements.passwordGroup.style.display = 'none';
    elements.shareDuration.value = 'forever';
    elements.shareCanEdit.checked = false;
    elements.shareCanShare.checked = false;
    elements.sharesSearchInput.value = '';
}

function togglePasswordField() {
    const isEnabled = elements.sharePasswordEnabled.checked;
    elements.passwordGroup.style.display = isEnabled ? 'block' : 'none';
    
    if (isEnabled) {
        elements.sharePassword.focus();
        setupSharePasswordToggle();
    } else {
        elements.sharePassword.value = '';
    }
}

function setupSharePasswordToggle() {
    const toggleSharePassword = document.getElementById('toggleSharePassword');
    const sharePasswordInput = document.getElementById('share-password');
    
    if (toggleSharePassword && sharePasswordInput) {
        // Remove existing listener to avoid duplicates
        toggleSharePassword.removeEventListener('click', handleSharePasswordToggle);
        toggleSharePassword.addEventListener('click', handleSharePasswordToggle);
        
        // Add input listener for styling
        sharePasswordInput.removeEventListener('input', handleSharePasswordInput);
        sharePasswordInput.addEventListener('input', handleSharePasswordInput);
    }
}

function handleSharePasswordToggle() {
    const sharePasswordInput = document.getElementById('share-password');
    const type = sharePasswordInput.getAttribute('type') === 'password' ? 'text' : 'password';
    sharePasswordInput.setAttribute('type', type);
    
    const icon = this.querySelector('i');
    if (type === 'password') {
        icon.className = 'fas fa-eye';
        this.setAttribute('title', 'Şifreyi göster');
    } else {
        icon.className = 'fas fa-eye-slash';
        this.setAttribute('title', 'Şifreyi gizle');
    }
}

function handleSharePasswordInput() {
    if (this.value.length > 0) {
        this.classList.add('has-content');
    } else {
        this.classList.remove('has-content');
    }
}

async function loadExistingShares(noteId) {
    try {
        const shares = await apiRequest(`/api/notes/${noteId}/shares`);
        renderExistingShares(shares);
    } catch (error) {
        console.error('Load shares error:', error);
        elements.sharesList.innerHTML = '<p>Paylaşımlar yüklenirken hata oluştu</p>';
    }
}

function renderExistingShares(shares) {
    if (shares.length === 0) {
        elements.existingShares.style.display = 'none';
        return;
    }
    
    elements.existingShares.style.display = 'block';
    
    elements.sharesList.innerHTML = shares.map(share => createShareItem(share)).join('');
    
    // Add event listeners to share actions
    elements.sharesList.querySelectorAll('.delete-share-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const shareId = e.target.closest('.share-item').dataset.shareId;
            deleteShare(shareId);
        });
    });
    
    elements.sharesList.querySelectorAll('.copy-share-url-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const shareUrl = e.target.dataset.shareUrl;
            copyToClipboard(shareUrl);
        });
    });
}

function createShareItem(share) {
    const isExpired = share.is_expired;
    const statusClass = isExpired ? 'expired' : 'active';
    const statusText = isExpired ? 'Süresi doldu' : 'Aktif';
    
    const shareUrl = `${window.location.origin}/shared/${share.share_token}`;
    const shareDisplayName = share.share_name || 'İsimsiz Paylaşım';
    
    // Format expiry time nicely
    let expiryText = '';
    if (share.expires_at) {
        const expiryDate = new Date(share.expires_at);
        const now = new Date();
        const diffMs = expiryDate - now;
        
        if (diffMs > 0) {
            const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
            const diffHours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
            const diffMinutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
            
            if (diffDays > 0) {
                expiryText = `${diffDays} gün kaldı`;
            } else if (diffHours > 0) {
                expiryText = `${diffHours} saat kaldı`;
            } else if (diffMinutes > 0) {
                expiryText = `${diffMinutes} dakika kaldı`;
            } else {
                expiryText = 'Yakında sona erecek';
            }
        } else {
            expiryText = 'Süresi doldu';
        }
    } else {
        expiryText = 'Sonsuz';
    }
    
    return `
        <div class="share-item ${statusClass}" data-share-id="${share.id}" data-share-name="${shareDisplayName.toLowerCase()}">
            <div class="share-header">
                <div class="share-name">
                    <i class="fas fa-tag"></i>
                    <span>${shareDisplayName}</span>
                </div>
                <div class="share-status-badge ${statusClass}">
                    <i class="fas ${isExpired ? 'fa-clock' : 'fa-check-circle'}"></i>
                    ${statusText}
                </div>
            </div>
            
            <div class="share-meta-row">
                <div class="share-expiry">
                    <i class="fas ${share.expires_at ? 'fa-hourglass-half' : 'fa-infinity'}"></i>
                    ${expiryText}
                </div>
            </div>
            
            <div class="share-features">
                ${share.has_password ? '<span class="feature-tag"><i class="fas fa-lock"></i> Şifreli</span>' : '<span class="feature-tag no-password"><i class="fas fa-unlock"></i> Şifresiz</span>'}
                ${share.can_edit ? '<span class="feature-tag"><i class="fas fa-edit"></i> Düzenlenebilir</span>' : ''}
                ${share.can_share ? '<span class="feature-tag"><i class="fas fa-share"></i> Paylaşılabilir</span>' : ''}
            </div>
            
            <div class="share-actions">
                <button type="button" class="btn btn-primary btn-sm copy-share-url-btn" data-share-url="${shareUrl}">
                    <i class="fas fa-copy"></i>
                    Linki Kopyala
                </button>
                <button type="button" class="btn btn-danger btn-sm delete-share-btn">
                    <i class="fas fa-trash"></i>
                    Sil
                </button>
            </div>
        </div>
    `;
}

async function createShare() {
    try {
        if (!currentNoteForSharing) return;
        
        const shareData = {
            share_name: elements.shareName.value.trim(),
            password: elements.sharePasswordEnabled.checked ? elements.sharePassword.value : '',
            duration: elements.shareDuration.value,
            can_edit: elements.shareCanEdit.checked,
            can_share: elements.shareCanShare.checked
        };
        
        if (shareData.password && shareData.password.length < 4) {
            throw new Error('Şifre en az 4 karakter olmalıdır');
        }
        
        const result = await apiRequest(`/api/notes/${currentNoteForSharing.id}/share`, {
            method: 'POST',
            body: JSON.stringify(shareData)
        });
        
        showShareSuccess(result.share_url);
        loadExistingShares(currentNoteForSharing.id);
        
    } catch (error) {
        console.error('Create share error:', error);
        showToast(error.message || 'Paylaşım oluşturulurken hata oluştu', 'error');
    }
}

function showShareSuccess(shareUrl) {
    elements.shareUrl.value = shareUrl;
    closeModal('share-modal');
    openModal('share-success-modal');
}

function copyShareUrl() {
    copyToClipboard(elements.shareUrl.value);
}

async function deleteShare(shareId) {
    try {
        const response = await fetch(`/api/shares/${shareId}`, { 
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json',
            }
        });
        
        if (response.ok) {
            showToast('Paylaşım başarıyla silindi', 'success');
            
            if (currentNoteForSharing) {
                loadExistingShares(currentNoteForSharing.id);
            }
        } else {
            throw new Error('Silme işlemi başarısız');
        }
    } catch (error) {
        console.error('Delete share error:', error);
        showToast('Paylaşım silinirken hata oluştu', 'error');
    }
}

// ==================== KEYBOARD SHORTCUTS ==================== //

function handleKeyboardShortcuts(e) {
    // Ctrl/Cmd + N: New note
    if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
        e.preventDefault();
        if (elements.addNoteBtn) {
            openAddNoteModal();
        }
    }
    
    // Ctrl/Cmd + K: Focus search
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        if (elements.searchInput) {
            elements.searchInput.focus();
            elements.searchInput.select();
        }
    }
    
    // Ctrl/Cmd + S: Save note (in modal)
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        if (document.getElementById('note-modal').classList.contains('active')) {
            e.preventDefault();
            saveNote();
        }
    }
}

// Global variable for current note being shared
let currentNoteForSharing = null;
let allShares = []; // Store all shares for filtering

// ==================== SHARES SEARCH ==================== //

function filterShares() {
    const searchTerm = elements.sharesSearchInput.value.toLowerCase().trim();
    const shareItems = document.querySelectorAll('.share-item');
    
    if (!searchTerm) {
        // Show all shares
        shareItems.forEach(item => {
            item.style.display = 'block';
        });
        return;
    }
    
    // Filter shares by name
    shareItems.forEach(item => {
        const shareName = item.dataset.shareName || '';
        const isMatch = shareName.includes(searchTerm);
        
        item.style.display = isMatch ? 'block' : 'none';
    });
    
    // Show "no results" message if needed
    const visibleShares = Array.from(shareItems).filter(item => 
        item.style.display !== 'none'
    );
    
    let noResultsMsg = document.getElementById('no-shares-results');
    
    if (visibleShares.length === 0 && searchTerm) {
        if (!noResultsMsg) {
            noResultsMsg = document.createElement('div');
            noResultsMsg.id = 'no-shares-results';
            noResultsMsg.className = 'no-results-message';
            noResultsMsg.innerHTML = `
                <i class="fas fa-search"></i>
                <p>"${searchTerm}" için paylaşım bulunamadı</p>
            `;
            elements.sharesList.appendChild(noResultsMsg);
        }
    } else if (noResultsMsg) {
        noResultsMsg.remove();
    }
}
