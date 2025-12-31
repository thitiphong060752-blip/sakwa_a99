// Global state
let entries = [];
let currentFilter = 'all';
let currentMoodFilter = null;
let editingEntryId = null;
let selectedTags = [];

// Load entries on page load
document.addEventListener('DOMContentLoaded', () => {
    loadEntries();
    updateStats();
    renderTimeline();
    
    // Character counter
    document.getElementById('entryTitle').addEventListener('input', (e) => {
        document.getElementById('titleCount').textContent = `${e.target.value.length}/100`;
    });
    
    // Word counter
    document.getElementById('editor').addEventListener('input', (e) => {
        const text = e.target.innerText;
        const words = text.trim().split(/\s+/).filter(w => w.length > 0).length;
        document.getElementById('wordCount').textContent = `${words} คำ`;
    });
    
    // Search
    document.getElementById('searchInput').addEventListener('input', (e) => {
        filterEntries(e.target.value);
    });
});

// Load from localStorage
function loadEntries() {
    const stored = localStorage.getItem('myLifeEntries');
    if (stored) {
        entries = JSON.parse(stored);
    }
}

// Save to localStorage
function saveToStorage() {
    localStorage.setItem('myLifeEntries', JSON.stringify(entries));
}

// Toggle sidebar
function toggleSidebar() {
    document.getElementById('sidebar').classList.toggle('active');
}

// Show write modal
function showWriteModal() {
    editingEntryId = null;
    document.getElementById('modalTitle').textContent = 'เขียนบันทึกใหม่';
    document.getElementById('writeModal').classList.add('active');
    document.getElementById('entryTitle').value = '';
    document.getElementById('editor').innerHTML = '';
    selectedTags = [];
    renderTags();
    
    // Reset selections
    document.querySelectorAll('.cat-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.mood-option').forEach(btn => btn.classList.remove('active'));
}

// Close write modal
function closeWriteModal() {
    document.getElementById('writeModal').classList.remove('active');
}

