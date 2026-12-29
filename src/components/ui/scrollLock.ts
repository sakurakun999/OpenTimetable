let activeLockCount = 0;

export function lockBodyScroll(): void {
  activeLockCount += 1;
  if (activeLockCount === 1) {
    document.body.style.overflow = 'hidden';
  }
}

export function unlockBodyScroll(): void {
  if (activeLockCount <= 0) return;
  activeLockCount -= 1;
  if (activeLockCount === 0) {
    document.body.style.overflow = '';
  }
}
