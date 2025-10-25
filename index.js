const el = {
    rows: document.getElementById('rows'),
    cols: document.getElementById('cols'),
    cellSize: document.getElementById('cellSize'),
    numbering: document.getElementById('numbering'),
    grid: document.getElementById('grid'),
    gridWrapper: document.getElementById('gridWrapper'),
    tableCss: document.getElementById('tableCss'),
    cellCss: document.getElementById('cellCss'),
    buildBtn: document.getElementById('buildBtn'),
    clearBtn: document.getElementById('clearBtn'),
    applyCssBtn: document.getElementById('applyCssBtn'),
    resetCssBtn: document.getElementById('resetCssBtn'),
    exportPngBtn: document.getElementById('exportPngBtn'),
    exportSvgBtn: document.getElementById('exportSvgBtn'),
    toggleEditorsBtn: document.getElementById('toggleEditorsBtn'),
    openCssFsBtn: document.getElementById('openCssFsBtn'),
    // FS modal
    cssFsOverlay: document.getElementById('cssFsOverlay'),
    cssFsModal: document.getElementById('cssFsModal'),
    fsEditor: document.getElementById('fsEditor'),
    fsPreviewStyle: document.getElementById('fsPreviewStyle'),
    tabTableCss: document.getElementById('tabTableCss'),
    tabCellCss: document.getElementById('tabCellCss'),
    fsApplyBtn: document.getElementById('fsApplyBtn'),
    fsCloseBtn: document.getElementById('fsCloseBtn'),
    fsApplyCloseBtn: document.getElementById('fsApplyCloseBtn'),
    fsCloseBottomBtn: document.getElementById('fsCloseBottomBtn'),
};

// Build grid using current inputs
function buildGrid() {
    const r = Math.max(1, Math.min(1000, parseInt(el.rows.value || 1, 10)));
    const c = Math.max(1, Math.min(1000, parseInt(el.cols.value || 1, 10)));
    const numbering = el.numbering.value;

    el.grid.innerHTML = '';
    let n = 1;
    for (let i = 1; i <= r; i++) {
        const tr = document.createElement('tr');
        for (let j = 1; j <= c; j++) {
            const td = document.createElement('td');
            if (numbering === '1toN') td.textContent = n++;
            else if (numbering === 'rowcol') td.textContent = `${i},${j}`;
            tr.appendChild(td);
        }
        el.grid.appendChild(tr);
    }
    setCellSize(parseInt(el.cellSize.value, 10));
}

function clearGrid() {
    el.grid.innerHTML = '';
}

function setCellSize(px) {
    document.documentElement.style.setProperty('--cell-size', Math.max(2, px) + 'px');
}

// CSS application
function applyCss() {
    // Inject CSS into a <style data-dynamic> tag (create once)
    let tag = document.querySelector('style[data-dynamic]');
    if (!tag) {
        tag = document.createElement('style');
        tag.setAttribute('data-dynamic', '');
        document.head.appendChild(tag);
    }
    const tableRules = el.tableCss.value || '';
    const cellRules = el.cellCss.value || '';
    tag.textContent = `table#grid{${tableRules}} table#grid td{${cellRules}}`;

    // Try to sync common variables if present
    const borderMatch = cellRules.match(/border:\s*([0-9.]+px)\s+solid\s+([^;]+)/i);
    if (borderMatch) {
        document.documentElement.style.setProperty('--border-width', borderMatch[1]);
        document.documentElement.style.setProperty('--border-color', borderMatch[2]);
    }
}

function resetCss() {
    const tag = document.querySelector('style[data-dynamic]');
    if (tag) tag.textContent = '';
    el.tableCss.value = '/* Example: background, outline frame, etc. */\nbackground: #ffffff; /* table background */\n/* outline: 2px solid #111;  add a frame if desired */\n';
    el.cellCss.value = '/* Example: cell background, border, typography */\nbackground: #ffffff;\nborder: 1px solid #222;\nfont-weight: 600;\n';
    applyCss();
}

// Editor area expand/collapse
function expandEditors(){ document.body.classList.add('editors-expanded'); if (el.toggleEditorsBtn){ el.toggleEditorsBtn.textContent = 'Collapse editors'; el.toggleEditorsBtn.setAttribute('aria-pressed','true'); }}
function collapseEditors(){ document.body.classList.remove('editors-expanded'); if (el.toggleEditorsBtn){ el.toggleEditorsBtn.textContent = 'Expand editors'; el.toggleEditorsBtn.setAttribute('aria-pressed','false'); }}

// Toggle editor area (single button + Esc to exit)
function toggleEditors(){
    if (document.body.classList.contains('editors-expanded')) collapseEditors();
    else expandEditors();
}

// Keyboard shortcuts / close guards
window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        if (document.body.classList.contains('editors-expanded')) collapseEditors();
        if (el.cssFsModal.getAttribute('aria-hidden') === 'false') closeCssFs();
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' &&
        el.cssFsModal.getAttribute('aria-hidden') === 'false') {
        e.preventDefault();
        applyCssFs(false); // apply only
    }
});

// --- Fullscreen CSS Modal ---
let fsActiveTab = 'table'; // 'table' or 'cell'

