import { SITE_CONFIG } from '../../config/site';

interface AppFooterProps {
  className?: string;
}

export function AppFooter({ className = '' }: AppFooterProps) {
  if (!SITE_CONFIG.footerText.trim()) return null;

  return (
    <footer
      className={`text-center text-xs text-muted-foreground font-medium py-1.5 shrink-0 ${className}`}
    >
      <p>{SITE_CONFIG.footerText}</p>
    </footer>
  );
}
