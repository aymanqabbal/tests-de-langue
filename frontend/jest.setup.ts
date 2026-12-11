// Adds the DOM matchers (toBeInTheDocument, toHaveValue...) to expect()
import "@testing-library/jest-dom";

// jsdom has no ResizeObserver, which the shadcn/ui checkbox uses to size itself
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