function openCssFs(){
    // seed preview grid once
    const previewTable = document.querySelector('.modal-grid');
    if (previewTable && !previewTable.hasChildNodes()) {
        for (let i=0;i<6;i++){
            const tr=document.createElement('tr');
            for (let j=0;j<6;j++){
                const td=document.createElement('td');
                td.textContent = i*6+j+1;
                tr.appendChild(td);
            }
            tr.setAttribute('role', 'row');
            previewTable.appendChild(tr);
        }
    }

    // Default to Table CSS content
    fsActiveTab = 'table';
    el.tabTableCss.setAttribute('aria-selected','true');
    el.tabCellCss.setAttribute('aria-selected','false');
    el.fsEditor.value = el.tableCss.value;
    updateFsPreviewStyles();

    el.cssFsOverlay.setAttribute('aria-hidden','false');
    el.cssFsModal.setAttribute('aria-hidden','false');
    setTimeout(()=> el.fsEditor.focus(), 30);
}

function closeCssFs(){
    el.cssFsOverlay.setAttribute('aria-hidden','true');
    el.cssFsModal.setAttribute('aria-hidden','true');
}

function setFsTab(tab){
    fsActiveTab = tab;
    el.tabTableCss.setAttribute('aria-selected', String(tab==='table'));
    el.tabCellCss.setAttribute('aria-selected', String(tab==='cell'));
    el.fsEditor.value = tab==='table' ? el.tableCss.value : el.cellCss.value;
    // keep cursor at end
    el.fsEditor.selectionStart = el.fsEditor.selectionEnd = el.fsEditor.value.length;
    el.fsEditor.focus();
}

function updateFsPreviewStyles(){
    // Map main selectors to preview selectors
    const tableRules = (el.tableCss.value || '').trim();
    const cellRules = (el.cellCss.value || '').trim();
    const mappedTable = tableRules ? `.modal-grid{${tableRules}}` : '';
    const mappedCell = cellRules ? `.modal-grid td{${cellRules}}` : '';
    el.fsPreviewStyle.textContent = `${mappedTable} ${mappedCell}`;
}

function applyCssFs(closeAfter){
    // write back current editor text to appropriate source
    if (fsActiveTab==='table') el.tableCss.value = el.fsEditor.value;
    else el.cellCss.value = el.fsEditor.value;
    // apply to main + preview
    applyCss();
    updateFsPreviewStyles();
    if (closeAfter) closeCssFs();
}

// Tab / Shift+Tab indentation support for textareas
function enableTabSupport(textarea){
    textarea.addEventListener('keydown', (e)=>{
        if (e.key === 'Tab'){
            e.preventDefault();
            const start = textarea.selectionStart;
            const end = textarea.selectionEnd;
            const val = textarea.value;
            if (e.shiftKey){
                // outdent: remove leading spaces/tabs on current line(s)
                const before = val.slice(0,start);
                const sel = val.slice(start,end);
                const after = val.slice(end);
                const lines = sel.split('\n').map((line)=> line.replace(/^(\t| {2,4})/, '') );
                const delta = sel.length - lines.join('\n').length;
                textarea.value = before + lines.join('\n') + after;
                textarea.selectionStart = start;
                textarea.selectionEnd = end - delta;
            } else {
                // indent
                const insert = '\t';
                textarea.value = val.substring(0, start) + insert + val.substring(end);
                textarea.selectionStart = textarea.selectionEnd = start + insert.length;
            }
        }
    });
}

// Export helpers
function downloadBlobUrl(url, filename) {
    const a = document.createElement('a');
    a.href = url; a.download = filename; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
}

async function exportPNG() {
    const node = el.gridWrapper;
    try {
        const dataUrl = await htmlToImage.toPng(node, { pixelRatio: 2 });
        const a = document.createElement('a');
        a.href = dataUrl; a.download = `grid_${Date.now()}.png`; a.click();
    } catch (err) {
        console.error(err);
        alert('PNG export failed. See console for details.');
    }
}

async function exportSVG() {
    const node = el.gridWrapper;
    try {
        const dataUrl = await htmlToImage.toSvg(node);
        const a = document.createElement('a');
        a.href = dataUrl; a.download = `grid_${Date.now()}.svg`; a.click();
    } catch (err) {
        console.error(err);
        alert('SVG export failed. See console for details.');
    }
}

// Events
el.buildBtn.addEventListener('click', buildGrid);
el.clearBtn.addEventListener('click', clearGrid);
el.applyCssBtn.addEventListener('click', applyCss);
el.resetCssBtn.addEventListener('click', resetCss);
el.cellSize.addEventListener('input', (e) => setCellSize(parseInt(e.target.value, 10)));
el.exportPngBtn.addEventListener('click', exportPNG);
el.exportSvgBtn.addEventListener('click', exportSVG);
el.toggleEditorsBtn.addEventListener('click', toggleEditors);

// FS modal events
el.openCssFsBtn.addEventListener('click', openCssFs);
el.fsCloseBtn.addEventListener('click', closeCssFs);
el.fsCloseBottomBtn.addEventListener('click', closeCssFs);
el.fsApplyBtn.addEventListener('click', ()=> applyCssFs(false));
el.fsApplyCloseBtn.addEventListener('click', ()=> applyCssFs(true));
el.tabTableCss.addEventListener('click', ()=> setFsTab('table'));
el.tabCellCss.addEventListener('click', ()=> setFsTab('cell'));

// Enhance textareas with Tab indentation
enableTabSupport(el.tableCss);
enableTabSupport(el.cellCss);
enableTabSupport(el.fsEditor);

// Initial render
buildGrid();
applyCss();
