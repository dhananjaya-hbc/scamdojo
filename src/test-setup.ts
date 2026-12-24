import '@testing-library/jest-dom/vitest';
import { configure } from '@testing-library/react';

// jsdom does not implement scrolling.
window.scrollTo = () => {};
Element.prototype.scrollIntoView = () => {};

// The default 1 s wait for findBy*/waitFor is too short on a busy machine:
// the first render in a fresh jsdom worker can take longer. A passing wait
// still returns as soon as the element appears.
configure({ asyncUtilTimeout: 5_000 });
