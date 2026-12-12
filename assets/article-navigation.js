const article = document.querySelector('#article');
const progress = document.querySelector('.reading-progress');
const headings = [...(article?.querySelectorAll('h2[id], h3[id], h4[id], h5[id], h6[id]') || [])];
const links = [...(document.querySelectorAll('.article-toc a') || [])];
function updateProgress() {
  if (!article || !progress) return;
  const range = article.offsetHeight - innerHeight;
  const value = range > 0 ? Math.min(100, Math.max(0, ((scrollY - article.offsetTop) / range) * 100)) : 0;
  progress.style.transform = `scaleX(${value / 100})`;
}
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    links.forEach(link => link.classList.toggle('active', link.hash === `#${entry.target.id}`));
  }), { rootMargin: '-12% 0px -78% 0px' });
  headings.forEach(heading => observer.observe(heading));
}
addEventListener('scroll', updateProgress, { passive: true });
addEventListener('resize', updateProgress);
updateProgress();
