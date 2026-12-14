// Lint fixture: linted as src/core/sample.ts — React imports and raw time are rejected there.
import { useState } from 'react';

export const stamp = Date.now();
export const today = new Date();
export const hook = useState;
