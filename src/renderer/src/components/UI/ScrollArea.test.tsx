import { createRef } from 'react';

import { createRoot } from 'react-dom/client';
import { act } from 'react-dom/test-utils';
import { expect, it, vi } from 'vitest';

import { ScrollArea } from './ScrollArea';

it.each(['disclosure', 'tab'] as const)(
  'updates scrollbars when a %s changes visibility inside fixed-height content',
  async (kind) => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    let resize: () => void = () => undefined;
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          resize = callback;
        }
        observe() {
          return undefined;
        }
        disconnect() {
          return undefined;
        }
      }
    );
    const container = document.createElement('div');
    document.body.append(container);
    const root = createRoot(container);
    const viewport = createRef<HTMLDivElement>();

    try {
      act(() =>
        root.render(
          <ScrollArea ref={viewport} contentClassName="h-full">
            {kind === 'disclosure' ? (
              <details>
                <summary>Settings</summary>
                <div>Expanded settings</div>
              </details>
            ) : (
              <div role="tabpanel" hidden>
                Tab content
              </div>
            )}
          </ScrollArea>
        )
      );
      const content = container.querySelector<HTMLElement>('details, [role="tabpanel"]');
      if (!content || !viewport.current) throw new Error('Missing scrollable content');
      const setExpanded = (expanded: boolean) => {
        if (content instanceof HTMLDetailsElement) content.open = expanded;
        else content.hidden = !expanded;
      };
      Object.defineProperties(viewport.current, {
        clientHeight: { value: 100 },
        clientWidth: { value: 200 },
        scrollWidth: { value: 200 },
        scrollHeight: {
          get: () =>
            (content instanceof HTMLDetailsElement ? content.open : !content.hidden) ? 300 : 50,
        },
      });
      act(() => resize());
      const thumb = () => container.querySelector('.bg-scrollbar-thumb');
      expect(thumb()).toBeNull();

      // No resize or scroll events: only the descendant's visibility changes.
      await act(async () => setExpanded(true));
      expect(thumb()).not.toBeNull();
      await act(async () => setExpanded(false));
      expect(thumb()).toBeNull();
    } finally {
      act(() => root.unmount());
      container.remove();
      vi.unstubAllGlobals();
    }
  }
);
