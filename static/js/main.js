/* ==========================================================================
   Robo3D-VLM — Interactive Controllers
   - Spotlight Video Theater & Split Demo Playlist
   - Category Filter & Global Playback Speed Control
   - 5-Step 3D Embodied Reasoning Chain Interactive Strip
   - Headline Quantitative Bar Charts
   - Tabs, Sub-toggles, Scroll Progress Sidebar, Lightbox, BibTeX Copy
   ========================================================================== */

(function () {
  'use strict';

  /* ------------------------------------------------------------------------
     1. Demo Metadata (8 Split Clips from demo.mp4)
     ------------------------------------------------------------------------ */
  const DEMOS = [
    {
      id: 'demo1',
      category: 'core',
      badge: 'Demo 1 · 3D-REG',
      sr: '100% SR (10/10)',
      title: 'Place the green apple in the bowl.',
      desc: 'Probes 3D Referring Expression Grounding (3D-REG): localizes the green apple among fruit and vegetable distractors in unseen clutter.',
      video: './assets/videos/demo1_apple_to_bowl.mp4',
      poster: './assets/posters/demo1_apple_to_bowl.jpg',
    },
    {
      id: 'demo2',
      category: 'core',
      badge: 'Demo 2 · 3D-OFG',
      sr: '100% SR (10/10)',
      title: 'Place the red pot on the blue plate.',
      desc: 'Probes 3D Object Functional Grounding (3D-OFG): grounds the thin pot handle directly on its visible 3D surface without background depth errors.',
      video: './assets/videos/demo2_pot_on_plate.mp4',
      poster: './assets/posters/demo2_pot_on_plate.jpg',
    },
    {
      id: 'demo3',
      category: 'core',
      badge: 'Demo 3 · 3D-SU',
      sr: '90% SR (9/10)',
      title: 'Place the middle cube in the green bowl.',
      desc: 'Probes 3D Spatial Understanding (3D-SU): disambiguates the middle cube among identical orange cubes using metric 3D layout.',
      video: './assets/videos/demo3_middle_cube.mp4',
      poster: './assets/posters/demo3_middle_cube.jpg',
    },
    {
      id: 'demo4',
      category: 'core',
      badge: 'Demo 4 · 3D-RRG',
      sr: '70% SR (7/10)',
      title: 'Stack the orange cube on the red cube.',
      desc: 'Probes 3D Region Referring Grounding (3D-RRG): predicts a free-space placement point directly above the red cube (vs 20% for 2D lifting).',
      video: './assets/videos/demo4_stack_cubes.mp4',
      poster: './assets/posters/demo4_stack_cubes.jpg',
    },
    {
      id: 'demo5',
      category: 'core',
      badge: 'Demo 5 · 3D-TG',
      sr: '80% SR (8/10)',
      title: 'Open the top drawer.',
      desc: 'Probes 3D Trace Generation (3D-TG): predicts a 3D end-effector trajectory approaching the handle and pulling smoothly along the slide axis.',
      video: './assets/videos/demo5_open_drawer.mp4',
      poster: './assets/posters/demo5_open_drawer.jpg',
    },
    {
      id: 'demo6',
      category: 'complex',
      badge: 'Long-Horizon · Demo 6',
      sr: 'Multi-Step',
      title: 'Open the top drawer and place the green apple inside.',
      desc: 'GPT-4o decomposes the instruction into sub-tasks; Robo3D-VLM pulls the drawer open with an EE trace, then grounds and places the apple inside.',
      video: './assets/videos/demo6_long_drawer_apple.mp4',
      poster: './assets/posters/demo6_long_drawer_apple.jpg',
    },
    {
      id: 'demo7',
      category: 'complex',
      badge: 'Long-Horizon · Demo 7',
      sr: 'Multi-Step',
      title: 'Place the fruit on the plate, then bring the bread over it.',
      desc: 'Sequential multi-object 3D grounding and collision-free trajectory execution across multiple updated workspace observations.',
      video: './assets/videos/demo7_long_fruit_bread.mp4',
      poster: './assets/posters/demo7_long_fruit_bread.jpg',
    },
    {
      id: 'demo8',
      category: 'complex',
      badge: 'Contact-Rich · Demo 8',
      sr: 'Impedance Ctrl',
      title: 'Slide the tool along the surface in the positive X direction.',
      desc: 'Predicts a 3D end-effector trajectory along the flat board surface, executed under impedance control to maintain steady contact.',
      video: './assets/videos/demo8_contact_wipe.mp4',
      poster: './assets/posters/demo8_contact_wipe.jpg',
    },
  ];

  let currentSpeed = 1.0;

  /* ------------------------------------------------------------------------
     2. Spotlight Theater & Playlist
     ------------------------------------------------------------------------ */
  const playlistEl = document.getElementById('spotlightPlaylist');
  const spotlightVideo = document.getElementById('spotlightVideo');
  const spotlightCapBadge = document.getElementById('spotlightCapBadge');
  const spotlightSrBadge = document.getElementById('spotlightSrBadge');
  const spotlightTitle = document.getElementById('spotlightTitle');
  const spotlightDesc = document.getElementById('spotlightDesc');

  function selectSpotlightDemo(demoId) {
    const demo = DEMOS.find((d) => d.id === demoId);
    if (!demo || !spotlightVideo) return;

    spotlightVideo.pause();
    spotlightVideo.poster = demo.poster;
    spotlightVideo.innerHTML = `<source src="${demo.video}" type="video/mp4">`;
    spotlightVideo.load();
    spotlightVideo.playbackRate = currentSpeed;
    spotlightVideo.play().catch(() => {});

    spotlightCapBadge.textContent = demo.badge;
    spotlightSrBadge.textContent = demo.sr;
    spotlightTitle.textContent = demo.title;
    spotlightDesc.textContent = demo.desc;

    playlistEl.querySelectorAll('.playlist-item').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.demoId === demoId);
    });
  }

  if (playlistEl) {
    DEMOS.forEach((demo, idx) => {
      const btn = document.createElement('button');
      btn.className = 'playlist-item' + (idx === 0 ? ' active' : '');
      btn.dataset.demoId = demo.id;
      btn.innerHTML = `
        <img class="playlist-thumb" src="${demo.poster}" alt="${demo.title}" loading="lazy">
        <div class="playlist-meta">
          <div class="playlist-tag-row">
            <span class="playlist-tag">${demo.badge}</span>
            <span class="playlist-sr">${demo.sr}</span>
          </div>
          <div class="playlist-title">${demo.title}</div>
        </div>
      `;
      btn.addEventListener('click', () => selectSpotlightDemo(demo.id));
      playlistEl.appendChild(btn);
    });
  }

  /* ------------------------------------------------------------------------
     3. Demo Category Filter & Playback Speed
     ------------------------------------------------------------------------ */
  document.querySelectorAll('.demo-filter-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const filter = btn.dataset.filter;
      document.querySelectorAll('.demo-filter-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');

      document.querySelectorAll('[data-group]').forEach((el) => {
        const grp = el.dataset.group;
        if (filter === 'all' || filter === grp) {
          el.style.display = '';
        } else {
          el.style.display = 'none';
        }
      });

      // Jump spotlight to first matching demo if filtered
      if (filter !== 'all') {
        const firstMatch = DEMOS.find((d) => d.category === filter);
        if (firstMatch) selectSpotlightDemo(firstMatch.id);
      }
    });
  });

  document.querySelectorAll('.speed-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      currentSpeed = parseFloat(btn.dataset.speed) || 1.0;
      document.querySelectorAll('.speed-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      document.querySelectorAll('video').forEach((v) => {
        v.playbackRate = currentSpeed;
      });
    });
  });

  /* ------------------------------------------------------------------------
     4. Animated Vertical Grouped SVG Bar Charts
     ------------------------------------------------------------------------ */
  const SVG_NS = 'http://www.w3.org/2000/svg';
  function createSvgEl(tag, attrs) {
    const el = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    return el;
  }

  function renderLegend(container, models, colors) {
    if (!container) return;
    container.innerHTML = '';
    models.forEach((name, i) => {
      const item = document.createElement('div');
      item.className = 'chart-legend-item' + (i === 0 ? ' ours' : '');
      const dot = document.createElement('span');
      dot.className = 'chart-legend-dot';
      dot.style.background = colors[i];
      const lbl = document.createElement('span');
      lbl.textContent = name;
      item.appendChild(dot);
      item.appendChild(lbl);
      container.appendChild(item);
    });
  }

  function renderAnimatedGroupedChart(container, legendContainer, benchNames, models, allValues, colors, opts = {}) {
    if (!container) return [];
    container.innerHTML = '';

    const hasMultiLine = benchNames.some((n) => n.includes('\n'));
    const margin = { top: 28, right: 18, bottom: hasMultiLine ? 52 : 38, left: 42 };
    const w = opts.w || 920;
    const h = opts.h || 235;
    const innerW = w - margin.left - margin.right;
    const innerH = h - margin.top - margin.bottom;

    const svg = createSvgEl('svg', {
      viewBox: `0 0 ${w} ${h}`,
      preserveAspectRatio: 'xMidYMid meet',
    });
    const g = createSvgEl('g', { transform: `translate(${margin.left},${margin.top})` });
    svg.appendChild(g);

    const maxVal = opts.maxVal || 100;

    // Proportional group widths so groups with fewer valid bars stay compact and centered
    const validCounts = allValues.map((vals) => Math.max(vals.filter((v) => !isNaN(v)).length, 2));
    const totalWeight = validCounts.reduce((a, b) => a + b, 0);
    const groupWidths = validCounts.map((c) => (c / totalWeight) * innerW);
    const groupXPositions = [];
    let cumX = 0;
    for (let i = 0; i < benchNames.length; i++) {
      groupXPositions.push(cumX);
      cumX += groupWidths[i];
    }

    // Horizontal dashed gridlines & Y labels
    const ticks = 4;
    for (let i = 0; i <= ticks; i++) {
      const val = (i / ticks) * maxVal;
      const y = innerH - (i / ticks) * innerH;
      if (i > 0) {
        g.appendChild(createSvgEl('line', {
          x1: 0, y1: y, x2: innerW, y2: y,
          stroke: 'rgba(15, 23, 42, 0.07)', 'stroke-width': 1, 'stroke-dasharray': '3 3',
        }));
      }
      const yt = createSvgEl('text', {
        x: -9, y: y + 4, 'text-anchor': 'end',
        fill: '#94a3b8', 'font-size': '11', 'font-family': 'JetBrains Mono, monospace',
      });
      yt.textContent = Math.round(val);
      g.appendChild(yt);
    }

    // X-axis baseline
    g.appendChild(createSvgEl('line', {
      x1: 0, y1: innerH, x2: innerW, y2: innerH,
      stroke: '#cbd5e1', 'stroke-width': 1.2,
    }));

    const animatedEls = [];
    const barWPref = opts.barW || 22;

    benchNames.forEach((benchName, bi) => {
      const groupX = groupXPositions[bi];
      const groupW = groupWidths[bi];
      const groupPad = Math.max(8, groupW * 0.08);
      const barsAreaW = Math.max(20, groupW - groupPad * 2);
      const values = allValues[bi];

      // Subtle vertical separator between benchmark groups
      if (bi > 0) {
        g.appendChild(createSvgEl('line', {
          x1: groupX, y1: -8, x2: groupX, y2: innerH,
          stroke: 'rgba(15, 23, 42, 0.07)', 'stroke-width': 1,
        }));
      }

      // X-axis benchmark label (supports 2 lines with \n)
      const lines = benchName.split('\n');
      const lbl = createSvgEl('text', {
        x: groupX + groupW / 2, y: innerH + 20,
        'text-anchor': 'middle', 'font-family': 'Space Grotesk, Inter, sans-serif',
      });
      const ts1 = createSvgEl('tspan', {
        x: groupX + groupW / 2, dy: '0',
        fill: '#1e293b', 'font-size': '12', 'font-weight': '700',
      });
      ts1.textContent = lines[0];
      lbl.appendChild(ts1);
      if (lines.length > 1) {
        const ts2 = createSvgEl('tspan', {
          x: groupX + groupW / 2, dy: '14',
          fill: '#64748b', 'font-size': '10.5', 'font-weight': '500',
        });
        ts2.textContent = lines[1];
        lbl.appendChild(ts2);
      }
      g.appendChild(lbl);

      // Compute compact bar width & centering
      const validIndices = values.map((v, i) => (isNaN(v) ? -1 : i)).filter((i) => i >= 0);
      const nValid = validIndices.length;
      if (!nValid) return;

      const maxFitBarW = (barsAreaW - (nValid - 1) * 4) / nValid;
      const barW = Math.max(8, Math.min(barWPref, maxFitBarW));
      const gap = nValid > 1 ? Math.min((barsAreaW - barW * nValid) / (nValid - 1), barW * 0.35) : 0;
      const totalSpan = barW * nValid + gap * (nValid - 1);
      const startX = groupX + groupW / 2 - totalSpan / 2;

      validIndices.forEach((mi, pos) => {
        const val = values[mi];
        const barH = Math.max(2, (val / maxVal) * innerH);
        const x = startX + pos * (barW + gap);
        const color = colors[mi];
        const isOurs = mi === 0;

        const rect = createSvgEl('rect', {
          x,
          y: innerH - barH,
          width: barW,
          height: barH,
          rx: 4,
          fill: color,
          'fill-opacity': isOurs ? '0.96' : '0.86',
        });
        const titleEl = createSvgEl('title', {});
        titleEl.textContent = `${models[mi]} · ${benchName.replace('\n', ' ')}: ${val.toFixed(1)}%`;
        rect.appendChild(titleEl);
        rect.classList.add('bar-animated');
        rect.style.animationDelay = `${(bi * models.length + pos) * 28}ms`;
        animatedEls.push(rect);
        g.appendChild(rect);

        const valLabel = createSvgEl('text', {
          x: x + barW / 2,
          y: innerH - barH - 6,
          'text-anchor': 'middle',
          fill: isOurs ? '#0369a1' : '#475569',
          'font-size': isOurs ? '10' : '9',
          'font-weight': isOurs ? '800' : '600',
          'font-family': 'JetBrains Mono, monospace',
        });
        valLabel.textContent = val.toFixed(1);
        valLabel.classList.add('bar-label-animated');
        valLabel.style.animationDelay = `${(bi * models.length + pos) * 28 + 260}ms`;
        animatedEls.push(valLabel);
        g.appendChild(valLabel);
      });
    });

    container.appendChild(svg);
    renderLegend(legendContainer, models, colors);

    // Trigger spring animation when scrolled into viewport
    if (!opts.manualAnimate) {
      const obs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              animatedEls.forEach((el) => el.classList.add('animate'));
              obs.disconnect();
            }
          });
        },
        { threshold: 0.12 }
      );
      obs.observe(container);
    }

    return animatedEls;
  }

  // --- Chart 1: 3D Embodied Reasoning & Spatial Understanding ---
  const vlmModels = ['Robo3D-VLM (Ours)', 'GPT-5.6 Sol', 'Embodied-R1.5', 'RoboBrain2.5', 'Qwen3-VL-8B'];
  const vlmColors = ['#0284c7', '#64748b', '#8b95a5', '#aeb8c6', '#cbd5e1'];
  renderAnimatedGroupedChart(
    document.getElementById('chart-vlm-overall'),
    document.getElementById('legend-vlm-overall'),
    ['Robo3D-P\n(3D Pointing)', 'EmbSpatial\n(3D Spatial)', 'RoboSpatial\n(All)', 'Part-Afford\n(3D-OFG)', 'VABench-P\n(3D-RRG)', 'Where2Place\n(3D-RRG)', 'RoboRefIt\n(3D-REG)'],
    vlmModels,
    [
      [72.0, 9.1, 8.5, 7.3, 3.8],
      [89.3, 80.7, 75.9, 75.0, 79.8],
      [81.3, 65.1, 71.1, 63.8, 67.3],
      [87.1, 70.8, 82.9, 25.2, 48.7],
      [77.7, 59.5, 73.7, 39.0, 42.3],
      [75.0, 61.5, 74.0, 70.0, 64.0],
      [89.2, 86.9, 88.4, 84.6, 83.6],
    ],
    vlmColors,
    { h: 245, barW: 20 }
  );

  // --- Chart 2: Per-Task / Per-Benchmark Interactive Carousel ---
  const CAROUSEL_SLIDES = [
    {
      pill: 'Real-World Franka (5 Tasks)',
      models: ['Robo3D-VLM (Ours)', 'Embodied-R1', 'π₀.₅ (50-demo)', 'MOKA', 'OpenVLA-OFT'],
      colors: ['#0284c7', '#f97316', '#64748b', '#94a3b8', '#cbd5e1'],
      benches: ['Apple to Bowl\n(3D-REG)', 'Pot on Plate\n(3D-OFG)', 'Middle Block\n(3D-SU)', 'Stack Blocks\n(3D-RRG)', 'Open Drawer\n(3D-TG)', 'Average\n(50 Trials)'],
      values: [
        [100.0, 100.0, 90.0, 60.0, 80.0],
        [100.0, 70.0, 60.0, 40.0, 40.0],
        [90.0, 60.0, 10.0, 50.0, 10.0],
        [70.0, 20.0, 50.0, 10.0, 40.0],
        [80.0, 0.0, 10.0, 50.0, 10.0],
        [88.0, 50.0, 44.0, 42.0, 36.0],
      ],
    },
    {
      pill: 'SimplerEnv WidowX',
      models: ['Robo3D-VLM (Ours)', 'GR00T-N1.5', 'GR00T-N1.6', 'π₀.₅', 'Embodied-R1', 'SoFar'],
      colors: ['#0284c7', '#f97316', '#475569', '#788496', '#a0aab8', '#cbd5e1'],
      benches: ['Put Spoon\non Towel', 'Put Carrot\non Plate', 'Stack Blocks\n(Free Space)', 'Put Eggplant\nin Basket', 'WidowX\nAverage'],
      values: [
        [95.8, 75.3, 64.5, 49.3, 62.5, 55.5],
        [91.7, 54.3, 65.5, 64.7, 68.0, 56.9],
        [65.9, 57.0, 5.5, 44.7, 36.1, 62.5],
        [100.0, 61.3, 93.0, 69.7, 58.3, 40.2],
        [88.4, 62.0, 57.1, 57.1, 56.2, 53.8],
      ],
    },
    {
      pill: 'SimplerEnv Google Robot',
      models: ['Robo3D-VLM (Ours)', 'GR00T-N1.6', 'π₀.₅', 'SpatialVLA', 'Embodied-R1', 'SoFar'],
      colors: ['#0284c7', '#f97316', '#475569', '#788496', '#a0aab8', '#cbd5e1'],
      benches: ['Pick Coke Can\n(VA)', 'Move Near\n(VA)', 'Open/Close\nDrawer (VA)', 'Google Robot\nAverage'],
      values: [
        [97.2, 89.6, 87.4, 88.0, 93.1, 93.1],
        [79.2, 68.3, 73.5, 72.7, 79.2, 62.5],
        [58.3, 59.5, 50.5, 41.8, 25.0, 40.3],
        [78.2, 72.5, 70.5, 67.5, 65.8, 65.3],
      ],
    },
    {
      pill: '3D Spatial Key Metrics',
      models: ['Robo3D-VLM (Ours)', 'GPT-5.6 Sol', 'Embodied-R1.5', 'RoboBrain2.5', 'Qwen3-VL-8B'],
      colors: ['#2563eb', '#64748b', '#8b95a5', '#aeb8c6', '#cbd5e1'],
      benches: ['CV-Bench\n3D Depth', 'CV-Bench\n3D Distance', 'BLINK\nObj. Loc.', 'BLINK\nRel. Depth', 'SAT\nVal'],
      values: [
        [98.0, 94.3, 96.3, 96.2, 95.7],
        [93.5, 87.2, 87.3, 91.2, 90.2],
        [78.7, 77.9, 67.2, 61.5, 71.3],
        [91.9, 90.3, 85.5, 86.3, 83.9],
        [87.1, 84.0, 83.6, 59.6, 55.5],
      ],
    },
  ];

  const cTrack = document.getElementById('benchCarouselTrack');
  const cPills = document.getElementById('benchCarouselPills');
  const cDots = document.getElementById('benchCarouselDots');
  const cLegend = document.getElementById('benchCarouselLegend');
  const cLeft = document.getElementById('benchCarouselLeft');
  const cRight = document.getElementById('benchCarouselRight');

  if (cTrack && cPills && cDots) {
    const slideAnimGroups = [];
    let activeSlide = 0;

    CAROUSEL_SLIDES.forEach((slide, idx) => {
      const page = document.createElement('div');
      page.className = 'carousel-page';
      const stage = document.createElement('div');
      stage.className = 'svg-chart-stage';
      page.appendChild(stage);
      cTrack.appendChild(page);

      const els = renderAnimatedGroupedChart(
        stage,
        null,
        slide.benches,
        slide.models,
        slide.values,
        slide.colors,
        { h: 240, barW: 22, manualAnimate: true }
      );
      slideAnimGroups.push(els);

      // Pill button
      const pill = document.createElement('button');
      pill.className = 'carousel-pill-btn' + (idx === 0 ? ' active' : '');
      pill.textContent = slide.pill;
      pill.addEventListener('click', () => goToSlide(idx));
      cPills.appendChild(pill);

      // Dot
      const dot = document.createElement('button');
      dot.className = 'carousel-dot' + (idx === 0 ? ' active' : '');
      dot.setAttribute('aria-label', slide.pill);
      dot.addEventListener('click', () => goToSlide(idx));
      cDots.appendChild(dot);
    });

    function animateSlide(idx) {
      const els = slideAnimGroups[idx] || [];
      els.forEach((el) => {
        el.classList.remove('animate');
        // Force reflow so switching slides replays the crisp grow animation
        void el.getBoundingClientRect();
        el.classList.add('animate');
      });
    }

    function goToSlide(idx) {
      activeSlide = idx;
      cTrack.style.transform = `translateX(-${idx * 100}%)`;
      cPills.querySelectorAll('.carousel-pill-btn').forEach((p, i) => p.classList.toggle('active', i === idx));
      cDots.querySelectorAll('.carousel-dot').forEach((d, i) => d.classList.toggle('active', i === idx));
      if (cLeft) cLeft.disabled = idx === 0;
      if (cRight) cRight.disabled = idx === CAROUSEL_SLIDES.length - 1;
      renderLegend(cLegend, CAROUSEL_SLIDES[idx].models, CAROUSEL_SLIDES[idx].colors);
      animateSlide(idx);
    }

    if (cLeft) cLeft.addEventListener('click', () => { if (activeSlide > 0) goToSlide(activeSlide - 1); });
    if (cRight) cRight.addEventListener('click', () => { if (activeSlide < CAROUSEL_SLIDES.length - 1) goToSlide(activeSlide + 1); });

    // Initialize legend and animate first slide on scroll
    renderLegend(cLegend, CAROUSEL_SLIDES[0].models, CAROUSEL_SLIDES[0].colors);
    if (cLeft) cLeft.disabled = true;
    const cObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            animateSlide(activeSlide);
            cObs.disconnect();
          }
        });
      },
      { threshold: 0.12 }
    );
    cObs.observe(cTrack);
  }

  // --- Chart 3: Zero-Shot Manipulation Overall Comparison ---
  renderAnimatedGroupedChart(
    document.getElementById('chart-manip-overall'),
    document.getElementById('legend-manip-overall'),
    ['Simpler-WidowX\n(Visual Matching)', 'Simpler-Google Robot\n(Variant Aggregation)', 'Real-World Franka\n(5 Unseen Tasks)'],
    ['Robo3D-VLM (Ours)', 'GR00T-N1.6', 'GR00T-N1.5', 'π₀.₅', 'Embodied-R1', 'SoFar', 'MOKA'],
    [
      [88.4, 57.1, 62.0, 57.1, 56.2, 53.8, 33.3],
      [78.2, 72.5, 57.9, 70.5, 65.8, 65.3, 40.1],
      [88.0, NaN, NaN, 44.0, 50.0, NaN, 42.0],
    ],
    ['#0284c7', '#f97316', '#475569', '#64748b', '#8b95a5', '#aeb8c6', '#cbd5e1'],
    { h: 245, barW: 26 }
  );

  /* ------------------------------------------------------------------------
     6. Sub-Panel Toggles (Dataset / Qualitative)
     ------------------------------------------------------------------------ */

  document.querySelectorAll('.sub-toggle-row').forEach((row) => {
    const buttons = row.querySelectorAll('.sub-toggle-btn');
    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const section = row.closest('section');
        if (!section) return;
        buttons.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        section.querySelectorAll('.sub-panel').forEach((p) => p.classList.remove('active'));
        const target = document.getElementById(btn.dataset.subtarget);
        if (target) target.classList.add('active');
      });
    });
  });

  /* ------------------------------------------------------------------------
     7. Universal Lightbox (Figures + Expanded Videos)
     ------------------------------------------------------------------------ */
  const modal = document.getElementById('lightboxModal');
  const modalBody = document.getElementById('lightboxBody');
  const modalCaption = document.getElementById('lightboxCaption');
  const modalClose = document.getElementById('lightboxClose');

  function openLightboxImage(src, caption) {
    modalBody.classList.remove('video-mode');
    modalBody.innerHTML = `<img src="${src}" alt="${caption || 'Figure preview'}">`;
    modalCaption.textContent = caption || '';
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function openLightboxVideo(src, caption) {
    modalBody.classList.add('video-mode');
    modalBody.innerHTML = `<video autoplay loop controls playsinline><source src="${src}" type="video/mp4"></video>`;
    const v = modalBody.querySelector('video');
    if (v) v.playbackRate = currentSpeed;
    modalCaption.textContent = caption || '';
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    modal.classList.remove('open');
    modalBody.innerHTML = '';
    document.body.style.overflow = '';
  }

  document.querySelectorAll('[data-zoom-img]').forEach((el) => {
    el.addEventListener('click', () => {
      openLightboxImage(el.dataset.zoomImg, el.dataset.zoomCaption);
    });
  });

  document.querySelectorAll('[data-expand-video]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      openLightboxVideo(btn.dataset.expandVideo, btn.dataset.expandCaption);
    });
  });

  if (modalClose) modalClose.addEventListener('click', closeLightbox);
  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeLightbox();
    });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal && modal.classList.contains('open')) {
      closeLightbox();
    }
  });

  /* ------------------------------------------------------------------------
     8. BibTeX Copy Button
     ------------------------------------------------------------------------ */
  const copyBtn = document.getElementById('copyBibtexBtn');
  const bibCode = document.getElementById('bibtexCode');
  if (copyBtn && bibCode) {
    copyBtn.addEventListener('click', () => {
      const text = bibCode.textContent;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => {
          copyBtn.textContent = 'Copied!';
          setTimeout(() => { copyBtn.textContent = 'Copy BibTeX'; }, 2000);
        });
      }
    });
  }

  /* ------------------------------------------------------------------------
     9. Sticky Top Nav Active Highlight & Reading Progress Bar
     ------------------------------------------------------------------------ */
  const navLinks = Array.from(document.querySelectorAll('#topNavLinks .nav-link'));
  const topProgressBar = document.getElementById('topProgressBar');

  function updateProgress() {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    if (topProgressBar && docHeight > 0) {
      const pct = Math.min(100, Math.max(0, (scrollTop / docHeight) * 100));
      topProgressBar.style.width = `${pct}%`;
    }

    if (!navLinks.length) return;
    const scrollMark = scrollTop + 140;
    let activeIdx = 0;

    navLinks.forEach((link, i) => {
      const sec = document.getElementById(link.dataset.section);
      if (sec && sec.offsetTop <= scrollMark) {
        activeIdx = i;
      }
    });

    if (window.innerHeight + scrollTop >= document.documentElement.scrollHeight - 40) {
      activeIdx = navLinks.length - 1;
    }

    navLinks.forEach((link, i) => {
      link.classList.toggle('active', i === activeIdx);
    });
  }

  window.addEventListener('scroll', updateProgress, { passive: true });
  window.addEventListener('resize', updateProgress);
  updateProgress();
})();
