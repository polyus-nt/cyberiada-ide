import { createRoot } from 'react-dom/client';
import { act } from 'react-dom/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { emptyStateMachine } from '@renderer/types/diagram';

vi.mock('@renderer/store/ModelContext', () => ({ useModelContext: () => modelController }));
vi.mock('@renderer/lib/data/PlatformLoader', () => ({ getPlatform: vi.fn() }));
vi.mock('@renderer/lib/utils', () => ({ generateSmId: vi.fn() }));

import { useStateMachines } from './useStateMachines';

const modelController = {
  model: {
    data: {
      elements: {
        stateMachines: { source: emptyStateMachine() },
      },
    },
  },
  duplicateStateMachine: vi.fn<[string], [string, string | undefined, string]>(),
  changeHeadControllerId: vi.fn(),
};

let container: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
let stateMachines: ReturnType<typeof useStateMachines>;

const Harness = () => {
  stateMachines = useStateMachines();
  return null;
};

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.clearAllMocks();
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  act(() => root.render(<Harness />));
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

describe('state machine duplication', () => {
  it.each([undefined, 'Copy'])(
    'opens the duplicate canvas and closes the editor when its name is %s',
    (name) => {
      modelController.duplicateStateMachine.mockReturnValue(['source_1', name, 'copy-canvas']);
      act(() => stateMachines.onRequestEditStateMachine('source'));
      expect(stateMachines.editProps.isOpen).toBe(true);

      act(() => stateMachines.onDuplicateStateMachine());

      expect(modelController.duplicateStateMachine).toHaveBeenCalledWith('source');
      expect(modelController.changeHeadControllerId).toHaveBeenCalledOnce();
      expect(modelController.changeHeadControllerId).toHaveBeenCalledWith('copy-canvas');
      expect(stateMachines.editProps.isOpen).toBe(false);
    }
  );

  it('does not duplicate or switch canvases without a selected state machine', () => {
    act(() => stateMachines.onDuplicateStateMachine());

    expect(modelController.duplicateStateMachine).not.toHaveBeenCalled();
    expect(modelController.changeHeadControllerId).not.toHaveBeenCalled();
  });
});
