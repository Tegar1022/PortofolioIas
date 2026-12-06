document.documentElement.classList.add('js-ready');

document.addEventListener('DOMContentLoaded', () => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Staggered scroll-reveal choreography
    const revealEls = document.querySelectorAll('.reveal');
    if (revealEls.length > 0) {
        if (prefersReducedMotion || !('IntersectionObserver' in window)) {
            revealEls.forEach((el) => el.classList.add('is-visible'));
        } else {
            const revealObserver = new IntersectionObserver(
                (entries, obs) => {
                    entries.forEach((entry) => {
                        if (!entry.isIntersecting) return;
                        entry.target.classList.add('is-visible');
                        obs.unobserve(entry.target);
                    });
                },
                { threshold: 0.1, rootMargin: '0px 0px -24px 0px' }
            );
            revealEls.forEach((el) => revealObserver.observe(el));
        }
    }

    // Scroll-linked ambient floating decals & section wake drift across all pages
    const floatingCursor = document.querySelector('.floating-cursor');
    const floatLayers = Array.from(document.querySelectorAll('.ambient-float-layer'));
    const floatDecals = Array.from(document.querySelectorAll('.float-decal'));

    if (!prefersReducedMotion) {
        if (floatLayers.length > 0 && 'IntersectionObserver' in window) {
            const wakeObserver = new IntersectionObserver(
                (entries) => {
                    entries.forEach((entry) => {
                        if (!entry.isIntersecting) return;
                        const layer = entry.target.querySelector('.ambient-float-layer');
                        if (!layer) return;
                        layer.classList.remove('is-waking');
                        void layer.offsetWidth;
                        layer.classList.add('is-waking');
                    });
                },
                { threshold: 0.15 }
            );
            floatLayers.forEach((layer) => {
                const host = layer.parentElement;
                if (host) wakeObserver.observe(host);
            });
        }

        let scrollTicking = false;
        const updateFloatPositions = () => {
            if (floatingCursor) {
                const offset = Math.min(28, window.scrollY * 0.06);
                floatingCursor.style.transform = `translate(${-offset * 0.4}px, ${-offset}px)`;
            }

            const vh = window.innerHeight || 900;
            floatDecals.forEach((decal) => {
                const rect = decal.parentElement ? decal.parentElement.getBoundingClientRect() : null;
                if (!rect) return;
                const centerRatio = (rect.top + rect.height / 2 - vh / 2) / vh;
                const clamped = Math.max(-1.2, Math.min(1.2, centerRatio));
                const dy = Number(decal.dataset.floatY || 20) * clamped;
                const dx = Number(decal.dataset.floatX || 6) * clamped;
                const dr = Number(decal.dataset.floatRot || 5) * clamped;
                decal.style.setProperty('--scroll-y', `${dy.toFixed(1)}px`);
                decal.style.setProperty('--scroll-x', `${dx.toFixed(1)}px`);
                decal.style.setProperty('--scroll-r', `${dr.toFixed(1)}deg`);
            });
            scrollTicking = false;
        };

        updateFloatPositions();
        window.addEventListener('scroll', () => {
            if (scrollTicking) return;
            scrollTicking = true;
            requestAnimationFrame(updateFloatPositions);
        }, { passive: true });
    }

    // Mobile pill menu drawer with Escape and outside-click close
    const menuBtn = document.getElementById('menuBtn');
    const navLinks = document.getElementById('navLinks');

    function setMenuOpen(open) {
        if (!menuBtn || !navLinks) return;
        navLinks.classList.toggle('active', open);
        menuBtn.setAttribute('aria-expanded', String(open));
    }

    if (menuBtn && navLinks) {
        menuBtn.addEventListener('click', () => {
            setMenuOpen(!navLinks.classList.contains('active'));
        });

        navLinks.querySelectorAll('a').forEach((link) => {
            link.addEventListener('click', () => setMenuOpen(false));
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && navLinks.classList.contains('active')) {
                setMenuOpen(false);
                menuBtn.focus();
            }
        });

        document.addEventListener('click', (e) => {
            if (navLinks.classList.contains('active') && !navLinks.contains(e.target) && !menuBtn.contains(e.target)) {
                setMenuOpen(false);
            }
        });
    }

    // Reusable ARIA tab helper for Spiral Book tabs and Fact Sheet flip tabs
    function setupTabGroup(tabSelector, panelSelector, attrName) {
        const tabs = Array.from(document.querySelectorAll(tabSelector));
        const panels = Array.from(document.querySelectorAll(panelSelector));
        if (tabs.length === 0) return;

        const activate = (btn, moveFocus) => {
            const targetId = btn.dataset[attrName];
            tabs.forEach((t) => {
                const isTarget = t === btn;
                t.classList.toggle('active', isTarget);
                t.setAttribute('aria-selected', String(isTarget));
                t.setAttribute('tabindex', isTarget ? '0' : '-1');
            });
            panels.forEach((p) => {
                const isTarget = p.id === targetId;
                p.classList.toggle('active', isTarget);
                p.hidden = !isTarget;
            });
            if (moveFocus) btn.focus();
        };

        tabs.forEach((btn, idx) => {
            btn.addEventListener('click', () => activate(btn, false));
            btn.addEventListener('keydown', (e) => {
                let nextIdx = null;
                if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
                if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
                if (nextIdx !== null) {
                    e.preventDefault();
                    activate(tabs[nextIdx], true);
                }
            });
        });
    }

    setupTabGroup('.book-tab[role="tab"]', '.book-page[role="tabpanel"]', 'bookPage');
    setupTabGroup('.flip-tab[role="tab"]', '.flip-body[role="tabpanel"]', 'fact');

    // Interactive Workflow Mode Bars (responsive beat burst < 5s, wakes on load/hover/switch, no Pause button needed)
    const eqBars = document.getElementById('eqBars');
    const vibeWidget = document.querySelector('.vibe-player-widget');
    const vibeTitle = document.getElementById('vibeTitle');
    const vibeModeBtns = Array.from(document.querySelectorAll('.vibe-mode-btn'));
    if (eqBars && vibeModeBtns.length > 0) {
        let waveTimer = null;
        const triggerWaveBurst = () => {
            if (prefersReducedMotion) return;
            eqBars.classList.remove('is-dancing');
            void eqBars.offsetWidth;
            eqBars.classList.add('is-dancing');
            clearTimeout(waveTimer);
            waveTimer = setTimeout(() => {
                eqBars.classList.remove('is-dancing');
            }, 4150);
        };

        triggerWaveBurst();

        if (vibeWidget) {
            vibeWidget.addEventListener('pointerenter', triggerWaveBurst);
            vibeWidget.addEventListener('focusin', triggerWaveBurst);
        }

        vibeModeBtns.forEach((btn) => {
            btn.addEventListener('click', () => {
                const mode = btn.dataset.vibeMode || 'systems';
                eqBars.dataset.mode = mode;
                if (vibeTitle && btn.dataset.vibeLabel) {
                    vibeTitle.textContent = btn.dataset.vibeLabel;
                }
                vibeModeBtns.forEach((b) => {
                    const active = b === btn;
                    b.classList.toggle('is-active', active);
                    b.setAttribute('aria-pressed', String(active));
                });
                triggerWaveBurst();
            });
        });
    }

    // Contact direct email copy action
    const copyEmailBtn = document.getElementById('copyEmailBtn');
    if (copyEmailBtn) {
        let resetTimer = null;
        copyEmailBtn.addEventListener('click', async () => {
            const email = copyEmailBtn.dataset.email || 'biassmpn9@gmail.com';
            try {
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    await navigator.clipboard.writeText(email);
                } else {
                    const temp = document.createElement('textarea');
                    temp.value = email;
                    temp.setAttribute('readonly', '');
                    temp.style.position = 'fixed';
                    temp.style.opacity = '0';
                    document.body.appendChild(temp);
                    temp.select();
                    document.execCommand('copy');
                    document.body.removeChild(temp);
                }
                copyEmailBtn.textContent = 'Copied!';
                clearTimeout(resetTimer);
                resetTimer = setTimeout(() => {
                    copyEmailBtn.textContent = 'Copy Email';
                }, 2200);
            } catch (_) {
                copyEmailBtn.textContent = email;
            }
        });
    }

    // Pushpin Mind-Map skill selector
    const pinNodes = Array.from(document.querySelectorAll('.pin-node'));
    const skillReadout = document.getElementById('skillReadout');
    if (pinNodes.length > 0 && skillReadout) {
        pinNodes.forEach((node) => {
            node.addEventListener('click', () => {
                pinNodes.forEach((n) => n.classList.toggle('is-active', n === node));
                skillReadout.textContent = node.dataset.skillDetail || '';
            });
        });
    }

    // Home Works category filter
    const workFilterBtns = Array.from(document.querySelectorAll('.work-filter-btn'));
    const workCards = Array.from(document.querySelectorAll('.work-card'));
    if (workFilterBtns.length > 0 && workCards.length > 0) {
        workFilterBtns.forEach((btn) => {
            btn.addEventListener('click', () => {
                const filter = btn.dataset.workFilter || 'all';
                workFilterBtns.forEach((b) => {
                    const active = b === btn;
                    b.classList.toggle('is-active', active);
                    b.setAttribute('aria-pressed', String(active));
                });
                workCards.forEach((card) => {
                    card.hidden = filter !== 'all' && card.dataset.workCat !== filter;
                });
            });
        });
    }

    // Scrollspy for top navigation bar
    const spySections = document.querySelectorAll('main > section[id], footer[id]');
    const homeNavLinks = document.querySelectorAll('.nav-pill-bar a[href^="#"]');
    if (spySections.length > 0 && homeNavLinks.length > 0 && 'IntersectionObserver' in window) {
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (!entry.isIntersecting) return;
                    const id = entry.target.id;
                    homeNavLinks.forEach((link) => {
                        const match = link.getAttribute('href') === `#${id}`;
                        link.classList.toggle('active', match);
                        if (match) {
                            link.setAttribute('aria-current', 'page');
                        } else {
                            link.removeAttribute('aria-current');
                        }
                    });
                });
            },
            { rootMargin: '-35% 0px -55% 0px' }
        );
        spySections.forEach((sec) => observer.observe(sec));
    }

    // Home quick-zoom modal with focus restoration and loading/error states
    const zoomModal = document.getElementById('zoomModal');
    const zoomedImg = document.getElementById('zoomedImg');
    const zoomModalTitle = document.getElementById('zoomModalTitle');
    const zoomStage = document.getElementById('zoomStage');
    const zoomLoading = document.getElementById('zoomLoading');
    const zoomError = document.getElementById('zoomError');
    const closeModalBtn = document.getElementById('closeModal');
    const zoomInBtn = document.getElementById('zoomInBtn');
    const zoomOutBtn = document.getElementById('zoomOutBtn');
    const zoomResetBtn = document.getElementById('zoomResetBtn');
    const zoomRetryBtn = document.getElementById('zoomRetryBtn');

    if (zoomModal && zoomedImg) {
        let modalScale = 1;
        let lastTriggerEl = null;
        let currentZoomSrc = '';

        const setModalImgState = (state) => {
            if (zoomStage) zoomStage.dataset.imgState = state;
            if (zoomLoading) zoomLoading.hidden = state !== 'loading';
            if (zoomError) zoomError.hidden = state !== 'error';
            zoomedImg.hidden = state !== 'ready';
        };

        const applyModalScale = (next) => {
            modalScale = Math.min(2.5, Math.max(0.5, next));
            zoomedImg.style.transform = `scale(${modalScale})`;
        };

        const openZoomModal = (src, title, triggerEl) => {
            lastTriggerEl = triggerEl;
            currentZoomSrc = src;
            if (zoomModalTitle) zoomModalTitle.textContent = title || 'Project Preview';
            applyModalScale(1);
            zoomModal.hidden = false;

            const alreadyLoadedSame = zoomedImg.getAttribute('src') === src && zoomedImg.complete && zoomedImg.naturalWidth > 0;
            if (alreadyLoadedSame) {
                setModalImgState('ready');
            } else {
                setModalImgState('loading');
                zoomedImg.src = src;
                if (zoomedImg.complete && zoomedImg.naturalWidth > 0) {
                    setModalImgState('ready');
                }
            }

            if (closeModalBtn) closeModalBtn.focus();
        };

        const closeZoomModal = () => {
            zoomModal.hidden = true;
            if (lastTriggerEl) {
                lastTriggerEl.focus();
                lastTriggerEl = null;
            }
        };

        zoomedImg.addEventListener('load', () => setModalImgState('ready'));
        zoomedImg.addEventListener('error', () => setModalImgState('error'));

        if (zoomRetryBtn) {
            zoomRetryBtn.addEventListener('click', () => {
                if (!currentZoomSrc) return;
                setModalImgState('loading');
                zoomedImg.src = '';
                zoomedImg.src = currentZoomSrc;
            });
        }

        document.querySelectorAll('[data-zoom-src]').forEach((trigger) => {
            trigger.addEventListener('click', () => {
                openZoomModal(trigger.dataset.zoomSrc, trigger.dataset.zoomTitle, trigger);
            });
        });

        if (closeModalBtn) closeModalBtn.addEventListener('click', closeZoomModal);
        if (zoomInBtn) zoomInBtn.addEventListener('click', () => applyModalScale(modalScale + 0.25));
        if (zoomOutBtn) zoomOutBtn.addEventListener('click', () => applyModalScale(modalScale - 0.25));
        if (zoomResetBtn) zoomResetBtn.addEventListener('click', () => applyModalScale(1));

        zoomModal.addEventListener('click', (e) => {
            if (e.target === zoomModal) closeZoomModal();
        });

        document.addEventListener('keydown', (e) => {
            if (zoomModal.hidden) return;
            if (e.key === 'Escape') {
                closeZoomModal();
            } else if (e.key === 'Tab') {
                const focusables = zoomModal.querySelectorAll('button:not([hidden]):not(:disabled)');
                if (focusables.length === 0) return;
                const first = focusables[0];
                const last = focusables[focusables.length - 1];
                if (e.shiftKey && document.activeElement === first) {
                    e.preventDefault();
                    last.focus();
                } else if (!e.shiftKey && document.activeElement === last) {
                    e.preventDefault();
                    first.focus();
                }
            }
        });
    }

    // Dedicated Project Inspector logic (projects/*.html)
    const inspStage = document.getElementById('inspStage');
    const inspCanvas = document.getElementById('inspCanvas');
    const inspImage = document.getElementById('inspImage');
    const inspZoomLevel = document.getElementById('inspZoomLevel');
    const inspZoomIn = document.getElementById('inspZoomIn');
    const inspZoomOut = document.getElementById('inspZoomOut');
    const inspZoomReset = document.getElementById('inspZoomReset');
    const inspActiveBadge = document.getElementById('inspActiveBadge');
    const inspLoading = document.getElementById('inspLoading');
    const inspError = document.getElementById('inspError');
    const inspRetryBtn = document.getElementById('inspRetryBtn');

    if (inspStage && inspCanvas && inspImage) {
        let inspScale = 1;
        const originalSrc = inspImage.getAttribute('src');

        const setInspImgState = (state) => {
            inspStage.dataset.imgState = state;
            if (inspLoading) inspLoading.hidden = state !== 'loading';
            if (inspError) inspError.hidden = state !== 'error';
            inspCanvas.hidden = state === 'error';
        };

        const updateInspZoom = (nextScale) => {
            inspScale = Math.min(2.5, Math.max(0.75, nextScale));
            inspCanvas.style.width = `${100 * inspScale}%`;
            inspCanvas.style.margin = inspScale < 1 ? '0 auto' : '0';
            if (inspZoomLevel) {
                inspZoomLevel.textContent = `${Math.round(inspScale * 100)}%`;
            }
        };

        if (!inspImage.complete) {
            setInspImgState('loading');
        } else if (inspImage.naturalWidth === 0) {
            setInspImgState('error');
        } else {
            setInspImgState('ready');
        }

        inspImage.addEventListener('load', () => setInspImgState('ready'));
        inspImage.addEventListener('error', () => setInspImgState('error'));

        if (inspRetryBtn) {
            inspRetryBtn.addEventListener('click', () => {
                setInspImgState('loading');
                inspImage.src = '';
                inspImage.src = originalSrc;
            });
        }

        if (inspZoomIn) inspZoomIn.addEventListener('click', () => updateInspZoom(inspScale + 0.25));
        if (inspZoomOut) inspZoomOut.addEventListener('click', () => updateInspZoom(inspScale - 0.25));
        if (inspZoomReset) inspZoomReset.addEventListener('click', () => updateInspZoom(1));

        const pins = Array.from(document.querySelectorAll('.hotspot-pin'));
        const cards = Array.from(document.querySelectorAll('.module-card'));
        const readoutCode = document.getElementById('readoutCode');
        const readoutTitle = document.getElementById('readoutTitle');
        const readoutDesc = document.getElementById('readoutDesc');
        const readoutMeta = document.getElementById('readoutMeta');

        const selectModuleById = (moduleId) => {
            const targetCard = document.getElementById(moduleId);
            if (!targetCard) return;

            pins.forEach((pin) => pin.classList.toggle('is-selected', pin.dataset.module === moduleId));
            cards.forEach((card) => card.classList.toggle('is-highlighted', card === targetCard));

            const activeCode = targetCard.dataset.code || '';
            if (readoutCode) readoutCode.textContent = activeCode;
            if (inspActiveBadge && activeCode) inspActiveBadge.textContent = `${activeCode} SELECTED`;
            if (readoutTitle) readoutTitle.textContent = targetCard.dataset.title || '';
            if (readoutDesc) readoutDesc.textContent = targetCard.dataset.desc || '';
            if (readoutMeta) readoutMeta.textContent = targetCard.dataset.meta || '';
        };

        pins.forEach((pin) => {
            pin.addEventListener('click', () => selectModuleById(pin.dataset.module));
        });

        document.querySelectorAll('.module-focus-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                const card = btn.closest('.module-card');
                if (!card) return;
                selectModuleById(card.id);
                inspStage.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'nearest' });
            });
        });

        const searchInput = document.getElementById('moduleSearch');
        const chipBtns = Array.from(document.querySelectorAll('.chip-btn'));
        const emptyState = document.getElementById('moduleEmptyState');
        const emptyStateMsg = document.getElementById('emptyStateMessage');
        const resetFilterBtn = document.getElementById('resetFilterBtn');
        let activeCategory = 'all';

        const applyModuleFilters = () => {
            const query = (searchInput ? searchInput.value : '').trim().toLowerCase();
            let visibleCount = 0;

            cards.forEach((card) => {
                const catMatch = activeCategory === 'all' || card.dataset.category === activeCategory;
                const textMatch = !query || card.textContent.toLowerCase().includes(query);
                const show = catMatch && textMatch;
                card.hidden = !show;
                if (show) visibleCount += 1;
            });

            if (emptyState) {
                emptyState.hidden = visibleCount > 0;
                if (visibleCount === 0 && emptyStateMsg) {
                    emptyStateMsg.textContent = query
                        ? `No modules match "${searchInput.value.trim()}".`
                        : 'No modules in this category.';
                }
            }
        };

        chipBtns.forEach((chip) => {
            chip.addEventListener('click', () => {
                activeCategory = chip.dataset.filter || 'all';
                chipBtns.forEach((c) => {
                    const selected = c === chip;
                    c.classList.toggle('is-active', selected);
                    c.setAttribute('aria-pressed', String(selected));
                });
                applyModuleFilters();
            });
        });

        if (searchInput) {
            searchInput.addEventListener('input', applyModuleFilters);
        }

        if (resetFilterBtn) {
            resetFilterBtn.addEventListener('click', () => {
                activeCategory = 'all';
                if (searchInput) searchInput.value = '';
                chipBtns.forEach((c) => {
                    const isAll = c.dataset.filter === 'all';
                    c.classList.toggle('is-active', isAll);
                    c.setAttribute('aria-pressed', String(isAll));
                });
                applyModuleFilters();
            });
        }
    }
});
