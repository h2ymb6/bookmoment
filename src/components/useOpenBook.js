import { flushSync } from 'react-dom';
import { useNavigate } from 'react-router-dom';

// Only the clicked jacket participates. Modified link clicks keep native behaviour.
export default function useOpenBook() {
  const navigate = useNavigate();
  return (event, id, source = event.currentTarget) => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    const open = () => navigate('/books/' + id);
    const cover = source?.querySelector('.cover');
    if (!cover || !document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      open();
      return;
    }
    cover.style.viewTransitionName = 'opening-book';
    const transition = document.startViewTransition(() => {
      flushSync(open);
      window.scrollTo(0, 0);
    });
    transition.finished.finally(() => cover.style.removeProperty('view-transition-name'));
  };
}
