import { createContext, useContext, useState } from 'react';

import type { ReactNode } from 'react';

import { defaultPageLayout } from '../models/pageLayout';

import type { PageLayout } from '../models/pageLayout';

interface PageLayoutContextValue {
  layout: PageLayout;
  updateLayout: (changes: Partial<PageLayout>) => void;
  resetLayout: () => void;
}

const PageLayoutContext = createContext<PageLayoutContextValue | null>(null);

export function PageLayoutProvider({ children }: { children: ReactNode }) {
  const [layout, setLayout] = useState<PageLayout>({ ...defaultPageLayout });

  function updateLayout(changes: Partial<PageLayout>): void {
    setLayout((previous) => ({
      ...previous,
      ...changes,
    }));
  }

  function resetLayout(): void {
    setLayout({ ...defaultPageLayout });
  }

  return (
    <PageLayoutContext.Provider
      value={{
        layout,
        updateLayout,
        resetLayout,
      }}
    >
      {children}
    </PageLayoutContext.Provider>
  );
}

export function usePageLayout(): PageLayoutContextValue {
  const context = useContext(PageLayoutContext);

  if (!context) {
    throw new Error('Le contexte de mise en page est indisponible.');
  }

  return context;
}
