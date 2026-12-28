import { TokenField, type TokenFieldOptions } from 'kit95/token-field/react';
import { createElement, useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';

import { createDirectory, host } from './field';

function Invite() {
  const [options, setOptions] = useState<TokenFieldOptions>();
  const [directory] = useState(() => createDirectory(setOptions));
  useEffect(() => directory.destroy, [directory]);
  return createElement(TokenField, options ?? directory.initial);
}
createRoot(host()).render(createElement(Invite));
