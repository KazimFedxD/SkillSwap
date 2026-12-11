import { Link } from 'react-router-dom';
import { Compass, Home, SearchX } from 'lucide-react';
import { Button, Card } from '../components/ui';

export function NotFoundPage() {
  return (
    <div className="min-h-screen bg-canvas text-ink flex items-center justify-center p-6">
      <Card padding="lg" className="max-w-md w-full text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-line bg-subtle text-indigo-600 dark:text-indigo-400">
          <SearchX className="h-6 w-6" />
        </div>
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            Error 404
          </p>
          <h1 className="mt-1 text-xl font-semibold tracking-tight text-ink">Page not found</h1>
          <p className="mt-1.5 text-sm text-ink-secondary leading-relaxed">
            The route or resource you requested does not exist or is no longer available.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <Link to="/marketplace">
            <Button variant="primary" size="sm" leftIcon={<Compass className="h-3.5 w-3.5" />}>
              Explore Marketplace
            </Button>
          </Link>
          <Link to="/">
            <Button variant="outline" size="sm" leftIcon={<Home className="h-3.5 w-3.5" />}>
              Back to Home
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