// Select category
function selectCategory(category) {
    document.querySelectorAll('.cat-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelector(`[data-cat="${category}"]`).classList.add('active');
}

// Select mood
function selectMood(mood) {
    document.querySelectorAll('.mood-option').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelector(`[data-mood="${mood}"]`).classList.add('active');
}

// Format text in editor
function formatText(command) {
    document.execCommand(command, false, null);
    document.getElementById('editor').focus();
}

// Insert emoji
function insertEmoji(emoji) {
    const editor = document.getElementById('editor');
    editor.focus();
    document.execCommand('insertText', false, emoji);
}

// Handle tag input
function handleTagInput(event) {
    if (event.key === 'Enter') {
        event.preventDefault();
        const input = document.getElementById('tagInput');
        const tag = input.value.trim();
        
        if (tag && !selectedTags.includes(tag)) {
            selectedTags.push(tag);
            renderTags();
            input.value = '';
        }
    }
}

// Render tags
function renderTags() {
    const container = document.getElementById('tagsDisplay');
    container.innerHTML = selectedTags.map(tag => `
        <span class="tag-item">
            ${tag}
            <span class="tag-remove" onclick="removeTag('${tag}')">×</span>
        </span>
    `).join('');
}

// Remove tag
function removeTag(tag) {
    selectedTags = selectedTags.filter(t => t !== tag);
    renderTags();
}

// Save entry
function saveEntry() {
    const category = document.querySelector('.cat-btn.active');
    const mood = document.querySelector('.mood-option.active');
    const title = document.getElementById('entryTitle').value.trim();
    const content = document.getElementById('editor').innerHTML.trim();
    
    if (!category) {
        alert('⚠️ กรุณาเลือกหมวดหมู่');
        return;
    }
    
    if (!mood) {
        alert('⚠️ กรุณาเลือกอารมณ์');
        return;
    }
    
    if (!title) {
        alert('⚠️ กรุณาใส่หัวข้อ');
        return;
    }
    
    if (!content || content === '<br>') {
        alert('⚠️ กรุณาเขียนเนื้อหา');
        return;
    }
    
    const now = new Date();
    
    if (editingEntryId) {
        // Update existing entry
        const index = entries.findIndex(e => e.id === editingEntryId);
        entries[index] = {
            ...entries[index],
            category: category.dataset.cat,
            mood: mood.dataset.mood,
            title: title,
            content: content,
            tags: [...selectedTags],
            updatedAt: now.toISOString()
        };
    } else {
        // Create new entry
        const entry = {
            id: Date.now(),
            category: category.dataset.cat,
            mood: mood.dataset.mood,
            title: title,
            content: content,
            tags: [...selectedTags],
            createdAt: now.toISOString(),
            updatedAt: now.toISOString()
        };
        entries.unshift(entry);
    }
    
    saveToStorage();
    updateStats();
    renderTimeline();
    closeWriteModal();
    
    // Show success message
    showNotification(editingEntryId ? '✅ แก้ไขบันทึกเรียบร้อย' : '✨ บันทึกเรียบร้อยแล้ว!');
}

// Show notification
function showNotification(message) {
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: linear-gradient(135deg, #6366f1, #ec4899);
        color: white;
        padding: 16px 24px;
        border-radius: 12px;
        font-weight: 600;
        z-index: 3000;
        animation: slideIn 0.3s ease;
    `;
    notification.textContent = message;
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 2000);
}

// Update statistics
function updateStats() {
    const now = new Date();
    const thisMonth = entries.filter(e => {
        const entryDate = new Date(e.createdAt);
        return entryDate.getMonth() === now.getMonth() && 
               entryDate.getFullYear() === now.getFullYear();
    }).length;
    
    document.getElementById('totalEntries').textContent = entries.length;
    document.getElementById('thisMonth').textContent = thisMonth;
    
    // Category counts
    document.getElementById('count-all').textContent = entries.length;
    document.getElementById('count-myself').textContent = entries.filter(e => e.category === 'myself').length;
    document.getElementById('count-partner').textContent = entries.filter(e => e.category === 'partner').length;
    document.getElementById('count-family').textContent = entries.filter(e => e.category === 'family').length;
}

// Filter by category
function filterByCategory(category) {
    currentFilter = category;
    
    document.querySelectorAll('.category-item').forEach(item => {
        item.classList.remove('active');
    });
    document.querySelector(`[data-category="${category}"]`).classList.add('active');
    
    renderTimeline();
}

// Set mood filter
function setMoodFilter(mood) {
    const btn = document.querySelector(`.mood-btn[data-mood="${mood}"]`);
    
    if (currentMoodFilter === mood) {
        currentMoodFilter = null;
        btn.classList.remove('active');
    } else {
        document.querySelectorAll('.mood-btn').forEach(b => b.classList.remove('active'));
        currentMoodFilter = mood;
        btn.classList.add('active');
    }
    
    renderTimeline();
}

// Filter entries
function filterEntries(searchText) {
    renderTimeline(searchText);
}

// Render timeline
function renderTimeline(searchText = '') {
    let filtered = entries;
    
    // Filter by category
    if (currentFilter !== 'all') {
        filtered = filtered.filter(e => e.category === currentFilter);
    }
    
    // Filter by mood
    if (currentMoodFilter) {
        filtered = filtered.filter(e => e.mood === currentMoodFilter);
    }
    
    // Filter by search
    if (searchText) {
        const search = searchText.toLowerCase();
        filtered = filtered.filter(e => 
            e.title.toLowerCase().includes(search) ||
            e.content.toLowerCase().includes(search) ||
            e.tags.some(t => t.toLowerCase().includes(search))
        );
    }
    
    const timeline = document.getElementById('timeline');
    
    if (filtered.length === 0) {
        timeline.innerHTML = `
            <div class="welcome-screen">
                <div class="welcome-icon">🔍</div>
                <h2>ไม่พบบันทึก</h2>
                <p>ลองค้นหาด้วยคำอื่น หรือเขียนบันทึกใหม่</p>
                <button class="start-btn" onclick="showWriteModal()">เขียนบันทึกใหม่</button>
            </div>
        `;
        return;
    }
    
    // Group by date
    const grouped = {};
    filtered.forEach(entry => {
        const date = new Date(entry.createdAt);
        const dateKey = date.toLocaleDateString('th-TH', { 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
        });
        
        if (!grouped[dateKey]) {
            grouped[dateKey] = [];
        }
        grouped[dateKey].push(entry);
    });
    
    const moodEmojis = {
        happy: '😊',
        love: '🥰',
        excited: '🤩',
        calm: '😌',
        sad: '😢',
        angry: '😠'
    };
    
    const categoryNames = {
        myself: '🙋 ตัวเอง',
        partner: '💑 แฟน',
        family: '👨‍👩‍👧‍👦 ครอบครัว'
    };
    
    timeline.innerHTML = Object.entries(grouped).map(([date, dateEntries]) => `
        <div class="timeline-date">📅 ${date}</div>
        ${dateEntries.map(entry => `
            <div class="entry-card" onclick="viewEntry(${entry.id})">
                <div class="entry-header">
                    <div>
                        <div class="entry-title">${entry.title}</div>
                        <div class="entry-meta">
                            <span class="entry-category cat-${entry.category}">
                                ${categoryNames[entry.category]}
                            </span>
                            <span class="entry-mood">${moodEmojis[entry.mood]}</span>
                            <span class="entry-time">
                                ${new Date(entry.createdAt).toLocaleTimeString('th-TH', { 
                                    hour: '2-digit', 
                                    minute: '2-digit' 
                                })}
                            </span>
                        </div>
                    </div>
                </div>
                <div class="entry-preview">${entry.content.replace(/<[^>]*>/g, ' ')}</div>
                ${entry.tags.length > 0 ? `
                    <div class="entry-tags">
                        ${entry.tags.map(tag => `<span class="tag">${tag}</span>`).join('')}
                    </div>
                ` : ''}
            </div>
        `).join('')}
    `).join('');
}

// View entry
function viewEntry(id) {
    const entry = entries.find(e => e.id === id);
    if (!entry) return;
    
    const moodEmojis = {
        happy: '😊',
        love: '🥰',
        excited: '🤩',
        calm: '😌',
        sad: '😢',
        angry: '😠'
    };
    
    const categoryNames = {
        myself: '🙋 ตัวเอง',
        partner: '💑 แฟน',
        family: '👨‍👩‍👧‍👦 ครอบครัว'
    };
    
    document.getElementById('viewModalCategory').innerHTML = `
        <span class="view-category-badge cat-${entry.category}">
            ${categoryNames[entry.category]}
        </span>
    `;
    
    document.getElementById('viewModalBody').innerHTML = `
        <h1 class="view-title">${entry.title}</h1>
        <div class="view-meta">
            <span>${moodEmojis[entry.mood]}</span>
            <span>📅 ${new Date(entry.createdAt).toLocaleDateString('th-TH', { 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            })}</span>
        </div>
        <div class="view-content">${entry.content}</div>
        ${entry.tags.length > 0 ? `
            <div class="view-tags">
                ${entry.tags.map(tag => `<span class="tag">${tag}</span>`).join('')}
            </div>
        ` : ''}
    `;
    
    editingEntryId = id;
    document.getElementById('viewModal').classList.add('active');
}

// Close view modal
function closeViewModal() {
    document.getElementById('viewModal').classList.remove('active');
    editingEntryId = null;
}

// Edit entry
function editEntry() {
    const entry = entries.find(e => e.id === editingEntryId);
    if (!entry) return;
    
    closeViewModal();
    
    document.getElementById('modalTitle').textContent = 'แก้ไขบันทึก';
    document.getElementById('entryTitle').value = entry.title;
    document.getElementById('editor').innerHTML = entry.content;
    selectedTags = [...entry.tags];
    renderTags();
    
    // Set category
    document.querySelectorAll('.cat-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.cat === entry.category);
    });
    
    // Set mood
    document.querySelectorAll('.mood-option').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.mood === entry.mood);
    });
    
    document.getElementById('writeModal').classList.add('active');
}

// Confirm delete
function confirmDelete() {
    if (confirm('⚠️ คุณแน่ใจว่าต้องการลบบันทึกนี้? การกระทำนี้ไม่สามารถย้อนกลับได้')) {
        entries = entries.filter(e => e.id !== editingEntryId);
        saveToStorage();
        updateStats();
        renderTimeline();
        closeViewModal();
        showNotification('🗑️ ลบบันทึกเรียบร้อยแล้ว');
    }
}

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);