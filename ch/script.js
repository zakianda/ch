document.addEventListener('DOMContentLoaded', () => {
    // --- State ---
    const state = {
        selectedElement: null,
        zoom: 0.65, // Init zoom smaller to fit container
    };

    // --- Selectors ---
    const canvas = document.getElementById('certificate-canvas');
    const certElements = document.getElementById('cert-elements');
    const certBg = document.getElementById('cert-bg');
    const certFrame = document.getElementById('cert-frame');

    // Controls
    const tabBtns = document.querySelectorAll('.tab-btn');
    const panels = document.querySelectorAll('.panel');
    const selectedTextControls = document.getElementById('selected-text-controls');

    // Data Inputs
    const inputTitle = document.getElementById('input-title');
    const inputName = document.getElementById('input-name');
    const inputBody = document.getElementById('input-body');
    const inputIntro = document.getElementById('input-intro');
    const inputOrg = document.getElementById('input-org');

    // --- Init ---
    initTabs();
    initZoom();
    loadTemplates();
    loadDesignAssets();
    initSelection();

    // Initial content link
    // We link the hardcoded elements to the inputs for convenience
    // In a real app we'd map them by ID, but for now we find by text content or order
    updateInputsFromCanvas();

    // --- Logic ---

    // 1. Tabs
    function initTabs() {
        tabBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                tabBtns.forEach(b => b.classList.remove('active'));
                panels.forEach(p => p.classList.remove('active'));

                btn.classList.add('active');
                document.getElementById(btn.dataset.target).classList.add('active');
            });
        });
    }

    // 2. Zoom & Auto-Fit
    function initZoom() {
        const updateTransform = () => {
            canvas.style.transform = `scale(${state.zoom})`;
            document.getElementById('zoom-level').textContent = `${Math.round(state.zoom * 100)}%`;
        }

        const autoFit = () => {
            const wrapper = document.querySelector('.canvas-wrapper');
            if (!wrapper) return;
            // Pad 10px (tighter fit)
            const availableWidth = wrapper.offsetWidth - 20;
            const availableHeight = wrapper.offsetHeight - 20;

            // Base size 800x600
            const scaleX = availableWidth / 800;
            const scaleY = availableHeight / 600;

            // Choose smaller scale to fit whole cert
            let scale = Math.min(scaleX, scaleY);

            // Limit max auto-scale to 1 (don't pixelate if screen is huge) or 1.2
            // Limit min to legible
            if (scale > 1) scale = 1;
            if (scale < 0.3) scale = 0.3;

            state.zoom = scale;
            updateTransform();
        };

        // Initial Auto Fit
        // Use timeout to ensure layout is secure first
        setTimeout(autoFit, 100);

        // Resize Listener
        window.addEventListener('resize', () => {
            // Debounce slightly or just run
            autoFit();
        });

        document.getElementById('zoom-in').addEventListener('click', () => {
            state.zoom = Math.min(2.0, state.zoom + 0.1);
            updateTransform();
        });
        document.getElementById('zoom-out').addEventListener('click', () => {
            state.zoom = Math.max(0.3, state.zoom - 0.1);
            updateTransform();
        });
    }

    // 3. Selection & Dragging
    function initSelection() {
        // Click canvas to deselect
        document.querySelector('.canvas-wrapper').addEventListener('mousedown', (e) => {
            if (e.target.classList.contains('canvas-wrapper')) deselectAll();
        });

        // Make existing elements interactive
        document.querySelectorAll('.text-element').forEach(setupElementInteraction);
    }

    function setupElementInteraction(el) {
        el.addEventListener('mousedown', (e) => {
            e.stopPropagation();
            selectElement(el);
            initDrag(e, el);
        });

        // Input sync (Naive approach: if content changes in canvas, update inputs if they match)
        el.addEventListener('input', () => {
            // Find which input might match this element. 
            // For simplicity in this demo, we won't reverse-sync text content to the specific Inputs panel 
            // because multiple text elements exist. We just let direct edits happen.
        });
    }

    function initDrag(e, el) {
        let startX = e.clientX;
        let startY = e.clientY;
        let startLeft = el.offsetLeft;
        let startTop = el.offsetTop;

        const onMove = (mv) => {
            const dx = (mv.clientX - startX) / state.zoom;
            const dy = (mv.clientY - startY) / state.zoom;
            el.style.left = `${startLeft + dx}px`;
            el.style.top = `${startTop + dy}px`;
            el.style.transform = 'none'; // Clear centering if moved
        };

        const onUp = () => {
            window.removeEventListener('mousemove', onMove);
            window.removeEventListener('mouseup', onUp);
        };

        window.addEventListener('mousemove', onMove);
        window.addEventListener('mouseup', onUp);
    }

    function selectElement(el) {
        if (state.selectedElement) state.selectedElement.classList.remove('selected');
        state.selectedElement = el;
        el.classList.add('selected');

        // Show design tools
        selectedTextControls.classList.add('visible');

        // Switch to design tab if not active? Maybe annoying, let's just show controls at bottom of Design panel
        // But for better UX, let's keep it visible in Design Panel.

        // Populate controls
        document.getElementById('font-family').value = el.style.fontFamily.replace(/['"]/g, '');
        document.getElementById('text-color').value = rgbToHex(el.style.color);
        document.getElementById('font-size').value = parseInt(el.style.fontSize) || 24;
    }

    function deselectAll() {
        if (state.selectedElement) state.selectedElement.classList.remove('selected');
        state.selectedElement = null;
        selectedTextControls.classList.remove('visible');
    }

    // 4. Content Loading (Templates)
    function loadTemplates() {
        const grid = document.getElementById('template-grid');
        const templates = [
            { name: 'ذهبي كلاسيكي', bg: 'linear-gradient(135deg, #fdfbfb 0%, #ebedee 100%)', border: 'frame-classic-gold' },
            { name: 'حديث أزرق', bg: 'linear-gradient(to right, #e0f2fe, #f0f9ff)', border: 'frame-dashed' },
            { name: 'بسيط رمادي', bg: '#f9fafb', border: 'frame-double' },
            { name: 'مزخرف فاخر', bg: '#fff', border: 'frame-ornate-gold' },
            { name: 'إطار أنيق', bg: '#fafafa', border: 'frame-elegant-border' },
            { name: 'خطوط عصرية', bg: 'linear-gradient(to top, #fff1eb 0%, #ace0f9 100%)', border: 'frame-deco-line' },
            { name: 'منقط داكن', bg: '#eef2f3', border: 'frame-pattern-dots' },
            { name: 'حلقات مزدوجة', bg: 'radial-gradient(circle, #f5f7fa, #c3cfe2)', border: 'frame-double-ring' },
            { name: 'آرت ديكو', bg: '#fff', border: 'frame-art-deco' },
            { name: 'أزهار ناعمة', bg: 'linear-gradient(to top, #a8edea 0%, #fed6e3 100%)', border: 'frame-flora' },
            { name: 'حديث دائري', bg: '#fff', border: 'frame-modern-circle' },
            { name: 'خشبي عتيق', bg: '#fdf6e3', border: 'frame-wood' },
            { name: 'تدرج لوني', bg: '#fff', border: 'frame-gradient-box' },
            { name: 'إطار متموج', bg: 'linear-gradient(120deg, #fdfbfb 0%, #ebedee 100%)', border: 'frame-scalloped' },
        ];

        templates.forEach(t => {
            const card = document.createElement('div');
            card.className = 'template-card';
            card.style.background = t.bg;
            if (t.border && t.border !== 'none') {
                // Minimal preview of border
                card.style.border = '4px solid #ddd'; // placeholder
            }

            const label = document.createElement('div');
            label.className = 'template-name';
            label.textContent = t.name;
            card.appendChild(label);

            card.addEventListener('click', () => {
                // Apply
                certBg.style.background = t.bg;
                certFrame.className = 'cert-frame'; // reset
                certFrame.style.border = '';
                if (t.border !== 'none') certFrame.classList.add(t.border);

                // Active state
                document.querySelectorAll('.template-card').forEach(c => c.classList.remove('active-template'));
                card.classList.add('active-template');
            });

            grid.appendChild(card);
        });
    }

    // 5. Design Assets (Gradients & Frames)
    function loadDesignAssets() {
        const gradContainer = document.getElementById('gradient-presets');
        const grads = [
            '#ffffff',
            'linear-gradient(to right, #ffecd2 0%, #fcb69f 100%)',
            'linear-gradient(120deg, #e0c3fc 0%, #8ec5fc 100%)',
            '#f3f4f6',
            'linear-gradient(to top, #cfd9df 0%, #e2ebf0 100%)',
            'linear-gradient(to right, #43e97b 0%, #38f9d7 100%)',
            'linear-gradient(to top, #a18cd1 0%, #fbc2eb 100%)',
            '#1f2937', /* Dark */
            '#fef3c7', /* Pastel yellow */
            'linear-gradient(to right, #fa709a 0%, #fee140 100%)'
        ];

        grads.forEach(g => {
            const dot = document.createElement('div');
            dot.className = 'gradient-dot';
            dot.style.background = g;
            dot.onclick = () => certBg.style.background = g;
            gradContainer.appendChild(dot);
        });

        // Frame Grid Logic
        const frameGrid = document.getElementById('frame-grid');
        const frames = [
            { class: 'frame-classic-gold', name: 'ذهبي' },
            { class: 'frame-ornate-gold', name: 'مزخرف' },
            { class: 'frame-elegant-border', name: 'انيق' },
            { class: 'frame-deco-line', name: 'خطوط' },
            { class: 'frame-double', name: 'مزدوج' },
            { class: 'frame-dotted', name: 'منقط' },
            { class: 'frame-dashed', name: 'مشرط' },
            { class: 'frame-pattern-dots', name: 'منقط عريض' },
            { class: 'frame-double-ring', name: 'حلقات' },
            { class: 'frame-art-deco', name: 'آرت ديكو' },
            { class: 'frame-modern-circle', name: 'دائري حديث' },
            { class: 'frame-flora', name: 'أزهار' },
            { class: 'frame-scalloped', name: 'متموج' },
            { class: 'frame-gradient-box', name: 'تدرج' },
            { class: 'frame-wood', name: 'خشبي' },
            { class: 'none', name: 'بدون' }
        ];

        frames.forEach(f => {
            const div = document.createElement('div');
            // Class for CSS grid control
            div.className = 'frame-preview-item';
            div.title = f.name;

            const inner = document.createElement('div');
            inner.className = 'frame-preview-inner';

            if (f.class !== 'none') inner.classList.add(f.class);
            else inner.style.border = '1px dashed #ccc';

            div.appendChild(inner);
            div.addEventListener('click', () => {
                certFrame.className = 'cert-frame';
                if (f.class !== 'none') certFrame.classList.add(f.class);
            });
            frameGrid.appendChild(div);
        });

        // Frames simple textual list for now in the logic, or we could make visual
        // Let's implement input syncing for now

        // Sync Inputs to Specific Elements (Naive Mapping)
        // We assume 1st text is Title, 3rd is Name, 4th is Body
        inputTitle.addEventListener('input', (e) => {
            const el = certElements.children[1]; // Title is now index 1 because Org is 0
            if (el) el.innerText = e.target.value;
        });
        inputOrg.addEventListener('input', (e) => {
            const el = certElements.children[0]; // Org is index 0
            if (el) el.innerText = e.target.value;
        });
        inputName.addEventListener('input', (e) => {
            const el = certElements.children[3]; // Name is now index 3
            if (el) el.innerText = e.target.value;
        });
        inputIntro.addEventListener('input', (e) => {
            const el = certElements.children[2]; // Intro is now index 2
            if (el) el.innerText = e.target.value;
        });
        inputBody.addEventListener('input', (e) => {
            const el = certElements.children[4]; // Body is now index 4
            if (el) el.innerText = e.target.value;
        });
    }

    function updateInputsFromCanvas() {
        // Init input values
        if (certElements.children[0]) inputOrg.value = certElements.children[0].innerText;
        if (certElements.children[1]) inputTitle.value = certElements.children[1].innerText;
        if (certElements.children[2]) inputIntro.value = certElements.children[2].innerText;
        if (certElements.children[3]) inputName.value = certElements.children[3].innerText;
        if (certElements.children[4]) inputBody.value = certElements.children[4].innerText;
    }

    // 6. Text Controls
    document.getElementById('font-family').addEventListener('change', (e) => {
        if (state.selectedElement) state.selectedElement.style.fontFamily = e.target.value;
    });
    document.getElementById('text-color').addEventListener('input', (e) => {
        if (state.selectedElement) state.selectedElement.style.color = e.target.value;
    });
    document.getElementById('font-size').addEventListener('input', (e) => {
        if (state.selectedElement) state.selectedElement.style.fontSize = e.target.value + 'px';
    });
    document.getElementById('text-bold').addEventListener('click', () => {
        if (state.selectedElement) {
            state.selectedElement.style.fontWeight = state.selectedElement.style.fontWeight === 'bold' ? 'normal' : 'bold';
        }
    });

    // 7. Export
    document.getElementById('export-btn').addEventListener('click', () => {
        deselectAll();
        const originalTransform = canvas.style.transform;
        canvas.style.transform = 'scale(1)'; // Reset zoom for clean capture

        html2canvas(canvas, { scale: 4, useCORS: true, backgroundColor: '#ffffff' }).then(c => {
            const link = document.createElement('a');
            link.download = 'certificate.png';
            link.href = c.toDataURL();
            link.click();

            canvas.style.transform = originalTransform;
        });
    });

    document.getElementById('export-pdf-btn').addEventListener('click', () => {
        deselectAll();
        const originalTransform = canvas.style.transform;
        canvas.style.transform = 'scale(1)';

        html2canvas(canvas, { scale: 4, useCORS: true, backgroundColor: '#ffffff' }).then(c => {
            // JsPDF setup
            const { jsPDF } = window.jspdf;
            // Landscape A4 size roughly
            const pdf = new jsPDF('l', 'px', [c.width, c.height]);

            const imgData = c.toDataURL('image/png');
            pdf.addImage(imgData, 'PNG', 0, 0, c.width, c.height);
            pdf.save('certificate.pdf');

            canvas.style.transform = originalTransform;
        });
    });

    document.getElementById('reset-btn').addEventListener('click', () => {
        if (confirm('هل تريد إعادة تعيين التصميم؟')) location.reload();
    });

    // Helper
    function rgbToHex(col) {
        if (!col) return '#000000';
        if (col.startsWith('#')) return col;
        const rgb = col.match(/\d+/g);
        if (!rgb) return '#000000';
        return '#' + ((1 << 24) + (parseInt(rgb[0]) << 16) + (parseInt(rgb[1]) << 8) + parseInt(rgb[2])).toString(16).slice(1);
    }

});
