import { createRoot } from 'react-dom/client';
import { act } from 'react-dom/test-utils';
import { expect, it, vi } from 'vitest';

import { DiagramTabs } from './DiagramTabs';

vi.mock('@renderer/assets/icons/circle.svg', () => ({ ReactComponent: () => null }));
vi.mock('@renderer/assets/icons/compiler.svg', () => ({ ReactComponent: () => null }));
vi.mock('@renderer/assets/icons/loader.svg', () => ({ ReactComponent: () => null }));
vi.mock('@renderer/assets/icons/serial_monitor.svg', () => ({ ReactComponent: () => null }));
vi.mock('@renderer/assets/icons/state_machine.svg', () => ({ ReactComponent: () => null }));
vi.mock('@renderer/assets/icons/check.svg', () => ({ ReactComponent: () => null }));
vi.mock('@renderer/components/CodeEditor', () => ({ CodeEditor: () => null }));
vi.mock('@renderer/components/Modules/Compiler', () => ({ Compiler: {} }));
vi.mock('@renderer/components/Sidebar/Flasher/Flasher', () => ({}));
vi.mock('@renderer/components/Sidebar/Flasher/SerialMonitor', () => ({}));
vi.mock('@renderer/components/UI/Modal/MovingModal', () => ({
  MovingModal: ({ children, onRequestClose }) => (
    <div>
      <button onClick={onRequestClose}>Закрыть</button>
      {children}
    </div>
  ),
}));
vi.mock('@renderer/components/UI', async () => ({
  ...(await import('@renderer/components/UI/Checkbox')),
  ScrollArea: ({ children }) => <div>{children}</div>,
}));
vi.mock('@renderer/components/UI/WithHint', () => ({ WithHint: ({ children }) => children({}) }));
vi.mock('@renderer/store/useSerialMonitor', () => ({}));
vi.mock('@renderer/store/ModelContext', () => ({
  useModelContext: () => ({
    model: {
      useData: (_id, property) =>
        property === 'elements.stateMachinesId' ? stateMachines : undefined,
    },
  }),
}));

const stateMachines = {
  first: { name: 'Первая', platform: 'test' },
  second: { name: 'Вторая', platform: 'test' },
};

it('keeps the state machine selection when the compiler window is reopened', () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);

  const checkbox = (name: string) =>
    [...container.querySelectorAll('label')]
      .find((label) => label.textContent === name)!
      .querySelector<HTMLButtonElement>('[role="checkbox"]')!;
  const open = () =>
    act(() => container.querySelector<HTMLButtonElement>('[aria-label="Компилятор"]')!.click());
  const close = () => {
    const button = [...container.querySelectorAll('button')].find(
      (button) => button.textContent === 'Закрыть'
    )!;
    act(() => button.click());
    expect(container.querySelector('[role="checkbox"]')).toBeNull();
  };

  try {
    act(() => root.render(<DiagramTabs />));
    open();
    expect(checkbox('Все').getAttribute('aria-checked')).toBe('true');
    act(() => checkbox('Первая').click());
    close();
    open();
    expect(checkbox('Первая').getAttribute('aria-checked')).toBe('false');
    expect(checkbox('Вторая').getAttribute('aria-checked')).toBe('true');
    expect(checkbox('Все').getAttribute('aria-checked')).toBe('false');

    act(() => checkbox('Все').click());
    act(() => checkbox('Все').click());
    close();
    open();
    expect(checkbox('Первая').getAttribute('aria-checked')).toBe('false');
    expect(checkbox('Вторая').getAttribute('aria-checked')).toBe('false');
    expect(checkbox('Все').getAttribute('aria-checked')).toBe('false');
  } finally {
    act(() => root.unmount());
    container.remove();
    vi.unstubAllGlobals();
  }
});
