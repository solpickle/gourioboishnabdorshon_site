const figures = [...document.querySelectorAll('.knowledge-diagram')];
const dialog = document.getElementById('flowchart-viewer');
const viewport = dialog?.querySelector('.flowchart-viewport');
const stage = dialog?.querySelector('.flowchart-stage');
const pan = { x: 0, y: 0, scale: 1, width: 0, height: 0, pointerId: null, lastX: 0, lastY: 0 };

function clampPan() {
  if (!viewport) return;
  const visible = Math.min(56, Math.max(24, Math.min(viewport.clientWidth, viewport.clientHeight) * 0.08));
  const maxX = Math.max(0, (pan.width * pan.scale - viewport.clientWidth) / 2 + visible);
  const maxY = Math.max(0, (pan.height * pan.scale - viewport.clientHeight) / 2 + visible);
  pan.x = Math.max(-maxX, Math.min(maxX, pan.x));
  pan.y = Math.max(-maxY, Math.min(maxY, pan.y));
}

function applyTransform() {
  if (!stage) return;
  clampPan();
  stage.style.transform = `translate(calc(-50% + ${pan.x}px), calc(-50% + ${pan.y}px)) scale(${pan.scale})`;
}

function fitDiagram() {
  if (!viewport || !pan.width || !pan.height) return;
  pan.scale = Math.min((viewport.clientWidth - 48) / pan.width, (viewport.clientHeight - 48) / pan.height, 1);
  pan.x = 0;
  pan.y = 0;
  applyTransform();
}

function zoomBy(amount) {
  if (!pan.width) return;
  pan.scale = Math.max(0.5, Math.min(3, pan.scale + amount));
  applyTransform();
}

function getSvgSize(svg) {
  const viewBox = svg.viewBox?.baseVal;
  const width = viewBox?.width || Number.parseFloat(svg.getAttribute('width'));
  const height = viewBox?.height || Number.parseFloat(svg.getAttribute('height'));
  return { width, height };
}

function enableViewer() {
  if (!dialog || !viewport || !stage) return;
  document.querySelectorAll('[data-open-flowchart]').forEach(button => {
    button.addEventListener('click', () => {
      const source = button.closest('.knowledge-diagram')?.querySelector('svg');
      if (!source) return;
      const copy = source.cloneNode(true);
      const size = getSvgSize(source);
      if (!size.width || !size.height) return;
      copy.setAttribute('width', String(size.width));
      copy.setAttribute('height', String(size.height));
      copy.style.width = `${size.width}px`;
      copy.style.height = `${size.height}px`;
      copy.style.maxWidth = 'none';
      stage.replaceChildren(copy);
      stage.style.width = `${size.width}px`;
      stage.style.height = `${size.height}px`;
      pan.width = size.width;
      pan.height = size.height;
      pan.x = 0;
      pan.y = 0;
      pan.scale = 1;
      dialog.showModal();
      requestAnimationFrame(fitDiagram);
      requestAnimationFrame(() => viewport.focus({ preventScroll: true }));
    });
  });

  dialog.querySelector('[data-zoom-in]')?.addEventListener('click', () => zoomBy(0.2));
  dialog.querySelector('[data-zoom-out]')?.addEventListener('click', () => zoomBy(-0.2));
  dialog.querySelector('[data-fit]')?.addEventListener('click', fitDiagram);
  dialog.querySelector('[data-close-flowchart]')?.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => stage.replaceChildren());

  viewport.addEventListener('pointerdown', event => {
    if (!stage.querySelector('svg') || (event.pointerType === 'mouse' && event.button !== 0)) return;
    pan.pointerId = event.pointerId;
    pan.lastX = event.clientX;
    pan.lastY = event.clientY;
    viewport.classList.add('is-panning');
    stage.classList.add('is-panning');
    viewport.setPointerCapture(event.pointerId);
    event.preventDefault();
  });
  viewport.addEventListener('pointermove', event => {
    if (event.pointerId !== pan.pointerId) return;
    pan.x += event.clientX - pan.lastX;
    pan.y += event.clientY - pan.lastY;
    pan.lastX = event.clientX;
    pan.lastY = event.clientY;
    applyTransform();
  });
  const endPan = event => {
    if (event.pointerId !== pan.pointerId) return;
    pan.pointerId = null;
    viewport.classList.remove('is-panning');
    stage.classList.remove('is-panning');
  };
  viewport.addEventListener('pointerup', endPan);
  viewport.addEventListener('pointercancel', endPan);
  viewport.addEventListener('lostpointercapture', endPan);
  viewport.addEventListener('keydown', event => {
    const step = event.shiftKey ? 96 : 48;
    const moves = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
    if (moves[event.key]) {
      event.preventDefault();
      pan.x += moves[event.key][0];
      pan.y += moves[event.key][1];
      applyTransform();
    } else if (event.key === '+' || event.key === '=') {
      event.preventDefault();
      zoomBy(0.2);
    } else if (event.key === '-') {
      event.preventDefault();
      zoomBy(-0.2);
    } else if (event.key === 'Home' || event.key === '0') {
      event.preventDefault();
      fitDiagram();
    }
  });
  window.addEventListener('resize', () => {
    if (dialog.open) fitDiagram();
  });
}

