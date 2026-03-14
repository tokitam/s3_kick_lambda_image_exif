declare module 'exif-js' {
  /**
   * Reads EXIF data from a binary file (DataView).
   * This is the Node.js-compatible API — does not require FileReader or DOM.
   * Returns a plain object whose keys are EXIF tag names (e.g. "Make", "Model").
   */
  export function readFromBinaryFile(file: ArrayBuffer): Record<string, unknown> | null;
}
