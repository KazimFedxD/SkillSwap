import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: true,
      retry: 1,
    },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Toaster richColors position="top-right" />
      <div className="min-h-screen bg-canvas text-ink flex items-center justify-center p-6">
        <div className="bg-surface border border-line rounded-xl p-6 shadow-card text-center max-w-md">
          <h1 className="text-lg font-bold tracking-tight text-ink">SkillSwap</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Phase 1 foundation, design system, and typed API layer ready.
          </p>
        </div>
      </div>
    </QueryClientProvider>
  );
}

export default App;