function setTone(svg) {
  svg.querySelectorAll('.node').forEach(node => {
    const label = node.querySelector('.nodeLabel')?.textContent || node.textContent || '';
    let tone = 'warm';
    if (/মহাপ্রভু|পঞ্চতত্ত্ব|রাধাকৃষ্ণ/.test(label)) tone = 'saffron';
    else if (/গোস্বামী|আচার্য|পুরী|প্রভু|দেবী|ঠাকুর/.test(label)) tone = 'sage';
    else if (/ভক্তি|প্রেম|সংকীর্তন|কীর্তন/.test(label)) tone = 'rose';
    else if (/দর্শন|তত্ত্ব|শক্তি|পরমসত্য|সৃষ্টি/.test(label)) tone = 'blue';
    else if (/সময়|ঘটনা|যুগ|সাল|শতাব্দী/.test(label)) tone = 'stone';
    node.setAttribute('data-tone', tone);
  });
}

function showFailure(figure, sourceText, retry) {
  figure.querySelector('pre.mermaid')?.remove();
  figure.querySelector('svg')?.remove();
  const expand = figure.querySelector('[data-open-flowchart]');
  if (expand) expand.disabled = true;
  let notice = figure.querySelector('.diagram-error');
  if (!notice) {
    notice = document.createElement('div');
    notice.className = 'diagram-error';
    notice.setAttribute('role', 'status');
    const message = document.createElement('span');
    message.textContent = 'তত্ত্বচিত্রটি লোড করা যায়নি। সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।';
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'আবার চেষ্টা';
    button.addEventListener('click', () => retry(figure, sourceText));
    notice.append(message, button);
    figure.append(notice);
  }
  notice.hidden = false;
}

function setSvgDimensions(svg, figure) {
  const size = getSvgSize(svg);
  if (!size.width || !size.height) throw new Error('Mermaid output did not include a usable viewBox.');
  svg.setAttribute('width', String(size.width));
  svg.setAttribute('height', String(size.height));
  svg.style.width = `${size.width}px`;
  svg.style.height = `${size.height}px`;
  svg.style.maxWidth = 'none';
  figure.querySelector('.diagram-error')?.remove();
  const expand = figure.querySelector('[data-open-flowchart]');
  if (expand) expand.disabled = false;
  setTone(svg);
}

async function renderOne(figure, source, mermaid) {
  figure.querySelector('.diagram-error')?.remove();
  const previous = figure.querySelector('pre.mermaid');
  const pre = previous || document.createElement('pre');
  pre.className = 'mermaid';
  pre.textContent = source;
  if (!pre.isConnected) figure.append(pre);
  const expand = figure.querySelector('[data-open-flowchart]');
  if (expand) expand.disabled = true;
  try {
    await mermaid.run({ nodes: [pre] });
    const svg = figure.querySelector('svg');
    if (!svg) throw new Error('Mermaid produced no SVG.');
    setSvgDimensions(svg, figure);
  } catch (error) {
    console.error('Could not render one Mermaid diagram:', error);
    showFailure(figure, source, retry);
  }
}

let mermaidPromise;
function loadMermaid() {
  if (!mermaidPromise) {
    mermaidPromise = import('https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs').then(module => {
      const compact = matchMedia('(max-width: 900px)').matches;
      module.default.initialize({
        startOnLoad: false,
        securityLevel: 'strict',
        theme: 'base',
        themeVariables: {
          fontFamily: 'Noto Serif Bengali, Nirmala UI, serif',
          fontSize: compact ? '14px' : '16px',
          primaryColor: '#fbf2e8',
          primaryTextColor: '#282828',
          primaryBorderColor: '#bd6b40',
          lineColor: '#8b7662',
          edgeLabelBackground: '#fcfaf6',
          clusterBkg: '#fcfaf6',
          clusterBorder: '#dedbd4'
        },
        flowchart: {
          htmlLabels: true,
          curve: 'basis',
          nodeSpacing: compact ? 20 : 42,
          rankSpacing: compact ? 30 : 56,
          padding: compact ? 8 : 14,
          wrappingWidth: compact ? 150 : 170,
          useMaxWidth: false
        }
      });
      return module.default;
    });
    mermaidPromise = mermaidPromise.catch(error => {
      mermaidPromise = null;
      throw error;
    });
  }
  return mermaidPromise;
}

async function retry(figure, sourceText) {
  try {
    const mermaid = await loadMermaid();
    await renderOne(figure, sourceText, mermaid);
  } catch (error) {
    console.error('Mermaid could not be loaded:', error);
    showFailure(figure, sourceText, retry);
  }
}

enableViewer();
const diagramSources = figures.map(figure => ({
  figure,
  text: figure.querySelector('pre.mermaid')?.textContent || ''
}));
for (const source of diagramSources) {
  source.figure.querySelectorAll('pre.mermaid').forEach(pre => pre.dataset.sourceDiagram = source.text);
  const button = source.figure.querySelector('[data-open-flowchart]');
  if (button) button.disabled = true;
}

loadMermaid().then(async mermaid => {
  for (const source of diagramSources) await renderOne(source.figure, source.text, mermaid);
}).catch(error => {
  console.error('Mermaid CDN or initialization failed:', error);
  diagramSources.forEach(source => showFailure(source.figure, source.text, retry));
});
