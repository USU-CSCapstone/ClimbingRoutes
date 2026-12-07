'use dom';

import type { DOMProps } from 'expo/dom';
import { useEffect, useEffectEvent } from 'react';

import { forgetAllModels, forgetModel, listSavedModels, type SavedModel } from '@/viewer/model-cache';

/** What to do before listing again: nothing, forget one model by its key, or forget them all. */
export interface SavedModelsCommand {
  /** Changes with every command, so the same one can be sent twice. */
  id: number;
  forget?: string;
  forgetAll?: boolean;
}

/**
 * Reads the wall models kept on the device for Settings, and removes them when
 * asked. It draws nothing. It's a DOM component because the models are kept
 * where the 3D viewer runs: the browser on the web, and the viewer's webview
 * on iOS and Android, which the rest of the app can't reach into. `onList`
 * gets the list at the start and again after each command.
 */
export default function SavedModels({
  command,
  onList,
}: {
  command: SavedModelsCommand;
  onList: (models: SavedModel[]) => void;
  dom?: DOMProps;
}) {
  const report = useEffectEvent(onList);
  useEffect(() => {
    let current = true;
    (async () => {
      if (command.forgetAll) await forgetAllModels();
      else if (command.forget) await forgetModel(command.forget);
      const models = await listSavedModels();
      if (current) report(models);
    })();
    return () => {
      current = false;
    };
  }, [command]);
  return null;
}
